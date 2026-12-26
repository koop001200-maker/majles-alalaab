#!/usr/bin/env python3
"""«وين هذي؟» — التضاريس والطرق والأنهار لكل خريطة، من بيانات حقيقية وبنفس إسقاط الشكل وإطاره.
  mp/<رقم>.webp   ظل الجبال وتلوين المرتفعات (صورة شفافة فوق الخريطة، على اليابس بس)
  <ناتج>.json     {رقم: {r: طرق, w: أنهار, l: بحيرات}} مسارات SVG بإحداثيات الشاشة
الاستعمال: python -I tools/build-relief.py <مجلد التنزيلات> <ناتج build-geo.json> <الناتج.json> [أرقام للتجربة]   (يحتاج shapely وpyproj وnumpy وpillow)
الارتفاعات: Terrain Tiles (Terrarium) من AWS Open Data. الطرق والأنهار والبحيرات: Natural Earth 10m."""
import io, json, math, multiprocessing, os, re, sys, threading, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np, shapely
from PIL import Image, ImageDraw
from pyproj import Transformer
from shapely.geometry import box, shape
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC, GEO, OUT = sys.argv[1:4]; ONLY = set(sys.argv[4:])
R = json.load(open(GEO, encoding="utf-8")); JOBS = [c for c in R["country"] + R["region"] if not ONLY or c["id"] in ONLY]; TT = os.path.join(SRC, "tt"); W = 512
def tr(c): return Transformer.from_crs("EPSG:4326", f"+proj=laea +lat_0={c['fr'][1]:.4f} +lon_0={c['fr'][0]:.4f} +datum=WGS84 +units=m", always_xy=True)
def grid(c):  # خط الطول والعرض لكل بكسل
    x0, y0, w, h = c["view"]; H = round(W * h / w); px = w / W; _, _, fx, fy, k = c["fr"]
    X, Y = np.meshgrid(x0 + (np.arange(W) + .5) * px, y0 + (np.arange(H) + .5) * px)
    lon, lat = tr(c).transform(fx + X / k, fy - Y / k, direction="INVERSE"); return lon, lat, px / k
def tiles(c):
    lon, lat, m = grid(c); ok = np.isfinite(lon) & (abs(lat) < 85); z = int(np.clip(math.ceil(math.log2(156543 * max(.2, math.cos(math.radians(c["fr"][1]))) / m)), 0, 11)); n = 256 * 2 ** z
    x = np.where(ok, (lon + 180) / 360 * n, 0); r = np.radians(np.where(ok, lat, 0)); y = (1 - np.arcsinh(np.tan(r)) / math.pi) / 2 * n; return z, x, y, ok, m
def path(z, x, y): return os.path.join(TT, f"{z}-{x}-{y}.png")
def get(t):
    p = path(*t)
    if os.path.exists(p): return
    for i in range(4):
        try: b = urllib.request.urlopen("https://s3.amazonaws.com/elevation-tiles-prod/terrarium/%d/%d/%d.png" % t, timeout=20).read(); break
        except Exception:
            if i == 3: raise
            time.sleep(1 + i)
    q = p + str(threading.get_ident()); open(q, "wb").write(b); os.replace(q, p)
