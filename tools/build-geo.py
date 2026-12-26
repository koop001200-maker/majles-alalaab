#!/usr/bin/env python3
"""«وين هذي؟» — يحوّل بيانات جغرافية حقيقية إلى أشكال SVG مفرودة على 1000 وحدة. ما فيه أي حد مرسوم باليد.
الاستعمال: python -I tools/build-geo.py <مجلد التنزيلات> <ملف الناتج.json>     (يحتاج shapely وpyproj)
التنزيلات: ne/ne_10m_admin_0_countries_sau.geojson وne/ne_10m_admin_0_countries.geojson وne/ne_10m_admin_0_disputed_areas.geojson
           cod/sau_admin1.geojson · gn/SA.zip · gn/cities15000.zip
الإسقاط: لامبرت متساوي المساحة، مركزه وسط كل دولة. التبسيط بعد توحيد الحجم."""
import json, math, multiprocessing, os, random, sys, zipfile
import warnings; warnings.filterwarnings("ignore", category=DeprecationWarning)
import numpy as np
from pyproj import Transformer, Geod
import shapely
from shapely import make_valid, segmentize, unary_union
from shapely.geometry import Point, Polygon, box, shape
from shapely.ops import transform
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT = sys.argv[1], sys.argv[2]
CFG = json.load(open(os.path.join(ROOT, "data/geo/config.json"), encoding="utf-8"))
BOX, TOL, MINA, MAXB = 1000.0, 0.9, 2.2, 40000
GEOD = Geod(ellps="WGS84"); warn = []; rng = random.SystemRandom()
def feats(p): return json.load(open(os.path.join(SRC, p), encoding="utf-8"))["features"]
def polys(g):
    if g.is_empty: return []
    if g.geom_type == "Polygon": return [g]
    return [q for x in getattr(g, "geoms", []) for q in polys(x)]
def km2(g): return sum(abs(GEOD.geometry_area_perimeter(p)[0]) for p in polys(g)) / 1e6
IDF = os.path.join(ROOT, "data/geo/ids.json"); IDS = json.load(open(IDF, encoding="utf-8")) if os.path.exists(IDF) else {}
def rid(k):  # رقم عشوائي ما يدل على المكان، وثابت بين البناءات
    if k not in IDS: IDS[k] = "".join(rng.choice("23456789abcdefghjkmnpqrstuvwxyz") for _ in range(8))
    return IDS[k]
def center(ps):
    v = [0, 0, 0]
    for p in ps:
        c, a = p.centroid, km2(p); lo, la = math.radians(c.x), math.radians(c.y)
        for i, t in enumerate((math.cos(la) * math.cos(lo), math.cos(la) * math.sin(lo), math.sin(la))): v[i] += a * t
    return math.degrees(math.atan2(v[1], v[0])), math.degrees(math.atan2(v[2], math.hypot(v[0], v[1])))
class Frame:
    """إسقاط + مقياس: من درجات إلى وحدات الشاشة."""
    def __init__(s, ps):
        lon, lat = s.lon, s.lat = center(ps)
        s.tr()
        g = unary_union([make_valid(transform(s.t.transform, segmentize(p, 0.2))) for p in ps])
        if any(abs(abs(x) - 180) < 1e-6 for p in ps for x in (p.bounds[0], p.bounds[2])): g = g.buffer(400, join_style=2).buffer(-400, join_style=2)
        x0, y0, x1, y1 = g.bounds; s.k = BOX / max(x1 - x0, y1 - y0); s.x0, s.y1 = x0, y1
        s.w, s.h = round((x1 - x0) * s.k, 1), round((y1 - y0) * s.k, 1); s.g = transform(lambda x, y: ((x - s.x0) * s.k, (s.y1 - y) * s.k), g)
    def tr(s): s.t = Transformer.from_crs("EPSG:4326", f"+proj=laea +lat_0={s.lat:.4f} +lon_0={s.lon:.4f} +datum=WGS84 +units=m", always_xy=True)
    def pts(s, a):
        x, y = s.t.transform(a[:, 0], a[:, 1]); return np.column_stack([(x - s.x0) * s.k, (s.y1 - y) * s.k])
    def __getstate__(s): d = dict(s.__dict__); d.pop("t"); return d
    def __setstate__(s, d): s.__dict__ = d; s.tr()
    def pt(s, lon, lat):
        x, y = s.t.transform(lon, lat); return (x - s.x0) * s.k, (s.y1 - y) * s.k
