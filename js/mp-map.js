/* «وين هذي؟» — تحميل الخريطة ورسمها. الملفات mp/<رقم عشوائي>.js (الشكل) و.webp (التضاريس، أو صورة شوارع العاصمة): الاسم ما يدل على الجواب.
 * لو ما تحمّلت تنعاد ٣ مرات، وبعدها كل ٤ ثواني لين توصل. */
(function () {
  "use strict";
  var M = window.JW_MP, SH = {}, ST = {}, WT = {}, TRY = [0, 500, 1500], BASE = "mp/";
  window.JW_MP_SHAPE = function (id, o) { SH[id] = o; };
  function one(id, ext, n) { return new Promise(function (ok, no) {
    var u = BASE + id + ext + (n ? "?r=" + n : ""), to = setTimeout(function () { bad(); }, 7000), e, bad = function () { clearTimeout(to); no(); }, good = function () { clearTimeout(to); ok(); };
    if (ext === ".js") { if (SH[id]) { good(); return; } e = document.createElement("script"); e.src = u; e.onload = function () { e.remove(); if (SH[id]) good(); else bad(); }; e.onerror = function () { e.remove(); bad(); }; document.head.appendChild(e); }
    else { e = new Image(); e.onload = good; e.onerror = bad; e.src = u; ST[id].im = u; }
  }); }
  /* cb(id, ok) كل ما تغيّرت النتيجة */
  function load(id, cap, cb) {
    if (!/^[a-z0-9]{4,12}$/.test(id || "")) return; var s = ST[id]; if (s) { if (s.ok) cb(id, true); else if (cb) s.cb = cb; return; }
    s = ST[id] = { ok: false, cap: cap, n: 0, cb: cb, im: "" };
    (function go() { var n = s.n++; Promise.all([one(id, ".webp", n)].concat(cap ? [] : [one(id, ".js", n)])).then(function () { s.ok = true; s.cb(id, true); }, function () { if (s.n === TRY.length) s.cb(id, false); setTimeout(go, s.n < TRY.length ? TRY[s.n] : 4000); }); })();
  }
  function ready(id) { return !!(ST[id] && ST[id].ok); }
  function svg(id, q, alt) {
    var s = SH[id], v = s.v, r = q.rot || 0, cx = v[0] + v[2] / 2, cy = v[1] + v[3] / 2, vb = r % 180 ? [cx - v[3] / 2, cy - v[2] / 2, v[3], v[2]] : v;
    var h = '<path class="land" d="' + s.c + '"/><path class="me" d="' + s.d + '"/><image href="' + ST[id].im + '" x="' + v[0] + '" y="' + v[1] + '" width="' + v[2] + '" height="' + v[3] + '" preserveAspectRatio="none"/>' +
      (s.l ? '<path class="lk" d="' + s.l + '"/>' : "") + (s.w ? '<path class="rv" d="' + s.w + '"/>' : "") + (s.r ? '<path class="rd0" d="' + s.r + '"/><path class="rd" d="' + s.r + '"/>' : "") + '<path class="ol" d="' + s.d + '"/>';
    if (q.p) h += '<circle class="pulse" cx="' + q.p[0] + '" cy="' + q.p[1] + '" r="30"/><circle cx="' + q.p[0] + '" cy="' + q.p[1] + '" r="26"/>';
    if (q.dots) { var sd = M.sides(q.dots, v).s; h += q.dots.map(function (d, i) { return '<circle cx="' + d.p[0] + '" cy="' + d.p[1] + '" r="16"/><text x="' + (d.p[0] + sd[i] * 26) + '" y="' + (d.p[1] + 16) + '" text-anchor="' + (sd[i] < 0 ? "start" : "end") + '">' + d.n + "</text>"; }).join(""); }
    return '<svg class="mp-svg" viewBox="' + vb.join(" ") + '" role="img" aria-label="' + alt + '">' + (r ? '<g transform="rotate(' + r + " " + cx + " " + cy + ')">' + h + "</g>" : h) + "</svg>";
  }
  /* ---------- الكشف: نفس الإطار يبتعد لين يبان المكان بين جيرانه. الملف <رقم>w.js ينطلب بعد الكشف بس ---------- */
  var DUR = 1300, HOLD = 300, WD = {}, Z = { k: "", at: 0 }, raf = 0;
  function wide(id, cb) { var w = WD[id]; if (w) { if (SH[id + "w"]) return; w.cb = cb; return; } w = WD[id] = { n: 0, cb: cb }; (function go() { one(id + "w", ".js", w.n++).then(function () { if (w.cb) w.cb(); }, function () { if (w.n < 4) setTimeout(go, 700); else delete WD[id]; }); })(); }
  function calm() { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } }
  function part() { if (calm()) return 1; var t = Math.max(0, Math.min(1, (Date.now() - Z.at - HOLD) / DUR)); return t < .5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2; }
  function frame(s, t) { return s.v.map(function (a, i) { return Math.round((a + (s.w[i] - a) * t) * 10) / 10; }).join(" "); }
  function fade(t) { return Math.max(0, Math.min(1, t * 3 - 2)).toFixed(2); }
  function zoomed(v, alt) {
    var id = v.r.m, s = SH[id + "w"], k = v.i + ":" + id, W = s.w[2], f = W * .042, p = (v.q || {}).p, e = function (x) { return String(x).replace(/[&<>"]/g, ""); }, tx = function (x, y, n, z, c) { return '<text class="' + c + '" x="' + x + '" y="' + (y + z * .32) + '" style="font-size:' + z + "px;stroke-width:" + z * .2 + '">' + e(n) + "</text>"; };
    if (Z.k !== k) Z = { k: k, at: Date.now() }; var t = part(), r = W * .013;
    var hw = v.r.n.length * f * .4, lx = p && Math.max(s.w[0] + hw, Math.min(s.w[0] + W - hw, p[0])), ly = p && (p[1] - f * 1.15 < s.w[1] + f ? p[1] + f * 1.2 : p[1] - f * 1.15); // اسم المدينة فوق نقطتها، واسم الجار اللي يطيح عليه ينشال
   
    return '<svg class="mp-svg wide" data-mpz="' + id + '" viewBox="' + frame(s, t) + '" role="img" aria-label="' + alt + '"><path class="land" d="' + s.l + '"/><path class="bd" style="stroke-width:' + W / 450 + '" d="' + s.b + '"/><path class="me" d="' + s.m + '"/>' + (ready(id) && SH[id] ? '<image class="fo" style="opacity:' + (1 - t).toFixed(2) + '" href="' + ST[id].im + '" x="' + s.v[0] + '" y="' + s.v[1] + '" width="' + s.v[2] + '" height="' + s.v[3] + '" preserveAspectRatio="none"/>' : "") + '<path class="ol" style="stroke-width:' + W / 300 + '" d="' + s.m + '"/>' +
      '<g class="fi" style="opacity:' + fade(t) + '">' + s.t.filter(function (x) { return !p || Math.abs(x[1] - ly) > f * 1.15 || Math.abs(x[0] - lx) > (x[2].length * f + v.r.n.length * f * 1.35) * .3; }).map(function (x) { return tx(x[0], x[1], x[2], f, "nb"); }).join("") + (p ? '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + r + '" style="stroke-width:' + r * .35 + '"/>' + tx(lx, ly, v.r.n, f * 1.35, "mn") : tx(s.n[0], s.n[1], v.r.bn, f * 1.4, "mn")) + "</g></svg>";
  }
  function run() { if (raf || !document.querySelector("[data-mpz]")) return; (function go() { raf = 0; var el = document.querySelector("[data-mpz]"), s = el && SH[el.getAttribute("data-mpz") + "w"]; if (!s) return; var t = part(); el.setAttribute("viewBox", frame(s, t)); var a = el.querySelector(".fo"), b = el.querySelector(".fi"); if (a) a.style.opacity = (1 - t).toFixed(2); if (b) b.style.opacity = fade(t); if (t < 1) raf = requestAnimationFrame(go); })(); }
  function html(v) { // v من MP_GAME.view أو mgView بـjw-host.js
    if (v.r && SH[v.r.m + "w"]) return '<div class="mp-map">' + zoomed(v, "خريطة السؤال " + (v.i + 1)) + "</div>";
    var alt = "خريطة السؤال " + (v.i + 1); if (v.wait || !ready(v.map)) return '<div class="mp-map none"><p>' + (v.wait ? "نجهّز الخريطة…" : "الخريطة ما تحمّلت عندك، نحاول من جديد…") + "</p></div>";
    return '<div class="mp-map' + ((v.q || {}).rot % 180 ? " tall" : "") + '">' + (v.mc ? '<span class="mp-im"><img src="' + ST[v.map].im + '" alt="' + alt + '"><small class="mp-cr">© OpenMapTiles © OpenStreetMap</small></span>' : svg(v.map, v.q || {}, alt)) + ((v.q || {}).rot ? '<span class="mp-rot">🌀 الخريطة ملفوفة</span>' : "") + "</div>";
  }
  window.MP_MAP = { load: load, ready: ready, html: html, wide: wide, run: run, base: function (b) { BASE = b; } };
})();
