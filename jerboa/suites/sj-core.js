/* منطق «سين جيم» الجديدة على الأسئلة الحقيقية: الأعداد، الدور، النقاط، الدبل، التراجع، التعادل، التبديل، عدم التكرار */
const R = process.env.JROOT || '/home/user/-.', C = require(R + '/js/sj-core.js'), fp = require(R + '/tools/seenjeem-fingerprint.js'), want = require(R + '/data/seenjeem-fingerprint.json');
let f = 0, n = 0; const ok = (c, m) => { n++; if (!c) { f++; console.log('FAIL', m); } };
let sd = +process.env.SEED || 7; const rnd = () => { sd = (sd * 1103515245 + 12345) & 0x7fffffff; return sd / 0x7fffffff; };
global.window = {}; require(R + '/js/seenjeem-data.js'); const D = window.SJ_DATA, ids = D.cats.map(c => c.id), B = C.Bank(D.questions);
const T = k => Array.from({ length: k }, (_, i) => ({ name: 'ف' + (i + 1), col: i })), pickC = () => C.shuffle(ids, rnd).slice(0, 6);
const mk = (o, used = {}) => { const S = C.newGame(Object.assign({ teams: T(2), cats: ids.slice(0, 6), len: 18 }, o), B, used, rnd); return S && C.Game(S, { bank: B, used: () => used, rnd }); };

// 1) الأسئلة ما انلمست
const now = fp(R + '/js/seenjeem-data.js'), bak = fp(R + '/data/backup/seenjeem-data-1.74.js');
ok(now.sha256 === want.sha256 && now.questions === want.questions, 'بصمة الأسئلة تغيّرت'); ok(bak.sha256 === 'a79b9b901af39dcc10cd0c4cbe5570e80108fbb38b2b5dfdb87eda8a1e4f3383', 'نسخة 1.74 الاحتياطية انلمست');
ok(JSON.stringify(now.per) === JSON.stringify(want.per), 'توزيع الفئات والدرجات');
ok(C.needsReview(D.questions).length === 0, 'فيه أسئلة تحتاج مراجعة'); ok(C.needsReview([{ q: 'س', a: 'ج' }, { p: 200, q: 'س', a: '' }, { p: 200, q: 'س', a: 'ج' }]).length === 2, 'needsReview يلقط الناقص');
ok(C.grade({ p: 200 }) === 20 && C.grade({ p: 400 }) === 40 && C.grade({ p: 600 }) === 60 && C.grade({ p: 300 }) === 0, 'تحويل الدرجات');

// 2) شكل اللوحة
for (const len of [18, 36]) for (let k = 0; k < 60; k++) {
  const cats = pickC(), g = mk({ cats, len }), S = g.S; ok(S.cells.length === len, 'عدد الخانات'); ok(new Set(S.cells.map(c => C.norm(c.q))).size === len, 'نص مكرر بنفس اللوحة');
  ok(cats.every(c => C.GRADES.every(p => S.cells.filter(x => x.c === c && x.p === p).length === len / 18)), 'كل فئة سؤال/سؤالين لكل درجة');
}
ok(mk({ cats: ids.slice(0, 5) }) === null && mk({ teams: T(5) }) === null, 'يرفض الإعداد الناقص');
for (let k = 0; k < 40; k++) { const g = mk({ cats: ['ksa', 'flags', 'gen', 'body', 'geo', 'sci'], len: 36 }); ok(new Set(g.S.cells.map(c => C.norm(c.q))).size === 36, 'التوأم (علم المملكة / أطول عظمة) ما يطلع مرتين'); }

