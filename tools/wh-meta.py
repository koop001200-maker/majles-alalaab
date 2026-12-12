#!/usr/bin/env python3
# يجلب بيانات ملفات Commons بالاسم (إحداثيات + ترخيص + المصدر + نسخ مصغّرة) → data/wh-candidates.json
import json, sys, time, re, urllib.request, urllib.parse, os
sys.path.insert(0, os.path.dirname(__file__))
UA = "MajlisGeoGame/1.0 (family quiz game; builds a local licensed clip library)"
def call(p):
    p = dict(p, format="json", formatversion="2"); u = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(p)
    for i in range(6):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA}), timeout=40))
        except urllib.error.HTTPError as e: time.sleep(min(int(e.headers.get("Retry-After") or 20), 70))
        except Exception: time.sleep(6)
    return {}
out = json.load(open("data/wh-candidates.json")) if os.path.exists("data/wh-candidates.json") else {}
titles = [l.strip() for l in open(sys.argv[1], encoding="utf-8") if l.strip()]
for i in range(0, len(titles), 10):
    d = call({"action": "query", "titles": "|".join(titles[i:i+10]), "prop": "coordinates|videoinfo|info", "viprop": "url|size|mime|extmetadata|derivatives", "inprop": "url", "coprop": "type|dim|name"})
    for pg in d.get("query", {}).get("pages", []):
        vi = (pg.get("videoinfo") or [None])[0]; co = (pg.get("coordinates") or [None])[0]
        if not vi: print("لا فيديو", pg.get("title")); continue
        md = vi.get("extmetadata", {}); g = lambda k: re.sub("<[^>]+>", "", (md.get(k) or {}).get("value", "")).strip()
        out[pg["title"]] = {"title": pg["title"], "lat": co and co["lat"], "lon": co and co["lon"], "lic": g("LicenseShortName"), "author": g("Artist"), "desc": g("ImageDescription")[:400],
            "dur": vi.get("duration"), "w": vi.get("width"), "h": vi.get("height"), "url": vi.get("url"), "page": pg.get("fullurl"),
            "der": [(x["src"], x.get("width"), x.get("height"), x.get("type")) for x in vi.get("derivatives", [])]}
        print("ok", pg["title"][:60], co and (co["lat"], co["lon"]), g("LicenseShortName"))
    time.sleep(3)
json.dump(out, open("data/wh-candidates.json", "w"), ensure_ascii=False, indent=1)
