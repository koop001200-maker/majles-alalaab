/* «مجلس الألعاب» — التنقل بأسهم الريموت/الكيبورد بين الأزرار حسب مكانها على الشاشة.
   ما يتدخل لو اللعبة نفسها تعاملت مع السهم (preventDefault) أو لو الكتابة داخل حقل. */
(function () {
  if (window.__majlisNav) return; window.__majlisNav = true;
  var DIRS = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
  var SEL = 'button:not([disabled]), a[href], summary, [tabindex]:not([tabindex="-1"]), input[type="checkbox"], input[type="radio"]';
  function visible(el) {
    if (!el.getClientRects().length || el.closest("[inert],[hidden]")) return false;
    var r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return false;
    if (r.bottom < 0 || r.right < 0 || r.top > innerHeight || r.left > innerWidth) return false;
    var cs = getComputedStyle(el); return cs.visibility !== "hidden" && cs.pointerEvents !== "none";
  }
  // نافذة مفتوحة (<dialog> أو role="dialog"/aria-modal — كل نوافذ الألعاب والرئيسية): الأسهم تبقى داخلها
  // (كانت تطلع لأزرار اللعبة اللي وراها: بسجل التلميحات بالكلمات المشفّرة ▼ ثم OK كان يختار كلمة مخفية ورا النافذة)
  function scope() {
    var d = [].slice.call(document.querySelectorAll('dialog[open], [aria-modal="true"], [role="dialog"]')).filter(function (el) { return el.getClientRects().length && !el.closest("[hidden]"); }).pop();
    return d || document;
  }
  function center(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r }; }
  window.addEventListener("keydown", function (e) {
    var dir = DIRS[e.key];
    if (!dir || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var t = e.target;
    var typing = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && !/^(checkbox|radio|button|submit)$/.test(t.type || "")) || (t && t.isContentEditable);
    // خانة كتابة بسطر واحد: ▲▼ تطلّع منها لأقرب زر (الريموت ما فيه Tab — كان اللاعب يعلق بخانة «التخمين» بخمّن وما يوصل «قلتها بصوت»).
    // ◀▶ تبقى لتحريك المؤشر، وخانات الأرقام/التاريخ والخانات اللي فيها اقتراحات (list) تبقى أسهمها لها.
    var leave = typing && dir[1] && t.tagName === "INPUT" && !t.hasAttribute("list") && !/^(number|range|date|time|datetime-local|month|week)$/.test(t.type || "");
    if (typing && !leave) return;
    var list = [].slice.call(scope().querySelectorAll(SEL)).filter(visible);
    if (!list.length) return;
    var cur = document.activeElement;
    // التركيز ضايع (الشاشة انرسمت من جديد): نرجع لآخر زر كان عليه بدل أول زر بالشاشة (غالباً «→ رجوع»)
    // وأول ضغطة بدون تركيز: العنصر المعلّم data-nav-first (الرئيسية: أول لعبة بدل «شاشة كاملة» بالزاوية)
    if (!cur || cur === document.body || (list.indexOf(cur) < 0 && !leave)) { e.preventDefault(); if (!(window.MAJLIS_REFOCUS && MAJLIS_REFOCUS())) (list.filter(function (el) { return el.hasAttribute("data-nav-first"); })[0] || list[0]).focus(); return; }
    var c = center(cur), best = null, bestScore = Infinity;
    // ◀▶ على تبويب: تمشي بين تبويبات نفس الشريط بس (التبويبات عريضة فكان السهم ينط لزر تحته بدل التبويب اللي جنبه) — نسخة 0.89
    var tabBar = dir[0] && cur.getAttribute("role") === "tab" && cur.closest('[role="tablist"]');
    if (tabBar) { e.preventDefault(); list = list.filter(function (el) { return el.getAttribute("role") === "tab" && tabBar.contains(el); }); }
    // (1.72) ◀▶ وهو بشريط اللعبة فوق: يمشي على الشريط نفسه لين «رجوع» و«مجلس الألعاب» (كان ينزل لأزرار النقاط اللي تحته)
    var tn = dir[0] && document.querySelector(".mj-topnav");
    if (tn && visible(tn) && Math.abs(center(tn).y - c.y) < 26) { var row = list.filter(function (el) { var p = center(el); return el !== cur && Math.abs(p.y - c.y) < 26 && (p.x - c.x) * dir[0] > 4; }); if (row.length) list = row; }
    list.forEach(function (el) {
      if (el === cur) return;
      var p = center(el), dx = p.x - c.x, dy = p.y - c.y;
      var main = dir[0] ? dx * dir[0] : dy * dir[1], side = dir[0] ? Math.abs(dy) : Math.abs(dx);
      if (main <= 4) return;
      var score = main + side * 2.2;
      if (score < bestScore) { bestScore = score; best = el; }
    });
    // طالع من خانة كتابة وما فيه زر بهالاتجاه (خانة التلميح بالكلمات المشفّرة بآخر سطر والأرقام جنبها): أقرب زر لها
    // نفضّل اللي بنفس السطر (الخطوة التالية بالنموذج: الأرقام ثم «أعطِ التلميح») قبل الأزرار اللي فوق
    if (!best && leave) list.forEach(function (el) { if (el === cur) return; var p = center(el), dy = Math.abs(p.y - c.y), d = Math.abs(p.x - c.x) + dy + (dy < c.r.height / 2 ? 0 : 1e4); if (d < bestScore) { bestScore = d; best = el; } });
    // داخل لشريط تبويبات من برا (▲ من الإعدادات): نوقف على التبويب المفتوح، مو أقرب زر له — السهم يفتح التبويب اللي يوقف عليه
    if (best && best.getAttribute("role") === "tab") { var tl = best.closest('[role="tablist"]'), on = tl && !tl.contains(cur) && tl.querySelector('[role="tab"][aria-selected="true"]'); if (on && visible(on)) best = on; }
    if (best) { e.preventDefault(); best.focus(); }
  });
})();

