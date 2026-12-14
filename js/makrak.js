/* مكرك — برنامج مسابقات بشاشة وحدة (صفحة خارجية تجريبية). ES5 داخل IIFE.
 * لا حكم بشري: كل لعبة تتصحح تلقائياً. التخزين: makrak_cfg_v1 (الإعدادات) و makrak_seen_v1 (اللي طلع قبل). */
(function () {
  "use strict";
  var root = document.getElementById("mk");
  var COLORS = ["#ff6b6b", "#4cc3ff", "#ffc83d", "#2fd27e", "#c77dff", "#ff9f43"];
  var LVN = ["", "سهل", "متوسط", "صعب", "خبير"];
  var S = { scr: "home", mode: "ind", count: 3, names: [], level: 2, n: 5, sel: [], rnd: false, ents: [], plan: [], gi: 0, g: null, armed: {}, gain: null, final: false, tb: null, tm: 0, buzz: null };

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function shuf(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function ls(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return null; }
  function stopT() { if (S.tm) { clearTimeout(S.tm); S.tm = 0; } }
  function later(fn, ms) { stopT(); S.tm = setTimeout(function () { S.tm = 0; fn(); }, ms); }

  /* ---------- اختيار محتوى بدون تكرار ---------- */
  function pick(list, key, n, lv, extra) {
    var seen = ls("makrak_seen_v1") || {}, sk = seen[key] || [];
    var want = Math.min(lv, 3);
    var c = list.filter(function (x) { return !extra || extra(x); });
    var fresh = c.filter(function (x) { return sk.indexOf(x.id) < 0; });
    if (fresh.length < n) { sk = []; fresh = c; }
    fresh = shuf(fresh).sort(function (a, b) { return Math.abs((a.l || 2) - want) - Math.abs((b.l || 2) - want) + (Math.random() - .5) * 1.5; });
    var out = fresh.slice(0, n);
    out.forEach(function (x) { sk.push(x.id); });
    seen[key] = sk; ls("makrak_seen_v1", seen);
    return out;
  }
  function withIds(arr, pre) { return arr.map(function (x, i) { x.id = x.id || (pre + i); return x; }); }
  var FACTS = null, ODD = null, PERS = null;
  function lazy() { if (!FACTS) { FACTS = withIds(window.MK_FACTS, "f"); ODD = withIds(window.MK_ODD, "o"); PERS = withIds(window.MK_PERSONAL, "p"); } }

  /* ---------- مولّدات ---------- */
  function mcItem(prompt, opts, ans, extra) { var o = { prompt: prompt, opts: opts, ans: ans }; for (var k in extra) o[k] = extra[k]; return o; }
  function shuffleOpts(texts, ansText) { var o = shuf(texts); return { o: o, a: o.indexOf(ansText) }; }

  function genQuiz(n, lv) {
    return pick(JW_BANK.quiz, "quiz", n, lv).map(function (x) { var s = shuffleOpts(x.o, x.o[0]); return { q: x.q, o: s.o, a: s.a }; });
  }
  function genSnap(n, lv) {
    var all = JW_BANK.snap.filter(function (x) { return x.k === "zoom"; });
    return pick(all, "snap", n, lv).map(function (x) {
      var others = shuf(all.filter(function (y) { return y.a !== x.a; })).slice(0, 3).map(function (y) { return y.a; });
      var s = shuffleOpts(others.concat([x.a]), x.a);
      return { e: x.e, a: x.a, o: s.o, ai: s.a };
    });
  }
  function genLiar(n, lv) {
    lazy();
    var out = [];
    var falses = pick(FACTS, "liarF", n, lv, function (x) { return !x.ok; });
    var trues = pick(FACTS, "liarT", n * 2, lv, function (x) { return x.ok; });
    for (var i = 0; i < falses.length; i++) {
      var st = shuf([falses[i], trues[i * 2], trues[i * 2 + 1]]);
      out.push(mcItem("وحدة من هالعبارات غلط — مين الكذاب؟", st.map(function (x) { return x.t; }), st.indexOf(falses[i]), { pts: 150, why: falses[i].why }));
    }
    return out;
  }
  function genPuzzle(n, lv) {
    lazy();
    var out = [], types = shuf(["odd", "seq", "math"]);
    for (var i = 0; i < n; i++) {
      var t = types[i % 3], it;
      if (t === "odd") {
        var o = pick(ODD, "odd", 1, lv)[0];
        it = mcItem("وش العنصر المختلف؟", o.o, o.i, { pts: 120, why: o.why });
      } else if (t === "seq") {
        var a = 2 + Math.floor(Math.random() * 8), d, ser = [], next;
        if (lv <= 1) { d = 2 + Math.floor(Math.random() * 4); for (var k = 0; k < 4; k++) ser.push(a + d * k); next = a + d * 4; }
        else if (lv === 2) { d = 2 + Math.floor(Math.random() * 2); for (k = 0; k < 4; k++) ser.push(a * Math.pow(d, k)); next = a * Math.pow(d, 4); }
        else { for (k = 1; k <= 4; k++) ser.push(k * k + a); next = 25 + a; }
        var ds = {}; ds[next] = 1;
        [next + 2, next - 2, next + 5, next - 3, next + 10, next * 2].forEach(function (x) { if (x > 0 && Object.keys(ds).length < 4) ds[x] = 1; });
        var s = shuffleOpts(Object.keys(ds).map(String), String(next));
        it = mcItem("كمّل المتسلسلة: " + ser.join("، ") + "، ؟", s.o, s.a, { pts: 120, why: "الجواب " + next });
      } else {
        var x = 3 + Math.floor(Math.random() * 8), y = 2 + Math.floor(Math.random() * 7), z = 2 + Math.floor(Math.random() * 6), r = x * y + z;
        var dm = {}; dm[r] = 1;
        [r + 1, r - 1, r + 10, r - 10, x + y + z, (x + y) * z].forEach(function (v) { if (v > 0 && Object.keys(dm).length < 4) dm[v] = 1; });
        var s2 = shuffleOpts(Object.keys(dm).map(String), String(r));
        it = mcItem(x + " × " + y + " + " + z + " = ؟", s2.o, s2.a, { pts: 100, why: "الجواب " + r });
      }
      out.push(it);
    }
    return out;
  }
  function genMemory(n, lv) {
    var out = [], size = [4, 4, 6, 8, 10][lv] || 6;
    for (var i = 0; i < n; i++) {
      var pool = shuf(window.MK_EMOJI), shown = pool.slice(0, size), absent = pool[size];
      var texts = shuf(shown.slice(0, 3).concat([absent])), a = texts.indexOf(absent);
      out.push(mcItem("أي رمز ما كان بالشاشة؟", texts, a, { pts: 120, why: "الرمز اللي ما كان موجود: " + absent, show: shown, secs: lv >= 4 ? 3 : 4 }));
    }
    return out;
  }

  /* ---------- الألعاب ---------- */
  var GAMES = {};
  function mcGame(key, name, icon, desc, gen) {
    GAMES[key] = {
      name: name, icon: icon, desc: desc,
      init: function (n, lv) { return { items: gen(Math.max(2, n), lv), i: 0, ph: "ask", sel: -1, pts: zeros(n), over: false, kind: "mc" }; }
    };
  }
  function zeros(n) { var a = []; for (var i = 0; i < n; i++) a.push(0); return a; }

  mcGame("liar", "مين الكذاب؟", "🕵️", "ثلاث عبارات وحدة منها غلط — كل واحد بدوره يكشف الكذاب", genLiar);
  mcGame("puzzle", "لغز الفريق", "🧩", "عنصر مختلف، متسلسلة، أو حسبة سريعة — كل واحد بدوره", genPuzzle);
  mcGame("memory", "ذاكرة خاطفة", "🧠", "رموز تظهر ثواني وتختفي — أي رمز ما كان موجود؟", genMemory);

  GAMES.buzz = { name: "الجرس الأسرع", icon: "🔔", desc: "أسرع واحد يضغط جرسه ويجاوب — الغلط يفتح السرقة", init: function (n, lv) { return { kind: "buzz", mode: "quiz", items: genQuiz(3, lv), i: 0, ph: "wait", locked: [], who: -1, pts: zeros(n), over: false, wrongs: 0 }; } };
  GAMES.reveal = { name: "الصورة تتكشف", icon: "🔍", desc: "صورة تتوضح شوي شوي — كل ما بكرت بالجرس زادت نقاطك", init: function (n, lv) { return { kind: "buzz", mode: "reveal", items: genSnap(3, lv), i: 0, ph: "wait", step: 0, locked: [], who: -1, pts: zeros(n), over: false, wrongs: 0, lv: lv }; } };

  GAMES.order = {
    name: "رتبها صح", icon: "🔢", desc: "رتّب البطاقات صح — نقطة لكل مكان صح ومكافأة للترتيب الكامل",
    init: function (n, lv) {
      var items = pick(window.RT_QUESTIONS, "order", n, lv, function (q) { return q.items.length >= 4 && q.items.length <= 5; }).map(function (q) {
        var idx = q.items.map(function (_, i) { return i; }), sh = shuf(idx), tries = 0;
        while (sh.join() === idx.join() && tries++ < 9) sh = shuf(idx);
        return { q: q, sh: sh };
      });
      return { kind: "order", items: items, i: 0, cur: [], ph: "ask", pts: zeros(n), over: false };
    }
  };
  GAMES.estimate = {
    name: "عينك ميزان", icon: "📏", desc: "كل واحد يكتب تقديره بسرّية — الأقرب يكسب أكثر",
    init: function (n, lv) {
      var it = pick(JW_BANK.num, "num", 1, lv)[0];
      return { kind: "est", item: it, i: 0, vals: [], ph: "cover", pts: zeros(n), over: false, err: "", idxs: null };
    }
  };
  GAMES.knows = {
    name: "مين يعرف الثاني؟", icon: "🤝", desc: "واحد يختار سرّاً والباقي يخمّنون اختياره",
    init: function (n, lv) {
      lazy();
      var rounds = Math.min(n, 3);
      return { kind: "knows", items: pick(PERS, "pers", rounds, 2), r: 0, ph: "pass", guessers: [], gi: 0, pick: -1, guesses: [], pts: zeros(n), over: false };
    }
  };
  var KEYS = ["buzz", "reveal", "memory", "order", "estimate", "liar", "puzzle", "knows"];

  /* ---------- عرض عام ---------- */
  function chip(i, turn) {
    var e = S.ents[i];
    return '<span class="ent' + (turn === i ? " turn" : "") + '"><i class="dot" style="background:' + e.c + '"></i>' + esc(e.n) + ' <b>' + e.score + '</b></span>';
  }
  function vault(turn) {
    var h = '<div class="vault" aria-label="رصيد لمّة">';
    for (var i = 0; i < S.ents.length; i++) h += chip(i, turn);
    return h + "</div>";
  }
  function top(turn) {
    var inGame = S.scr !== "home" && S.scr !== "setup" && S.scr !== "lib";
    return '<div class="top"><h3>مكرك 🎮</h3>' + (inGame ? '<span class="sub">💰 رصيد لمّة' + (S.final ? ' · <span class="fin">الجولة الحاسمة 🔥 ×٢</span>' : "") + '</span>' + vault(turn) : "") + '</div>';
  }
  function frame(inner, turn) { root.innerHTML = top(turn) + '<section class="stage">' + inner + "</section>"; }

  function overView(g) {
    var rows = "", max = Math.max.apply(null, g.pts);
    for (var i = 0; i < S.ents.length; i++) rows += '<div class="r' + (g.pts[i] === max && max > 0 ? " win" : "") + '"><span><i class="dot" style="display:inline-block;background:' + S.ents[i].c + '"></i> ' + esc(S.ents[i].n) + '</span><b>+' + g.pts[i] + "</b></div>";
    return '<h2>نتيجة اللعبة</h2><div class="rows">' + rows + '</div><button class="pri" data-a="gdone">تمام ← الرصيد</button>';
  }
  function optsHtml(o, cls, ans, sel, act) {
    var h = '<div class="opts">';
    for (var i = 0; i < o.length; i++) {
      var c = "";
      if (ans !== undefined && ans !== null) c = i === ans ? "right" : (i === sel ? "wrong" : "dim");
      h += '<button class="' + c + '" data-a="' + act + '" data-v="' + i + '"' + (ans !== undefined && ans !== null ? " disabled" : "") + ">" + esc(o[i]) + "</button>";
    }
    return h + "</div>";
  }

  /* ---------- شاشات اللعبة ---------- */
  function gameView() {
    var g = S.g, key = S.plan[S.gi], def = GAMES[key];
    var head = '<div class="sub">' + def.icon + " " + def.name + " · لعبة " + (S.gi + 1) + "/" + S.plan.length + "</div>";
    if (g.over) { frame(head + overView(g)); return; }
    var n = S.ents.length;

    if (g.kind === "mc") {
      var it = g.items[g.i], ei = g.i % n, who = '<h3>دور <span style="color:' + S.ents[ei].c + '">' + esc(S.ents[ei].n) + "</span></h3>";
      if (g.ph === "show") {
        var cols = Math.ceil(Math.sqrt(it.show.length)), cells = it.show.map(function (e) { return "<span>" + e + "</span>"; }).join("");
        frame(head + who + '<p class="q">احفظوا الرموز!</p><div class="memgrid" style="grid-template-columns:repeat(' + cols + ',auto)">' + cells + '</div><div class="bar"><i style="width:100%;transition:width ' + it.secs + 's linear" id="mkbar"></i></div>', ei);
        setTimeout(function () { var b = document.getElementById("mkbar"); if (b) b.style.width = "0%"; }, 30);
        return;
      }
      if (g.ph === "ask") { frame(head + who + '<p class="q">' + esc(it.prompt) + "</p>" + optsHtml(it.opts, "", null, -1, "mc"), ei); return; }
      var ok = g.sel === it.ans;
      frame(head + who + '<p class="q">' + esc(it.prompt) + "</p>" + optsHtml(it.opts, "", it.ans, g.sel, "mc") +
        '<p class="' + (ok ? "" : "sub") + '">' + (ok ? "✅ صح! +" + it.pts : "❌ غلط") + " — " + esc(it.why || "") + '</p><button class="pri" data-a="mcnext">التالي</button>', ei);
      return;
    }

    if (g.kind === "buzz") {
      var q = g.items[g.i], rev = g.mode === "reveal", body;
      var prog = "سؤال " + (g.i + 1) + "/" + g.items.length;
      if (rev) {
        var st = g.ph === "fb" ? 4 : g.step;
        body = '<span class="zwrap"><span class="zoom" style="filter:blur(' + ((4 - st) * 7) + 'px);transform:scale(' + (1 + (4 - st) * .35) + ')">' + q.e + "</span></span>";
      } else body = '<p class="q">' + esc(q.q) + "</p>";
      var opts = q.o;
      if (g.ph === "wait") {
        var bz = '<div class="buzzers">';
        for (var i = 0; i < n; i++) bz += '<button style="background:' + S.ents[i].c + '" data-a="buzz" data-v="' + i + '"' + (g.locked.indexOf(i) >= 0 ? " disabled" : "") + ">🔔 " + esc(S.ents[i].n) + " <small>(" + (i + 1) + ")</small></button>";
        bz += "</div>";
        frame(head + '<div class="sub">' + prog + (rev ? " · النقاط الحين: " + Math.max(100, 500 - g.step * 100) : "") + "</div>" + body + '<p class="sub">' + (g.msg || "اضغط جرسك أول ما تعرف!") + "</p>" + bz);
        return;
      }
      if (g.ph === "ans") {
        frame(head + body + '<h3>جواب <span style="color:' + S.ents[g.who].c + '">' + esc(S.ents[g.who].n) + "</span></h3>" + optsHtml(opts, "", null, -1, "bans"), g.who);
        return;
      }
      var good = g.res === "ok";
      frame(head + body + optsHtml(opts, "", rev ? q.ai : q.a, g.sel, "bans") + '<p>' + (good ? "✅ " + esc(S.ents[g.who].n) + " +" + g.got : "ما أحد جابها") + "</p>" +
        '<button class="pri" data-a="bnext">' + (g.i + 1 >= g.items.length ? "إنهاء" : "التالي") + "</button>");
      return;
    }

    if (g.kind === "order") {
      var o = g.items[g.i], ent = g.i % n, qq = o.q, cardsH = "";
      who = '<h3>دور <span style="color:' + S.ents[ent].c + '">' + esc(S.ents[ent].n) + "</span></h3>";
      var rule = '<p class="q">' + esc(qq.title) + '</p><p class="sub">' + esc(qq.rule || "") + (qq.top ? " · فوق: " + esc(qq.top) : "") + (qq.bottom ? " · تحت: " + esc(qq.bottom) : "") + "</p>";
      if (g.ph === "ask") {
        o.sh.forEach(function (idx) { var used = g.cur.indexOf(idx) >= 0; cardsH += '<button class="' + (used ? "done" : "") + '" data-a="oc" data-v="' + idx + '"' + (used ? " disabled" : "") + ">" + (used ? (g.cur.indexOf(idx) + 1) + ". " : "") + esc(qq.items[idx][0]) + "</button>"; });
        frame(head + who + rule + '<div class="ord">' + cardsH + '</div><div class="row"><button data-a="oundo"' + (g.cur.length ? "" : " disabled") + ">↩ تراجع</button></div>", ent);
      } else {
        var corr = qq.items.map(function (x, i) { return (i + 1) + ". " + esc(x[0]); }).join("</div><div class=\"r\">");
        frame(head + who + rule + '<div class="rows"><div class="r">' + corr + '</div></div><p>أماكن صح: ' + g.hit + " من " + qq.items.length + " → +" + g.got + '</p><button class="pri" data-a="onext">التالي</button>', ent);
      }
      return;
    }

    if (g.kind === "est") {
      var it2 = g.item, tl = g.idxs || S.ents.map(function (_, i) { return i; });
      var qline = '<p class="q">' + esc(it2.q) + (it2.u ? ' <span class="sub">(' + esc(it2.u) + ")</span>" : "") + "</p>";
      if (g.ph === "cover") { var e = tl[g.i]; frame(head + qline + '<div class="cover"><h3>مرّر الشاشة لـ <span style="color:' + S.ents[e].c + '">' + esc(S.ents[e].n) + '</span></h3><p class="sub">ما أحد يطالع!</p><br><button class="pri" data-a="eready">أنا جاهز</button></div>', e); return; }
      if (g.ph === "in") { e = tl[g.i]; frame(head + qline + '<div class="cover"><h3>تقدير ' + esc(S.ents[e].n) + '</h3><input type="text" inputmode="decimal" id="mkval" autocomplete="off" aria-label="تقديرك"><p class="sub" style="color:#ff9">' + esc(g.err) + '</p><br><button class="pri" data-a="esend">تثبيت</button></div>', e); return; }
      var rows2 = "";
      g.rank.forEach(function (r) {
        var d = r.v - it2.a, tx = d === 0 ? "بالضبط! 🎯" : (d > 0 ? "أعلى بـ " : "أقل بـ ") + fmt(Math.abs(d));
        rows2 += '<div class="r' + (r.pts === g.top ? " win" : "") + '"><span>' + esc(S.ents[r.e].n) + " — " + fmt(r.v) + '</span><span class="sub">' + tx + "</span><b>+" + r.pts + "</b></div>";
      });
      frame(head + qline + '<h2>الجواب: ' + fmt(it2.a) + (it2.u ? " " + esc(it2.u) : "") + '</h2><div class="rows">' + rows2 + '</div><button class="pri" data-a="eend">' + (S.tb ? "كمّل" : "إنهاء") + "</button>");
      return;
    }

    if (g.kind === "knows") {
      var qi = g.items[g.r], owner = g.r % n, ow = S.ents[owner], qtxt = "عن " + ow.n + ": " + qi.q;
      var hd = head + '<div class="sub">جولة ' + (g.r + 1) + "/" + g.items.length + "</div>";
      if (g.ph === "pass") { frame(hd + '<div class="cover"><h3>مرّر الشاشة لـ <span style="color:' + ow.c + '">' + esc(ow.n) + '</span></h3><p class="sub">تختار سرّاً — الباقي بيخمّنون</p><br><button class="pri" data-a="kpass">أنا جاهز</button></div>', owner); return; }
      if (g.ph === "pick") { frame(hd + '<p class="q">' + esc(qi.q) + "</p>" + optsHtml(qi.o, "", null, -1, "kpick"), owner); return; }
      if (g.ph === "gcover") { var ge = g.guessers[g.gi]; frame(hd + '<div class="cover"><h3>دور <span style="color:' + S.ents[ge].c + '">' + esc(S.ents[ge].n) + '</span> يخمّن</h3><br><button class="pri" data-a="kgo">جاهز</button></div>', ge); return; }
      if (g.ph === "guess") { ge = g.guessers[g.gi]; frame(hd + '<p class="q">' + esc(qtxt) + "</p>" + optsHtml(qi.o, "", null, -1, "kguess"), ge); return; }
      var rr = g.guessers.map(function (e2, i) { var hit = g.guesses[i] === g.pick; return '<div class="r' + (hit ? " win" : "") + '"><span>' + esc(S.ents[e2].n) + " — " + esc(qi.o[g.guesses[i]]) + "</span><b>" + (hit ? "✅ +100" : "❌") + "</b></div>"; }).join("");
      frame(hd + '<p class="q">' + esc(qtxt) + '</p><h3>اختار ' + esc(ow.n) + ": " + esc(qi.o[g.pick]) + '</h3><div class="rows">' + rr + '</div><button class="pri" data-a="knext">' + (g.r + 1 >= g.items.length ? "إنهاء" : "الجولة الجاية") + "</button>");
      return;
    }
  }
  function fmt(x) { return Number(x).toLocaleString("ar-EG", { maximumFractionDigits: 2 }); }

  /* ---------- منطق الألعاب ---------- */
  function startItemMc() { var g = S.g, it = g.items[g.i]; g.sel = -1; if (it.show) { g.ph = "show"; later(function () { g.ph = "ask"; render(); }, it.secs * 1000); } else g.ph = "ask"; }
  function revealTick() {
    var g = S.g; if (g.kind !== "buzz" || g.mode !== "reveal" || g.ph !== "wait") return;
    later(function () {
      if (g.step < 4) { g.step++; render(); revealTick(); } else { g.res = "none"; g.sel = -1; g.ph = "fb"; render(); }
    }, 3000);
  }
  function buzzStart() { var g = S.g; g.ph = "wait"; g.locked = []; g.who = -1; g.step = 0; g.wrongs = 0; g.msg = ""; g.res = ""; g.sel = -1; revealTick(); }

  var ACT = {
    mc: function (v) {
      var g = S.g, it = g.items[g.i]; if (g.ph !== "ask") return;
      g.sel = +v; g.ph = "fb"; if (g.sel === it.ans) g.pts[g.i % S.ents.length] += it.pts;
    },
    mcnext: function () { var g = S.g; g.i++; if (g.i >= g.items.length) { g.over = true; return; } startItemMc(); },
    buzz: function (v) { var g = S.g; v = +v; if (g.ph !== "wait" || g.locked.indexOf(v) >= 0) return; stopT(); g.who = v; g.ph = "ans"; },
    bans: function (v) {
      var g = S.g, q = g.items[g.i], rev = g.mode === "reveal", ans = rev ? q.ai : q.a; v = +v; if (g.ph !== "ans") return;
      g.sel = v;
      if (v === ans) {
        g.got = rev ? Math.max(100, 500 - g.step * 100) : (g.wrongs ? 50 : 100);
        if (rev && g.wrongs) g.got = Math.max(50, Math.round(g.got / 2));
        g.pts[g.who] += g.got; g.res = "ok"; g.ph = "fb";
      } else {
        g.locked.push(g.who); g.wrongs++;
        if (g.locked.length >= S.ents.length) { g.res = "none"; g.ph = "fb"; }
        else { g.msg = "❌ " + S.ents[g.who].n + " غلط — الباقي يسرقها!"; g.ph = "wait"; g.who = -1; g.sel = -1; revealTick(); }
      }
    },
    bnext: function () { var g = S.g; g.i++; if (g.i >= g.items.length) { g.over = true; return; } buzzStart(); },
    oc: function (v) {
      var g = S.g, o = g.items[g.i]; if (g.ph !== "ask") return; v = +v; if (g.cur.indexOf(v) >= 0) return; g.cur.push(v);
      if (g.cur.length === o.q.items.length - 1) { for (var i = 0; i < o.sh.length; i++) if (g.cur.indexOf(o.sh[i]) < 0) { g.cur.push(o.sh[i]); break; } }
      if (g.cur.length === o.q.items.length) {
        var hit = 0; g.cur.forEach(function (x, p) { if (x === p) hit++; });
        g.hit = hit; g.got = hit * 20 + (hit === g.cur.length ? 50 : 0); g.pts[g.i % S.ents.length] += g.got; g.ph = "fb";
      }
    },
    oundo: function () { S.g.cur.pop(); },
    onext: function () { var g = S.g; g.i++; if (g.i >= g.items.length) { g.over = true; return; } g.cur = []; g.ph = "ask"; },
    eready: function () { S.g.ph = "in"; S.g.err = ""; },
    esend: function () {
      var g = S.g, el = document.getElementById("mkval"), raw = (el ? el.value : "").replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); }).replace(/[,،\s]/g, "").replace("٫", "."), v = parseFloat(raw);
      if (!raw || isNaN(v)) { g.err = "اكتب رقم"; return; }
      g.vals.push(v); g.i++;
      var tl = g.idxs || S.ents.map(function (_, i) { return i; });
      if (g.i >= tl.length) {
        var a = g.item.a, arr = tl.map(function (e, k) { return { e: e, v: g.vals[k], err: Math.abs(g.vals[k] - a) / Math.max(Math.abs(a), 1) }; });
        arr.sort(function (x, y) { return x.err - y.err; });
        var table = [100, 70, 50, 30, 20, 10], rank = 0;
        arr.forEach(function (r, k) { if (k > 0 && r.err > arr[k - 1].err + 1e-12) rank = k; r.pts = table[Math.min(rank, 5)]; });
        g.rank = arr; g.top = arr[0].pts; g.tieTop = arr.filter(function (r) { return r.err === arr[0].err; }).map(function (r) { return r.e; });
        arr.forEach(function (r) { g.pts[r.e] += r.pts; });
        g.ph = "rev";
      } else g.ph = "cover";
    },
    eend: function () {
      var g = S.g;
      if (S.tb) { tbDone(g); return; }
      g.over = true;
    },
    kpass: function () { S.g.ph = "pick"; },
    kpick: function (v) {
      var g = S.g, n = S.ents.length, owner = g.r % n; g.pick = +v;
      g.guessers = S.ents.map(function (_, i) { return i; }).filter(function (i) { return i !== owner; }); g.gi = 0; g.guesses = []; g.ph = "gcover";
    },
    kgo: function () { S.g.ph = "guess"; },
    kguess: function (v) {
      var g = S.g; v = +v; g.guesses.push(v); if (v === g.pick) g.pts[g.guessers[g.gi]] += 100;
      g.gi++; g.ph = g.gi >= g.guessers.length ? "rev" : "gcover";
    },
    knext: function () { var g = S.g; g.r++; if (g.r >= g.items.length) { g.over = true; return; } g.ph = "pass"; }
  };

  /* ---------- مسار الجلسة ---------- */
  function playGame() {
    var key = S.plan[S.gi], n = S.ents.length;
    S.g = GAMES[key].init(n, S.level);
    if (S.g.kind === "mc") startItemMc();
    if (S.g.kind === "buzz") buzzStart();
    S.scr = "play"; render();
  }
  function applyGame() {
    var g = S.g, n = S.ents.length, mult = S.final ? 2 : 1, gain = [], mx = Math.max.apply(null, g.pts);
    for (var i = 0; i < n; i++) {
      var p = g.pts[i];
      if (S.armed[i]) { p = (p === mx && mx > 0) ? p * 2 : 0; S.ents[i].card = false; }
      gain.push(p * mult); S.ents[i].score += p * mult;
    }
    S.armed = {}; S.gain = gain;
  }
  function tbDone(g) {
    var winners = g.tieTop;
    if (winners.length === 1) { S.tb = null; S.winner = winners; S.scr = "end"; return; }
    S.tb = { idxs: winners }; startTb();
  }
  function startTb() {
    var g = GAMES.estimate.init(S.ents.length, 3); g.idxs = S.tb.idxs; S.g = g; S.final = false; S.scr = "tb";
  }

  /* ---------- الشاشات ---------- */
  function homeView() {
    root.innerHTML = '<section class="stage"><h1>مكرك 🎮💰</h1><p class="q">برنامج مسابقات بشاشة وحدة — ألعاب قصيرة، أدوار، ورصيد لمّة مشترك</p>' +
      '<button class="pri" data-a="tosetup">ابدأ</button><p class="note">صفحة تجريبية خارجية — بدون حكم: كل اللعب يتصحح تلقائياً</p></section>';
  }
  function setupView() {
    var n = S.count, h = '<section class="stage"><h2>مين بيلعب؟</h2>' +
      '<div class="row"><button data-a="mode" data-v="ind"' + (S.mode === "ind" ? ' class="pri"' : "") + '>👤 لاعبين</button><button data-a="mode" data-v="team"' + (S.mode === "team" ? ' class="pri"' : "") + ">👥 فرق</button></div>" +
      '<div class="row"><button data-a="cnt" data-v="-1" aria-label="أقل">−</button><h3>' + n + " " + (S.mode === "ind" ? "لاعبين" : "فرق") + '</h3><button data-a="cnt" data-v="1" aria-label="أكثر">+</button></div><div class="nm">';
    for (var i = 0; i < n; i++) h += '<label><span class="sub" style="color:' + COLORS[i] + '">● ' + (S.mode === "ind" ? "لاعب " : "فريق ") + (i + 1) + '</span><input type="text" data-nm="' + i + '" maxlength="14" value="' + esc(S.names[i] || "") + '"></label>';
    h += '</div><h3>الصعوبة: ' + LVN[S.level] + '</h3><div class="row">';
    for (i = 1; i <= 4; i++) h += '<button data-a="lvl" data-v="' + i + '"' + (S.level === i ? ' class="pri"' : "") + ">" + LVN[i] + "</button>";
    h += '</div><button class="pri" data-a="tolib">التالي: اختيار الألعاب</button></section>';
    root.innerHTML = h;
  }
  function libView() {
    var h = '<section class="stage"><h2>اختاروا الألعاب</h2><div class="row"><button data-a="gn" data-v="-1" aria-label="أقل">−</button><h3>' + S.n + ' ألعاب</h3><button data-a="gn" data-v="1" aria-label="أكثر">+</button><button data-a="rand">🎲 عشوائي</button></div><div class="cards">';
    KEYS.forEach(function (k) {
      var d = GAMES[k], on = S.sel.indexOf(k) >= 0;
      h += '<button class="gcard' + (on ? " on" : "") + '" data-a="tog" data-v="' + k + '" aria-pressed="' + on + '"><div class="ic">' + d.icon + "</div><h3>" + d.name + '</h3><p class="sub">' + d.desc + "</p>" + (on ? "<p>✔ #" + (S.sel.indexOf(k) + 1) + "</p>" : "") + "</button>";
    });
    var ready = S.sel.length >= 3;
    h += '</div><p class="sub">المختار: ' + S.sel.length + ' — آخر لعبة هي «الجولة الحاسمة 🔥» بنقاط ×٢</p><div class="row"><button data-a="tosetup">رجوع</button><button class="pri" data-a="begin"' + (ready ? "" : " disabled") + '>يلا نبدأ</button></div></section>';
    root.innerHTML = h;
  }
  function introView() {
    var key = S.plan[S.gi], d = GAMES[key], last = S.gi === S.plan.length - 1, cards = "";
    S.ents.forEach(function (e, i) { if (e.card) cards += '<button data-a="arm" data-v="' + i + '"' + (S.armed[i] ? ' class="pri"' : "") + ' aria-pressed="' + !!S.armed[i] + '">🃏 ' + esc(e.n) + (S.armed[i] ? " ✔" : "") + "</button>"; });
    frame((last ? '<h2 class="fin">🔥 الجولة الحاسمة — النقاط ×٢</h2>' : "") + '<div class="big">' + d.icon + "</div><h2>" + d.name + '</h2><p class="q">' + d.desc + "</p>" +
      (cards ? '<div class="note">🃏 كرت المضاعفة (مرة وحدة): إذا كنت الأعلى بهذي اللعبة نقاطك ×٢، وإذا لا تصفّر!</div><div class="row">' + cards + "</div>" : "") +
      '<button class="pri" data-a="go">يلا!</button>');
  }
  function boardView() {
    var order = S.ents.map(function (_, i) { return i; }).sort(function (a, b) { return S.ents[b].score - S.ents[a].score; }), rows = "";
    order.forEach(function (i, k) { rows += '<div class="r' + (k === 0 ? " win" : "") + '"><span>' + ["🥇", "🥈", "🥉"][k] + " " + esc(S.ents[i].n) + '</span><span class="sub">+' + S.gain[i] + '</span><b>💰 ' + S.ents[i].score + "</b></div>"; });
    var last = S.gi >= S.plan.length - 1;
    frame("<h2>رصيد لمّة 💰</h2><div class=\"rows\">" + rows + '</div><button class="pri" data-a="bnxt">' + (last ? "النتيجة النهائية" : "اللعبة الجاية") + "</button>");
  }
  function endView() {
    var mx = Math.max.apply(null, S.ents.map(function (e) { return e.score; })), tied = S.ents.map(function (e, i) { return i; }).filter(function (i) { return S.ents[i].score === mx; });
    if (S.winner) tied = S.winner;
    var order = S.ents.map(function (_, i) { return i; }).sort(function (a, b) { return S.ents[b].score - S.ents[a].score; });
    var rows = order.map(function (i) { return '<div class="r' + (tied.indexOf(i) >= 0 ? " win" : "") + '"><span>' + esc(S.ents[i].n) + "</span><b>💰 " + S.ents[i].score + "</b></div>"; }).join("");
    if (tied.length > 1) {
      frame('<h2 class="fin">تعادل! 🔥</h2><p class="q">' + tied.map(function (i) { return esc(S.ents[i].n); }).join(" و ") + ' نفس الرصيد — سؤال حسم: الأقرب يفوز</p><button class="pri" data-a="tiebreak">سؤال الحسم</button><div class="rows">' + rows + "</div>");
      return;
    }
    frame('<div class="big">👑</div><h1>' + esc(S.ents[tied[0]].n) + '</h1><p class="q">بطل مكرك!</p><div class="rows">' + rows + '</div><div class="row"><button class="pri" data-a="again">جلسة جديدة</button></div>');
  }

  function render() {
    if (S.scr === "home") homeView();
    else if (S.scr === "setup") setupView();
    else if (S.scr === "lib") libView();
    else if (S.scr === "intro") introView();
    else if (S.scr === "play" || S.scr === "tb") { if (S.scr === "tb" && S.g.over) { endView(); return; } gameView(); }
    else if (S.scr === "board") boardView();
    else if (S.scr === "end") endView();
    var f = root.querySelector("input,[data-a=go],[data-a=begin],.pri"); if (f && S.scr !== "play") try { f.focus({ preventScroll: true }); } catch (e) {}
  }
  function readNames() { var el = root.querySelectorAll("[data-nm]"); for (var i = 0; i < el.length; i++) S.names[+el[i].getAttribute("data-nm")] = el[i].value; }

  root.addEventListener("click", function (ev) {
    var t = ev.target.closest ? ev.target.closest("[data-a]") : null; if (!t || t.disabled) return;
    var a = t.getAttribute("data-a"), v = t.getAttribute("data-v");
    if (ACT[a]) { ACT[a](v); if (a === "eend" && S.scr === "tb" && !S.g.over && S.tb === null && S.scr !== "end") {} render(); return; }
    if (a === "tosetup") { stopT(); S.scr = "setup"; }
    else if (a === "mode") { readNames(); S.mode = v; }
    else if (a === "cnt") { readNames(); S.count = Math.max(2, Math.min(6, S.count + +v)); }
    else if (a === "lvl") { readNames(); S.level = +v; }
    else if (a === "tolib") { readNames(); ls("makrak_cfg_v1", { names: S.names, level: S.level, mode: S.mode, count: S.count }); S.scr = "lib"; }
    else if (a === "gn") { S.n = Math.max(3, Math.min(KEYS.length, S.n + +v)); if (S.sel.length > S.n) S.sel = S.sel.slice(0, S.n); }
    else if (a === "rand") { S.sel = shuf(KEYS).slice(0, S.n); }
    else if (a === "tog") { var p = S.sel.indexOf(v); if (p >= 0) S.sel.splice(p, 1); else if (S.sel.length < S.n) S.sel.push(v); else { S.sel.shift(); S.sel.push(v); } }
    else if (a === "begin") {
      S.ents = []; for (var i = 0; i < S.count; i++) S.ents.push({ n: (S.names[i] || "").trim() || ((S.mode === "ind" ? "لاعب " : "فريق ") + (i + 1)), c: COLORS[i], score: 0, card: true });
      S.plan = S.sel.slice(); S.gi = 0; S.armed = {}; S.winner = null; S.tb = null; S.final = false; S.scr = "intro"; S.final = S.plan.length === 1;
    }
    else if (a === "arm") { S.armed[v] = !S.armed[v]; }
    else if (a === "go") { S.final = S.gi === S.plan.length - 1; playGame(); return; }
    else if (a === "gdone") { applyGame(); S.scr = "board"; }
    else if (a === "bnxt") {
      if (S.gi >= S.plan.length - 1) { S.final = false; S.scr = "end"; } else { S.gi++; S.final = false; S.scr = "intro"; }
    }
    else if (a === "tiebreak") { var mx = Math.max.apply(null, S.ents.map(function (e) { return e.score; })); S.tb = { idxs: S.ents.map(function (e, i) { return i; }).filter(function (i) { return S.ents[i].score === mx; }) }; startTb(); }
    else if (a === "again") { stopT(); S.scr = "home"; }
    render();
  });
  document.addEventListener("keydown", function (ev) {
    var g = S.g;
    if (S.scr === "play" && g && g.kind === "buzz" && g.ph === "wait" && /^[1-6]$/.test(ev.key)) { var i = +ev.key - 1; if (i < S.ents.length && g.locked.indexOf(i) < 0) { ACT.buzz(i); render(); } }
    if (ev.key === "Enter" && ev.target && ev.target.id === "mkval") { ACT.esend(); render(); }
  });

  /* ---------- بداية ---------- */
  var cfg = ls("makrak_cfg_v1");
  if (cfg) { S.names = cfg.names || []; S.level = cfg.level || 2; S.mode = cfg.mode || "ind"; S.count = cfg.count || 3; }
  S.sel = shuf(KEYS).slice(0, S.n);
  window.MAKRAK = { S: S, ACT: ACT, render: render, GAMES: GAMES, KEYS: KEYS };
  render();
})();
