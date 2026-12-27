#!/usr/bin/env python3
"""«سين جيم»: يقرأ data/seenjeem-source.txt ويتحقق منه ثم يكتب js/seenjeem-data.js.
الفئة: «## id|الاسم|الرمز» — والسؤال: «المعرّف|الفئة|القيمة|السؤال|الجواب» (200/400/600)، وكل فئة 8 أسئلة على الأقل من كل قيمة."""
import json, re, sys, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
norm = lambda s: re.sub(r"[^\w]", "", re.sub(r"[\u064b-\u0652\u0640]", "", s))
cats, qs, seen, used, gone, per = [], [], {}, set(), set(), {}
for n, line in enumerate(open(os.path.join(root, "data/seenjeem-source.txt"), encoding="utf-8"), 1):
    line = line.strip()
    if line.startswith("## "): cats.append(dict(zip(("id", "name", "icon"), line[3:].split("|")))); continue
    if line.startswith("# معرّفات"): gone = set(line.split(":", 1)[1].split()); continue
    if not line or line.startswith("#"): continue
    p = [x.strip() for x in line.split("|")]
    if len(p) != 5 or not all(p): sys.exit("سطر %d: لازم 5 حقول غير فارغة" % n)
    i, c, v, q, a = p
    if c not in {x["id"] for x in cats}: sys.exit("سطر %d: فئة مجهولة %s" % (n, c))
    if v not in ("200", "400", "600"): sys.exit("سطر %d: قيمة غير صحيحة" % n)
    if not re.match(r"%s-\d00-\d+$" % c, i): sys.exit("سطر %d: المعرّف ما يطابق الفئة" % n)  # رقم المعرّف = المستوى وقت الإضافة؛ المستوى الفعلي هو الحقل الثالث (1.92)
    if i in used: sys.exit("سطر %d: معرّف مكرر %s" % (n, i))
    if i in gone: sys.exit("سطر %d: معرّف انشال من قبل، خذ رقم جديد %s" % (n, i))
    if norm(q) in seen: sys.exit("سطر %d: سؤال مكرر مع سطر %d" % (n, seen[norm(q)]))
    used.add(i); seen[norm(q)] = n; per[(c, v)] = per.get((c, v), 0) + 1
    qs.append({"id": i, "c": c, "p": int(v), "q": q, "a": a})
bad = [(c["id"], v) for c in cats for v in ("200", "400", "600") if per.get((c["id"], v), 0) < 8]
if bad: sys.exit("ينقص أسئلة: %s" % bad)
open(os.path.join(root, "js/seenjeem-data.js"), "w", encoding="utf-8").write("window.SJ_DATA=" + json.dumps({"cats": cats, "questions": qs}, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("ok:", len(qs), "سؤال،", len(cats), "فئة")
