#!/usr/bin/env python3
"""سفرة حول العالم — يجيب لكل طبق صورة المقالة الرئيسية من ويكيبيديا + ترخيصها من كومنز (بدون حفظ بيانات شخصية).
الاستخدام: python3 tools/fd-fetch.py   → data/food-meta.json (مخزّن مؤقتاً) + img/fd/<id>.jpg"""
import json, os, re, sys, time, urllib.parse, urllib.request
UA = "MajlisFoodGame/1.0 (family quiz game; builds a local image library)"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
META = os.path.join(ROOT, "data", "food-meta.json")
def get(url, tries=20, binary=False):
    d = 4
    for i in range(tries):
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60)
            b = r.read(); time.sleep(4)
            return b if binary else json.loads(b)
        except Exception as e:
            code = getattr(e, "code", 0)
            if code in (429, 503) or code == 0:
                ra = 0
                try: ra = int(e.headers.get("Retry-After", 0))
                except Exception: pass
                time.sleep(max(ra + 3, d)); d = min(d * 2, 90); continue
            raise
    raise RuntimeError("rate limited: " + url)
def api(host, **p):
    p.update(format="json"); return get("https://%s/w/api.php?%s" % (host, urllib.parse.urlencode(p)))
def strip(s): return re.sub(r"<[^>]+>", "", s or "").strip()
def main():
    rows = [l.strip().split("|") for l in open(os.path.join(ROOT, "data", "food-titles.txt"), encoding="utf-8") if l.strip()]
    meta = json.load(open(META, encoding="utf-8")) if os.path.exists(META) else {}
    todo = [(i, t) for i, t in rows if i not in meta]
    for a in range(0, len(todo), 40):
        chunk = todo[a:a + 40]
        q = api("en.wikipedia.org", action="query", titles="|".join(t for _, t in chunk), prop="pageimages", piprop="original|name", redirects=1)["query"]
        norm = {}
        for n in q.get("normalized", []): norm[n["from"]] = n["to"]
        red = {}
        for n in q.get("redirects", []): red[n["from"]] = n["to"]
        pages = {p["title"]: p for p in q["pages"].values()}
        for i, t in chunk:
            tt = norm.get(t, t); tt = red.get(tt, tt); p = pages.get(tt)
            meta[i] = {"wiki": tt, "file": (p or {}).get("pageimage"), "w": ((p or {}).get("original") or {}).get("width"), "h": ((p or {}).get("original") or {}).get("height")}
        print("pageimages", a + len(chunk), "/", len(todo), flush=True)
    files = [(i, m["file"]) for i, m in meta.items() if m.get("file") and "lic" not in m]
    for a in range(0, len(files), 40):
        chunk = files[a:a + 40]
        q = api("commons.wikimedia.org", action="query", titles="|".join("File:" + f for _, f in chunk), prop="imageinfo", iiprop="url|extmetadata", iiurlwidth=900)["query"]
        norm = {n["from"]: n["to"] for n in q.get("normalized", [])}
        by = {p["title"]: p for p in q["pages"].values()}
        for i, f in chunk:
            p = by.get(norm.get("File:" + f, "File:" + f)); ii = ((p or {}).get("imageinfo") or [{}])[0]; em = ii.get("extmetadata", {})
            m = meta[i]
            m.update(lic=strip(em.get("LicenseShortName", {}).get("value")), licurl=strip(em.get("LicenseUrl", {}).get("value")), by=strip(em.get("Artist", {}).get("value"))[:80],
                     page=ii.get("descriptionurl"), thumb=ii.get("thumburl"), desc=strip(em.get("ImageDescription", {}).get("value"))[:160])
        print("license", a + len(chunk), "/", len(files), flush=True)
    json.dump(meta, open(META, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    ok = lambda l: re.match(r"(CC BY(-SA)? [\d.]+|CC0.*|Public domain.*|PD.*)", l or "", re.I)
    for i, m in meta.items():
        out = os.path.join(ROOT, "img", "fd", i + ".jpg")
        if os.path.exists(out) or not m.get("thumb") or not ok(m.get("lic")): continue
        open(out, "wb").write(get(m["thumb"], binary=True)); print("img", i, m["lic"], flush=True)
main()
