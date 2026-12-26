#!/usr/bin/env python3
"""«وين هذي؟» — خريطة الكشف: نفس إطار السؤال بس أوسع، وفيها حدود الجيران وأسماؤهم. تنطلب بعد الكشف بس: mp/<رقم الشكل>w.js
الاستعمال: python -I tools/build-wide.py <مجلد التنزيلات> <ناتج build-geo.json>     (يحتاج shapely وpyproj)
الأسماء من config.json (اللي اعتمدها المستخدم) بس. أي منطقة ما لها اسم معتمد تنرسم بدون اسم."""
import json, math, multiprocessing, os, sys
import warnings; warnings.filterwarnings("ignore")
import shapely
from pyproj import Transformer
from shapely import make_valid, segmentize, unary_union
from shapely.geometry import Point, Polygon, box, shape
from shapely.ops import polylabel
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = sys.argv[1]
R = json.load(open(sys.argv[2], encoding="utf-8")); CFG = json.load(open(os.path.join(ROOT, "data/geo/config.json"), encoding="utf-8"))
def J(p): return json.load(open(os.path.join(SRC, p), encoding="utf-8"))["features"]
def polys(g): return [] if g.is_empty else [g] if g.geom_type == "Polygon" else [q for x in getattr(g, "geoms", []) for q in polys(x)]
def geo(f, t): return [segmentize(p, 0.5) for p in polys(make_valid(shape(f["geometry"]).simplify(t))) if p.area > 0.0004]
NE = {f["properties"]["ADM0_A3"]: geo(f, 0.008) for f in J("ne/ne_10m_admin_0_countries_sau.geojson") if f["properties"]["ADM0_A3"] != "ATA"}
DIS = [p for f in J("ne/ne_10m_admin_0_disputed_areas.geojson") for p in geo(f, 0.008)]
RG = {f["properties"]["adm1_pcode"]: geo(f, 0.004) for f in J("cod/sau_admin1.geojson")}
NAME = {c["a3"]: c["nameAr"] for c in R["country"]}; RN = {c["code"]: c["nameAr"] for c in R["region"]}
HIDE = {d["a3"] for d in CFG["disputed"]} | {"ISR"}
assert not HIDE & set(NAME)
def path(ps, tol, mina):
    return "".join("M" + "L".join(f"{x:.0f} {y:.0f}" for x, y in list(r.coords)[:-1]) + "Z" for p in ps for q in polys(p.simplify(tol)) if q.area > mina for r in [q.exterior, *[i for i in q.interiors if Polygon(i).area > mina * 4]])
