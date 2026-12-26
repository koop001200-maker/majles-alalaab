#!/usr/bin/env python3
"""«وين هذي؟» — من ناتج build-geo إلى ملفات اللعبة:
  js/jw-mp-data.js   الأسماء والتلميحات والمعلومات والتشابه — ينطلب بجهاز المضيف بس
  mp/<رقم عشوائي>.js  الشكل لحاله: مسار SVG بإحداثيات الشاشة، بدون اسم ولا رمز ولا إحداثيات
الاستعمال: python -I tools/build-mp.py <مجلد التنزيلات> <ناتج build-geo.json> <ناتج build-relief.json> <ناتج build-caps.json>   (يحتاج shapely)
التلميحات والمعلومات تنبني من المصادر، ولا وحدة مكتوبة باليد إلا اللي بـconfig.json بمصدرها."""
import json, math, os, re, sys, unicodedata
from shapely import make_valid, unary_union, STRtree
from shapely.geometry import Point, Polygon, shape
from shapely.affinity import affine_transform
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = sys.argv[1]
R = json.load(open(sys.argv[2], encoding="utf-8")); RL = json.load(open(sys.argv[3], encoding="utf-8")); CP = json.load(open(sys.argv[4], encoding="utf-8")); CFG = json.load(open(os.path.join(ROOT, "data/geo/config.json"), encoding="utf-8")); WD = json.load(open(os.path.join(SRC, "wd/mp.json"), encoding="utf-8"))
def J(p): return json.load(open(os.path.join(SRC, p), encoding="utf-8"))["features"]
NE = {f["properties"]["ADM0_A3"]: f for f in J("ne/ne_10m_admin_0_countries_sau.geojson")}; NEED = {c["a3"] for c in R["country"]} | {"SAU", "YEM", "OMN", "ARE", "QAT", "KWT", "IRQ", "JOR", "PSX"}; G = {k: shape(NE[k]["geometry"]).simplify(0.01) for k in NEED}
def km(a, b):
    r = math.radians; x = math.sin(r(a[1] - b[1]) / 2) ** 2 + math.cos(r(a[1])) * math.cos(r(b[1])) * math.sin(r(a[0] - b[0]) / 2) ** 2; return 12742 * math.asin(math.sqrt(x))
def clean(s): s = "".join(c for c in s if unicodedata.category(c) != "Mn" or c in "ّ"); return s
def cname(s): return CFG["capName"].get(s, clean(s))
def poly(c):
    ps = [Polygon([tuple(map(float, q.split())) for q in m.rstrip("Z").split("L")]) for m in c["d"].split("M")[1:]]; ps = [p for p in ps if p.area > 25] or ps; g = None  # الجزر الصغيرة ما تأثر بالتطابق
    for p in ps: g = p.buffer(0) if g is None else g.symmetric_difference(p.buffer(0))
    k = 1000 / max(c["w"], c["h"]); return affine_transform(g.simplify(4).buffer(0), [k, 0, 0, k, (1000 - c["w"] * k) / 2, (1000 - c["h"] * k) / 2])
def similar(L):  # التشابه: الجيرة والقارة ونسبة الطول للعرض وتطابق الشكلين بعد توحيد الحجم (٠–١٠٠)
    P = [poly(c) for c in L]; M = {}
    for i, a in enumerate(L):
        for j in range(i):
            b = L[j]; iou = P[i].intersection(P[j]).area / P[i].union(P[j]).area; ra, rb = a["w"] / a["h"], b["w"] / b["h"]
            v = round(100 * (0.4 * (b["key"] in a["nb"]) + 0.2 * (a.get("cont") == b.get("cont")) + 0.15 * min(ra, rb) / max(ra, rb) + 0.25 * iou)); M[i, j] = M[j, i] = v
    return [[M.get((i, j), 0) for j in range(len(L))] for i in range(len(L))]
SUB = {"Northern Africa": "شمال أفريقيا", "Western Africa": "غرب أفريقيا", "Eastern Africa": "شرق أفريقيا", "Middle Africa": "وسط أفريقيا", "Southern Africa": "الجزء الجنوبي من أفريقيا", "Western Asia": "غرب آسيا", "Southern Asia": "جنوب آسيا", "South-Eastern Asia": "جنوب شرق آسيا", "Eastern Asia": "شرق آسيا", "Central Asia": "وسط آسيا",
       "Northern Europe": "شمال أوروبا", "Western Europe": "غرب أوروبا", "Southern Europe": "جنوب أوروبا", "Eastern Europe": "شرق أوروبا"}
def band(n, lo, hi):  # قريب من الحد؟ فاضي = ما نستعمله تلميح
    return None if any(abs(n / x - 1) < 0.15 for x in (lo, hi)) else "b" if n > hi else "m" if n > lo else "s"