def simplify(g, keep):
    tol = TOL
    while True:
        out = []
        for p in polys(g):
            k = any(p.distance(Point(q)) < 0.5 for q in keep)
            if p.area < MINA and not k: continue
            q = p.simplify(min(tol, max(0.15, math.sqrt(p.area) / 14)), preserve_topology=True)
            out += [type(q)(q.exterior, [r for r in q.interiors if abs(type(q)(r).area) > 12])]
        d = "".join("M" + "L".join(f"{x:.1f} {y:.1f}".replace(".0", "") for x, y in list(r.coords)[:-1]) + "Z" for p in out for r in [p.exterior, *p.interiors])
        if len(d) < MAXB: return out, d
        tol *= 1.3
def make(ps, keep=()):
    f = Frame(ps); k = [(f.pt(x, y), n) for x, y, n in keep]; out, d = simplify(f.g, [q for q, _ in k])
    miss = [n for q, n in k if not any(p.buffer(0.05).contains(Point(q)) for p in out)]
    if miss: raise SystemExit("جزيرة ناقصة من الشكل: " + "، ".join(miss))
    lost = 100 * (1 - sum(p.area for p in out) / f.g.area)
    return f, {"fr": [f.lon, f.lat, f.x0, f.y1, f.k], "d": d, "w": f.w, "h": f.h, "parts": len(out), "of": len(polys(f.g)), "lost": round(lost, 2)}
# ---------- اللي حول الشكل: يابس وبحر بدون حدود الجيران
PAD, ASPECT = 200, 1.25
def around(job):
    """يابس العالم داخل إطار الشكل + هامش، مدموج بدون أي حد بين دولة ودولة."""
    f, own = job; w, h = f.w + 2 * PAD, f.h + 2 * PAD; w = max(w, h * ASPECT); h = max(h, w / ASPECT)
    x0, y0 = (f.w - w) / 2, (f.h - h) / 2; win = box(x0, y0, x0 + w, y0 + h); lon, lat = f.lon, f.lat
    anti = Point((lon + 360) % 360 - 180, -lat); ln = []
    for p in WORLD:
        if p.contains(anti): continue
        c = f.pts(shapely.get_coordinates(p.exterior))
        if c[:, 0].max() < x0 or c[:, 0].min() > x0 + w or c[:, 1].max() < y0 or c[:, 1].min() > y0 + h: continue
        q = make_valid(Polygon(c, [f.pts(shapely.get_coordinates(r)) for r in p.interiors])); ln.append(q.intersection(win))
    g = unary_union([q for q in ln if not q.is_empty] + [own.buffer(0.6)]).buffer(1.6, join_style=2).buffer(-1.6, join_style=2).intersection(win); tol = 1.1
    while True:
        ps = [p.simplify(tol) for p in polys(g) if p.area > 5]
        d = "".join("M" + "L".join(f"{x:.0f} {y:.0f}" for x, y in list(r.coords)[:-1]) + "Z" for p in ps for r in [p.exterior, *[i for i in p.interiors if Polygon(i).area > 60]])
        if len(d) < MAXB: break
        tol *= 1.3
    return {"ctx": d, "view": [round(x0), round(y0), round(w), round(h)]}
