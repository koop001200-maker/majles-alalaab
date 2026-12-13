#!/usr/bin/env python3
"""«وين حنا؟» — يبني js/wh-clips.js من data/wh-clips.json (السجل اليدوي: كل مقطع بإحداثياته ومصدره وترخيصه).
الاستعمال: python3 tools/build-where.py   ← يتحقق من كل سجل ويرفض أي مقطع ناقص أو اسم ملف يكشف الجواب.
إضافة مقطع جديد = سطر بـdata/wh-clips.json + ملفين (vid/wh/<id>.mp4 و img/wh/<id>.jpg) بدون تعديل أي كود."""
import json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REQ = ["id", "name", "country", "lat", "lon", "type", "cont", "lvl", "dur", "src", "lic", "by", "page", "note"]
LICS = re.compile(r"^(CC BY(-SA)? [0-9.]+|CC0|Public domain)$")
CONT = {"eu", "as", "af", "na", "sa", "oc", "me"}
TYPES = {"street", "highway", "nature", "coast", "village", "city", "landmark", "snow", "desert", "market", "historic"}
def main():
    src = json.load(open(os.path.join(ROOT, "data/wh-clips.json"), encoding="utf-8"))
    out, errs, seen = [], [], set()
    for c in src["clips"]:
        ph = bool(c.get("photo"))  # صورة ثابتة بدل المقطع (img/wh/<id>.jpg بس، بدون vid)
        cp = c.get("prec") == "country"  # مقطع بدولة موثّقة بدون إحداثية: التقييم بالقرب من حدود الدولة (js/wh-borders.js)
        e = [k for k in REQ if c.get(k) in (None, "") and not (cp and k in ("lat", "lon")) and not (ph and k == "dur" and c.get(k) == 0)]
        if e: errs.append((c.get("id"), "ناقص: " + ",".join(e))); continue
        if c["id"] in seen: errs.append((c["id"], "id مكرر")); continue
        seen.add(c["id"])
        if not re.match(r"^wh\d+$", c["id"]): errs.append((c["id"], "id لازم wh+رقم (بدون كشف)")); continue
        if cp:
            if "lat" in c or "lon" in c: errs.append((c["id"], "prec=country بدون lat/lon")); continue
        elif not (-90 <= c["lat"] <= 90 and -180 <= c["lon"] <= 180): errs.append((c["id"], "إحداثيات خارج النطاق")); continue
        if not LICS.match(c["lic"]): errs.append((c["id"], "ترخيص غير مسموح: " + c["lic"])); continue
        if c["cont"] not in CONT or c["type"] not in TYPES or c["lvl"] not in (1, 2, 3, 4): errs.append((c["id"], "قارة/نوع/مستوى غلط")); continue
        for f in (("img/wh/%s.jpg",) if ph else ("vid/wh/%s.mp4", "img/wh/%s.jpg")):
            if not os.path.exists(os.path.join(ROOT, f % c["id"])): errs.append((c["id"], "ملف ناقص " + f % c["id"]))
        if c.get("img2"):  # صورة ثانية من نفس الدولة تظهر بعد منتصف الوقت (1.27)
            if not (ph and cp): errs.append((c["id"], "img2 للصور بدقة دولة بس")); continue
            if not LICS.match(c.get("lic2", "")) or not c.get("by2") or not str(c.get("page2", "")).startswith("https://"): errs.append((c["id"], "ترخيص/مصوّر/رابط الصورة الثانية ناقص")); continue
            if c["img2"] != "img/wh/%sb.jpg" % c["id"] or not os.path.exists(os.path.join(ROOT, c["img2"])): errs.append((c["id"], "ملف الصورة الثانية ناقص")); continue
        out.append(c)
    if errs:
        for i, m in errs: print("✗", i, m)
        sys.exit(1)
    hdr = "/* مولَّد من data/wh-clips.json بـtools/build-where.py — لا تعدّله يدوياً. «وين حنا؟»: %d مقطع (عيّنة مرخّصة). */\n" % len(out)
    js = hdr + "window.WH_CLIPS = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\nwindow.WH_THEMES = " + json.dumps(src.get("themes", {}), ensure_ascii=False) + ";\n"
    open(os.path.join(ROOT, "js/wh-clips.js"), "w", encoding="utf-8").write(js)
    print("✓", len(out), "مقاطع ->", "js/wh-clips.js")
main()
