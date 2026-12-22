/* «سين جيم» الجديدة — الواجهة (التلفزيون / جهاز واحد). تشتغل بس لو المفتاح مفتوح (js/sj-flag.js)، والمنطق كله بـ js/sj-core.js.
   ثلاث ضغطات للسؤال: افتح ← اكشف ← مين جاوب صح؟ ثم ترجع اللوحة لحالها. */
(function () {
  "use strict";
  var qs = new URLSearchParams(location.search);
  if (qs.has("room") || !(window.SJ_NEW && SJ_NEW.on)) return;
  var C = window.SJ_CORE, D = window.SJ_DATA, A = window.SJ_AUDIO, ART = window.SJ_ART, H = document.documentElement;
  H.classList.add("sj2");
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function get(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var K = { set: "sj2_settings_v1", match: "sj2_match_v1", old: "sj_settings_v1", used: "sj_used_v1", custom: "sj_custom_v1", backup: "sj2_backup_v1" };
  var COL = ["#2563c9", "#d9540b", "#15803d", "#8b3fd1"], FACE = ["falcon", "camel", "oryx", "jerboa"], NAMES = ["الفريق الأول", "الفريق الثاني", "الفريق الثالث", "الفريق الرابع"];
  var HELP = { two: ["②", "جاوب جوابين"], dbl: ["×2", "دبل النقاط"] };
  var still = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };

  /* نسخة احتياطية من بيانات الجهاز أول مرة (السجل والإعدادات القديمة) — النسخة الجديدة ما تمسحها، والقديمة تقراها مثل ما هي */
  if (!get(K.backup, null)) put(K.backup, { at: Date.now(), used: get(K.used, {}), settings: get(K.old, null) });

  /* ---------- البيانات ---------- */
  var custom = get(K.custom, null) || {}; if (!Array.isArray(custom.q)) custom.q = []; if (!Array.isArray(custom.cats)) custom.cats = [];
  var CATS = D.cats.concat(custom.cats), bank = C.Bank(D.questions.concat(custom.q));
  function cat(id) { for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return CATS[i]; return { id: id, name: id, icon: "❔" }; }
  function used() { return get(K.used, {}) || {}; }
  function mark(id) { var u = used(); u[id] = Date.now(); put(K.used, u); } // وقت آخر مشاهدة؛ القديمة تقرا أي قيمة كـ«انلعب»

  /* ---------- الإعدادات (المرحلة ٤ لها شاشتها؛ الحين من إعدادات المجلس واللعبة الحالية) ---------- */
  var set = (function () {
    var o = get(K.old, {}) || {}, n = get(K.set, {}) || {}, P = (window.MAJLIS_PREFS && MAJLIS_PREFS()) || {}, W = window.MAJLIS_WHO && MAJLIS_WHO();
    var names = W && W.names.length <= 4 ? W.names : P.teams ? P.teams : Array.isArray(o.names) && o.names.length >= 2 ? o.names : NAMES.slice(0, 2);
    var ids = CATS.map(function (c) { return c.id; }), cats = (Array.isArray(o.cats) ? o.cats : []).filter(function (c, i, a) { return ids.indexOf(c) >= 0 && a.indexOf(c) === i; }).slice(0, 6);
    return { names: names.slice(0, 4), cats: cats.length === 6 ? cats : ["ksa", "gen", "sport", "film", "geo", "islam"], len: n.len === 36 ? 36 : 18, time: "time" in n ? +n.time || 0 : { fast: 20, normal: 30, slow: 45 }[P.time] || +o.time || 30, diff: P.level || o.diff || "mix", sound: o.sound !== false, music: !!o.music };
  })();
  A.enable(set.sound);
  function saveSound() { var o = get(K.old, {}) || {}; o.sound = set.sound; o.music = set.music; put(K.old, o); }

  /* ---------- الحالة ---------- */
  var G = null, view = "home", modal = "", last = null, undoAt = 0, undoT = 0, T = { left: 0, run: false }, tick = Date.now(), lastSec = -1, focusCell = -1, changed = 0, shown = "", hit = null, note = "";
  function make(S) { G = C.Game(S, { bank: bank, used: used }); }
  function saved() { var m = get(K.match, null); return m && C.valid(m.S) ? m : null; }
  function save() { if (G) put(K.match, { S: G.S, left: T.left }); }

  /* ---------- الهيكل: الشريط والفرق ثابتين، واللوحة تبقى تحت السؤال — فالرجوع لها فوري ---------- */
  var root = document.createElement("div"); root.id = "sj2";
  root.innerHTML = '<div class="s2-top"><div class="bar-r s2-nav"></div><div class="s2-count" id="s2-count" role="status"></div><div class="s2-tools"><button type="button" class="s2-ic" data-a="sfx" id="s2-sfx"></button><button type="button" class="s2-ic" data-a="menu" aria-label="القائمة">☰</button></div></div>' +
    '<div class="s2-teams" id="s2-teams"></div><div class="s2-stage" id="s2-stage"><div class="s2-home" id="s2-home" hidden></div><div class="s2-board" id="s2-board" data-free-scroll hidden></div><div class="s2-q" id="s2-q" hidden></div><div class="s2-end" id="s2-end" hidden></div></div><div id="s2-modal"></div>';
  var app = document.getElementById("app"); app.parentNode.insertBefore(root, app); app.hidden = true;
  function $(id) { return document.getElementById("s2-" + id); }
  function show(el, on) { if (el.hidden === on) el.hidden = !on; }
  function team(t) { return G.S.teams[t]; }
  function face(t) { return '<i class="s2-face"><img src="img/av/' + (team(t).face || FACE[t]) + '.svg" alt=""></i>'; }
  function col(t) { return "--c:" + COL[t]; }

  function paintTop() {
    var S = G && G.S, on = view === "play", n = on ? G.left() - (S.phase === "q" || S.phase === "a" ? 1 : 0) : 0;
    H.setAttribute("data-s2", on ? S.phase : "home");
    var c = !on || S.phase === "end" ? "" : S.phase === "tie" ? "⚔️ سؤال الحسم" : "باقي <b>" + n + "</b><span> " + (n > 10 ? "سؤال" : "أسئلة") + "</span>";
    if ($("count").innerHTML !== c) $("count").innerHTML = c; show($("count"), !!c);
    $("sfx").textContent = set.sound ? "🔊" : "🔇"; $("sfx").setAttribute("aria-label", set.sound ? "كتم الصوت" : "تشغيل الصوت"); $("sfx").setAttribute("aria-pressed", String(!set.sound));
  }
  function paintTeams() {
    var on = view === "play" && G.S.phase !== "end", el = $("teams"); show(el, on); if (!on) return;
    el.setAttribute("data-n", G.S.teams.length);
    el.innerHTML = G.S.teams.map(function (tm, t) {
      return '<div class="s2-tm' + (G.S.phase !== "tie" && G.S.turn === t ? " on" : "") + '" style="' + col(t) + '">' + face(t) + '<div class="s2-nm"><b>' + esc(tm.name) + "</b><span>" + G.S.helps.map(function (k) { return '<i class="' + (tm.life[k] ? "off" : "") + '" title="' + HELP[k][1] + '">' + HELP[k][0] + "</i>"; }).join("") + '</span></div><div class="s2-sc" data-sc="' + t + '">' + tm.score + "</div></div>";
    }).join("");
  }
  /* عدّاد النقاط + فقاعة «+20» — ما توقف الضغطة اللي بعدها */
  function count(t, from, to, x2) {
    var el = document.querySelector('[data-sc="' + t + '"]'); if (!el || from === to) return;
    var card = el.parentNode, b = document.createElement("span"); b.className = "s2-plus"; b.textContent = (to > from ? "+" : "−") + Math.abs(to - from) + (x2 ? " ×2" : ""); card.appendChild(b); setTimeout(function () { b.remove(); }, 1300);
    if (still.matches) return; card.classList.add("gain"); var t0 = performance.now();
    (function step(n) { var k = Math.min(1, Math.max(0, (n - t0) / 450)); el.textContent = Math.round(from + (to - from) * k); if (k < 1 && el.isConnected) requestAnimationFrame(step); else el.textContent = to; })(t0);
  }

  /* ---------- اللوحة ---------- */
  function line() {
    var S = G.S, tm = team(S.turn);
    return '<div class="s2-line' + (Date.now() < undoAt ? " un" : "") + '"><p style="' + col(S.turn) + '">الدور على <b>' + esc(tm.name) + "</b><span>… اختاروا سؤال</span></p>" + (Date.now() < undoAt ? '<button type="button" class="s2-undo" data-a="undo"><i style="animation-duration:' + (undoAt - Date.now()) + 'ms"></i><span>↩ تراجع</span></button>' : "") + (note ? '<em role="status">' + esc(note) + "</em>" : "") + "</div>";
  }
  function paintBoard() {
    var S = G.S;
    $("board").innerHTML = line() + '<div class="s2-grid" data-per="' + S.per + '">' + S.cats.map(function (id) {
      var c = cat(id), a = ART(id, c.icon), left = G.catLeft(id), row = "", k;
      // العمود = الدرجة (سهل/متوسط/صعب)، وباللعبة الكاملة صفّين
      for (k = 0; k < S.per; k++) C.GRADES.forEach(function (g) {
        var ii = S.cells.map(function (x, i) { return x.c === id && x.p === g ? i : -1; }).filter(function (i) { return i >= 0; })[k], x = S.cells[ii];
        row += '<button type="button" class="s2-b g' + g + '" data-a="open" data-v="' + ii + '"' + (x.st ? ' disabled' + (x.by >= 0 ? ' data-by style="' + col(x.by) + '"' : "") : "") + ' aria-label="' + esc(c.name) + " " + g + " " + C.NAME[g] + (x.st ? " — انلعب" : "") + '"><b>' + g + "</b><small>" + C.NAME[g] + "</small></button>";
      });
      return '<section class="s2-cat' + (left ? "" : " done") + '" data-c="' + esc(id) + '"><div class="s2-art" style="background:' + a.bg + '">' + a.svg + (left ? "" : '<span class="s2-fin">انتهى</span>') + '</div><h3><span>' + esc(c.name) + '</span></h3><div class="s2-bs">' + row + "</div></section>";
    }).join("") + "</div>";
  }

  /* ---------- السؤال والإجابة (نفس البطاقة، فالسؤال يبقى فوق الإجابة) ---------- */
  function secs() { return Math.max(0, Math.ceil(T.left / 1000)); }
  function ring() { return !G.S.time || G.S.phase !== "q" ? "" : '<button type="button" class="s2-time' + (T.left <= 0 ? " out" : T.run ? "" : " hold") + '" id="s2-time" data-a="pause" style="--p:' + (T.left / (G.S.time * 1000)).toFixed(3) + '" aria-label="' + (T.run ? "وقّف الوقت" : "كمّل الوقت") + '"><b>' + secs() + "</b></button>"; }
  function paintQ() {
    var S = G.S, tie = S.phase === "tie", q = tie ? S.tie : G.cell(), rv = tie ? S.tie.rev : S.phase === "a", c = cat(q.c), a = ART(q.c, c.icon), cur = S.cur, t = S.turn, foot;
    var who = tie ? '<span class="s2-who tie">أول فريق يجاوب صح يفوز</span>' : '<span class="s2-who" style="' + col(t) + '">يجاوب: <b>' + esc(team(t).name) + "</b></span>";
    var head = '<header><span class="s2-from"><i style="background:' + a.bg + '">' + a.svg + "</i>" + esc(c.name) + '</span><span class="s2-gr g' + (tie ? 60 : q.p) + '">' + (tie ? "صعب" : "<b>" + q.p + "</b> " + C.NAME[q.p]) + "</span>" + (cur && cur.dbl ? '<span class="s2-x2">×2 دبل</span>' : "") + (cur && cur.two ? '<span class="s2-x2 b">المحاولة ' + cur.attempt + " من 2</span>" : "") + who + (rv ? "" : ring()) + "</header>";
    if (!rv) {
      var sw = G.canSwap && !tie && G.canSwap();
      foot = '<div class="s2-go"><button type="button" class="s2-cta" data-a="reveal">اكشف الإجابة</button></div>' + (tie ? '<div class="s2-more"><button type="button" class="s2-s" data-a="tiestat">🏅 بالإحصاء</button><button type="button" class="s2-s" data-a="tieshare">🤝 نخليها تعادل</button></div>' :
        '<div class="s2-more">' + S.helps.map(function (k) { return '<button type="button" class="s2-s help" data-a="help" data-v="' + k + '"' + (G.canHelp(k) ? "" : " disabled") + "><b>" + HELP[k][0] + "</b> " + HELP[k][1] + "</button>"; }).join("") + (cur.two && cur.attempt === 1 ? '<button type="button" class="s2-s bad" data-a="wrong">✘ الأولى غلط</button>' : "") +
        '<button type="button" class="s2-s" data-a="swap"' + (sw ? "" : " disabled") + '>🔄 بدّل السؤال <small>' + (S.swaps ? "باقي " + S.swaps : "خلصت") + "</small></button>" + (G.canClose() ? '<button type="button" class="s2-s" data-a="closeq">↩ رجوع للّوحة</button>' : "") + "</div>");
    } else {
      var L = tie ? G.leaders() : S.teams.map(function (_, i) { return i; });
      foot = '<p class="s2-ask">مين جاوب صح؟</p><div class="s2-aw" data-n="' + L.length + '">' + L.map(function (i) { return '<button type="button" class="s2-tb" data-a="award" data-v="' + i + '" style="' + col(i) + '">' + face(i) + "<span>" + esc(team(i).name) + "</span></button>"; }).join("") + '<button type="button" class="s2-tb no" data-a="award" data-v="-1"><span>محد جاوب</span></button></div>';
    }
    $("q").className = "s2-q" + (rv ? " rv" : "") + (cur && cur.dbl ? " dbl" : "");
    $("q").innerHTML = head + '<div class="s2-body"><div class="s2-qt" id="s2-qt"><span>' + esc(q.q) + "</span></div>" + (rv ? '<div class="s2-ans" id="s2-ans"><small>الإجابة</small><span>' + esc(q.a) + "</span></div>" : "") + "</div><footer>" + foot + "</footer>";
    fitAll();
  }
  /* أكبر خط يركب بمكانه بدون نزول ولا قص (أطول سؤال ١٠٢ حرف، والمضاف من المستخدم لين ٢٠٠) */
  function fit(box, max, min) {
    var el = box && box.querySelector("span"); if (!el) return; var lo = min, hi = max, k, v, cs = getComputedStyle(box), H = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom), W = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    for (k = 0; k < 7; k++) { v = (lo + hi) / 2; el.style.fontSize = v + "px"; if (el.offsetHeight <= H && el.scrollWidth <= W + 1) lo = v; else hi = v; }
    el.style.fontSize = Math.floor(lo) + "px";
  }
  function fitAll() { if ($("q").hidden) return; var tall = innerHeight > innerWidth, u = tall ? innerWidth * 1.7 : Math.min(innerWidth, innerHeight * 1.78), rv = $("ans"); fit($("qt"), u * (rv ? .033 : .05), 13); if (rv) fit(rv, u * .06, 15); }

  /* ---------- النتيجة (بسيطة الحين — شكلها النهائي بالمرحلة ٤) ---------- */
  function paintEnd() {
    var S = G.S, w = S.win, st = G.stats(), HN = window.MAJLIS_HONOR;
    if (HN) HN.record({ game: "sj", uid: S.id, winner: S.tie && S.tie.won != null ? team(S.tie.won).name : w >= 0 && G.leaders().length > 1 ? team(w).name : null, allowZero: w >= 0, standings: S.teams.map(function (t) { return { name: t.name, score: t.score }; }), awards: [] });
    $("end").innerHTML = '<div class="s2-win"' + (w >= 0 ? ' style="' + col(w) + '"' : "") + '><i class="win" hidden></i>' + (w >= 0 ? face(w) + "<h2>فاز " + esc(team(w).name) + "</h2>" : "<h2>تعادل</h2>") + (S.note ? "<p>" + esc(S.note) + "</p>" : S.tie && S.tie.won != null ? "<p>حسمها سؤال التعادل</p>" : "") + '<div class="s2-fs">' + S.teams.map(function (t, i) { return '<div style="' + col(i) + '"><span>' + esc(t.name) + "</span><b>" + t.score + "</b><small>" + t.correct + " صح</small></div>"; }).join("") + "</div><p>محد جاوب على " + st.none + ' من الأسئلة</p><div class="s2-more"><button type="button" class="s2-cta" data-a="start">جولة ثانية</button><button type="button" class="s2-s" data-a="undo">↩ تراجع</button><a class="s2-s" href="index.html" data-hub>رجوع للألعاب</a></div></div>';
  }
  function paintHome() {
    var m = saved();
    $("home").innerHTML = '<section class="mj-home" data-mjhome="sj"><h1 class="mj-title">سين جيم<small>فريقين و6 فئات، وكل ما صعب السؤال زادت نقاطه</small></h1>' +
      MAJLIS_HOME.acts({ key: "sj", wrap: "stack", resume: m ? { a: 'data-a="resume"', t: "نكمل اللعبة؟" } : null, start: { a: 'data-a="start"' }, more: [] }) + "</section>";
  }

  /* ---------- الرسم ---------- */
  function paint(from) {
    var S = G && G.S, ph = view === "play" ? S.phase : "home", isQ = ph === "q" || ph === "a" || ph === "tie";
    var key = ph + "|" + (S && isQ ? (S.cur ? S.cur.i + G.cell().id : S.tie.id + S.tie.rev) : ""); if (key !== shown) { shown = key; changed = Date.now(); }
    paintTop(); paintTeams();
    show($("home"), ph === "home"); show($("end"), ph === "end");
    if (ph === "home") paintHome(); if (ph === "end") paintEnd(); else $("end").innerHTML = "";
    if (ph === "board") paintBoard();
    show($("board"), ph === "board" || (isQ && !!from)); show($("q"), isQ);
    if (isQ) paintQ(); $("stage").scrollTop = 0; if (ph !== "q" || !from) $("board").classList.remove("under");
    if (from && isQ) grow(from);
    drawModal(); focus();
  }
  /* البطاقة تكبر لين تصير شاشة السؤال (transform/opacity بس) */
  function grow(r) {
    var q = $("q"), b = $("board"); b.classList.add("under");
    function end() { if (!q.hidden) b.hidden = true; b.classList.remove("under"); }
    if (still.matches || !q.animate) { end(); return; }
    var z = q.getBoundingClientRect(), s = "translate(" + (r.left + r.width / 2 - z.left - z.width / 2) + "px," + (r.top + r.height / 2 - z.top - z.height / 2) + "px) scale(" + (r.width / z.width) + "," + (r.height / z.height) + ")";
    q.animate([{ transform: s, opacity: .4 }, { transform: "none", opacity: 1 }], { duration: 240, easing: "cubic-bezier(.2,.8,.3,1)" }).onfinish = end; setTimeout(end, 320);
  }
  function focus() {
    if (modal) { var m = $("modal").querySelector("[data-f],button"); if (m) m.focus({ preventScroll: true }); return; }
    var ph = view === "play" ? G.S.phase : "home", el = null;
    if (ph === "board") el = root.querySelector('.s2-b[data-v="' + focusCell + '"]:not([disabled])') || (focusCell >= 0 && root.querySelector('.s2-cat[data-c="' + G.S.cells[focusCell].c + '"] .s2-b:not([disabled])')) || root.querySelector(".s2-b:not([disabled])");
    else if (ph === "q" || ph === "tie") el = root.querySelector('.s2-cta, .s2-tb'); else if (ph === "a") el = root.querySelector('.s2-tb[data-v="' + G.S.turn + '"]'); else el = root.querySelector("#s2-" + (ph === "end" ? "end" : "home") + " [data-a]");
    if (el) el.focus({ preventScroll: true });
  }

  /* ---------- النوافذ ---------- */
  function drawModal() {
    var h = "", S = G && G.S;
    if (modal === "menu") h = "<h2>القائمة</h2>" + (view === "play" ? '<div class="s2-adj"><p>تعديل النقاط</p>' + S.teams.map(function (t, i) { return '<div style="' + col(i) + '"><b>' + esc(t.name) + '</b><button type="button" data-a="adj" data-t="' + i + '" data-v="-10" aria-label="نقّص 10">−</button><output>' + t.score + '</output><button type="button" data-a="adj" data-t="' + i + '" data-v="10" aria-label="زوّد 10">+</button></div>'; }).join("") + "</div>" : "") +
      '<div class="s2-more">' + (view === "play" && G.canUndo() ? '<button type="button" class="s2-s" data-a="undo">↩ تراجع عن آخر سؤال</button>' : "") + '<button type="button" class="s2-s" data-a="music" aria-pressed="' + set.music + '">🎵 الموسيقى: ' + (set.music ? "شغّالة" : "مطفية") + '</button><button type="button" class="s2-s" data-a="fs">⛶ شاشة كاملة</button>' + (view === "play" && S.phase !== "end" ? '<button type="button" class="s2-s bad" data-a="askstop">إنهاء اللعبة</button>' : "") + '</div><button type="button" class="s2-cta sm" data-a="close" data-f>تم</button>';
    if (modal === "stop") h = '<h2>ننهي اللعبة؟</h2><p>تنحسب النتيجة الحين ونعلن الفايز.</p><div class="s2-more"><button type="button" class="s2-cta sm" data-a="close" data-f>لا، نكمل</button><button type="button" class="s2-s bad" data-a="stop">إيه، أنهوها</button></div>';
    var el = $("modal"), html = h ? '<div class="s2-back"><div class="s2-box" role="dialog" aria-modal="true">' + h + "</div></div>" : ""; if (el.innerHTML !== html) el.innerHTML = html;
  }

  /* ---------- الأفعال ---------- */
  function start() {
    if (window.MAJLIS_PASS && !MAJLIS_PASS.gate("sj")) return; // نفس قفل النسخة الحالية، ومرة وحدة عند بداية اللعبة بس
    var S = C.newGame({ teams: set.names.map(function (n, i) { return { name: n || NAMES[i], col: i, face: FACE[i] }; }), cats: set.cats, len: set.len, time: set.time, diff: set.diff }, bank, used());
    if (!S) return; make(S); view = "play"; modal = ""; undoAt = 0; focusCell = -1; note = S.old.length ? "خلصت الأسئلة الجديدة في: " + S.old.map(function (c) { return cat(c).name; }).join("، ") + " — نعيد الأقدم" : ""; T.run = false; A.play("intro"); save(); paint();
  }
  function resume() { var m = saved(); if (!m) return; make(m.S); T = { left: +m.left || 0, run: m.S.phase === "q" && +m.left > 0 }; view = "play"; undoAt = 0; lastSec = -1; paint(); }
  function clock() { T = { left: G.S.time * 1000, run: G.S.time > 0 }; lastSec = -1; }
  function open(i, el) {
    var card = el && el.closest(".s2-cat"), r = card && card.getBoundingClientRect(), x = G.open(i); if (!x.ok) return;
    mark(x.id); focusCell = i; undoAt = 0; note = ""; clock(); A.play("pick"); save(); paint(r);
  }
  function reveal() { if (!G.reveal().ok) return; T.run = false; A.play("reveal"); save(); paint(); }
  function award(t) {
    var b = t >= 0 ? team(t).score : 0, r = G.award(t); if (!r.ok) return; T.run = false;
    if (!r.tie) { undoAt = Date.now() + 5000; clearTimeout(undoT); undoT = setTimeout(function () { var u = root.querySelector(".s2-undo"); if (u) { var f = u === document.activeElement; u.remove(); if (f) focus(); } }, 5000); }
    if (G.S.phase === "tie") mark(G.S.tie.id);
    A.play(t < 0 ? "none" : r.x2 ? "dbl" : "correct"); if (G.S.phase === "end") { undoAt = 0; setTimeout(function () { A.play("win"); }, 350); }
    save(); paint(); if (t >= 0 && !r.tie) count(t, b, team(t).score, r.x2);
  }
  function undo() { var was = G.S.phase === "end"; if (!G.undo().ok) return; if (was) unhonor(G.S.id); undoAt = 0; modal = ""; view = "play"; T.run = false; A.play("tap"); save(); paint(); }
  function unhonor(uid) { var k = (window.MAJLIS_HONOR && MAJLIS_HONOR.KEY) || "majlis_honor", h = get(k, []); if (Array.isArray(h)) put(k, h.filter(function (e) { return !(e && e.uid === uid); })); }
  function goHome() { if (view === "play") { T.run = false; save(); if (G.S.phase === "end") put(K.match, null); } view = "home"; modal = ""; paint(); }

  function act(a, el) {
    var v = el.getAttribute("data-v"), r;
    switch (a) {
      case "start": start(); break;
      case "resume": resume(); break;
      case "home": goHome(); break;
      case "open": open(+v, el); break;
      case "reveal": reveal(); break;
      case "award": award(+v); break;
      case "undo": undo(); break;
      case "help": if (G.help(v).ok) { A.play(v === "dbl" ? "dbl" : "life"); save(); paint(); } break;
      case "wrong": if (G.wrong().ok) { clock(); A.play("wrong"); save(); paint(); } break;
      case "swap": r = G.swap(); if (r.ok) { mark(r.id); clock(); A.play("pick"); save(); paint(); } break;
      case "closeq": if (G.close().ok) { T.run = false; A.play("tap"); save(); paint(); } break;
      case "pause": if (T.left > 0) { T.run = !T.run; tick = Date.now(); A.play("tap"); save(); paintTime(true); } break;
      case "tieshare": if (G.tieSet(-1, "الفوز مشترك").ok) { save(); paint(); } break;
      case "tiestat": var st = G.stats(), d = MAJLIS_TIE.decide(G.leaders(), function (t) { return team(t).name; }, [{ label: "أكثر إجابات صحيحة", get: function (t) { return team(t).correct; } }, { label: "أطول سلسلة", get: function (t) { return st.streak[t]; } }]); G.tieSet(d.winner == null ? -1 : d.winner, d.note); A.play("win"); save(); paint(); break;
      case "menu": modal = "menu"; drawModal(); focus(); break;
      case "askstop": modal = "stop"; drawModal(); focus(); break;
      case "stop": modal = ""; undoAt = 0; G.stop(); if (G.S.phase === "tie") mark(G.S.tie.id); T.run = false; A.play("win"); save(); paint(); break;
      case "close": modal = ""; drawModal(); focus(); break;
      case "adj": var t = +el.getAttribute("data-t"), b = team(t).score; if (G.adjust(t, +v).ok) { save(); paintTeams(); count(t, b, team(t).score); var sel = '[data-a="adj"][data-t="' + t + '"][data-v="' + v + '"]'; drawModal(); var bt = $("modal").querySelector(sel); if (bt) bt.focus(); } break;
      case "sfx": set.sound = !set.sound; A.enable(set.sound); if (!set.sound) { set.music = false; A.music(false); } saveSound(); paintTop(); break;
      case "music": set.music = !set.music; A.music(set.music); saveSound(); drawModal(); break;
      case "fs": try { if (!document.fullscreenElement) { var p = H.requestFullscreen(); if (p && p.catch) p.catch(function () {}); } else document.exitFullscreen(); } catch (e) {} break;
    }
  }
  /* ضغطة مزدوجة: الثانية تقع على زر من الشاشة الجديدة (اكشف ← فريق). نفس المكان أو نفس المفتاح خلال ٣٥٠ms من تبديل الشاشة = ما تنحسب */
  document.addEventListener("click", function (e) {
    var el = e.target.closest && e.target.closest("[data-a]"); if (!el || el.disabled || el.tagName === "INPUT") return;
    if (/^(home-pill)/.test(el.className) && el.tagName === "A") return;
    var now = Date.now(), at = { x: e.clientX, y: e.clientY, k: e.detail === 0 };
    if (hit && now - changed < 350 && at.k === hit.k && (at.k || Math.abs(at.x - hit.x) + Math.abs(at.y - hit.y) < 60)) return;
    hit = at; A.unlock(); act(el.getAttribute("data-a"), el);
  });
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("[data-hub]")) try { if (window.parent === window) sessionStorage.setItem("majlis_started", "1"); } catch (x) {} });
  document.addEventListener("keydown", function (e) {
    var tag = (e.target.tagName || "").toLowerCase(), k = e.key; if (/^(input|textarea|select)$/.test(tag) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.repeat && (k === "Enter" || k === " ")) { e.preventDefault(); return; } // ضغطة مطوّلة ما تكمّل على زر الشاشة الجاية
    if (modal) { if (k === "Escape") { e.preventDefault(); modal = ""; drawModal(); focus(); } return; }
    if (view !== "play") return; var ph = G.S.phase, rv = ph === "a" || (ph === "tie" && G.S.tie.rev);
    if (k === " ") { if (!rv && (ph === "q" || ph === "tie")) { e.preventDefault(); if (Date.now() - changed > 150) reveal(); } else if (rv) e.preventDefault(); return; } // المسافة تكشف بس، وما تعطي نقاط
    if (rv && /^[0-4]$/.test(k)) { e.preventDefault(); if (k === "0") award(-1); else if (G.S.teams[+k - 1]) award(+k - 1); }
  });
  document.addEventListener("keyup", function (e) { if (e.key === " " && view === "play" && !modal && /^(q|a|tie)$/.test(G.S.phase) && e.target.tagName === "BUTTON") e.preventDefault(); });

  /* ---------- الوقت: ينبّه بس، ما يكشف ---------- */
  function paintTime(full) { var el = $("time"); if (!el) return; if (full) { el.outerHTML = ring(); el = $("time"); if (el) el.focus({ preventScroll: true }); return; } el.style.setProperty("--p", Math.max(0, T.left / (G.S.time * 1000)).toFixed(3)); var b = el.firstChild, s = String(secs()); if (b.textContent !== s) b.textContent = s; el.classList.toggle("low", T.left > 0 && T.left <= 5000); }
  setInterval(function () {
    var n = Date.now(), d = Math.min(500, n - tick); tick = n; if (view !== "play" || !G || G.S.phase !== "q" || !T.run || modal) return;
    T.left = Math.max(0, T.left - d); var s = secs();
    if (!T.left) { T.run = false; A.play("timeout"); save(); var el = $("time"); if (el) { el.className = "s2-time out"; el.style.setProperty("--p", 0); el.firstChild.textContent = "0"; } return; }
    if (s !== lastSec) { lastSec = s; if (s <= 5) A.play("urgent"); if (s % 3 === 0) save(); } paintTime();
  }, 200);
  addEventListener("resize", function () { clearTimeout(fitAll.t); fitAll.t = setTimeout(fitAll, 80); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAll);
  if (window.MAJLIS_PASS && MAJLIS_PASS.sets) try { MAJLIS_PASS.sets("sj", 354, 354); } catch (e) {}
  window.SJ2 = { get G() { return G; }, get T() { return T; }, set: set, start: start, resume: resume, paint: paint, make: function (S) { make(S); view = "play"; paint(); } };
  var m0 = saved(); if (m0 && m0.S.phase === "end") resume(); else paint(); // تحديث الصفحة على النتيجة يرجّع النتيجة، وغيرها «نكمل اللعبة؟»
})();