# ---------- الدول
sau = {f["properties"]["ADM0_A3"]: f for f in feats("ne/ne_10m_admin_0_countries_sau.geojson")}
dfl = {f["properties"]["ADM0_A3"]: f for f in feats("ne/ne_10m_admin_0_countries.geojson")}
def geo(f): return make_valid(shape(f["geometry"]))
jobs = []; frames, res = {}, {"country": [], "region": [], "city_sa": [], "city_world": [], "disputed": [], "diff": []}
def pick(a3):
    ps, b = polys(geo(sau[a3])), CFG["box"].get(a3)
    if b: ps = [p for p in ps if b[0] <= p.representative_point().x <= b[2] and b[1] <= p.representative_point().y <= b[3]]
    return ps
CONT = {"Asia": "آسيا", "Africa": "أفريقيا", "Europe": "أوروبا", "North America": "أمريكا الشمالية", "South America": "أمريكا الجنوبية", "Oceania": "أوقيانوسيا"}
banned = {d["a3"] for d in CFG["disputed"]} | {"ISR", "SOL"}
for lv, row in CFG["countries"].items():
    for it in row.split("|"):
        a3, ar = it.split(" ", 1)
        if a3 in banned: raise SystemExit("منطقة متنازع عليها داخل الأسئلة: " + a3)
        ps = pick(a3); fr, sh = make(ps, CFG["keepPoints"].get(a3, [])); frames[a3] = fr; a = km2(unary_union(ps))
        if a < 1000 and a3 != "BHR": raise SystemExit(f"{ar} أصغر من ١٠٠٠ كم²")
        if a < CFG["minArea"].get(a3, 0): raise SystemExit(f"{ar} مو كاملة: {a:.0f} كم²")
        jobs.append((fr, fr.g)); res["country"].append(dict(sh, id=rid("c:" + a3), type="country", a3=a3, nameAr=ar, neAr=sau[a3]["properties"]["NAME_AR"], aliases=CFG["aliases"].get(a3, []), difficulty=int(lv), cont=CONT[sau[a3]["properties"]["CONTINENT"]],
            area=round(a), note=CFG["boxWhy"].get(a3, ""), src="ne", verified=CFG["approved"]["country"]))
# ---------- المناطق
reg = {f["properties"]["adm1_pcode"]: geo(f) for f in feats("cod/sau_admin1.geojson")}
if set(reg) != set(CFG["regions"]): raise SystemExit("المناطق مو ١٣")
for code, (ar, lv) in CFG["regions"].items():
    keep = {"تبوك": "SA-Tabuk", "جازان": "SA-Jazan"}.get(ar); fr, sh = make(polys(reg[code]), CFG["keepPoints"].get(keep, []))
    jobs.append((fr, fr.g)); res["region"].append(dict(sh, id=rid("r:" + code), type="region", code=code, nameAr=ar, aliases=["منطقة " + ar], difficulty=lv, area=round(km2(reg[code])), src="cod", verified=CFG["approved"]["region"]))
# ونضيف المتنازع عليه لأن بعضه (مثل أبيي) ما ينتسب لأحد بالنسخة السعودية فيطلع كأنه ماء
WORLD = [segmentize(p, 0.3) for f in [*sau.values(), *feats("ne/ne_10m_admin_0_disputed_areas.geojson")] if f["properties"]["ADM0_A3"] != "ATA" for p in polys(geo(f)) if p.area > 0.0002]
with multiprocessing.get_context("fork").Pool(3) as pool:
    for r, a in zip(res["country"] + res["region"], pool.map(around, jobs, chunksize=4)): r.update(a)
# ---------- المدن
def norm(s):
    for a, b in (("أ", "ا"), ("إ", "ا"), ("آ", "ا"), ("ة", "ه"), ("ى", "ي"), ("ـ", "")): s = s.replace(a, b)
    return s.strip()
