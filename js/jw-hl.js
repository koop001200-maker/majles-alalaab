/* «فوق ولا تحت؟» (1.73) — محرّك مستقل عن الواجهة: اختيار الأسئلة والنقاط وعرض الأرقام. يشتغل بـNode للاختبار.
   ما فيه أرقام هنا: الأرقام بـjs/jw-hl-data.js وتتحمّل بجهاز المضيف بس، والجوال ياخذ من هالملف العرض وقراءة الرقم.
   البند: {id, mt قياس, n اسم, v قيمة, e إيموجي, s رابط المصدر, sn اسمه, d التاريخ} */
(function (root) {
  "use strict";
  var LIM = { ratio: [0, 2, 1.3, 1.1], year: [0, 15, 5, 2] }; // أقل نسبة/فرق لكل صعوبة: سهل · متوسط · صعب — وتحت الصعب ممنوع
  function byGap(mt) { return mt.L || (mt.y ? LIM.year : null); } // السنوات وترتيب السور والحرارة: بالفرق مو بالنسبة
  /* صعوبة المقارنة: ١ سهل · ٢ متوسط · ٣ صعب · ٠ ممنوعة (متساوية أو متقاربة) */
  function levelOf(mt, a, b) {
    var L = byGap(mt), d = L ? Math.abs(a - b) : a > 0 && b > 0 ? Math.max(a, b) / Math.min(a, b) : 0, e = 1e-9; L = L || LIM.ratio;
    return d >= L[1] - e ? 1 : d >= L[2] - e ? 2 : d >= L[3] - e ? 3 : 0;
  }
  function far(mt, a, b) { var L = byGap(mt); return L ? Math.abs(a - b) > L[1] * 3 : Math.max(a, b) / Math.min(a, b) > 8; } // سهل زيادة: نفضّل الأقرب لو فيه

  /* ---------- اختيار الجولة ----------
   * (1.93، طلب المستخدم: «ما تحط لي سؤالين تشابهون في نفس السياق») كل سؤال بالجولة من قياس وموضوع وفئة مختلفة.
   * FAM: قياسات بنفس الموضوع (كلها سكان، كلها مسافات…) ما تجتمع بجولة. الباقي كل قياس موضوعه نفسه.
   * o = {items, m: القياسات, cats: فئات المضيف (فاضي = الكل), lvls: [صعوبة كل مقارنة], close: 1/0 «قرّبها» بالآخر, used: {id:1} باللعبة, seen: {id: رقم الترتيب} من ألعاب قبل, pastM/pastC: {قياس/فئة: كم سؤال باللعبة}, rnd}
   * فئة مختارة ما فيها ٥ مواضيع؟ نتساهل بالترتيب: الفئة، ثم الموضوع، ثم القياس نفسه (آخر حل).
   * الاتجاه ينختار بالقرعة أول، ثم بند يناسبه ويناسب الصعوبة — ما نقلب الاتجاه أبداً.
   * يرجّع {st: [{t, m, c, lvl, a, b, dir}]} أو null */
  var FAM = { city: "pop", rpop: "pop", lang: "pop", rarea: "area", kdist: "wdist", kaaba: "wdist", wcg: "goal", wcf: "goal", wca: "goal", ucl: "goal", fyear: "since", gyear: "since", gross: "sale", sugar: "kcal", tower: "sight", mount: "sight", gest: "life", sura: "ayah", named: "ayah", day: "plan" };
  function famOf(k) { return FAM[k] || k; }
  function build(o) {
    var R = o.rnd || Math.random, M = o.m, seen = o.seen || {}, pm = o.pastM || {}, pc = o.pastC || {}, by = {}, used = {}, names = {}, inM = {}, inF = {}, inC = {}, out = [], less = R() < 0.75, k;
    for (k in o.used || {}) used[k] = 1;
    var ri = function (n) { return Math.floor(R() * n); };
    o.items.forEach(function (x) { var mt = M[x.mt]; if (!mt || !(x.v > 0) || (o.cats && o.cats.length && o.cats.indexOf(mt.c) < 0)) return; (by[x.mt] = by[x.mt] || []).push(x); });
    var mix = function (a) { for (var i = a.length - 1; i > 0; i--) { var j = ri(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
    var free = function (k) { return by[k].filter(function (x) { return !used[x.id] && !names[x.n]; }); }; // ولا نفس الاسم مرتين بالجولة (السعودية بالسكان ثم بالمساحة)
    /* الجديد أول؛ ولو كلهم انشافوا قبل: من الأقدم */
    var pick = function (a) {
      var f = a.filter(function (x) { return !seen[x.id]; }); if (f.length) return f[ri(f.length)];
      var s = a.slice().sort(function (x, y) { return seen[x.id] - seen[y.id]; }); return s[ri(Math.max(1, Math.ceil(s.length / 3)))];
    };
    function cmp(k, lvl) {
      var mt = M[k], L = free(k), dir = R() < 0.5 ? 1 : -1, as = mix(L.slice()); as.sort(function (x, y) { return (seen[x.id] ? 1 : 0) - (seen[y.id] ? 1 : 0); });
      for (var j = 0; j < as.length; j++) {
        var a = as[j], c = L.filter(function (b) { return b !== a && (dir > 0 ? b.v > a.v : b.v < a.v) && levelOf(mt, a.v, b.v) === lvl; });
        if (lvl === 1) { var nr = c.filter(function (b) { return !far(mt, a.v, b.v); }); if (nr.length) c = nr; }
        if (c.length) return { t: "cmp", m: k, c: mt.c, lvl: lvl, a: a, b: pick(c), dir: dir };
      }
      return null;
    }
    function close(k) { var mt = M[k], L = free(k).filter(function (x) { return byGap(mt) || x.v >= (mt.u === "كيلو" ? 20 : 2); }); return L.length ? { t: "close", m: k, c: mt.c, lvl: 0, b: pick(L) } : null; }
    function step(lvl) { // lvl = 0: «قرّبها»
      var ks = Object.keys(by), tier = {}, rank = {}, cr = {}, lv = lvl ? [lvl].concat([3, 2, 1].filter(function (l) { return l < lvl; }), [1, 2, 3].filter(function (l) { return l > lvl; })) : [0], r = null;
      ks.forEach(function (k) { var c = M[k].c; if (cr[c] == null) cr[c] = R(); tier[k] = (inM[k] || 0) * 100 + (inF[famOf(k)] ? 10 : 0) + (inC[c] ? 1 : 0); // w: فئة تطلع أقل (الكورة): أغلب الجولات بدونها
        rank[k] = (M[k].w && less ? 1000 : 0) + (pm[k] || 0) * 40 + (pc[c] || 0) * 10 + cr[c] * 5 + by[k].filter(function (x) { return seen[x.id]; }).length / by[k].length * 2 + R(); });
      ks.map(function (k) { return tier[k]; }).filter(function (t, i, a) { return a.indexOf(t) === i; }).sort(function (a, b) { return a - b; }).some(function (t) {
        var ord = ks.filter(function (k) { return tier[k] === t; }).sort(function (a, b) { return rank[a] - rank[b]; });
        return lv.some(function (l) { return ord.some(function (k) { if (!l) return (r = close(k)); if (l > (M[k].m || 3)) return false; for (var z = 0; z < 4 && !r; z++) r = cmp(k, l); return r; }); });
      });
      if (!r) return false;
      [r.a, r.b].forEach(function (x) { if (x) { used[x.id] = 1; names[x.n] = 1; } }); inM[r.m] = (inM[r.m] || 0) + 1; inF[famOf(r.m)] = 1; inC[r.c] = 1; out.push(r); return true;
    }
    return o.lvls.concat(o.close ? [0] : []).every(step) ? { st: out } : null;
  }

  /* ---------- النقاط ---------- */
  var P = { ok: 10, sure: 10, close: [30, 20, 10] };
  function bonus(run) { return run >= 6 ? 10 : run >= 3 ? 5 : 0; }
  /* «قرّبها»: الأقرب ٣٠/٢٠/١٠، المتساوين نفس النقاط، ولو اللعبة لاعبين بس: الأول بس */
  function closeRank(vals, truth, players) {
    var L = Object.keys(vals).map(function (id) { return { id: id, d: Math.abs(vals[id] - truth) }; }).sort(function (a, b) { return a.d - b.d; }), out = {}, rk = 0;
    L.forEach(function (x, i) { if (!i || x.d - L[i - 1].d > Math.abs(truth) * 1e-9) rk = i; /* (1.88) فرق كسور الحاسب مو فرق: نفس البعد = تعادل */ out[x.id] = { d: x.d, rk: rk + 1, pts: rk > 2 || (players <= 2 && rk > 0) ? 0 : P.close[rk] }; });
    return out;
  }
  /* نتيجة لاعب بالجولة: st المراحل، ans[i] = {v: 1/-1, sure} أو {x} أو فاضي، run سلسلته من الجولة اللي قبل، cr = closeRank حقه، upto آخر مرحلة تنحسب، bal رصيده باللعبة قبل الجولة */
  function tally(st, ans, run, cr, upto, bal) {
    var o = { st: [], run: run || 0, best: run || 0, total: bal || 0, add: 0, ok: 0, n: 0, sure: 0, lost: 0 }, last = upto == null ? st.length - 1 : upto;
    for (var i = 0; i <= last; i++) {
      var s = st[i], a = ans[i], r;
      if (s.t === "close") { r = { x: a ? a.x : null, pts: cr ? cr.pts : 0, d: cr ? cr.d : null, rk: cr ? cr.rk : 0, e: cr && s.b ? cr.d / s.b.v : null }; }
      else {
        var hit = !!a && a.v === s.dir; o.n++;
        o.run = hit ? o.run + 1 : 0; if (o.run > o.best) o.best = o.run;
        var bn = hit ? bonus(o.run) : 0, pt = hit ? P.ok + bn : 0;
        if (hit) o.ok++;
        if (a && a.sure) { o.sure++; if (hit) pt += P.sure; else { pt -= P.sure; o.lost += P.sure; } }
        r = { v: a ? a.v : 0, ok: hit ? 1 : 0, sure: a && a.sure ? 1 : 0, bn: bn, run: o.run, pts: pt };
      }
      var before = o.total; o.total = Math.max(0, before + r.pts); r.add = o.total - before; o.st.push(r); // الرصيد ما ينزل تحت الصفر
    }
    o.add = o.total - (bal || 0); return o;
  }
  /* ألقاب النهاية. rounds = [{st: [{t, q, ok, n}], p: {id: tally}}]، nameOf(id) الاسم أو فاضي */
  function titles(rounds, nameOf) {
    var by = {}, hard = null, max = 0;
    rounds.forEach(function (r) {
      Object.keys(r.p).forEach(function (id) {
        var n = nameOf(id); if (!n) return; var b = by[n] || (by[n] = { n: 0, ok: 0, best: 0, lost: 0, cp: 0, e: Infinity }), t = r.p[id];
        b.n += t.n; b.ok += t.ok; b.best = Math.max(b.best, t.best); b.lost += t.lost; max = Math.max(max, b.n);
        t.st.forEach(function (x) { if (x.d != null) { b.cp += x.pts; b.e = Math.min(b.e, x.e == null ? Infinity : x.e); } });
      });
      (r.st || []).forEach(function (s) { if (s.t === "cmp" && s.n > 0 && (!hard || s.ok / s.n < hard.ok / hard.n || (s.ok / s.n === hard.ok / hard.n && s.n > hard.n))) hard = s; });
    });
    var top = function (f, g) { var b = null; Object.keys(by).forEach(function (n) { var v = f(by[n]); if (!(v > 0)) return; var w = g ? g(by[n]) : 0; if (!b || v > b.v || (v === b.v && w > b.w)) b = { n: n, v: v, w: w, o: by[n] }; }); return b; };
    var a = top(function (b) { return b.n >= Math.max(3, max / 2) ? b.ok / b.n : 0; }, function (b) { return b.ok; }), f = top(function (b) { return b.best >= 3 ? b.best : 0; }), l = top(function (b) { return b.lost; }), c = top(function (b) { return b.cp; }, function (b) { return -b.e; }), out = [];
    if (a) out.push(["📚", "الموسوعة", a.n, Math.round(a.v * 100) + "٪ صح (" + a.o.ok + " من " + a.o.n + ")"]);
    if (f) out.push(["🔥", "نار", f.n, "سلسلة " + f.v + " صح"]);
    if (l) out.push(["😅", "واثق زيادة", l.n, "−" + l.v + " بـ«واثق»"]);
    if (c) out.push(["⚖️", "عينه ميزان", c.n, "الأقرب بـ«قرّبها»"]);
    if (hard && hard.ok < hard.n) out.push(["🧠", "أصعب سؤال", hard.q, hard.ok ? "جابها " + hard.ok + " من " + hard.n : "محد جابها"]);
    return out;
  }

  /* ---------- الأرقام: عرض وقراءة ---------- */
  var FEW = { "لقب": ["لقب واحد", "لقبين", "ألقاب"], "هدف": ["هدف واحد", "هدفين", "أهداف"], "سنة": ["سنة وحدة", "سنتين", "سنوات"], "كيلو": ["كيلو", "كيلوين", "كيلو"],
    "آية": ["آية وحدة", "آيتين", "آيات"], "مرة": ["مرة وحدة", "مرتين", "مرات"], "مشاركة": ["مشاركة وحدة", "مشاركتين", "مشاركات"], "سعرة": ["سعرة وحدة", "سعرتين", "سعرات"], "غرام": ["غرام", "غرامين", "غرام"], "يوم": ["يوم واحد", "يومين", "أيام"], "ساعة": ["ساعة", "ساعتين", "ساعات"], "دولة": ["دولة وحدة", "دولتين", "دول"], "لغة": ["لغة وحدة", "لغتين", "لغات"] };
  function comma(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function cut(v, d) { var p = Math.pow(10, d); return String(Math.round(v * p) / p); }
  function short(v) { return v >= 1e12 ? [cut(v / 1e12, 2), "تريليون"] : v >= 999.5e6 ? [cut(v / 1e9, 2), "مليار"] : v >= 999.5e3 ? [cut(v / 1e6, v < 1e8 ? 1 : 0), "مليون"] : v >= 1e4 ? [cut(v / 1e3, v < 1e5 ? 1 : 0), "ألف"] : null; }
  function big(u) { return /^(نسمة|كم²|دولار|نسخة|شخص|مشترك)$/.test(u || ""); } // أرقام كبيرة: تنعرض مختصرة، وبـ«قرّبها» تطلع أزرار ألف/مليون/مليار
  function fmt(v, mt) {
    mt = mt || {}; v = +v; if (!isFinite(v)) return "—"; if (mt.y) return String(Math.round(v));
    var u = mt.u || "", s; if (u === "#") return "رقم " + Math.round(v); if (u === "درجة") return cut(v, 1) + " درجة";
    if (u === "كيلو") { if (v >= 1000) return (v >= 1e4 ? comma(Math.round(v / 1000)) : cut(v / 1000, 1)) + " طن"; if (v < 1) return Math.round(v * 1000) + " غرام"; if (v < 10) return cut(v, 1) + " كيلو"; }
    if (big(u) && (s = short(v))) return s[0] + " " + s[1] + " " + u;
    var n = Math.round(v); if (FEW[u]) { if (n === 1 || n === 2) return FEW[u][n - 1]; if (n >= 3 && n <= 10) return n + " " + FEW[u][2]; }
    return comma(n) + (u ? " " + u : "");
  }
  /* نص اللاعب → رقم: ٠١٢ أو 012، فواصل، وكلمة ألف/مليون/مليار لو كتبها أو ضغط زرها */
  function parse(s, mult) {
    s = String(s == null ? "" : s).replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); }).replace(/[۰-۹]/g, function (d) { return "۰۱۲۳۴۵۶۷۸۹".indexOf(d); }).replace(/٫/g, ".").replace(/[٬,\s]/g, "");
    var m = s.match(/^(\d+(?:\.\d+)?|\.\d+)(ألف|الف|آلاف|مليون|ملايين|مليار|b|m|k)?$/i); if (!m) return NaN;
    var w = { "ألف": 1e3, "الف": 1e3, "آلاف": 1e3, k: 1e3, "مليون": 1e6, "ملايين": 1e6, m: 1e6, "مليار": 1e9, b: 1e9 }[(m[2] || "").toLowerCase()] || +mult || 1, v = parseFloat(m[1]) * w;
    return v >= 0 && v <= 1e15 ? Math.round(v * 1000) / 1000 : NaN;
  }
  /* «34000000 = 34 مليون نسمة» — يشوفها قبل ما يرسل */
  function read(v, mt) { mt = mt || {}; if (!isFinite(v)) return ""; if (mt.y) return "سنة " + Math.round(v); if (mt.u === "#") return fmt(v, mt); var s = v >= 1e4 && short(v); return (s ? s[0] + " " + s[1] : comma(v)) + (mt.u ? " " + mt.u : ""); }

  /* ---------- المحتوى: بنك بنود من الملف المولّد ---------- */
  function bankOf(D) {
    var out = []; if (!D || !D.items) return out;
    Object.keys(D.items).forEach(function (k) { D.items[k].forEach(function (x) { var s = D.src[x[4]] || []; out.push({ id: k + ":" + x[0], mt: k, n: x[1], v: x[2], e: x[3], s: s[1] || "", sn: s[0] || "", d: String(x[5] || "") }); }); });
    return out;
  }
  /* بند يدوي/مستورد: يا كامل يا سبب الرفض */
  function check(x, M) {
    if (!x || !M[x.mt]) return "القياس غير معروف"; if (!String(x.n || "").trim()) return "الاسم ناقص";
    if (!(+x.v > 0)) return "الرقم لازم يكون أكبر من صفر"; if (M[x.mt].y && !(+x.v >= 1000 && +x.v <= 2100 && +x.v % 1 === 0)) return "السنة غير صحيحة";
    if (!/^https?:\/\/[^\s.]+\.\S+$/.test(String(x.s || ""))) return "رابط المصدر ناقص"; if (!/^\d{4}(-\d{1,2}){0,2}$/.test(String(x.d || "").trim())) return "تاريخ الرقم ناقص (مثل 2024)";
    return "";
  }
  /* CSV: القياس، الاسم، الرقم، التاريخ، رابط المصدر، إيموجي — أول سطر عناوين (عربي أو إنجليزي) */
  function csv(text) {
    var rows = [], row = [], c = "", q = false, i, ch; text = String(text || "").replace(/^﻿/, "").replace(/\r\n?/g, "\n");
    var sep = (text.split("\n")[0].match(/;/g) || []).length > (text.split("\n")[0].match(/,/g) || []).length ? ";" : text.split("\n")[0].indexOf("\t") >= 0 ? "\t" : ",";
    for (i = 0; i < text.length; i++) { ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
      else if (ch === '"') q = true; else if (ch === sep) { row.push(c); c = ""; } else if (ch === "\n") { row.push(c); rows.push(row); row = []; c = ""; } else c += ch; }
    if (c || row.length) { row.push(c); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (x) { return x.trim(); }); });
  }
  var HEAD = { mt: ["القياس", "metric"], n: ["الاسم", "name"], v: ["الرقم", "القيمة", "value"], d: ["التاريخ", "asof", "date"], s: ["المصدر", "رابط المصدر", "sourceurl", "source"], e: ["إيموجي", "ايموجي", "emoji", "icon"] };
  function fromCsv(text, M) {
    var rows = csv(text), ok = [], bad = []; if (!rows.length) return { ok: ok, bad: [{ i: 1, why: "الملف فاضي" }] };
    var h = rows[0].map(function (x) { return x.trim().toLowerCase(); }), at = {}; Object.keys(HEAD).forEach(function (k) { HEAD[k].forEach(function (w) { var i = h.indexOf(w); if (i >= 0 && at[k] == null) at[k] = i; }); });
    var miss = ["mt", "n", "v", "d", "s"].filter(function (k) { return at[k] == null; }); if (miss.length) return { ok: ok, bad: [{ i: 1, why: "أعمدة ناقصة: " + miss.map(function (k) { return HEAD[k][0]; }).join("، ") }] };
    rows.slice(1).forEach(function (r, i) {
      var g = function (k) { return at[k] == null ? "" : String(r[at[k]] || "").trim(); }, mk = g("mt"), key = M[mk] ? mk : Object.keys(M).filter(function (k) { return M[k].n === mk; })[0];
      var x = { mt: key, n: g("n").slice(0, 60), v: parse(g("v")), d: g("d"), s: g("s"), e: g("e").slice(0, 8) }, why = check(x, M);
      if (why) bad.push({ i: i + 2, n: x.n, why: why }); else ok.push(x);
    });
    return { ok: ok, bad: bad };
  }

  var HL = { LIM: LIM, P: P, levelOf: levelOf, famOf: famOf, build: build, bonus: bonus, closeRank: closeRank, tally: tally, titles: titles, big: big, fmt: fmt, parse: parse, read: read, bankOf: bankOf, check: check, csv: csv, fromCsv: fromCsv };
  root.JW_HL = HL; if (typeof module === "object" && module.exports) module.exports = HL;
})(typeof window !== "undefined" ? window : globalThis);