/* شكل الموقع: «سدو» دايماً (رمل وقهوة وأحمر وأخضر). نضيف ملف الثيم لكل صفحة لعبة ونعلّم الصفحة بـ data-theme. */
(function () {
  "use strict";
  var root = document.documentElement;
  root.setAttribute("data-theme", "sadu");
  /* زخرفة منطقة لكل لعبة: نجد للرئيسية، عسير للخبطة حروف، حجاز لخمّن، الأحساء لرتّب وفوز، حائل لمن أنا؟، العلا لبرا السالفة */
  var PAT = { "index.html": "ula", "": "ula", "huruf.html": "asir", "khammen.html": "hijaz", "rattebha.html": "ahsa", "min-akoon.html": "hail", "bara.html": "ula", "seenjeem.html": "tihama", "hurouf.html": "najran", "hurouf-lab.html": "najran", "wsh.html": "jazan", "suwar.html": "ahsa", "codenames.html": "jouf", "jawlat.html": "jazan", "mafia.html": "ula" }; // كود نيمز كانت بدون زخرفة (نسخة 0.96)
  var pg = location.pathname.split("/").pop();
  if (PAT[pg]) root.setAttribute("data-pat", PAT[pg]);
  if (!document.getElementById("majlis-theme-css") && !document.querySelector('link[href$="majlis-sadu.css"]')) {
    var l = document.createElement("link"); l.id = "majlis-theme-css"; l.rel = "stylesheet"; l.href = "css/majlis-sadu.css"; (document.head || root).appendChild(l);
  }
  /* الوضع الداكن (🌙): يتفعّل من زر في الرئيسية وينطبق على كل الألعاب (majlis_dark = 1) */
  var DK = "majlis_dark";
  function isDark() { try { return localStorage.getItem(DK) === "1"; } catch (e) { return false; } }
  function apply() { if (isDark()) root.setAttribute("data-mode", "dark"); else root.removeAttribute("data-mode"); }
  /* (1.93) لونين لزر الشاشة الكاملة بكل الصفحات: أخضر = ادخل، أحمر = خروج (القاعدة بـcss/majlis-dark.css) */
  function fsMark() { root.toggleAttribute("data-fs", !!(document.fullscreenElement || document.webkitFullscreenElement)); }
  document.addEventListener("fullscreenchange", fsMark); document.addEventListener("webkitfullscreenchange", fsMark); fsMark();
  if (!document.querySelector('link[href$="majlis-dark.css"]')) { var d = document.createElement("link"); d.rel = "stylesheet"; d.href = "css/majlis-dark.css"; (document.head || root).appendChild(d); }
  apply();
  window.addEventListener("storage", function (e) { if (e.key === DK) apply(); });
  window.MAJLIS_DARK = { on: isDark, toggle: function () { try { localStorage.setItem(DK, isDark() ? "0" : "1"); } catch (e) {} apply(); return isDark(); } };
  /* تصغير/تكبير الشاشة (A− / A+ في الرئيسية): نسبة وحدة لكل الموقع تنحفظ (majlis_zoom). داخل إطار اللعبة ما نطبّقها مرة ثانية لأن الرئيسية مطبّقتها */
  var ZK = "majlis_zoom", ZMIN = 0.7, ZMAX = 1.3, ZSTEP = 0.1;
  function getZ() { try { var v = parseFloat(localStorage.getItem(ZK)); return v >= ZMIN - 0.001 && v <= ZMAX + 0.001 ? Math.round(v * 10) / 10 : 1; } catch (e) { return 1; } }
  function applyZ() { var framed = false; try { framed = window.top !== window; } catch (e) { framed = true; } var z = getZ(); root.style.zoom = framed || z === 1 ? "" : String(z); root.classList.toggle("majlis-zoomed", !framed && z > 1); if (framed || z === 1) root.style.removeProperty("--mz"); else root.style.setProperty("--mz", String(z)); /* (1.59) vw/vh ما تتقلّص مع zoom الصفحة (٩٢vh×١٫٣ = ١٢٠٪ من الشاشة): الحوارات تقسم عليه calc(92vh / var(--mz, 1)) */ }
  /* عند التكبير قد يزيد المحتوى عن الشاشة في بعض الألعاب: نسمح بتمرير الصفحة بدل ما ينقص منها شي */
  (function () { var st = document.createElement("style"); st.id = "majlis-zoom-css"; st.textContent = "html.majlis-zoomed body { overflow-y: auto !important; }"; (document.head || root).appendChild(st); })();
  applyZ();
  window.addEventListener("storage", function (e) { if (e.key === ZK) applyZ(); });
  window.MAJLIS_ZOOM = { min: ZMIN, max: ZMAX, get: getZ, set: function (z) { z = Math.max(ZMIN, Math.min(ZMAX, Math.round(z * 10) / 10)); try { localStorage.setItem(ZK, String(z)); } catch (e) {} applyZ(); return z; }, step: function (d) { return this.set(getZ() + d * ZSTEP); } };
})();