def gn(z, n): return [l.split("\t") for l in zipfile.ZipFile(os.path.join(SRC, "gn", z)).read(n).decode("utf-8").splitlines()]
def city(r, ar, a3, lv, kind):
    x, y = float(r[5]), float(r[4]); q = frames[a3].pt(x, y); on = any(p.distance(Point(q)) < 4 for p in polys(frames[a3].g))
    if not on: warn.append(f"{ar}: النقطة برا الشكل")
    return {"id": rid(kind + ":" + r[0]), "type": kind, "nameAr": ar, "a3": a3, "p": [round(q[0], 1), round(q[1], 1)], "lon": x, "lat": y, "pop": int(r[14] or 0), "difficulty": lv,
            "sourceUrl": "https://www.geonames.org/" + r[0], "gnName": r[1], "cap": r[7] == "PPLC", "src": "gn", "verified": CFG["approved"][kind]}
SA = [r for r in gn("SA.zip", "SA.txt") if r[6] == "P"]; W = gn("cities15000.zip", "cities15000.txt")
iso = {a: sau[a]["properties"]["ISO_A2_EH"] for a in frames}
for lv, row in CFG["citiesSA"].items():
    for ar in row.split("|"):
        ar, _, gid = ar.partition("="); w = {norm(ar), norm("ال" + ar)}; hit = [r for r in SA if (r[0] == gid if gid else w & {norm(x) for x in r[3].split(",") + [r[1]]})]
        if not hit: warn.append(f"مدينة سعودية ما انلقت: {ar}"); continue
        hit.sort(key=lambda r: -int(r[14] or 0)); c = city(hit[0], ar, "SAU", int(lv), "city_sa")
        c["region"] = next((CFG["regions"][k][0] for k, g in reg.items() if g.distance(Point(c["lon"], c["lat"])) < 0.01), "؟"); c["same"] = len(hit); res["city_sa"].append(c)
for lv, row in CFG["citiesWorld"].items():
    for it in row.split("|"):
        m = it.split(" "); i = next(i for i, t in enumerate(m) if len(t) == 3 and t.isupper()); en, a3, ar = " ".join(m[:i]), m[i], " ".join(m[i + 1:]); ar, _, gid = ar.partition("=")
        hit = sorted([r for r in W if r[8] == iso[a3] and (r[0] == gid if gid else en.lower() in [r[1].lower(), r[2].lower()] + r[3].lower().split(","))], key=lambda r: -int(r[14] or 0))
        if not hit: warn.append(f"مدينة ما انلقت: {en}"); continue
        res["city_world"].append(city(hit[0], ar, a3, int(lv), "city_world"))
# ---------- المتنازع عليه والفروق بين النسختين
for d in CFG["disputed"]:
    r = {"nameAr": d["name"], "why": d["why"]}
    for k, S0 in (("sa", sau), ("def", dfl)):
        if d["a3"] in S0: r[k] = make(polys(geo(S0[d["a3"]])))[1]
    res["disputed"].append(r)
dis = [(f["properties"]["BRK_NAME"] or f["properties"]["NAME"], geo(f)) for f in feats("ne/ne_10m_admin_0_disputed_areas.geojson")]
used = {c["a3"]: c["nameAr"] for c in res["country"]}
for a3 in sorted(set(sau) & set(dfl)):
    A, B = geo(sau[a3]), geo(dfl[a3]); D = A.symmetric_difference(B); a = km2(D)
    if a < 50: continue
    why = sorted({n for n, g in dis if n and km2(g.intersection(D)) > 25})
    res["diff"].append({"a3": a3, "nameAr": used.get(a3) or sau[a3]["properties"]["NAME_AR"], "inGame": a3 in used, "plus": round(km2(A.difference(B))), "minus": round(km2(B.difference(A))), "pct": round(100 * a / km2(B), 2), "areas": why})
res["diff"].sort(key=lambda r: -(r["plus"] + r["minus"]))
res["sources"] = CFG["sources"]; res["warn"] = warn
res["publishable"] = all(CFG["approved"].values())
json.dump(IDS, open(IDF, "w", encoding="utf-8"), ensure_ascii=False, indent=0, sort_keys=True)
json.dump(res, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print({k: len(v) for k, v in res.items() if isinstance(v, list)}, "publishable:", res["publishable"], "\n" + "\n".join(warn))
