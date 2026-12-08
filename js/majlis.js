/* «مجلس الألعاب» — shared helpers loaded by every game page (in <head>, before the game's own code).
 *
 * 1) One continuous full screen for the whole site.
 *    The hub opens each game inside a full-window frame named "majlis-play". Inside that frame the
 *    game's own full-screen button asks the hub to go full screen instead, so switching games or going
 *    back to the hub never drops out of full screen. Links back to index.html close the frame.
 *
 * 2) No scrolling, ever.
 *    Any box that would need scrolling is first shrunk to fit (up to 30% smaller). Long lists that still
 *    don't fit are shown page by page with ‹ › buttons (also mouse wheel, PageUp/PageDown).
 */
(function () {
  "use strict";
  var inShell = false;
  try { inShell = window.name === "majlis-play" && window.parent !== window; } catch (e) {}

  /* ---------------- 1) full screen through the hub ---------------- */
  if (inShell) {
    var fsOn = false, fsWaiters = [];
    var send = function (msg) { try { window.parent.postMessage({ majlis: msg }, "*"); } catch (e) {} };
    window.addEventListener("message", function (e) {
      if (e.source !== window.parent || !e.data || e.data.majlisFs === undefined) return;
      var was = fsOn; fsOn = !!e.data.majlisFs;
      fsWaiters.splice(0).forEach(function (f) { f(); });
      if (was !== fsOn) { try { document.dispatchEvent(new Event("fullscreenchange")); } catch (err) {} }
    });
    var ask = function (msg) { return new Promise(function (res) { fsWaiters.push(res); send(msg); setTimeout(res, 800); }); };
    try {
      Object.defineProperty(Document.prototype, "fullscreenElement", { configurable: true, get: function () { return fsOn ? document.documentElement : null; } });
      Object.defineProperty(Document.prototype, "webkitFullscreenElement", { configurable: true, get: function () { return fsOn ? document.documentElement : null; } });
      Element.prototype.requestFullscreen = function () { return ask("fs-on"); };
      Element.prototype.webkitRequestFullscreen = Element.prototype.requestFullscreen;
      Document.prototype.exitFullscreen = function () { return ask("fs-off"); };
    } catch (e) {}
    send("hello");
    /* بطولة المجلس: لما تخلص اللعبة وتظهر النتيجة، نرجع تلقائياً لجدول البطولة بعد ثوانٍ */
    (function () {
      var done = false, SKIP = /^majlis|_used|_bank|_settings|_custom|_img/, snap = {};
      // صورة من التخزين لحظة فتح اللعبة: النتيجة نقراها بس من الحفظ اللي تغيّر خلال هذي اللعبة
      // (كل ألعاب البطولة بنفس الأسماء، فحفظ لعبة سابقة كان ينقرا بدل نتيجة اللعبة الحالية)
      try { for (var si = 0; si < localStorage.length; si++) { var sk = localStorage.key(si); if (!SKIP.test(sk)) snap[sk] = localStorage.getItem(sk); } } catch (e) {}
      function over() {
        var pg = location.pathname.split("/").pop();
        var st = function (k) { try { return JSON.parse(localStorage.getItem(k) || "null") || {}; } catch (e) { return {}; } };
        if (pg === "min-akoon.html") return !!document.querySelector(".winner");
        if (pg === "khammen.html" || pg === "rattebha.html") return !!document.querySelector(".final");
        if (pg === "huruf.html") return !!document.querySelector(".champ");
        if (pg === "seenjeem.html") return !!document.querySelector(".win");
        if (pg === "hurouf.html") { var t = document.querySelector(".win .trophy"); return !!(t && t.textContent.indexOf("🏆") >= 0); }
        if (pg === "bara.html") return st("br_game_v1").phase === "over";
        if (pg === "wsh.html") return st("wsh_host_v1").phase === "final";
        return false;
      }
      function back() {
        if (done) return; done = true;
        var left = 15, box = document.createElement("div");
        box.setAttribute("role", "status");
        box.style.cssText = "position:fixed;z-index:2147483001;left:50%;bottom:18px;transform:translateX(-50%);background:#fbbf24;color:#111827;border:3px solid #111827;border-radius:999px;box-shadow:4px 4px 0 #111827;padding:.4em 1em;font:800 18px/1.3 Changa,sans-serif;display:flex;gap:10px;align-items:center;direction:rtl";
        var txt = document.createElement("span"), go = document.createElement("button"), stay = document.createElement("button");
        go.textContent = "ارجعوا الحين"; stay.textContent = "خلّونا هنا";
        [go, stay].forEach(function (b) { b.type = "button"; b.style.cssText = "font:800 15px Changa,sans-serif;border:2px solid #111827;border-radius:999px;padding:.2em .8em;background:#fff;cursor:pointer"; });
        box.appendChild(txt); box.appendChild(go); box.appendChild(stay); document.body.appendChild(box);
        var tick = function () { txt.textContent = "🏆 بطولة المجلس: نرجع لجدول الترتيب بعد " + left + " ث"; };
        tick();
        var iv = setInterval(function () { left--; if (left <= 0) { clearInterval(iv); send("home"); } else tick(); }, 1000);
        go.onclick = function () { clearInterval(iv); send("home"); };
        var halt = function (ev) { if (box.contains(ev.target)) return; clearInterval(iv); txt.textContent = "🏆 بطولة المجلس: اضغطوا «ارجعوا الحين» لما تخلصون"; document.removeEventListener("pointerdown", halt, true); document.removeEventListener("keydown", halt, true); };
        document.addEventListener("pointerdown", halt, true); document.addEventListener("keydown", halt, true);
        stay.onclick = function () { clearInterval(iv); box.remove(); };
      }
      /* نقترح الفايز على المجلس من نتيجة اللعبة المحفوظة: أي قائمة فيها أسماء فرق الجولة ونقاطها */
      function winners() {
        var ft = MAJLIS_FAM_TEAMS(), best = null;
        function walk(o, d) {
          if (!o || typeof o !== "object" || d > 5 || best) return;
          if (Array.isArray(o)) {
            var hits = o.filter(function (x) { return x && typeof x.name === "string" && typeof x.score === "number" && ft.indexOf(x.name.trim()) >= 0; });
            if (hits.length >= 2) { best = hits; return; }
          }
          Object.keys(o).forEach(function (k) { walk(o[k], d + 1); });
        }
        for (var i = 0; i < localStorage.length && !best; i++) { var k = localStorage.key(i), v; if (SKIP.test(k)) continue; v = localStorage.getItem(k); if (snap[k] === v) continue; try { walk(JSON.parse(v), 0); } catch (e) {} }
        if (!best) return null;
        return best.map(function (x) { return { n: x.name.trim(), s: x.score }; }); // الترتيب الكامل (المجلس يرتّب المراكز منه)
      }
      // نهاية لعبة سابقة محفوظة (بطولة جديدة بنفس الألعاب) ما تنحسب: لازم شي يتغيّر في الحفظ خلال هذي الجلسة
      var moved = false;
      function touched() { if (moved) return true; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (!SKIP.test(k) && localStorage.getItem(k) !== snap[k]) return (moved = true); } } catch (e) {} return false; }
      setInterval(function () { if (!done && window.MAJLIS_FAM_TEAMS && MAJLIS_FAM_TEAMS() && touched() && over()) { var w = null; try { w = winners(); } catch (e) {} if (w) send({ famscores: w }); back(); } }, 1000);
    })();
    // links to the hub close the frame instead of loading the hub inside it
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href="index.html"], a[href="./index.html"]');
      if (!a) return;
      e.preventDefault(); send("home");
    }, true);
    // keyboard shortcut F11-style: let Escape-from-fullscreen be handled by the browser on the hub
  }

  /* ---------------- 2) fit or page every box that would scroll ---------------- */
  var MIN_ZOOM = 0.7, minZoom = function () { return innerHeight < 520 ? 0.4 : MIN_ZOOM; }, pagers = [], pageMemo = {}, queued = false;
  // التصغير اللي ركب آخر مرة لكل صندوق: نطبّقه فوراً على الصندوق الجديد بعد كل رسم (قبل ما ينرسم)،
  // عشان الشاشة ما تطلع بحجمها الكامل ثم تتصغّر بعد كل ضغطة (كان يبان «لاق» ونطّة بالتلفزيون)
  var zoomMemo = {}, zoomTails = {}, noFit = {}, sizeKey = function () { return innerWidth + "x" + innerHeight; };
  function ownTok(n) { return n.id || (typeof n.className === "string" ? n.className : "") || n.tagName; }
  function remember(el) { var k = sig(el), z = parseFloat(el.style.zoom) || 1; if (z < 1) { zoomMemo[k] = el.style.zoom; zoomTails[ownTok(el)] = 1; } else delete zoomMemo[k]; }
  function applyMemo(el) { if (el.nodeType !== 1 || el.style.zoom || !zoomTails[ownTok(el)]) return; var z = zoomMemo[sig(el)]; if (z) el.style.zoom = z; }
  function noZoom(st) { return String(st || "").replace(/(^|;)\s*zoom\s*:[^;]*;?/gi, "$1").replace(/\s+/g, ""); }
  var growNo = {}, growTimer = 0; // آخر تجربة تكبير فشلت لكل صندوق: بصمة الصندوق وقتها
  function idxOf(el) { var i = 0; while ((el = el.previousElementSibling)) i++; return i; } // عمودين بنفس الكلاس: كل واحد بذاكرته
  function growFp(el) { return el.style.zoom + "|" + el.clientWidth + "x" + el.clientHeight + "|" + el.getElementsByTagName("*").length; }
  var canZoom = (function () { try { return CSS.supports("zoom", "0.9"); } catch (e) { return false; } })();

  function sig(el) {
    var s = "", n = el;
    for (var i = 0; n && n !== document.body && i < 4; i++, n = n.parentElement) s = (n.id || (typeof n.className === "string" ? n.className : "") || n.tagName) + ">" + s;
    return s;
  }
  function scrollable(el) {
    if (el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.hasAttribute("data-free-scroll")) return false;
    // شاشات الإعداد: تمرير عادي بدل التصغير، عشان أزرار الاختيار ما تصير أصغر من إصبع على الجوال
    // (لوحات التبويبات mj-pane مستثناة: صغيرة أصلاً، ولو زادت شوي تتصغّر بدل ما تنزل)
    if (el.matches && el.matches(".setup-col:not(.mj-pane), .setup-body, .setup") && innerHeight < 700) return false;
    var cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") return false;
    if (!/(auto|scroll)/.test(cs.overflowY) && !el.hasAttribute("data-majlis-paged")) return false;
    return el.clientHeight > 40 && el.clientWidth > 40;
  }
  function overflowing(el) { return el.scrollHeight > el.clientHeight + 3; }

  // a "list" = many rows of the same kind (bank items, words, players...). Only lists are split into pages.
  function isList(el) {
    var counts = {}, best = 0, all = el.querySelectorAll("*");
    for (var i = 0; i < all.length && i < 3000; i++) {
      var n = all[i], par = n.parentElement; if (!par) continue;
      var k = (par === el ? "" : "p") + n.tagName;
      k += "@" + (par.dataset && par.dataset.mjid ? par.dataset.mjid : (par.dataset.mjid = Math.random().toString(36).slice(2, 8)));
      counts[k] = (counts[k] || 0) + 1; if (counts[k] > best) best = counts[k];
    }
    return best >= 8;
  }
  function hasForm(el) { return !!el.querySelector("input:not([type]), input[type=text], input[type=search], input[type=number], textarea"); }
  function inPopup(el) { return !!(el.closest('.modal, [role="dialog"], .modal-back, dialog') || el.querySelector('.modal, [role="dialog"]')); }
  function fitZoom(el) {
    if (!canZoom || el.hasAttribute("data-majlis-paged")) return false;
    // only shrink text-like boxes; long lists go to pages
    if (el.__mjList && el.querySelectorAll("*").length > 400) return false; // long lists go straight to pages
    var cur = parseFloat(el.style.zoom) || 1, key = sig(el), gk = key + "#" + idxOf(el);
    if (!overflowing(el)) {
      // grow back if there is room (after a resize)
      // (لين ما يرجع لحجمه أو يقرب يفيض — مو خطوة وحدة بس)
      // كل تجربة تكبير = إعادة حساب الصفحة كاملة مرتين. لو جرّبنا وفشلنا بنفس المقاس ونفس عدد العناصر ما نعيدها
      // مع كل ضغطة (كانت تقريباً ثلث لاق شاشة الإعدادات بالتلفزيون) — نعيدها احتياطاً بعد ٤ ثواني بدون ضغطات
      if (cur < 1 && growNo[gk] === growFp(el)) {
        clearTimeout(growTimer); growTimer = setTimeout(function () { growTimer = 0; growNo = {}; queue(); }, 4000);
      } else {
        for (var g = cur; g < 1;) { var f0 = growFp(el), nz = Math.min(1, +(g + 0.05).toFixed(2)); el.style.zoom = nz < 1 ? nz : ""; if (overflowing(el)) { el.style.zoom = g; growNo[gk] = f0; break; } g = nz; }
        if (g >= 1) delete growNo[gk];
      }
      remember(el); return true;
    }
    if (noFit[key] === sizeKey()) return false; // جربناه بهالمقاس وما ركب: لا نعيد المحاولة كل مرة
    var min = el.classList.contains("mj-pane") ? 0.75 : el.__mjList ? minZoom() : 0.5; // لوحة إعدادات: ما تصغر لدرجة ما تنقرا
    for (var z = cur - 0.05; z >= min - 0.001; z -= 0.05) { el.style.zoom = z.toFixed(2); if (!overflowing(el)) { remember(el); return true; } }
    el.style.zoom = ""; delete zoomMemo[key]; noFit[key] = sizeKey();
    return false;
  }

  function pageStarts(el, avail) {
    // page boundaries snap to the top of the row that would be cut
    var base = el.getBoundingClientRect().top - el.scrollTop, rows = [], all = el.querySelectorAll("*");
    for (var i = 0; i < all.length && i < 4000; i++) {
      var r = all[i].getBoundingClientRect(); if (!r.height || r.height > avail * 0.6) continue;
      rows.push([r.top - base, r.bottom - base]);
    }
    var starts = [0], total = el.scrollHeight, s = 0, guard = 0;
    while (s + avail < total - 2 && guard++ < 500) {
      var line = s + avail, cut = line;
      for (var k = 0; k < rows.length; k++) if (rows[k][0] > s + 1 && rows[k][0] < cut && rows[k][1] > line + 1) cut = rows[k][0];
      if (cut <= s + 10) cut = line;
      starts.push(cut); s = cut;
    }
    return starts;
  }

  function makePager(el) {
    var bar = document.createElement("div");
    bar.className = "majlis-pager"; bar.setAttribute("role", "group"); bar.setAttribute("aria-label", "صفحات");
    bar.innerHTML = '<button type="button" data-p="-1" aria-label="الصفحة السابقة">›</button><span></span><button type="button" data-p="1" aria-label="الصفحة التالية">‹</button>';
    document.body.appendChild(bar);
    var pg = { el: el, bar: bar, starts: [0], i: 0, key: sig(el) };
    bar.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) go(pg, pg.i + +b.dataset.p); });
    el.addEventListener("wheel", function (e) {
      if (!el.hasAttribute("data-majlis-paged")) return;
      e.preventDefault(); var now = Date.now(); if (now - (pg.last || 0) < 350) return; pg.last = now; go(pg, pg.i + (e.deltaY > 0 ? 1 : -1));
    }, { passive: false });
    var ty = null;
    el.addEventListener("touchstart", function (e) { ty = e.touches[0].clientY; }, { passive: true });
    el.addEventListener("touchmove", function (e) { if (el.hasAttribute("data-majlis-paged")) e.preventDefault(); }, { passive: false });
    el.addEventListener("touchend", function (e) {
      if (ty === null || !el.hasAttribute("data-majlis-paged")) return;
      var dy = ty - e.changedTouches[0].clientY; ty = null; if (Math.abs(dy) > 40) go(pg, pg.i + (dy > 0 ? 1 : -1));
    });
    pagers.push(pg); return pg;
  }
  function go(pg, i) {
    i = Math.max(0, Math.min(pg.starts.length - 1, i)); pg.i = i; pageMemo[pg.key] = i;
    pg.el.scrollTop = pg.starts[i];
    var next = pg.starts[i + 1], avail = pg.el.clientHeight - pg.reserve;
    var shown = next !== undefined ? next - pg.starts[i] : avail;
    pg.el.style.clipPath = "inset(0 0 " + Math.max(0, pg.el.clientHeight - shown) + "px 0)";
    var span = pg.bar.querySelector("span"); span.textContent = "صفحة " + (i + 1) + " من " + pg.starts.length;
    pg.bar.children[0].disabled = i === 0; pg.bar.children[2].disabled = i === pg.starts.length - 1;
  }
  function place(pg) {
    var r = pg.el.getBoundingClientRect(), b = pg.bar;
    b.style.top = Math.round(r.bottom - b.offsetHeight - 6) + "px";
    b.style.left = Math.round(r.left + r.width / 2 - b.offsetWidth / 2) + "px";
  }
  // a list under a popup must not show its page buttons on top of the popup
  function covered(pg) {
    var r = pg.el.getBoundingClientRect(), was = pg.bar.style.visibility;
    pg.bar.style.visibility = "hidden";
    var pts = [[r.left + r.width / 2, r.top + Math.min(r.height / 2, 60)], [r.left + r.width / 2, r.bottom - 30]], hit = 0;
    for (var i = 0; i < pts.length; i++) {
      var x = Math.max(0, Math.min(innerWidth - 1, pts[i][0])), y = Math.max(0, Math.min(innerHeight - 1, pts[i][1]));
      var top = document.elementFromPoint(x, y);
      if (top && !pg.el.contains(top) && !top.contains(pg.el)) hit++;
    }
    pg.bar.style.visibility = was;
    return hit === pts.length;
  }
  function setupPaging(el) {
    var pg = null;
    for (var i = 0; i < pagers.length; i++) if (pagers[i].el === el) pg = pagers[i];
    if (!pg) pg = makePager(el);
    el.setAttribute("data-majlis-paged", "");
    pg.bar.hidden = false;
    pg.reserve = pg.bar.offsetHeight + 12;
    var keepTop = pg.starts[pg.i] || 0;
    pg.starts = pageStarts(el, el.clientHeight - pg.reserve);
    var idx = pageMemo[pg.key] || 0;
    if (keepTop) for (var k = 0; k < pg.starts.length; k++) if (pg.starts[k] <= keepTop) idx = k;
    go(pg, Math.min(idx, pg.starts.length - 1)); place(pg);
  }
  function dropPager(pg) {
    pg.el.removeAttribute("data-majlis-paged"); pg.el.style.clipPath = ""; pg.bar.remove();
  }

  var busy = false;
  function run() {
    queued = false; if (busy) return; busy = true;
    try {
      pagers = pagers.filter(function (pg) { if (!pg.el.isConnected) { pg.bar.remove(); return false; } return true; });
      var els = document.querySelectorAll("body *");
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        // أغلب العناصر ما تفيض وما هي مصغّرة: نتخطاها قبل getComputedStyle (الغالي) — قراءة الأحجام هنا ما تعيد حساب شي
        if (!el.hasAttribute("data-majlis-paged") && !el.style.zoom && !overflowing(el)) continue;
        if (el.closest(".majlis-pager")) continue;
        if (!scrollable(el)) {
          // صندوق مصغّر ما عاد يتمرّر (مثلاً لفّ الجهاز لمقاس جوال): يرجع لحجمه — الشاشات اللي تتحدّث بالأجزاء ما تنبني من جديد فما يروح لحاله
          if (el.style.zoom && el.getClientRects().length && getComputedStyle(el).visibility !== "hidden") { el.style.zoom = ""; delete zoomMemo[sig(el)]; }
          continue;
        }
        if (el.hasAttribute("data-majlis-paged")) {
          el.style.clipPath = ""; var save = el.scrollTop; el.scrollTop = 0;
          var stillLong = overflowing(el); el.scrollTop = save;
          if (stillLong) { setupPaging(el); continue; }
          for (var k = 0; k < pagers.length; k++) if (pagers[k].el === el) { dropPager(pagers[k]); pagers.splice(k, 1); break; }
          continue;
        }
        if (!overflowing(el) && !(parseFloat(el.style.zoom) < 1)) continue;
        // inside a popup, only a plain list (no buttons in it) may be split into pages
        el.__mjList = !el.classList.contains("mj-pane") && isList(el) && !hasForm(el) && !(inPopup(el) && el.querySelector("button, a[href]")); // لوحة إعدادات ما تنقسم صفحات
        if (fitZoom(el)) continue;
        if (!el.__mjList) continue; // popups, forms and text never get split into pages
        setupPaging(el);
      }
      pagers.forEach(function (pg) {
        if (getComputedStyle(pg.el).display === "none" || !pg.el.getClientRects().length || covered(pg)) { pg.bar.hidden = true; return; }
        if (pg.el.hasAttribute("data-majlis-paged")) { pg.bar.hidden = false; place(pg); }
      });
    } catch (e) {}
    busy = false;
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(function () { setTimeout(run, 30); }); } }

  var css = document.createElement("style");
  css.textContent =
    ".majlis-pager{position:fixed;z-index:2147483000;display:flex;align-items:center;gap:6px;direction:rtl;background:#fff;color:#111827;border:3px solid #111827;border-radius:999px;box-shadow:4px 4px 0 #111827;padding:3px 6px;font:700 16px/1 Changa,'Segoe UI',Tahoma,sans-serif}" +
    ".majlis-pager[hidden]{display:none}" +
    ".majlis-pager button{width:40px;height:34px;border:2px solid #111827;border-radius:999px;background:#fbbf24;color:#111827;font:800 22px/1 Changa,sans-serif;cursor:pointer;padding:0 0 3px}" +
    ".majlis-pager button:disabled{background:#e5e7eb;color:#9ca3af;cursor:default}" +
    ".majlis-pager span{min-width:96px;white-space:nowrap;text-align:center}" +
    "[data-majlis-paged]{overflow:hidden!important;scroll-behavior:auto!important}" +
    // تبويبات الإعدادات (MAJLIS_TABS تحت): الأزرار بشكل «chip» حق كل لعبة، واللوحة المخفية ما تاخذ مكان
    ".mj-tabs{display:flex;gap:.5em;flex:none;min-width:0;margin:0;padding:0}" +
    ".mj-tabs>.mj-tab{flex:1 1 0;min-width:0;margin:0!important;display:block;padding:.45em .5em;line-height:1.3;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:800}" +
    ".mj-tab>i{font-style:normal}" +
    "@media (max-width:520px){.mj-tab>i,.mj-tab .mj-long{display:none}.mj-tabs{gap:.3em}.mj-tabs>.mj-tab{padding-inline:.2em;font-size:.92em}}" + // الجوال الضيق: بدون الرمز والكلمة الطويلة
    ".mj-off{display:none!important}" +
    ".mj-pane{min-height:0;min-width:0;overflow-y:auto;overflow-x:hidden}" +
    // الجوال: أسفل الإعدادات سطر ملخّص واحد والأزرار جنب بعض (كانت فوق بعض وتاكل ربع الشاشة)
    "@media (max-width:600px){html .setup-foot{flex-wrap:wrap;gap:6px}html .setup-foot>.summary{flex:1 1 100%;order:-1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:.8em;max-width:100%}html .setup-foot>.btn{flex:1 1 0;min-width:0;width:auto;padding-inline:.5em;white-space:nowrap}html .setup-foot>.btn.huge,html .setup-foot>.btn.big{font-size:clamp(17px,5vw,22px);min-height:48px;padding-block:.15em}}";
  (document.head || document.documentElement).appendChild(css);

  function start() {
    run();
    new MutationObserver(function (list) {
      var i, m, t, hit = false;
      for (i = 0; i < list.length; i++) { // الصناديق الجديدة تاخذ تصغيرها المحفوظ قبل أول رسم
        m = list[i]; if (m.type !== "childList" || !m.addedNodes.length) continue;
        for (var a = 0; a < m.addedNodes.length; a++) { var nd = m.addedNodes[a]; if (nd.nodeType !== 1) continue; applyMemo(nd); var ds = nd.getElementsByTagName("*"); for (var d = 0; d < ds.length && d < 4000; d++) applyMemo(ds[d]); }
      }
      for (i = 0; i < list.length && !hit; i++) {
        m = list[i]; t = m.target;
        if (t.nodeType !== 1) t = t.parentElement;
        if (!t || (t.closest && t.closest(".majlis-pager"))) continue;
        // تغييراتنا نحن (التصغير/الصفحات) ما تعيد الفحص — كانت تدخل في حلقة لا تنتهي لما صندوق ما يركب حتى بأصغر حجم
        if (m.type === "attributes" && m.attributeName === "style" && (t.hasAttribute("data-majlis-paged") || t.style.zoom || noZoom(m.oldValue) === noZoom(t.getAttribute("style")))) continue;
        hit = true;
      }
      if (hit) queue();
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ["class", "hidden", "style", "open", "aria-selected"], characterData: true });
    window.addEventListener("resize", function () { noFit = {}; zoomMemo = {}; zoomTails = {}; growNo = {}; queue(); }); // مقاس جديد = نحسب التصغير من جديد
    document.addEventListener("keydown", function (e) {
      if (e.key !== "PageDown" && e.key !== "PageUp") return;
      var vis = pagers.filter(function (pg) { return !pg.bar.hidden; }); if (!vis.length) return;
      e.preventDefault(); var pg = vis[vis.length - 1]; go(pg, pg.i + (e.key === "PageDown" ? 1 : -1));
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(queue);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  window.MAJLIS = { refit: queue, inShell: inShell };
  /* تحديث الشاشة بالأجزاء اللي تغيّرت بس بدل innerHTML كامل: نفس الأزرار تبقى (التحديد ما يضيع)، والمتصفح يعيد حساب
     الجزء المتغيّر بس (شاشة إعدادات التلفزيون كانت تنبني كاملة مع كل ضغطة = لاق). يحافظ على تصغير التركيب (zoom) */
  // رسم شاشة: نفس الشاشة (key) مرسومة من قبل = تحديث جزئي، غير كذا innerHTML كامل. key فاضي = دايماً كامل
  window.MAJLIS_PAINT = function (root, html, key) { if (key && root.__mjKey === key) window.MAJLIS_MORPH(root, html); else root.innerHTML = html; root.__mjKey = key || null; };
  window.MAJLIS_MORPH = function (root, html) {
    var t = document.createElement(root.tagName); t.innerHTML = html; kids(root, t);
    function kids(a, b) {
      var ac = a.firstChild, bc = b.firstChild, nb, na;
      while (bc) {
        nb = bc.nextSibling;
        if (!ac) a.appendChild(bc);
        else if (ac.nodeType === bc.nodeType && (ac.nodeType !== 1 || ac.tagName === bc.tagName)) {
          if (ac.nodeType === 1) { attrs(ac, bc); kids(ac, bc); } else if (ac.nodeValue !== bc.nodeValue) ac.nodeValue = bc.nodeValue;
          ac = ac.nextSibling;
        } else { na = ac.nextSibling; a.replaceChild(bc, ac); ac = na; }
        bc = nb;
      }
      while (ac) { na = ac.nextSibling; a.removeChild(ac); ac = na; }
    }
    function attrs(a, b) {
      var i, n, v, z;
      for (i = 0; i < b.attributes.length; i++) {
        n = b.attributes[i].name; v = b.attributes[i].value;
        if (n === "style") { if (noZoom(a.getAttribute("style")) !== noZoom(v)) { z = a.style.zoom; a.setAttribute("style", z ? v + (/;\s*$/.test(v) || !v.trim() ? "" : ";") + " zoom: " + z : v); } } // كتابة وحدة (التصغير يبقى)
        else if (a.getAttribute(n) !== v) a.setAttribute(n, v);
      }
      for (i = a.attributes.length - 1; i >= 0; i--) {
        n = a.attributes[i].name; if (b.hasAttribute(n) || /^data-(mj|majlis)/.test(n)) continue;
        if (n === "style" && a.style.zoom) { if (noZoom(a.getAttribute("style"))) { z = a.style.zoom; a.setAttribute("style", "zoom: " + z); } } // فيه تصغير بس: نخليه
        else a.removeAttribute(n);
      }
      if (a.tagName === "OPTION") a.selected = b.hasAttribute("selected");
      if (a.tagName === "TEXTAREA" && a !== document.activeElement && a.value !== b.value) a.value = b.value;
      if (a.tagName === "INPUT" && a !== document.activeElement) {
        if (a.type === "checkbox" || a.type === "radio") a.checked = b.hasAttribute("checked"); // value هنا = خاصية الـHTML نفسها (اتزامنت فوق)
        else if (a.value !== (b.getAttribute("value") || "")) a.value = b.getAttribute("value") || "";
      }
    }
  };
  /* بطولة المجلس: لو اللعبة مفتوحة ضمن البطولة، ترجع أسماء الفرق عشان اللعبة تعبّيها تلقائياً بدل ما يكتبونها من جديد */
  /* إعدادات اللعب الموحّدة من شاشة البداية: الفرق والصعوبة وطول اللعبة ووقت الجواب */
  window.MAJLIS_PREFS = function () {
    try {
      var p = JSON.parse(localStorage.getItem("majlis_prefs") || "null"); if (!p || typeof p !== "object") return null;
      var teams = Array.isArray(p.teams) ? p.teams.map(function (t) { return String(t || "").trim().slice(0, 20); }).filter(Boolean) : [];
      var ft = window.MAJLIS_FAM_TEAMS && MAJLIS_FAM_TEAMS(); if (ft) teams = ft;
      return { teams: teams.length >= 2 ? teams : null, level: ["easy", "mix", "hard"].indexOf(p.level) >= 0 ? p.level : "mix", length: ["short", "normal", "long"].indexOf(p.length) >= 0 ? p.length : "normal", time: ["fast", "normal", "slow"].indexOf(p.time) >= 0 ? p.time : "normal" };
    } catch (e) { return null; }
  };
  /* «مين بيلعب؟» من المجلس: {kind: "teams"|"players", names:[...]} — تنعكس على كل الألعاب. بطولة المجلس تتقدّم عليها */
  window.MAJLIS_WHO = function () {
    var ft = window.MAJLIS_FAM_TEAMS && MAJLIS_FAM_TEAMS(); if (ft) { var fk = "teams"; try { fk = JSON.parse(localStorage.getItem("majlis_fam") || "{}").kind === "players" ? "players" : "teams"; } catch (e) {} return { kind: fk, names: ft, fam: true }; }
    try {
      var w = JSON.parse(localStorage.getItem("majlis_who") || "null"); if (!w || !Array.isArray(w.names)) return null;
      var n = w.names.map(function (x) { return String(x || "").trim().slice(0, 18); }).filter(Boolean);
      return n.length >= 2 ? { kind: w.kind === "players" ? "players" : "teams", names: n.slice(0, 10) } : null;
    } catch (e) { return null; }
  };
  /* سطر بدل حقول الأسماء داخل اللعبة: الأسماء جاية من المجلس + زر تغيير يرجع للمجلس */
  window.MAJLIS_WHO_NOTE = function (names) {
    var W = MAJLIS_WHO(); if (!W) return "";
    var e = function (x) { return String(x).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
    return '<div class="who-note" style="display:flex;flex-wrap:wrap;gap:.4em;align-items:center;font-weight:800;background:#fff;color:#111827;border:3px solid #111827;border-radius:14px;padding:.35em .7em">' +
      "<span>" + (W.kind === "teams" ? "👥 الفرق" : "🙋 اللاعبين") + " من المجلس:</span><b>" + (names || W.names).map(e).join("، ") + "</b>" +
      (W.fam ? "<small>(بطولة المجلس)</small>" : '<a href="index.html#who" target="_top" onclick="try{if(window.parent!==window){parent.postMessage({majlis:\'who\'},\'*\');return false}}catch(x){}" style="margin-inline-start:auto;color:#1d4ed8">✏️ تغيير</a>') + "</div>";
  };
  window.MAJLIS_FAM_TEAMS = function () {
    try {
      var f = JSON.parse(localStorage.getItem("majlis_fam") || "null");
      if (!f || !f.waiting || !Array.isArray(f.teams) || f.idx >= (f.games || []).length) return null;
      var n = f.teams.map(function (t) { return String(t && t.name || "").trim().slice(0, 20); });
      if (f.idx >= (+f.nReg || f.games.length) && Array.isArray(f.tb)) n = f.tb.map(function (i) { return n[i]; }); // لعبة فاصلة: المتعادلين بس
      n = n.filter(Boolean);
      return n.length >= 2 ? n : null;
    } catch (e) { return null; }
  };

  /* ---------------- 3) التركيز يبقى مكانه بعد إعادة رسم الشاشة (كيبورد / ريموت التلفزيون) ---------------- */
  (function () {
    var last = null, kb = false;
    function cssEsc(v) { try { return CSS.escape(v); } catch (e) { return String(v).replace(/["\\]/g, "\\$&"); } }
    function selOf(el) {
      if (!el || el === document.body || el === document.documentElement) return null;
      if (el.id) return "#" + cssEsc(el.id);
      var sel = el.tagName.toLowerCase(), has = false, a = el.attributes;
      for (var i = 0; i < a.length; i++) if (a[i].name.indexOf("data-") === 0 && a[i].name !== "data-mjid") { sel += "[" + a[i].name + '="' + String(a[i].value).replace(/["\\]/g, "\\$&") + '"]'; has = true; }
      return has ? sel : null;
    }
    function lost() { var ae = document.activeElement; return !ae || ae === document.body || ae === document.documentElement; }
    // نرجّع التركيز لآخر زر كان عليه (لو الشاشة انرسمت من جديد وضاع). يرجّع true لو رجع
    function restore() {
      if (!kb || !last || !lost() || (document.hasFocus && !document.hasFocus())) return false; // التركيز برا الصفحة (نافذة/إطار ثاني): لا نسحبه
      var el = null; try { el = document.querySelector(last); } catch (e) {}
      if (!el || el.disabled) return false;
      // نافذة مفتوحة والزر وراها: لا نرجّع التركيز له (OK كان يشغّله من ورا النافذة) — أول سهم يدخل النافذة
      var m = [].slice.call(document.querySelectorAll('dialog[open], [aria-modal="true"], [role="dialog"]')).filter(function (x) { return x.getClientRects().length && !x.closest("[hidden]"); }).pop();
      if (m && !m.contains(el)) return false;
      try { el.focus({ preventScroll: true }); } catch (e) {}
      return document.activeElement === el;
    }
    // نتذكّر آخر شي وقف عليه التركيز بالريموت/الكيبورد (مو بس اللي انضغط عليه OK)
    document.addEventListener("focusin", function (e) { if (kb) last = selOf(e.target); }, true);
    document.addEventListener("keydown", function (e) {
      kb = true;
      if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") { var s = selOf(document.activeElement); if (s) last = s; } // ضغطة والتركيز ضايع: لا ننسى مكانه
    }, true);
    document.addEventListener("pointerdown", function () { kb = false; last = null; }, true);
    window.MAJLIS_REFOCUS = restore;
    // فوراً بعد إعادة الرسم (قبل أي ضغطة ثانية) — كان بعد ٣٠ms، ولو ضغط OK مرتين أو OK ثم سهم بسرعة يضيع التحديد
    // والسهم يروح لأول زر بالشاشة («→ رجوع») فالضغطة اللي بعدها تطلّعه من الإعدادات
    function arm() { new MutationObserver(function () { if (kb && last && lost()) restore(); }).observe(document.body, { childList: true, subtree: true }); }
    if (document.body) arm(); else document.addEventListener("DOMContentLoaded", arm);
  })();

  /* ---------------- 4) تبويبات الإعدادات (نسخة 0.89) ----------------
     كل لعبة: أزرار فوق (الفرق / الجولات / الأسئلة …) مثل «من أنا؟»، ولوحة وحدة ظاهرة تركب بالشاشة بدون نزول.
     اللعبة ترسم الشريط بـ bar() أول، ثم كل لوحة بـ pane(). التبديل يغيّر الكلاسات بس (بدون إعادة رسم اللعبة)
     فيصير فوري حتى بالتلفزيون، والسهم على الزر يفتح تبويبه على طول (الريموت ما يحتاج OK). */
  (function () {
    var cur = {}, lists = {};
    function sync(key) {
      var c = key + ":" + cur[key];
      [].forEach.call(document.querySelectorAll('[data-mjtabs="' + key + '"] [data-mjtab]'), function (b) { var on = String(b.getAttribute("data-mjtab") === c); b.setAttribute("aria-selected", on); b.setAttribute("aria-pressed", on); });
      [].forEach.call(document.querySelectorAll('[data-mjpane^="' + key + ':"]'), function (p) { p.classList.toggle("mj-off", p.getAttribute("data-mjpane") !== c); });
      try { document.dispatchEvent(new CustomEvent("mjtab", { detail: { key: key, id: cur[key] } })); } catch (e) {}
    }
    var T = window.MAJLIS_TABS = {
      // list = [[id, "عنوان"], ...] — العنوان ممكن يبدأ بـ <i>رمز</i> (يختفي بالجوال الضيق). cls = كلاس أزرار اللعبة
      bar: function (key, list, cls) {
        lists[key] = list.map(function (t) { return t[0]; });
        if (lists[key].indexOf(cur[key]) < 0) cur[key] = lists[key][0];
        return '<div class="mj-tabs" role="tablist" data-mjtabs="' + key + '">' + list.map(function (t) {
          var on = String(t[0] === cur[key]);
          return '<button type="button" class="' + (cls || "chip") + ' mj-tab" role="tab" data-mjtab="' + key + ":" + t[0] + '" aria-selected="' + on + '" aria-pressed="' + on + '">' + t[1] + "</button>";
        }).join("") + "</div>";
      },
      // خصائص اللوحة: '<div ' + MAJLIS_TABS.pane("mak", "teams", "panel") + '>'
      pane: function (key, id, cls) {
        var c = cur[key] != null ? cur[key] : lists[key] && lists[key][0];
        return 'class="mj-pane mjp-' + id + (cls ? " " + cls : "") + (c != null && c !== id ? " mj-off" : "") + '" data-mjpane="' + key + ":" + id + '" role="tabpanel"';
      },
      get: function (key) { return cur[key]; },
      set: function (key, id) { if (cur[key] === id) return; cur[key] = id; sync(key); }
    };
    function hit(e) { var b = e.target && e.target.closest && e.target.closest("[data-mjtab]"); if (!b) return null; var v = b.getAttribute("data-mjtab"), i = v.indexOf(":"); return [v.slice(0, i), v.slice(i + 1)]; }
    // بالماوس/اللمس: التبديل مع «click» بس. لو تبدّل مع التركيز (لحظة الضغط) كانت النافذة تصغر قبل ما ينرفع الإصبع
    // فالضغطة تنحسب على الخلفية وتقفل نافذة «وش السالفة». بالريموت/الكيبورد: السهم على الزر يفتحه على طول
    var ptr = 0;
    document.addEventListener("pointerdown", function () { ptr = Date.now(); }, true);
    document.addEventListener("click", function (e) { ptr = 0; var h = hit(e); if (h) T.set(h[0], h[1]); }, true);
    document.addEventListener("focusin", function (e) { var h = hit(e); if (h && Date.now() - ptr > 1000) T.set(h[0], h[1]); });
  })();
})();

/* ---------------- لوحة الشرف المشتركة + جوائز نهاية اللعبة ----------------
 * كل لعبة تنادي MAJLIS_HONOR.record({game, uid, team, standings:[{name,score}], awards:[...]}) أول ما تطلع النتيجة،
 * team: النتيجة لفرق ولا للاعبين (شيخ المجلس ينقسم فرق/لاعبين). لو ما انرسل: حسب اللعبة (TEAM_GAMES)
 * والمجلس يسجّل الفايز والمراكز فوراً (لكل لاعب: لعبة، مركز، نقاط). awardsHTML تعرض جوائز مثل «الأسرع» و«الأدق». */
(function () {
  "use strict";
  var KEY = "majlis_honor";
  var TEAM_GAMES = { cn: 1, hu: 1, sj: 1, sw: 1, mak: 1, rt: 1 }; // فرق (من أنا؟ ورتّبها يرسلون team لأن فيهم وضع لاعبين)؛ برا السالفة ووش الصح وخبطة حروف وخمّن بدون team = لاعبين
  function isTeam(o) { return o.team != null ? !!o.team : !!TEAM_GAMES[o.game]; }
  var NAMES = { mak: "من أنا؟", kh: "خمّن وش هو؟", hf: "لخبطة حروف", rt: "رتّب وفوز", wsh: "وش الصح؟", br: "برا السالفة", hu: "حروف وألوف", sj: "سين جيم", sw: "تحدي الصور", cn: "كود نيمز" };
  function load() { try { var h = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(h) ? h : []; } catch (e) { return []; } }
  function ranked(rows) {
    var s = rows.slice().sort(function (a, b) { return b.s - a.s; }), out = [], r = 0, prev = null;
    s.forEach(function (x, i) { if (prev === null || x.s !== prev) { r = i + 1; prev = x.s; } out.push({ n: x.n, s: x.s, r: r }); });
    return out;
  }
  var lastSaved = false;
  function record(o) {
    lastSaved = false;
    try {
      if (!o || !o.game || !Array.isArray(o.standings)) return null;
      var rows = o.standings.map(function (x) { return { n: String(x && x.name != null ? x.name : "").trim().slice(0, 24), s: Math.round(+(x && x.score) || 0) }; }).filter(function (x) { return x.n; });
      if (rows.length < 2) return null;
      var rk = ranked(rows); if (rk[0].s <= 0 && !o.allowZero) return null;
      // كسر التعادل (جولة حسم أو إحصاء): الفايز المحدد يبقى الأول، والباقين المتعادلين معه يصيرون ثاني
      var fw = o.winner != null ? String(o.winner).trim().slice(0, 24) : "";
      if (fw && rk.some(function (x) { return x.r === 1 && x.n === fw; })) rk.forEach(function (x) { if (x.r === 1 && x.n !== fw) x.r = 2; }), rk.sort(function (a, b) { return a.r - b.r; }); else fw = "";
      var h = load(), uid = o.uid ? String(o.uid) : ""; if (uid === o.game || /undefined$|null$|NaN$/.test(uid)) uid = ""; // معرّف ناقص = ما نعتمد عليه
      var sig = o.game + "|" + rk.map(function (x) { return x.n + ":" + x.s; }).join(",") + (fw ? "|w:" + fw : "");
      for (var i = h.length - 1; i >= 0 && i >= h.length - 30; i--) {
        var e = h[i]; if (!e || e.game !== o.game) continue;
        if (uid && e.uid === uid) { lastSaved = true; if (e.sig !== sig) { var w0 = rk.filter(function (x) { return x.r === 1; }).map(function (x) { return x.n; }); e.rows = rk; e.sig = sig; e.winner = w0.join(" و "); e.team = isTeam(o); e.awards = (o.awards || []).slice(0, 6); try { localStorage.setItem(KEY, JSON.stringify(h)); } catch (er) {} } return e; }
        if (!uid && e.sig === sig && Date.now() - new Date(e.date).getTime() < 180000) { lastSaved = true; return e; }
      }
      var win = rk.filter(function (x) { return x.r === 1; }).map(function (x) { return x.n; });
      var rec = { date: new Date().toISOString(), kind: "game", game: o.game, gname: NAMES[o.game] || o.game, uid: uid, sig: sig, team: isTeam(o), winner: win.join(" و "), rows: rk, awards: (o.awards || []).slice(0, 6) };
      h.push(rec); localStorage.setItem(KEY, JSON.stringify(h.slice(-400)));
      lastSaved = true; return rec;
    } catch (e) { return null; }
  }
  /* جوائز: [{icon, title, who, note}] → شريط شارات يُضاف في شاشة النتيجة */
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function awardsHTML(list, trial) {
    list = (list || []).filter(function (a) { return a && a.who; });
    if (!list.length) return trial || !lastSaved ? "" : '<p class="mj-note" style="margin:.3em 0;font-weight:800;text-align:center">🏅 انحسبت النتيجة في «شيخ المجلس»</p>';
    if (!document.getElementById("mj-aw-css")) {
      var st = document.createElement("style"); st.id = "mj-aw-css";
      st.textContent = ".mj-awards{display:flex;flex-wrap:wrap;gap:.5em;justify-content:center;margin:.4em auto 0;max-width:min(96vw,1100px)}.mj-aw{display:grid;grid-template-columns:auto 1fr;gap:0 .5em;align-items:center;background:#fff;color:#111827;border:3px solid #111827;border-radius:16px;box-shadow:3px 3px 0 #111827;padding:.25em .8em;font:800 clamp(13px,min(1.5vw,2.6vh),22px)/1.25 Changa,'Segoe UI',Tahoma,sans-serif;text-align:start}.mj-aw .ic{grid-row:1/3;font-size:1.7em}.mj-aw b{font-weight:800}.mj-aw i{font-style:normal;color:#047857}.mj-aw small{grid-column:2;color:#4b5563;font-weight:700;font-size:.8em}";
      (document.head || document.documentElement).appendChild(st);
    }
    return '<div class="mj-awards" role="list" aria-label="جوائز اللعبة">' + list.map(function (a) { return '<div class="mj-aw" role="listitem"><span class="ic" aria-hidden="true">' + esc(a.icon || "🏅") + "</span><b>" + esc(a.title) + "</b><i>" + esc(a.who) + "</i>" + (a.note ? "<small>" + esc(a.note) + "</small>" : "") + "</div>"; }).join("") + "</div>" + (trial || !lastSaved ? "" : '<p class="mj-note" style="margin:.3em 0 0;font-weight:800;text-align:center;font-size:clamp(12px,1.6vh,18px)">🏅 انحفظت النتيجة في لوحة الشرف</p>');
  }
  /* أكبر قيمة في قائمة: pick(items, fn, min) → {who: "أ و ب", v} أو null (لو القيمة ≤ min) */
  function top(items, nameOf, valOf, min, lowest) {
    var best = null, who = [];
    items.forEach(function (x) { var v = valOf(x); if (v == null || isNaN(v)) return; if (best === null || (lowest ? v < best : v > best)) { best = v; who = [nameOf(x)]; } else if (v === best) who.push(nameOf(x)); });
    if (best === null || (min != null && (lowest ? best >= min : best <= min))) return null;
    if (items.length > 1 && who.length === items.length) return null; // الكل متعادل = ما فيه جائزة
    return { who: who.join(" و "), v: best };
  }
  window.MAJLIS_HONOR = { KEY: KEY, NAMES: NAMES, isTeam: isTeam, load: load, record: record, ranked: ranked, awardsHTML: awardsHTML, top: top };

  /* ---------------- لحظة الحسم: نفس الشكل في كل الألعاب لما يتعادل المتصدرين ----------------
     panel({names, attr, round, stat, cls}) → لوحة «⚔️ تعادل!» بثلاث خيارات (جولة حسم / الإحصاء / نخليها تعادل)
     decide(items, name(it), [{label, get(it)}]) → {winner, note} أو {winner:null, note} لو حتى الإحصاء متعادل */
  (function () {
    var st = document.createElement("style");
    st.textContent = ".mj-tie{display:flex;flex-direction:column;align-items:center;gap:.45em;margin:.2em auto;padding:.6em 1.2em;max-width:min(100%,900px);background:#fff8e6;border:3px solid #2a1d14;border-radius:18px;box-shadow:3px 3px 0 #2a1d14;color:#2a1d14;text-align:center}" +
      ".mj-tie-h{font-weight:800;font-size:clamp(18px,3vh,32px);line-height:1.2}.mj-tie-s{font-weight:700;opacity:.8;font-size:.9em}.mj-tie-b{display:flex;flex-wrap:wrap;gap:.5em;justify-content:center}" +
      ".mj-tie-note{display:inline-block;margin:.2em auto;padding:.25em 1em;border-radius:999px;background:#fff8e6;border:2px solid #2a1d14;color:#2a1d14;font-weight:800}";
    (document.head || document.documentElement).appendChild(st);
    function e(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
    function panel(o) {
      var a = o.attr || "data-a", c = o.cls || {}, go = c.go || "btn go big", gh = c.ghost || "btn";
      var b = function (v, label, k) { return '<button type="button" class="' + k + '" ' + a + '="' + v + '">' + label + "</button>"; };
      return '<div class="mj-tie" role="group" aria-label="تعادل"><div class="mj-tie-h">⚔️ تعادل بين ' + o.names.map(e).join(" و ") + "!</div>" +
        '<div class="mj-tie-s">كيف تحسمونها؟</div><div class="mj-tie-b">' +
        (o.round ? b("tie-round", "⚡ " + (o.roundLabel || "جولة حسم"), go) : "") +
        (o.stat ? b("tie-stat", "🏅 بالإحصاء: " + e(o.stat), gh) : "") +
        b("tie-share", "🤝 نخليها تعادل", gh) + "</div></div>";
    }
    function decide(items, name, crit) {
      var pool = items.slice();
      for (var i = 0; i < crit.length; i++) {
        var vals = pool.map(function (x) { return +crit[i].get(x) || 0; }), best = Math.max.apply(null, vals);
        var top = pool.filter(function (x, k) { return vals[k] === best; });
        if (top.length === 1) {
          var rest = vals.filter(function (v) { return v !== best; }), second = rest.length ? Math.max.apply(null, rest) : best;
          return { winner: top[0], note: "🏅 كسر التعادل لصالح " + name(top[0]) + ": " + crit[i].label + " (" + best + " مقابل " + second + ")" };
        }
        pool = top;
      }
      return { winner: null, note: "🤝 حتى الإحصاء متعادل — الفوز مشترك" };
    }
    function note(t) { return t ? '<div class="mj-tie-note">' + e(t) + "</div>" : ""; }
    window.MAJLIS_TIE = { panel: panel, decide: decide, note: note };
  })();
})();
