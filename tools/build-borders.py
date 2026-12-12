#!/usr/bin/env python3
"""«وين حنا؟» — يبني js/wh-borders.js (حدود الدول مبسّطة) من Natural Earth 50m (ملكية عامة) عبر حزمة world-atlas.
الاستعمال: python3 tools/build-borders.py <مسار countries-50m.json>
تُستعمل لحساب «بعد التخمين عن الدولة» للمقاطع اللي ما لها إحداثية دقيقة (prec = country). الدول بدون حدود هنا ترجع لمركزها."""
import json, os, re, sys, math
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOL = 0.12  # درجة — تبسيط دوغلاس-بوكر
OVR = {"United States of America": "US", "Dem. Rep. Congo": "CD", "Congo": "CG", "Czechia": "CZ", "Bosnia and Herz.": "BA", "Dominican Rep.": "DO",
       "Central African Rep.": "CF", "Eq. Guinea": "GQ", "Côte d'Ivoire": "CI", "eSwatini": "SZ", "North Macedonia": "MK", "S. Sudan": "SS", "W. Sahara": "EH",
       "Korea": "KR", "South Korea": "KR", "North Korea": "KP", "Dem. Rep. Korea": "KP", "Republic of Korea": "KR", "Myanmar": "MM", "Russia": "RU", "Syria": "SY",
       "Laos": "LA", "Vietnam": "VN", "Iran": "IR", "Turkey": "TR", "Brunei": "BN", "Timor-Leste": "TL", "Palestine": "PS", "Solomon Is.": "SB", "United Arab Emirates": "AE", "United Kingdom": "GB", "Saudi Arabia": "SA", "Papua New Guinea": "PG", "Fiji": "FJ"}
def decode(topo):
    sc, tr = topo["transform"]["scale"], topo["transform"]["translate"]; arcs = []
    for a in topo["arcs"]:
        x = y = 0; out = []
        for dx, dy in a: x += dx; y += dy; out.append((x * sc[0] + tr[0], y * sc[1] + tr[1]))
        arcs.append(out)
    def ring(idx):
        pts = []
        for i in idx:
            seg = arcs[i] if i >= 0 else arcs[~i][::-1]
            pts.extend(seg if not pts else seg[1:])
        return pts
    return ring
def dp(p, t):
    if len(p) < 3: return p
    a, b = p[0], p[-1]; dm, im = 0, 0
    for i in range(1, len(p) - 1):
        x0, y0 = p[i]; dx, dy = b[0] - a[0], b[1] - a[1]; L = dx * dx + dy * dy
        u = 0 if L == 0 else max(0, min(1, ((x0 - a[0]) * dx + (y0 - a[1]) * dy) / L))
        d = math.hypot(x0 - (a[0] + u * dx), y0 - (a[1] + u * dy))
        if d > dm: dm, im = d, i
    if dm > t: return dp(p[:im + 1], t)[:-1] + dp(p[im:], t)
    return [a, b]
def main():
    topo = json.load(open(sys.argv[1], encoding="utf-8")); ring = decode(topo)
    s = open(os.path.join(ROOT, "js/fd-countries.js"), encoding="utf-8").read()
    names = {}
    for m in re.finditer(r'\["([A-Z]{2})", "[^"]+", [-\d.]+, [-\d.]+, \w+, \w+, "([^"]*)"\]', s):
        for n in m.group(2).split("|"): names[re.sub(r"[^a-z]", "", n.lower())] = m.group(1)
    codes = set(re.findall(r'\["([A-Z]{2})", "', s)); res = {}; miss = []
    for g in topo["objects"]["countries"]["geometries"]:
        nm = g["properties"]["name"]; cc = OVR.get(nm) or names.get(re.sub(r"[^a-z]", "", nm.lower()))
        if cc not in codes: miss.append(nm); continue
        polys = g["arcs"] if g["type"] == "MultiPolygon" else [g["arcs"]]
        for poly in polys:
            r = dp(ring(poly[0]), TOL)
            if len(r) < 4: continue
            res.setdefault(cc, []).append([[round(x * 10), round(y * 10)] for x, y in r])  # عُشر درجة
    print("بدون تطابق:", miss); print("دول بحدود:", len(res), "من", len(codes), "· ناقص:", sorted(codes - set(res)))
    flat = {c: [[v for pt in r for v in pt] for r in rs] for c, rs in res.items()}
    out = "/* مولَّد بـtools/build-borders.py من Natural Earth (ملكية عامة) — حدود الدول مبسّطة، الإحداثيات بعُشر الدرجة [lon,lat,...] — لا تعدّله يدوياً. */\nwindow.WH_BORDERS = " + json.dumps(flat, separators=(",", ":")) + ";\n"
    open(os.path.join(ROOT, "js/wh-borders.js"), "w").write(out); print(len(out) // 1024, "KB")
main()
