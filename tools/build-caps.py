#!/usr/bin/env python3
"""«وين هذي؟» — المستوى السهل: خريطة شوارع كل عاصمة (صورة بدون ولا اسم)، ومدن كل منطقة سعودية على خريطتها.
  mp/<رقم عشوائي>.webp   ~٢٤ كم حول وسط العاصمة: شوارع، ماء، حدائق، تضاريس
  <الناتج>.json          {caps: {دولة: {id, n}}, seats: {منطقة: [{n, p, id}]}}
الاستعمال: python -I tools/build-caps.py <مجلد التنزيلات> <ناتج build-geo.json> <الناتج.json> [رموز دول للتجربة]   (يحتاج pyproj وnumpy وpillow وmapbox-vector-tile)"""
import gzip, io, json, math, multiprocessing, os, random, sys, time, unicodedata, urllib.request, zipfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np, mapbox_vector_tile as mvt
from PIL import Image, ImageDraw
from pyproj import Transformer
from shapely import make_valid
from shapely.geometry import Point, shape
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC, GEO, OUT = sys.argv[1:4]; ONLY = set(sys.argv[4:]); W, H, KM, Z, SS = 640, 512, 24, 12, 2
def J(p): return json.load(open(p, encoding="utf-8"))
R = J(GEO); CFG = J(os.path.join(ROOT, "data/geo/config.json")); WD = J(os.path.join(SRC, "wd/mp.json")); IDF = os.path.join(ROOT, "data/geo/ids.json"); IDS = J(IDF); rng = random.SystemRandom()
def rid(k):
    if k not in IDS: IDS[k] = "".join(rng.choice("23456789abcdefghjkmnpqrstuvwxyz") for _ in range(8))
    return IDS[k]
def norm(s):
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    for a, b in (("أ", "ا"), ("إ", "ا"), ("آ", "ا"), ("ة", "ه"), ("ى", "ي"), ("ـ", "")): s = s.replace(a, b)
    return s.strip()
def bare(s): s = norm(s); return "".join(w[2:] if w.startswith("ال") else w for w in s.split())
def gives(a, b):  # اسم العاصمة يفضح الدولة؟ (أربع حروف ورا بعض مشتركة: تونس، الجزائر، برازيليا…)
    a, b = bare(a), bare(b); return any(a[i:i + 4] in b for i in range(max(1, len(a) - 3))) or b in a or a in b
def gn(z, n): return [l.split("\t") for l in zipfile.ZipFile(os.path.join(SRC, "gn", z)).read(n).decode("utf-8").splitlines()]
NE = {f["properties"]["ADM0_A3"]: f["properties"]["ISO_A2_EH"] for f in J(os.path.join(SRC, "ne/ne_10m_admin_0_countries_sau.geojson"))["features"]}
caps = {}
for r in WD["cap"]: caps.setdefault(r["c"], set()).add(r["l"])
PC = {r[8]: r for r in gn("cities15000.zip", "cities15000.txt") if r[7] == "PPLC"}; todo, skip, warn = [], [], []
for c in R["country"]:
    a = c["a3"]
    if ONLY and a not in ONLY: continue
    if a in CFG["capPoint"]: x, y, n, u = CFG["capPoint"][a]
    else:
        k = list(caps.get(WD["ids"][a], []))
        if len(k) != 1 or NE[a] not in PC: skip.append(c["nameAr"]); continue
        r = PC[NE[a]]; n = CFG["capName"].get(k[0], "".join(q for q in k[0] if unicodedata.category(q) != "Mn" or q == "ّ")); x, y, u = float(r[5]), float(r[4]), "https://www.geonames.org/" + r[0]
        if not {bare(n), bare(k[0])} & {bare(q) for q in r[3].split(",")}: warn.append(f"{c['nameAr']}: {n} / {r[1]}")
    if gives(n, c["nameAr"]): skip.append(c["nameAr"]); continue
    todo.append({"c": c["id"], "id": rid("cap:" + a), "n": n, "x": x, "y": y, "s": u})
# ---------- البلاطات
VT, TT = os.path.join(SRC, "vt"), os.path.join(SRC, "tt"); BASE = None
def merc(lon, lat, z): n = 256 * 2 ** z; return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
def win(t): X, Y = merc(t["x"], t["y"], Z); w = KM * 1000 / (156543.034 * math.cos(math.radians(t["y"])) / 2 ** Z); return X - w / 2, Y - w * H / W / 2, w
def need(t): x, y, w = win(t); return [(i, j) for i in range(int(x // 256), int((x + w) // 256) + 1) for j in range(int(y // 256), int((y + w * H / W) // 256) + 1)]
def fetch(u, p):
    if os.path.exists(p): return
    for i in range(5):
        try:
            b = urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "map-quiz-build/1.0"}), timeout=20).read(); b = gzip.decompress(b) if b[:2] == b"\x1f\x8b" else b; break
        except Exception:
            if i == 4: raise
            time.sleep(1 + i * 2)
    open(p + ".t", "wb").write(b); os.replace(p + ".t", p)
