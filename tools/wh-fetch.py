#!/usr/bin/env python3
# يجمع مرشّحي فيديو من Wikimedia Commons: ترخيص حر + إحداثيات. الناتج: data/wh-candidates2.json
import json, sys, time, urllib.request, urllib.parse, re, os
UA = "MajlisGeoGame/1.0 (family quiz game; builds a local licensed clip library)"
API = "https://commons.wikimedia.org/w/api.php"
OK = re.compile(r"^(CC BY(-SA)? [0-9.]+|CC0|Public domain|CC BY(-SA)? [0-9.]+ .*)$", re.I)
def call(p):
    p = dict(p, format="json", formatversion="2")
    url = API + "?" + urllib.parse.urlencode(p)
    for i in range(8):
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60)
            return json.load(r)
        except urllib.error.HTTPError as e:
            w = int(e.headers.get("Retry-After") or 20 * (i + 1))
            time.sleep(min(w, 90))
        except Exception:
            time.sleep(10)
    return {}
def search(q, limit=50):
    out = []
    d = call({"action": "query", "generator": "search", "gsrsearch": "filetype:video " + q, "gsrnamespace": 6,
              "gsrlimit": limit, "prop": "coordinates|videoinfo|info", "viprop": "url|size|mime|extmetadata|derivatives",
              "colimit": 1, "coprop": "type|dim", "inprop": "url"})
    for pg in d.get("query", {}).get("pages", []):
        co = pg.get("coordinates")
        vi = (pg.get("videoinfo") or [None])[0]
        if not co or not vi: continue
        md = vi.get("extmetadata", {})
        lic = (md.get("LicenseShortName") or {}).get("value", "")
        if not OK.match(lic): continue
        out.append({"title": pg["title"], "lat": co[0]["lat"], "lon": co[0]["lon"], "lic": lic,
                    "author": re.sub("<[^>]+>", "", (md.get("Artist") or {}).get("value", "")).strip(),
                    "desc": re.sub("<[^>]+>", "", (md.get("ImageDescription") or {}).get("value", ""))[:300],
                    "dur": vi.get("duration"), "w": vi.get("width"), "h": vi.get("height"), "url": vi.get("url"),
                    "page": pg.get("fullurl"), "der": [(x["src"], x.get("width"), x.get("height"), x.get("type")) for x in vi.get("derivatives", [])]})
    return out
if __name__ == "__main__":
    qs = [l.strip() for l in open(sys.argv[1], encoding="utf-8") if l.strip() and not l.startswith("#")]
    res = json.load(open("data/wh-candidates2.json")) if os.path.exists("data/wh-candidates2.json") else {}
    for q in qs:
        for c in search(q): res[c["title"]] = c
        print(q, len(res), flush=True); time.sleep(7)
        json.dump(res, open("data/wh-candidates2.json", "w"), ensure_ascii=False, indent=1)