def need(c):
    z, x, y, ok, _ = tiles(c); n = 2 ** z; s = set()
    for dx in (0, 1):
        for dy in (0, 1): s |= {(z, int(a) % n, min(n - 1, int(b))) for a, b in np.unique(np.stack([(x[ok].astype(int) + dx) // 256, (y[ok].astype(int) + dy) // 256], 1), axis=0)}
    return s
def mask(c, w, h, d):
    im = Image.new("1", (w * 2, h * 2)); x0, y0, vw, _ = c["view"]; k = w * 2 / vw
    for m in d.split("M")[1:]:  # زوجي/فردي: الفتحات تنقلب
        a = Image.new("1", im.size); ImageDraw.Draw(a).polygon([((float(q.split()[0]) - x0) * k, (float(q.split()[1]) - y0) * k) for q in m.rstrip("Z").split("L")], fill=1)
        im = Image.fromarray(np.asarray(im) ^ np.asarray(a))
    return np.asarray(im.convert("L").resize((w, h), Image.BOX), float) / 255
def relief(c):
    z, x, y, ok, m = tiles(c); n = 256 * 2 ** z; H = x.shape[0]; e = np.zeros((4, H, W)); ca = {}
    fx, fy = np.floor(x - .5), np.floor(y - .5); u, v = x - .5 - fx, y - .5 - fy
    for i, (dx, dy) in enumerate(((0, 0), (1, 0), (0, 1), (1, 1))):
        X, Y = ((fx + dx) % n).astype(int), np.clip(fy + dy, 0, n - 1).astype(int); tx, ty = X // 256, Y // 256
        for a, b in np.unique(np.stack([tx.ravel(), ty.ravel()], 1), axis=0):
            t = (z, int(a), int(b))
            if t not in ca:
                get(t); q = np.asarray(Image.open(path(*t)).convert("RGB"), float); ca[t] = q[..., 0] * 256 + q[..., 1] + q[..., 2] / 256 - 32768
            s = (tx == a) & (ty == b); e[i][s] = ca[t][Y[s] % 256, X[s] % 256]
    E = np.maximum(0, (e[0] * (1 - u) + e[1] * u) * (1 - v) + (e[2] * (1 - u) + e[3] * u) * v); E[~ok] = 0
    land = np.maximum(mask(c, W, H, c["ctx"]), mask(c, W, H, c["d"]))
    gy, gx = np.gradient(E, m); sl = np.hypot(gx, gy); f = 1.1 / max(np.percentile(sl[land > .5], 97), 45 / m)  # المبالغة حسب المكان، والسهل يبقى سهل
    gx, gy = gx * f, gy * f; hs = (0.5 * gx + 0.5 * gy + 0.7071) / np.sqrt(1 + gx * gx + gy * gy) - 0.7071  # الضوء من الشمال الغربي
    hs = -(-hs); d = np.clip(-hs, 0, 1) * 1.05; l = np.clip(hs, 0, 1) * 1.5; hi = np.clip((E - 400) / 2600, 0, 1) ** .7 * .42
    # نركّب ثلاث طبقات بصورة وحدة: بني للمرتفعات، ثم أسود للظل، ثم أبيض للضوء
    rgb, al = np.zeros((H, W, 3)), np.zeros((H, W))
    for col, a in (((122, 78, 40), hi), ((20, 24, 20), np.clip(d, 0, .7)), ((255, 252, 240), np.clip(l, 0, .5))):
        na = a + al * (1 - a); rgb = np.where(na[..., None] > 1e-6, (np.array(col) * a[..., None] + rgb * (al * (1 - a))[..., None]) / np.maximum(na, 1e-6)[..., None], 0); al = na
    im = Image.fromarray(np.dstack([rgb, al * land * 255]).round().astype("uint8"), "RGBA"); q = 40
    while True:  # سقف ٨٠ ك.ب عشان الجوال
        b = io.BytesIO(); im.save(b, "WEBP", quality=q, alpha_quality=q + 5, method=4)
        if len(b.getvalue()) < 80000 or q <= 10: break
        q -= 10
    open(os.path.join(ROOT, "mp", c["id"] + ".webp"), "wb").write(b.getvalue()); return len(b.getvalue())
def J(p): return json.load(open(os.path.join(SRC, p), encoding="utf-8"))["features"]
def load():
    global RD, RV, LK
    P = lambda f: f["properties"]; RD = [(float(P(f)["scalerank"]) - (1.5 if "Major" in str(P(f)["type"]) else 0), shape(f["geometry"])) for f in J("rd/roads.geojson") if f["geometry"] and P(f)["featurecla"] == "Road" and not re.search("Ferry|Track|Unknown", str(P(f)["type"]))]
    RV = [(float(P(f)["scalerank"]), shape(f["geometry"])) for f in J("rv/rivers.geojson") if f["geometry"] and P(f)["featurecla"] in ("River", "Lake Centerline", "Canal")]; LK = [(float(P(f)["scalerank"]), shape(f["geometry"])) for f in J("lk/lakes.geojson") if f["geometry"] and P(f)["featurecla"] in ("Lake", "Reservoir")]
    for L in (RD, RV, LK): L.sort(key=lambda t: t[0])
def lines(c, L, budget, poly=False):
    """نبدأ بالأهم وننزل للأصغر لين يخلص الحجم المسموح."""
    x0, y0, w, h = c["view"]; win = box(x0, y0, x0 + w, y0 + h); T = tr(c); _, _, fx, fy, k = c["fr"]; lon, lat, _ = grid(c); lon = lon[::16, ::16].ravel(); lat = lat[::16, ::16].ravel(); rl = (lon - c["fr"][0] + 180) % 360 - 180; b0, b1, a0, a1 = rl.min() - 1, rl.max() + 1, lat.min() - 1, lat.max() + 1
    got, size, rk = [], 0, None; lay = []
    for r, g in L:
        gb = g.bounds; p, q = (gb[0] - c["fr"][0] + 180) % 360 - 180, (gb[2] - c["fr"][0] + 180) % 360 - 180
        if gb[3] < a0 or gb[1] > a1 or (p <= q and (q < b0 or p > b1)): continue
        def f(a): X, Y = T.transform(a[:, 0], a[:, 1]); return np.column_stack([(X - fx) * k, (fy - Y) * k])
        try: s = shapely.transform(g, f); s = (shapely.make_valid(s) if poly else s).intersection(win).simplify(1.6)
        except Exception: continue
        if s.is_empty or (s.area < 25 if poly else s.length < 6): continue
        if poly: d = "".join("M" + "L".join(f"{a:.0f} {b:.0f}" for a, b in list(rr.coords)[:-1]) + "Z" for o in getattr(s, "geoms", [s]) if o.geom_type == "Polygon" for rr in [o.exterior, *o.interiors])
        else: d = "".join("M" + "L".join(f"{a:.0f} {b:.0f}" for a, b in o.coords) for o in getattr(s, "geoms", [s]) if o.geom_type == "LineString")
        lay.append((r, d))
    out = ""
    for r in sorted({r for r, _ in lay}):
        t = "".join(d for q, d in lay if q == r)
        if out and len(out) + len(t) > budget: break
        out += t
    return out[:budget * 3].rsplit("M", 1)[0] if len(out) > budget * 3 else out
def one(c): return c["id"], relief(c), {"r": lines(c, RD, 14000), "w": lines(c, RV, 6000), "l": lines(c, LK, 5000, True)}
if __name__ == "__main__":
    t0 = time.time(); os.makedirs(TT, exist_ok=True); s = set().union(*map(need, JOBS)); s = [t for t in s if not os.path.exists(path(*t))]; print("مربعات ناقصة", len(s), flush=True)
    with ThreadPoolExecutor(24) as ex: list(ex.map(get, s))
    print("نزلت", round(time.time() - t0), "ث", flush=True); load(); out, tot = {}, []
    with multiprocessing.get_context("fork").Pool(4) as pool:
        for i, n, d in pool.imap_unordered(one, JOBS, chunksize=2): out[i] = d; tot.append(n)
    old = json.load(open(OUT, encoding="utf-8")) if ONLY and os.path.exists(OUT) else {}; old.update(out); json.dump(old, open(OUT, "w", encoding="utf-8"), separators=(",", ":"))
    print(len(tot), "خريطة · صور", sum(tot) // 1024, "ك.ب، أكبرها", max(tot) // 1024, "· بدون طرق:", [c["nameAr"] for c in JOBS if not out[c["id"]]["r"]], round(time.time() - t0), "ث")