def tile(ij): fetch(BASE.format(z=Z, x=ij[0], y=ij[1]), f"{VT}/{Z}-{ij[0]}-{ij[1]}.pbf"); fetch(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{ij[0]}/{ij[1]}.png", f"{TT}/{Z}-{ij[0]}-{ij[1]}.png")
ROADS = [("minor", 1.1, "#fffdf6"), ("tertiary", 1.8, "#fffdf6"), ("secondary", 2.6, "#ffeeb0"), ("primary", 3.4, "#ffd45e"), ("trunk", 4.2, "#f7a83b"), ("motorway", 4.8, "#ee8a2c")]
def draw(t):
    x0, y0, w = win(t); k = W * SS / w; L = {}; T = need(t); im = Image.new("RGB", (W * SS, H * SS), "#ece2c8"); D = ImageDraw.Draw(im)
    for i, j in T:
        d = mvt.decode(open(f"{VT}/{Z}-{i}-{j}.pbf", "rb").read(), default_options={"y_coord_down": True})
        for n, l in d.items():
            e = 256 / l["extent"]
            for f in l["features"]:
                g = f["geometry"]; c = g["coordinates"]; ty = g["type"]; P = lambda a, i=i, j=j, e=e: [((i * 256 + u * e - x0) * k, (j * 256 + v * e - y0) * k) for u, v in a]
                if ty in ("Polygon", "MultiPolygon"): L.setdefault(n, []).append((f["properties"], [[P(r) for r in q] for q in ([c] if ty == "Polygon" else c)], (i, j)))
                elif ty in ("LineString", "MultiLineString"): L.setdefault(n, []).append((f["properties"], [P(r) for r in ([c] if ty == "LineString" else c)], (i, j)))
    def fill(n, col, ok):
        for pr, ps, (i, j) in L.get(n, []):
            if not ok(pr) or not isinstance(ps[0][0], list): continue
            a, b = (i * 256 - x0) * k, (j * 256 - y0) * k; ox, oy = round(a), round(b); n_ = round(a + 256 * k) - ox  # قناع بحجم البلاطة بس: يقصها ويسرّع
            for q in ps:
                m = Image.new("L", (n_, n_)); md = ImageDraw.Draw(m)
                for z, h in enumerate(q):
                    if len(h) > 2: md.polygon([(u - ox, v - oy) for u, v in h], fill=0 if z else 255)
                im.paste(col, (ox, oy), m)
    fill("landuse", "#e0d3b8", lambda p: p.get("class") in ("residential", "suburb", "neighbourhood", "commercial", "industrial", "retail"))
    fill("landcover", "#c9d8a8", lambda p: p.get("class") in ("wood", "grass", "farmland", "wetland")); fill("park", "#c9d8a8", lambda p: True)
    # التضاريس: ظل خفيف مضروب باللون
    m = KM * 1000 / W; X, Y = np.meshgrid(x0 + (np.arange(W) + .5) * w / W, y0 + (np.arange(H) + .5) * w / W); i0, j0 = min(i for i, _ in T), min(j for _, j in T); E = np.zeros(((max(j for _, j in T) - j0 + 1) * 256, (max(i for i, _ in T) - i0 + 1) * 256))
    for i, j in T: q = np.asarray(Image.open(f"{TT}/{Z}-{i}-{j}.png").convert("RGB"), float); E[(j - j0) * 256:(j - j0 + 1) * 256, (i - i0) * 256:(i - i0 + 1) * 256] = q[..., 0] * 256 + q[..., 1] + q[..., 2] / 256 - 32768
    e = np.asarray(Image.fromarray(np.maximum(E, 0).astype("float32"), "F").transform((W, H), Image.AFFINE, (w / W, 0, x0 - i0 * 256, 0, w / W, y0 - j0 * 256), Image.BICUBIC), float); gy, gx = np.gradient(e, m); f = 1 / max(np.percentile(np.hypot(gx, gy), 97), .12); gx, gy = gx * f, gy * f
    hs = 1 + ((0.5 * gx + 0.5 * gy + 0.7071) / np.sqrt(1 + gx * gx + gy * gy) - 0.7071) * .75; hs = np.asarray(Image.fromarray(hs.astype("float32"), "F").resize(im.size, Image.BILINEAR), float)
    im = Image.fromarray(np.clip(np.asarray(im, float) * hs[..., None], 0, 255).astype("uint8")); D = ImageDraw.Draw(im)
    fill("water", "#a9d3e8", lambda p: p.get("brunnel") != "tunnel")
    def line(a, wd, col):
        D.line(a, fill=col, width=max(1, round(wd * SS)), joint="curve")
    for pr, ps, _ in L.get("waterway", []):
        if pr.get("class") in ("river", "canal") and pr.get("brunnel") != "tunnel" and not isinstance(ps[0][0], list): [line(a, 1.6, "#a9d3e8") for a in ps]
    by = {}
    for pr, ps, _ in L.get("transportation", []):
        if ps and not isinstance(ps[0][0], list): by.setdefault(pr.get("class"), []).extend(ps)
    for cas in (1, 0):
        for n, wd, col in ROADS:
            if cas and n in ("minor",): continue
            for a in by.get(n, []): line(a, wd + (1.1 if cas else 0), "#a98a5c" if cas else col)
    im = im.resize((W, H), Image.LANCZOS); q = 62
    while True:
        b = io.BytesIO(); im.save(b, "WEBP", quality=q, method=4)
        if len(b.getvalue()) < 80000 or q <= 20: break
        q -= 10
    open(os.path.join(ROOT, "mp", t["id"] + ".webp"), "wb").write(b.getvalue()); return t["n"], len(b.getvalue()), sum(len(v) for v in by.values())
def seats():
    SA = [r for r in gn("SA.zip", "SA.txt") if r[6] == "P"]; own = {c["nameAr"]: c for c in R["city_sa"]}; reg = {f["properties"]["adm1_pcode"]: make_valid(shape(f["geometry"])) for f in J(os.path.join(SRC, "cod/sau_admin1.geojson"))["features"]}; out = {}
    for c in R["region"]:
        T = Transformer.from_crs("EPSG:4326", f"+proj=laea +lat_0={c['fr'][1]:.4f} +lon_0={c['fr'][0]:.4f} +datum=WGS84 +units=m", always_xy=True); _, _, fx, fy, k = c["fr"]; L = []
        for n in CFG["regionCities"][c["nameAr"]].split("|"):
            n, _, gid = n.partition("=")
            if n in own: x, y, g = own[n]["lon"], own[n]["lat"], own[n]["sourceUrl"].split("/")[-1]
            else:
                hit = sorted([r for r in SA if (r[0] == gid if gid else bare(n) in {bare(q) for q in r[3].split(",")}) and reg[c["code"]].distance(Point(float(r[5]), float(r[4]))) < .01], key=lambda r: (-int(r[14] or 0), r[7] == "PPL"))
                if not hit: warn.append(f"{c['nameAr']}: ما انلقت {n}"); continue
                r = hit[0]; x, y, g = float(r[5]), float(r[4]), r[0]
                if len(hit) > 1: warn.append(f"{n}: {len(hit)} نتائج، أخذنا {r[1]} ({r[14]})")
            X, Y = T.transform(x, y); L.append({"n": n, "p": [round((X - fx) * k), round((fy - Y) * k)], "s": "https://www.geonames.org/" + g})
        out[c["id"]] = L
    return out
if __name__ == "__main__":
    t0 = time.time(); BASE = json.load(urllib.request.urlopen(urllib.request.Request("https://tiles.openfreemap.org/planet", headers={"User-Agent": "map-quiz-build/1.0"}), timeout=20))["tiles"][0]
    with ThreadPoolExecutor(12) as ex: list(ex.map(tile, sorted(set().union(*map(need, todo)))))
    print("نزلت", round(time.time() - t0), "ث", flush=True)
    with multiprocessing.get_context("fork").Pool(4) as pool: res = pool.map(draw, todo, chunksize=1)
    json.dump(IDS, open(IDF, "w", encoding="utf-8"), ensure_ascii=False, indent=0, sort_keys=True); json.dump({"caps": {t["c"]: {"id": t["id"], "n": t["n"], "s": t["s"]} for t in todo}, "seats": seats()}, open(OUT, "w", encoding="utf-8"), ensure_ascii=False)
    print(len(todo), "عاصمة ·", sum(r[1] for r in res) // 1024, "ك.ب · أكبرها", max(r[1] for r in res) // 1024, "· أقلها شوارع", sorted((r[2], r[0]) for r in res)[:8]); print("بدون سؤال عاصمة:", "، ".join(skip)); print("تنبيه:", *warn, sep="\n  "); print(round(time.time() - t0), "ث")