// 3) مباريات كاملة عشوائية: 2–4 فرق × 18/36
for (let k = 0; k < 900; k++) {
  const tn = 2 + k % 3, len = k % 2 ? 36 : 18, used = {}, g = mk({ teams: T(tn), len, cats: pickC() }, used), S = g.S; let turn = 0, q = 0;
  while (S.phase === 'board') {
    ok(S.turn === turn, 'الدور ما تبدّل صح'); const free = S.cells.map((c, i) => c.st ? -1 : i).filter(i => i >= 0), i = free[Math.floor(rnd() * free.length)], before = S.teams.map(t => t.score), p = S.cells[i].p;
    ok(g.open(i).ok && !g.open(free[0]).ok, 'فتح'); used[S.cells[i].id] = ++q; ok(!g.award(0).ok, 'ما ينحسب قبل الكشف');
    let dbl = false; if (rnd() < .2) dbl = g.help('dbl').ok; if (rnd() < .2 && g.help('two').ok) { g.wrong(); ok(!g.wrong().ok, 'محاولة ثالثة'); } if (rnd() < .1) { const sw = S.swaps, r = g.swap(); ok(r.ok === (sw > 0), 'تبديل ' + sw); if (r.ok) used[r.id] = ++q; }
    ok(g.reveal().ok && !g.reveal().ok && !g.help('dbl').ok && !g.swap().ok, 'كشف'); const w = Math.floor(rnd() * (tn + 1)) - 1, who = S.turn, r = g.award(w), exp = w < 0 ? 0 : p * (dbl && w === who ? 2 : 1);
    ok(r.ok && r.pts === exp, 'نقاط'); ok(S.teams.every((t, x) => t.score === before[x] + (x === w ? exp : 0)), 'النقاط راحت للصح'); ok(!g.award(w).ok || S.phase === 'tie', 'ضغطة مزدوجة'); turn = (turn + 1) % tn;
    if (rnd() < .15) { const snap = JSON.stringify(S.teams.map(t => t.score)); ok(g.undo().ok && S.phase === 'a' && S.turn === who && S.cur.i === i && S.cur.dbl === dbl && S.teams.every((t, x) => t.score === before[x]), 'تراجع'); ok(!g.undo().ok, 'تراجع مرتين بنفس السؤال'); g.award(w); ok(JSON.stringify(S.teams.map(t => t.score)) === snap, 'بعد التراجع نفس النتيجة'); }
    ok(C.valid(JSON.parse(JSON.stringify(S))), 'الحفظ سليم');
  }
  ok(S.log.length === len && g.left() === 0, 'انلعبت كل الأسئلة ' + S.log.length); let guard = 0;
  if (S.phase === 'tie') { const L = g.leaders(); ok(L.length > 1, 'فاصل بدون تعادل'); while (S.phase === 'tie' && guard++ < 5) { const id = S.tie.id, qq = D.questions.find(x => x.id === id); ok(qq.p === 600 && !S.cells.some(c => c.id === id), 'الفاصل صعب وجديد'); ok(!g.award(L[0]).ok, 'الفاصل قبل الكشف'); g.reveal(); const out = [0, 1, 2, 3].find(t => S.teams[t] && L.indexOf(t) < 0); if (out != null) ok(!g.award(out).ok, 'فريق مو متعادل ما يفوز'); g.award(guard < 3 ? -1 : L[1]); if (guard < 3) ok(S.tie.id !== id && !S.tie.rev, 'محد جاوب → سؤال ثاني'); } ok(S.phase === 'end' && S.win === L[1], 'الفاصل حسم'); }
  else { const m = Math.max(...S.teams.map(t => t.score)); ok(S.phase === 'end' && S.teams[S.win].score === m && S.teams.filter(t => t.score === m).length === 1, 'الفايز الأعلى'); }
}

