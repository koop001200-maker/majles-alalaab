#!/usr/bin/env python3
"""«وين هذي؟» — يجيب العواصم ومقرات الإمارات والعضوية من ويكي بيانات (CC0). الاستعمال: python3 -I tools/fetch-mp.py <مجلد التنزيلات>"""
import json, os, sys, urllib.parse, urllib.request
SRC = sys.argv[1]
def q(s):
    r = urllib.request.Request("https://query.wikidata.org/sparql", data=urllib.parse.urlencode({"query": s, "format": "json"}).encode(), headers={"User-Agent": "map-quiz-build/1.0", "Accept": "application/sparql-results+json"})
    return [{k: v["value"].split("/")[-1] if v["type"] == "uri" else v["value"] for k, v in b.items()} for b in json.load(urllib.request.urlopen(r, timeout=55))["results"]["bindings"]]
ne = {f["properties"]["ADM0_A3"]: f["properties"]["WIKIDATAID"] for f in json.load(open(os.path.join(SRC, "ne/ne_10m_admin_0_countries_sau.geojson"), encoding="utf-8"))["features"]}
out = {"ids": ne}; V = " ".join("wd:" + x for x in ne.values() if x and x.startswith("Q"))
out["cap"] = q('SELECT ?c ?k ?l WHERE { VALUES ?c { %s } ?c wdt:P36 ?k. ?k rdfs:label ?l FILTER(lang(?l)="ar") }' % V)
out["arab"] = [r["c"] for r in q('SELECT DISTINCT ?c WHERE { VALUES ?c { %s } ?c wdt:P463 wd:Q7172 }' % V)]
out["reg"] = q('SELECT ?i ?r ?rl ?k ?l WHERE { ?r wdt:P300 ?i. FILTER(STRSTARTS(?i,"SA-")) ?r wdt:P36 ?k. ?k rdfs:label ?l FILTER(lang(?l)="ar") ?r rdfs:label ?rl FILTER(lang(?rl)="ar") }')
json.dump(out, open(os.path.join(SRC, "wd/mp.json"), "w", encoding="utf-8"), ensure_ascii=False)
print(len(out["cap"]), len(out["arab"])); [print(r) for r in out["reg"]]
