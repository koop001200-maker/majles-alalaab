#!/usr/bin/env python3
"""سفرة حول العالم — يبني js/fd-dishes.js من data/food-source.txt (النصوص) + data/food-meta.json (الصورة والترخيص).
أي طبق ما له صورة مرخّصة محمّلة بـ img/fd يُستبعد (ما نحط طبق بدون صورة). الاستخدام: python3 tools/build-food.py"""
import json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
meta = json.load(open(os.path.join(ROOT, "data", "food-meta.json"), encoding="utf-8"))
cc = open(os.path.join(ROOT, "js", "fd-countries.js"), encoding="utf-8").read()
codes = set(re.findall(r'\["([A-Z]{2})", "', cc))
out, skipped, seen = [], [], set()
for ln in open(os.path.join(ROOT, "data", "food-source.txt"), encoding="utf-8"):
    ln = ln.rstrip("\n")
    if not ln.strip() or ln.startswith("#"): continue
    f = ln.split("|")
    if len(f) < 11: print("سطر ناقص:", f[0]); sys.exit(1)
    i, ar, orig, c, also, d, r, ing, desc, hist, fact = f[:11]; alts = [a for a in f[11:] if a]
    if i in seen: print("id مكرر:", i); sys.exit(1)
    seen.add(i)
    if c not in codes or any(a and a not in codes for a in also.split(",")): print("رمز دولة غلط:", i, c, also); sys.exit(1)
    m = meta.get(i, {})
    if not os.path.exists(os.path.join(ROOT, "img", "fd", i + ".jpg")): skipped.append(i); continue
    out.append({"id": i, "ar": ar, "orig": orig if orig != ar else "", "c": c, "also": [a for a in also.split(",") if a], "d": int(d), "r": int(r), "ing": ing.split("،"),
                "desc": desc, "hist": hist, "fact": fact, "alts": alts, "img": "img/fd/%s.jpg" % i,
                "src": "https://en.wikipedia.org/wiki/" + m["wiki"].replace(" ", "_"), "lic": m.get("lic", ""), "by": m.get("by", ""), "page": m.get("page", "")})
js = "/* «سفرة حول العالم» — الأطباق (مولّدة من data/food-source.txt بـ tools/build-food.py — لا تعدّلها يدوياً).\n   كل طبق: الدولة المرجعية c + دول مقبولة also، صورة محلية img، مصدر المعلومة src (ويكيبيديا)، وترخيص الصورة lic + صاحبها by + صفحتها page.\n   r = تقييم مرجعي تحريري من ١٠٠ (مو تصويت جمهور) يُستعمل بـ«تحدي الطبقين». */\nwindow.FD_DISHES = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n"
open(os.path.join(ROOT, "js", "fd-dishes.js"), "w", encoding="utf-8").write(js)
print("أطباق:", len(out), "· مستبعدة بدون صورة:", len(skipped), skipped)