// 4) الدبل: للي عليه الدور بس
{ const g = mk({}); g.open(0); g.help('dbl'); g.reveal(); ok(g.award(1).pts === 20, 'الفريق الثاني ياخذ العادي'); g.open(1); ok(g.canHelp('dbl'), 'دبل الثاني باقي'); g.help('dbl'); g.reveal(); ok(g.award(1).pts === 80, 'دبل ٤٠'); g.open(2); ok(!g.canHelp('dbl'), 'الدبل مرة وحدة'); }
// 5) التبديل: مرتين باللعبة كلها، نفس الفئة والدرجة، والمجاني ما ينحسب
{ const g = mk({}), S = g.S, ids0 = []; g.open(0); for (let k = 0; k < 2; k++) { ids0.push(S.cells[0].id); ok(g.swap().ok, 'تبديل'); const q = D.questions.find(x => x.id === S.cells[0].id); ok(q.c === S.cells[0].c && C.grade(q) === S.cells[0].p && !ids0.includes(q.id), 'نفس الفئة والدرجة'); } ok(!g.canSwap() && !g.swap().ok, 'الثالث مرفوض'); ok(g.swap(true).ok && S.swaps === 0, 'صورة ما تحمّلت: مجاني'); ok(!g.close().ok, 'بعد التبديل ما يرجع للوحة'); }
// 6) رجوع للّوحة قبل الكشف
{ const g = mk({}); g.open(3); ok(g.close().ok && g.left() === 18 && g.S.turn === 0, 'رجوع بالغلط'); g.open(3); g.reveal(); ok(!g.close().ok, 'بعد الكشف لا'); }
// 7) بدون تكرار لين تخلص الفئة، ثم الأقدم أول
{ const used = {}, seen = new Set(); let t = 0; for (let k = 0; k < 12; k++) { const g = mk({ cats: ['gen', 'saudi', 'film', 'famous', 'cars', 'anime'] }, used); ok(g.S.old.length === 0, 'جديدة كلها ' + k); g.S.cells.forEach(c => { ok(!seen.has(c.id), 'تكرار ' + c.id); seen.add(c.id); used[c.id] = ++t; }); }
  const st = B.status('gen', 18, used); ok(st.ok && !st.fresh && /خلصت/.test(st.why), 'الفئة خلصت أسئلتها'); const g = mk({ cats: ['gen', 'saudi', 'film', 'famous', 'cars', 'anime'] }, used); ok(g.S.old.length === 6, 'ينبّه إنها معادة'); ok(g.S.cells.every(c => used[c.id] <= 18), 'الأقدم مشاهدة أول');
  const o = B.open(ids, 18, used); ok(!o.gen.can && o.sport.can, 'المنتهية مقفلة ما دام فيه غيرها'); const all = {}; D.questions.forEach(q => all[q.id] = 1); ok(ids.every(c => B.open(ids, 36, all)[c].can), 'لو خلص كل شي تنفتح كلها'); }
{ const t = C.Bank([{ id: 'a1', c: 'a', p: 200, q: 'ما لون العلم؟', a: 'ب' }, { id: 'b1', c: 'b', p: 200, q: 'ما لون العلم؟', a: 'ب' }]); ok(t.seen({ id: 'b1', q: 'ما لون العلم؟' }, { a1: 5 }) === 5, 'التوأم ينحسب مشاهد'); }
{ const b = C.Bank([{ id: 'x1', c: 'x', p: 200, q: 'أ', a: 'ب' }]), s = b.status('x', 18, {}); ok(!s.ok && /متوسط وصعب/.test(s.why), 'سبب النقص: ' + s.why); }
// 8) اختيار الفئات بالتناوب
{ const d = C.Draft(2); ok('ABABAB'.split('').every((x, i) => { const t = d.turn(); d.tap(ids[i]); return t === (x === 'A' ? 0 : 1); }) && d.full() && d.turn() === -1, 'تناوب'); d.tap(ids[1]); ok(d.turn() === 1 && d.of(ids[1]) === -1, 'الإلغاء يرجّع الدور لصاحبه'); ok(d.fill(ids, rnd) && d.count(0) === 3 && d.count(1) === 3, 'اختر لنا'); const d3 = C.Draft(3); d3.fill(ids, rnd); ok([0, 1, 2].every(t => d3.count(t) === 2), '٣ فرق'); const d4 = C.Draft(4); d4.fill(ids, rnd); ok(d4.count(0) === 2 && d4.count(3) === 1, '٤ فرق'); }
// 9) إنهاء مبكر
{ const g = mk({}); g.stop(); ok(g.S.phase === 'end' && g.S.win === -1, 'إنهاء ٠-٠'); const h = mk({}); h.open(0); h.reveal(); h.award(1); h.stop(); ok(h.S.win === 1 && h.undo().ok && h.S.phase === 'a', 'تراجع بعد الإنهاء'); h.adjust(0, 10); h.adjust(0, -50); ok(h.S.teams[0].score === 0, 'التعديل ما ينزل عن صفر'); }
ok(!C.valid(null) && !C.valid({ v: 1 }), 'حفظ غلط');
console.log(f ? 'FAILS ' + f + '/' + n : 'ALL OK ' + n); process.exit(f ? 1 : 0);