def million(n):
    if n < 1.5e6: return "نحو مليون" if n > 8.5e5 else f"نحو {round(n / 1e4) * 10} ألف"
    m = n / 1e6; m = round(m) if m >= 10.5 else round(m * 2) / 2
    if m == 2: return "نحو مليونين"
    t = str(int(m)) if m == int(m) else str(m); return f"نحو {t} " + ("ملايين" if m == int(m) and 3 <= m <= 10 else "مليون")
caps = {}
for r in WD["cap"]: caps.setdefault(r["c"], []).append(r["l"])
NEURL, out, files = CFG["sources"]["ne"]["url"], [], {}
C = R["country"]; idx = {c["a3"]: c for c in C}; tr = [k for k in idx]
LT = [G[k].simplify(0.02) for k in tr]; TREE = STRtree(LT)  # مبسّطة: تكفي للجيرة وأسرع بكثير
for c in C:  # جيران: يابس مشترك أو بحر ضيق (أقل من نص درجة)
    c["key"] = c["a3"]; c["nb"] = sorted(tr[j] for j in TREE.query(LT[tr.index(c["a3"])], predicate="dwithin", distance=0.5) if tr[j] != c["a3"])
SC = similar(C)
for i, c in enumerate(C):
    p = NE[c["a3"]]["properties"]; q = WD["ids"][c["a3"]]; k = sorted(set(caps.get(q, []))); pop = p["POP_EST"]; wd = "https://www.wikidata.org/wiki/" + str(q)
    f = CFG["facts"].get(c["a3"]) or (["عاصمتها " + cname(k[0]), wd] if len(k) == 1 else [f"سكانها {million(pop)}", NEURL])
    if f[0] == "عاصمتها " + c["nameAr"]: f = [f"عاصمتها اسمها مثل اسمها: {c['nameAr']}", wd]
    a = {"cont": c["cont"], "pop": band(pop, 1e7, 5e7), "arab": int(q in WD["arab"] or c["a3"] in CFG["arab"])}
    if p["SUBREGION"] in SUB: a["sub"] = SUB[p["SUBREGION"]]
    out.append({"id": c["id"], "t": "country", "n": c["nameAr"], "al": c["aliases"], "l": c["difficulty"], "a": a, "f": f[0], "s": f[1], "nb": [idx[x]["id"] for x in c["nb"]]}); files[c["id"]] = c
# ---------- المناطق
RG = R["region"]; reg = {f["properties"]["adm1_pcode"]: make_valid(shape(f["geometry"]).simplify(0.002)) for f in J("cod/sau_admin1.geojson")}; KS = unary_union(list(reg.values())); red, gulf = Polygon([(32, 30), (44, 12), (40, 12), (30, 28)]), None
def side(x, y):  # جهة المملكة من مركزها، بمقياس نصف العرض ونصف الارتفاع
    x0, y0, x1, y1 = KS.bounds; u, v = (x - KS.centroid.x) / ((x1 - x0) / 2), (y - KS.centroid.y) / ((y1 - y0) / 2)
    d, lo, hi = math.hypot(u, v), min(abs(u), abs(v)), max(abs(u), abs(v))
    if 0.25 < d < 0.4 or (d >= 0.4 and lo / hi > 0.6): return None  # بين جهتين: ما نقول شي يختلفون عليه
    return "وسط" if d <= 0.25 else ("شمال" if v > 0 else "جنوب") if abs(v) >= abs(u) else ("شرق" if u > 0 else "غرب")
sea = unary_union([G[k].simplify(0.01).buffer(0) for k in ("SAU", "YEM", "OMN", "ARE", "QAT", "KWT", "IRQ", "JOR", "PSX")]).buffer(0.03)
def coast(g):
    b = g.buffer(0.3 if g.geom_type == "Point" else 0.12).difference(sea); return int(b.area > 0.02)
seat = {re.sub("^منطقة ", "", r["rl"]): r for r in WD["reg"]}
for c in RG: c["key"] = c["code"]; c["nb"] = [k for k in reg if k != c["code"] and reg[k].distance(reg[c["code"]]) < 0.02]
SR = similar(RG); rid = {c["code"]: c["id"] for c in RG}; rname = {c["code"]: c["nameAr"] for c in RG}
for c in RG:
    g = reg[c["code"]]; r = seat.get(c["nameAr"])
    if not r: raise SystemExit("ما لقينا مقر " + c["nameAr"])
    a = {"side": side(g.centroid.x, g.centroid.y), "sea": coast(g)}; c["a"] = a
    out.append({"id": c["id"], "t": "region", "n": c["nameAr"], "al": c["aliases"], "l": c["difficulty"], "a": a, "f": f"مقر إمارتها {cname(r['l'])}", "s": "https://www.wikidata.org/wiki/" + r["r"], "nb": [rid[x] for x in c["nb"]]}); files[c["id"]] = c
