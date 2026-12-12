#!/usr/bin/env python3
"""ينزّل الصور المرخّصة (CC BY / CC BY-SA / CC0 / ملكية عامة) من data/food-meta.json إلى img/fd ويصغّرها (عرض ٧٢٠، جودة ٨٠)."""
import json, os, re, subprocess, sys, time, io
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
meta = json.load(open(os.path.join(ROOT, "data", "food-meta.json"), encoding="utf-8"))
ok = lambda l: re.match(r"(CC BY(-SA)? [\d.]+|CC0.*|Public domain.*|PD.*)", l or "", re.I)
UA = "MajlisFoodGame/1.0 (family quiz game; local image library)"
n = 0
for i, m in meta.items():
    out = os.path.join(ROOT, "img", "fd", i + ".jpg")
    if os.path.exists(out) or not m.get("thumb") or not ok(m.get("lic")): continue
    url = m["thumb"].split("?")[0]
    for t in range(6):
        r = subprocess.run(["curl", "-s", "-m", "40", "-A", UA, "-w", "%{http_code}", "-o", "/tmp/fd-dl.bin", url], capture_output=True, text=True)
        code = r.stdout.strip()
        if code == "200" and os.path.getsize("/tmp/fd-dl.bin") > 3000:
            try:
                im = Image.open("/tmp/fd-dl.bin").convert("RGB"); w, h = im.size
                if w > 720: im = im.resize((720, round(h * 720 / w)), Image.LANCZOS)
                im.save(out, "JPEG", quality=80, optimize=True); n += 1; print("ok", i, im.size, flush=True)
            except Exception as e: print("bad", i, e, flush=True)
            break
        print("retry", i, code, flush=True); time.sleep(8 * (t + 1))
    time.sleep(1.5)
print("done", n)
