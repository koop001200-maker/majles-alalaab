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
  function html(v) { // v من MP_GAME.view
    var alt = "خريطة السؤال " + (v.i + 1); if (v.wait || !ready(v.map)) return '<div class="mp-map none"><p>' + (v.wait ? "نجهّز الخريطة…" : "الخريطة ما تحمّلت عندك، نحاول من جديد…") + "</p></div>";
    return '<div class="mp-map' + ((v.q || {}).rot % 180 ? " tall" : "") + '">' + (v.mc ? '<img src="' + ST[v.map].im + '" alt="' + alt + '"><small class="mp-cr">© OpenMapTiles © OpenStreetMap contributors</small>' : svg(v.map, v.q || {}, alt)) + "</div>";
  }
  window.MP_MAP = { load: load, ready: ready, html: html, base: function (b) { BASE = b; } };
})();