# ---------- المدن: base = الخريطة اللي تنعرض، p = مكان النقطة على الشاشة، ll للمضيف بس (حساب المسافات)
DR = "https://data.humdata.org/dataset/cod-ab-sau"
for c in R["city_sa"]:
    a = {"reg": c["region"], "side": side(c["lon"], c["lat"]), "sea": coast(Point(c["lon"], c["lat"])), "seat": int(c["nameAr"] == cname(seat[c["region"]]["l"]))}
    n = c["region"]; z = n if n.startswith("المنطقة") else "منطقة " + n; f = ("مقر إمارة " if a["seat"] else "في ") + z
    out.append({"id": c["id"], "t": "city_sa", "n": c["nameAr"], "al": [], "l": c["difficulty"], "a": a, "f": f, "s": DR, "s2": c["sourceUrl"], "b": idx["SAU"]["id"], "p": c["p"], "ll": [round(c["lon"], 3), round(c["lat"], 3)], "nb": []})
for c in R["city_world"]:
    k = idx[c["a3"]]; a = {"cont": k["cont"], "cap": int(c["cap"]), "arab": int(WD["ids"][c["a3"]] in WD["arab"]), "pop": band(c["pop"], 1e6, 5e6)}
    f = f"عاصمة {k['nameAr']}" if c["cap"] else f"مدينة في {k['nameAr']}"
    out.append({"id": c["id"], "t": "city_world", "n": c["nameAr"], "al": [], "l": c["difficulty"], "a": a, "c": k["id"], "f": f, "s": c["sourceUrl"], "b": k["id"], "p": c["p"], "ll": [round(c["lon"], 3), round(c["lat"], 3)], "nb": []})
# ---------- المستوى السهل: عاصمة أي دولة؟ + مقر إمارة المنطقة
for x in out:
    if x["id"] in CP["caps"]: k = CP["caps"][x["id"]]; x["cap"] = {"n": k["n"], "m": k["id"]}
    if x["id"] in CP["seats"]:
        L = CP["seats"][x["id"]]; n = x["f"].replace("مقر إمارتها ", "")
        if len(L) < 4 or n not in [c["n"] for c in L]: raise SystemExit("مدن ناقصة بمنطقة " + x["n"])
        x["seat"] = {"n": n, "v": files[x["id"]]["view"], "cs": [{"n": c["n"], "p": c["p"]} for c in L]}
ok = CFG["approved"]
for x in out: x["v"] = int(bool(ok[x["t"]] and ok["facts"] and x["f"] and x["s"].startswith("http")))
D = {"ready": int(all(x["v"] for x in out)), "items": out, "sim": {"country": {"ids": [c["id"] for c in C], "m": SC}, "region": {"ids": [c["id"] for c in RG], "m": SR}}, "src": CFG["sources"]}
open(os.path.join(ROOT, "js/jw-mp-data.js"), "w", encoding="utf-8").write("/* مولّد من tools/build-mp.py — لا تعدّله باليد. جهاز المضيف بس. */\n(function(r){var D=" + json.dumps(D, ensure_ascii=False, separators=(",", ":")) + ";r.MP_DATA=D;if(typeof module===\"object\"&&module.exports)module.exports=D})(typeof window!==\"undefined\"?window:globalThis);\n")
CAPS = {k["id"] for k in CP["caps"].values()}; os.makedirs(os.path.join(ROOT, "mp"), exist_ok=True)
for f in os.listdir(os.path.join(ROOT, "mp")):
    if re.sub("^(.{8})w$", r"\1", f.split(".")[0]) not in files and f.split(".")[0] not in files and f.split(".")[0] not in CAPS: os.remove(os.path.join(ROOT, "mp", f))
for i, c in files.items(): open(os.path.join(ROOT, "mp", i + ".js"), "w", encoding="utf-8").write('JW_MP_SHAPE("%s",%s)\n' % (i, json.dumps({"d": c["d"], "c": c["ctx"], "v": c["view"], **RL[i]}, separators=(",", ":"))))
miss = [k["n"] for k in CP["caps"].values() if not os.path.exists(os.path.join(ROOT, "mp", k["id"] + ".webp"))] + [c["nameAr"] for i, c in files.items() if not os.path.exists(os.path.join(ROOT, "mp", i + ".webp"))]
if miss: raise SystemExit("بدون تضاريس: " + "، ".join(miss))
print(len(out), "عنصر ·", len(files), "شكل · جاهز للنشر:", D["ready"])