def one(c):
    lon, lat, x0, y1, k = c["fr"]; T = Transformer.from_crs("EPSG:4326", f"+proj=laea +lat_0={lat:.4f} +lon_0={lon:.4f} +datum=WGS84 +units=m", always_xy=True); v = c["view"]
    def proj(p):
        def f(a): x, y = T.transform(a[:, 0], a[:, 1]); return list(zip((x - x0) * k, (y1 - y) * k))
        return make_valid(Polygon(f(shapely.get_coordinates(p.exterior)), [f(shapely.get_coordinates(r)) for r in p.interiors]))
    isr = c["type"] == "region"; key = c.get("code") or c["a3"]
    if isr:
        L = {q: unary_union([proj(p) for p in ps]) for q, ps in RG.items()}; a, b, d, e = unary_union(list(L.values())).bounds; w, h = (d - a) * 1.12, (e - b) * 1.12; cx, cy = (a + d) / 2, (b + e) / 2
    else:
        w = v[2]; m = 1000 * k; w = max(w * 1.12, min(w * 2.4, 9000 * m), 2600 * m); h = w / 1.25; cx, cy = v[0] + v[2] / 2, v[1] + v[3] / 2
    w = max(w, h * 1.25); h = w / 1.25; win = box(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2); anti = Point((lon + 360) % 360 - 180, -lat)
    def clip(ps):
        o = []
        for p in ps:
            if p.distance(anti) < 3: continue
            q = proj(p)
            if q.intersects(win): o.append(q.intersection(win))
        return unary_union(o) if o else Polygon()
    tol, tiny = w / 900, (w / 260) ** 2; W = {q: clip(ps) for q, ps in NE.items() if not (isr and q == "SAU")}; land = unary_union([g for g in [*W.values(), clip(DIS), *(L.values() if isr else [])] if not g.is_empty]); mine = polys(L[key]) if isr else None
    if isr: lines = {q: g for q, g in L.items() if q != key}
    else: lines = {q: g for q, g in W.items() if q not in (key, "ISR") and not g.is_empty}
    while True:
        s = {"v": v, "w": [round(cx - w / 2), round(cy - h / 2), round(w), round(h)], "l": path(polys(land), tol, tiny), "b": "".join(path(polys(g), tol, tiny) for g in lines.values()), "m": path(mine, tol, tiny / 9) if isr else c["d"]}
        if len(json.dumps(s)) < max(40000, len(s["m"]) + 45000) or tol > w / 120: break
        tol *= 1.25
    # أسماء الجيران: الأقرب والأوضح أول، وبدون تراكب
    fs = w * 0.042; cand = []
    for q, g in lines.items():
        n = (RN if isr else NAME).get(q)
        if not n or q in HIDE: continue
        P = max(polys(g), key=lambda p: p.area)
        t = polylabel(P, w / 200); r = P.exterior.distance(t); half = len(n) * fs * 0.27
        if r < fs * 0.75: continue
        cand.append((-r if isr else g.distance(Point(cx, cy)), n, t, half, P))
    # اسم المكان نفسه: داخل الشكل لو يكفيه، وإلا فوقه (أو تحته) عشان ما يغطيه
    hw, hh = len(c["nameAr"]) * fs * 0.38, fs * 0.95
    P = mine or [q for m in c["d"].split("M")[1:] for q in polys(Polygon([tuple(map(float, z.split())) for z in m.rstrip("Z").split("L")]).buffer(0))]
    M = max(P, key=lambda p: p.area); body = unary_union(P); mt = polylabel(M, w / 200); a, b, d, e = M.bounds
    q = M.intersection(box(mt.x - hw, mt.y - hh, mt.x + hw, mt.y + hh)).area
    if q > M.area * 0.4 or (q > M.area * 0.25 and q < hw * hh * 3): mt = Point((a + d) / 2, b - hh if b - hh * 2.2 > cy - h / 2 else e + hh)
    mt = Point(min(max(mt.x, cx - w / 2 + hw), cx + w / 2 - hw), mt.y); used = [box(mt.x - hw, mt.y - hh, mt.x + hw, mt.y + hh)]; t = []
    # فلسطين صغيرة وما يدخل اسمها جوّاها: ينكتب جنبها على البحر، وقبل باقي الأسماء
    if not isr and key != "PSX" and "PSX" in lines:
        g = max(polys(lines["PSX"]), key=lambda p: p.area); a, b, d, e = g.bounds; half = len(NAME["PSX"]) * fs * 0.27
        if e - b > fs * 0.9:
            for y in [(b + e) / 2 - fs * .2, b + fs * .2, e - fs, b - fs * .5]:
                x = a - half + fs * .25; q = box(x - half, y - fs * .62, x + half, y + fs * .62)
                if win.buffer(-fs * .3).contains(q) and not any(q.intersects(u) for u in used) and body.intersection(q).area < q.area * 0.04: used.append(q); t.append([round(x), round(y), NAME["PSX"]]); break
        cand = [z for z in cand if z[1] != NAME["PSX"]]
    for _, n, p, half, Q in sorted(cand, key=lambda z: z[0]):
        for dx, dy in [(0, 0), (0, fs), (0, -fs), (fs * 1.5, 0), (-fs * 1.5, 0), (0, 2 * fs), (0, -2 * fs), (fs * 2.5, fs), (-fs * 2.5, fs), (fs * 2.5, -fs), (-fs * 2.5, -fs)]:
            x, y = p.x + dx, p.y + dy; b = box(x - half, y - fs * .62, x + half, y + fs * .62)
            if win.buffer(-fs * .3).contains(b) and Q.contains(Point(x, y)) and Q.intersection(b).area > b.area * 0.45 and not any(b.intersects(u) for u in used) and body.intersection(b).area < b.area * 0.04: break
        else: continue
        used.append(b); t.append([round(x), round(y), n])
        if len(t) == 9: break
    s["t"] = t; s["n"] = [round(mt.x), round(mt.y)]
    open(os.path.join(ROOT, "mp", c["id"] + "w.js"), "w", encoding="utf-8").write('JW_MP_SHAPE("%sw",%s)\n' % (c["id"], json.dumps(s, ensure_ascii=False, separators=(",", ":"))))
    return c["nameAr"], os.path.getsize(os.path.join(ROOT, "mp", c["id"] + "w.js")), len(t)
if __name__ == "__main__":
    with multiprocessing.get_context("fork").Pool(4) as p: o = p.map(one, R["country"] + R["region"], chunksize=3)
    print(len(o), "خريطة كشف ·", sum(x[1] for x in o) // 1024, "KB · الأكبر", max(o, key=lambda x: x[1]), "· بدون أسماء جيران:", [x[0] for x in o if not x[2]])
