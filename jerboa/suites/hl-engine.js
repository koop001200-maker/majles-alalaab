// «فوق ولا تحت؟» — المحرّك والأرقام بدون متصفح: ١٠٬٠٠٠ سؤال، النقاط، السلسلة، واثق، قرّبها، التعادل، المصادر، واستيراد CSV.
const R = process.env.JROOT || require('path').resolve(__dirname, '../..');
global.window = {}; require(R + '/js/jw-hl-data.js'); const D = window.HL_DATA; delete global.window;
const HL = require(R + '/js/jw-hl.js'), M = D.m, items = HL.bankOf(D);
let f = 0, n = 0; const ok = (c, m) => { n++; if (!c) { f++; if (f < 40) console.log('FAIL', m); } }; const sec = t => console.log('-- ' + t);
let seed = +process.env.SEED || Date.now() % 1e9; console.log('seed', seed); const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

sec('الأرقام: كل بند بمصدره');
{ const S = JSON.parse(require('fs').readFileSync(R + '/data/hl-source.json', 'utf8')).items, by = {}, cat = {};
  S.forEach(x => { by[x.id] = x; cat[x.category] = (cat[x.category] || 0) + 1; });
  ok(S.length === items.length, 'نفس العدد بملف المراجعة ' + S.length + '/' + items.length);
  items.forEach(x => { const s = by[x.id]; ok(s && s.value === x.v && s.name === x.n && s.sourceUrl === x.s && s.verified === true && /^\d{4}-\d\d-\d\d$/.test(s.checkedAt), 'يطابق المراجعة ' + x.id); const w = HL.check(x, M); ok(!w, x.id + ' ' + w); ok(!/[<>"]/.test(x.n), 'اسم نظيف ' + x.id); });
  ok(new Set(items.map(x => x.id)).size === items.length, 'بدون رموز مكررة'); Object.keys(M).forEach(k => { const L = items.filter(x => x.mt === k); ok(new Set(L.map(x => x.n)).size === L.length, 'أسماء مكررة بـ' + k); });
  ok(D.cats.length === 8 && D.cats.every(c => cat[c[1]] >= 40), '٤٠+ لكل فئة ' + JSON.stringify(cat)); console.log('  ', JSON.stringify(cat));
  Object.entries(M).forEach(([k, m]) => ok(m.q.includes('{a}') && m.q.includes('{b}') && m.p.includes('{b}') && m.h && m.l && D.cats.some(c => c[0] === m.c), 'نصوص ' + k)); }

sec('١٠٬٠٠٠ سؤال');
{ let q = 0, up = 0, games = 0, relaxed = 0, closes = 0, ball = 0; const cats = {}, lv = { 1: 0, 2: 0, 3: 0 }, SETS = [[1, 1, 2, 3], [2, 2, 3, 3], [3, 3, 3, 3], [1, 1, 1, 1]];
  /* نفس السياق (1.93): كلها سكان/ناطقين، كلها مساحات، كلها مسافات، كلها سنوات، كلها ارتفاعات… ما تجي مرتين بجولة — مكتوبة هنا مستقلة عن المحرّك */
  const CTX = [['pop', 'city', 'rpop', 'lang'], ['area', 'rarea'], ['wdist', 'kdist', 'kaaba'], ['since', 'fyear', 'gyear'], ['sight', 'tower', 'mount'], ['kcal', 'sugar'], ['ayah', 'sura', 'named'], ['goal', 'wcg', 'wca', 'wcf', 'ucl'], ['sale', 'gross'], ['life', 'gest'], ['plan', 'day']], ctx = m => { const i = CTX.findIndex(c => c.includes(m)); return i < 0 ? m : i; };
  while (q < 10000) { const used = {}, seen = games % 3 ? items.reduce((o, x, i) => (rnd() < .6 && (o[x.id] = i + 1), o), {}) : {}, pm = {}, pc = {}; games++;
    for (let r = 0; r < 3; r++) { const lvls = SETS[(games + r) % 4], B = HL.build({ items, m: M, cats: [], lvls, close: 1, used, seen, pastM: pm, pastC: pc, rnd }); ok(!!B && B.st.length === 5 && B.st[4].t === 'close', 'تنبني الجولة'); if (!B) continue;
      ok(new Set(B.st.map(s => s.m)).size === 5 && new Set(B.st.map(s => ctx(s.m))).size === 5 && new Set(B.st.map(s => s.c)).size === 5, 'كل سؤال من قياس وسياق وفئة مختلفة ' + B.st.map(s => s.m)); const nm = B.st.flatMap(s => s.a ? [s.a.n, s.b.n] : [s.b.n]); ok(new Set(nm).size === 9, 'ولا اسم يتكرر بالجولة ' + nm); if (B.st.some(s => s.c === 'ball')) ball++;
      B.st.forEach((s, i) => { pm[s.m] = (pm[s.m] || 0) + 1; pc[s.c] = (pc[s.c] || 0) + 1; cats[s.c] = (cats[s.c] || 0) + 1; ok(M[s.m].c === s.c, 'الفئة'); if (s.t === 'close') { closes++; ok(s.b.mt === s.m && !used[s.b.id], 'قرّبها جديدة'); used[s.b.id] = 1; return; }
        q++; if (s.dir > 0) up++; lv[s.lvl]++; if (s.lvl !== lvls[i]) relaxed++; const { a, b } = s;
        ok(a.mt === s.m && b.mt === s.m, 'ما تختلط القياسات بالسؤال'); ok(s.dir > 0 ? b.v > a.v : b.v < a.v, 'الاتجاه صح'); const L = HL.levelOf(M[s.m], a.v, b.v); ok(L === s.lvl && L > 0, 'الصعوبة ' + L + '/' + s.lvl); ok(L <= (M[s.m].m || 3), 'الأرقام التقديرية ما تصير صعبة');
        if (M[s.m].L) ok(Math.abs(a.v - b.v) >= M[s.m].L[3] - 1e-9, 'أقل فرق مسموح'); else if (!M[s.m].y) ok(Math.max(a.v, b.v) / Math.min(a.v, b.v) >= 1.1 - 1e-9, 'أقل من ١٫١ ممنوع'); else ok(Math.abs(a.v - b.v) >= 2, 'سنتين على الأقل'); ok(HL.fmt(a.v, M[s.m]) !== HL.fmt(b.v, M[s.m]), 'ينشافون مختلفين ' + a.id + ' ' + b.id);
        ok(!used[a.id] && !used[b.id], 'ما يتكرر بند باللعبة'); used[a.id] = used[b.id] = 1; }); } }
  const p = up / q * 100; console.log('   أسئلة', q, 'ألعاب', games, '«أعلى»', p.toFixed(2) + '%', 'قرّبها', closes, 'خُففت صعوبتها', relaxed, JSON.stringify(lv), JSON.stringify(cats)); ok(p >= 48 && p <= 52, 'أعلى ٤٨–٥٢٪: ' + p); ok(relaxed / q < .01, 'الصعوبة تنلقى: ' + relaxed); }
{ D.cats.forEach(c => { const used = {}, pm = {}, F = new Set(items.filter(x => M[x.mt].c === c[0]).map(x => x.mt)).size; for (let r = 0; r < 3; r++) { const B = HL.build({ items, m: M, cats: [c[0]], lvls: [1, 1, 2, 3], close: 1, used, seen: {}, pastM: pm, pastC: {}, rnd }); ok(B && B.st.every(s => s.c === c[0]), 'فئة وحدة تكفي: ' + c[1] + ' جولة ' + (r + 1)); if (!B) continue; ok(new Set(B.st.map(s => s.m)).size === Math.min(5, F), c[1] + ': أكثر تنويع ممكن ' + B.st.map(s => s.m)); B.st.forEach(s => { pm[s.m] = 1; if (s.a) used[s.a.id] = 1; used[s.b.id] = 1; }); } }); }
{ const L = items.filter(x => x.mt === 'pop'), seen = {}; L.forEach((x, i) => { if (i < 20) seen[x.id] = i + 1; }); let old = 0, all = 0; for (let i = 0; i < 300; i++) { const B = HL.build({ items: L, m: M, cats: [], lvls: [2, 2, 2, 2], close: 0, used: {}, seen, rnd }); B.st.forEach(s => { all++; if (seen[s.b.id]) old++; }); } ok(old / all < .2, 'يبعد عن المنشاف ' + (old / all).toFixed(2)); }
ok(HL.build({ items: items.filter(x => x.id === 'pop:SA'), m: M, cats: [], lvls: [1, 1, 1, 1], close: 1, rnd }) === null, 'محتوى ناقص: ما يعلّق');
ok(HL.levelOf({}, 200, 100) === 1 && HL.levelOf({}, 199, 100) === 2 && HL.levelOf({}, 130, 100) === 2 && HL.levelOf({}, 129, 100) === 3 && HL.levelOf({}, 110, 100) === 3 && HL.levelOf({}, 109, 100) === 0 && HL.levelOf({}, 5, 5) === 0, 'حدود النسبة');
{ const L = { L: [0, 12, 5, 2] }; ok([[36, 24, 1], [36, 25, 2], [36, 31, 2], [36, 32, 3], [36, 34, 3], [36, 35, 0]].every(x => HL.levelOf(L, x[0], x[1]) === x[2]), 'حدود الفرق (ترتيب السور)'); }
sec('1.74: الكورة أقل ومشهورة، والفئات الجديدة');
{ const n = { g: 0, ball: 0, two: 0 }, c = {}; for (let g = 0; g < 2000; g++) { const B = HL.build({ items, m: M, cats: [], lvls: [1, 1, 2, 3], close: 1, used: {}, seen: {}, pastM: {}, pastC: {}, rnd }), b = B.st.filter(s => s.c === 'ball').length; B.st.forEach(s => c[s.c] = (c[s.c] || 0) + 1); n.g++; if (b) n.ball++; if (b > 1) n.two++; }
  const sh = n.ball / n.g; console.log('   جولات فيها كورة', (sh * 100).toFixed(1) + '%', JSON.stringify(c)); ok(sh > .05 && sh < .25 && !n.two, 'الكورة: أقل من ربع الجولات، وسؤال واحد بالكثير ' + sh); ok(D.cats.filter(x => x[0] !== 'ball').every(x => c[x[0]] > c.ball * 1.5), 'كل فئة ثانية تطلع أكثر منها');
  ok(!['stad', 'title', 'club'].some(k => M[k]), 'سعة الملاعب وألقاب الدوري وتأسيس الأندية انشالت'); const A = items.filter(x => x.mt === 'ayah'), by = k => (items.find(x => x.id === k) || {}).v;
  ok(A.length === 114 && A.reduce((t, x) => t + x.v, 0) === 6236 && by('ayah:2') === 286 && by('ayah:108') === 3 && by('sura:36') === 36, 'السور ١١٤ والآيات ٦٢٣٦'); ok(by('named:musa') === 136 && by('named:ibrahim') === 69, 'ذكر الأنبياء'); ok(by('sight:eiffel-tower') === 330 && by('wca:SA') === 7, 'إيفل والسعودية بكأس العالم');
  ok(HL.fmt(36, M.sura) === 'رقم 36' && HL.read(36, M.sura) === 'رقم 36' && HL.fmt(286, M.ayah) === '286 آية' && HL.fmt(7, M.ayah) === '7 آيات' && HL.fmt(53.9, M.hot) === '53.9 درجة' && HL.fmt(530e6, M.yt) === '530 مليون مشترك', 'عرض الوحدات الجديدة'); ok(M.ayah.fx && M.sura.fx && !M.pop.fx, 'الرقم الثابت يكتب «مراجعة»'); }
ok([[2000, 1985, 1], [2000, 1986, 2], [2000, 1995, 2], [2000, 1996, 3], [2000, 1998, 3], [2000, 1999, 0], [2000, 2000, 0]].every(x => HL.levelOf({ y: 1 }, x[0], x[1]) === x[2]), 'حدود السنوات');

sec('النقاط والسلسلة وواثق');
{ const st = [1, 1, 1, 1, 1, 1, 1].map(d => ({ t: 'cmp', dir: d })), a = (v, s) => ({ v, sure: s }), pts = (A, run) => HL.tally(st.slice(0, A.length), A, run || 0).st.map(x => x.pts).join();
  ok(pts([a(1), a(1), a(1), a(1), a(1), a(1), a(1)]) === '10,10,15,15,15,20,20', 'السلسلة ' + pts([a(1), a(1), a(1), a(1), a(1), a(1), a(1)]));
  ok(pts([a(1), a(1), a(1), a(-1), a(1)]) === '10,10,15,0,10', 'الغلط يصفّر'); ok(pts([a(1), a(1), a(1), null, a(1)]) === '10,10,15,0,10', 'واللي ما جاوب بعد');
  ok(pts([a(1), a(1)], 2) === '15,15' && pts([a(1)], 5) === '20', 'السلسلة تكمل من الجولة اللي قبل'); ok(pts([a(1, 1)]) === '20' && pts([a(1, 1)], 5) === '30', 'واثق يدبّل العشرة بس مو البونص'); ok(pts([a(-1, 1)]) === '-10', 'واثق وغلط −١٠');
  let t = HL.tally(st.slice(0, 2), [a(-1, 1), a(1)], 0); ok(t.total === 10 && t.lost === 10 && t.st[0].add === 0, 'الرصيد ما ينزل تحت الصفر'); t = HL.tally(st.slice(0, 2), [a(1), a(-1, 1)], 0); ok(t.total === 0 && t.st[1].add === -10, 'ينقص من اللي معه');
  t = HL.tally(st.slice(0, 4), [a(1), a(1), a(1), a(-1)], 0, null, 1); ok(t.st.length === 2 && t.total === 20, 'لين المرحلة المكشوفة بس'); t = HL.tally(st, [], 4); ok(t.run === 0 && t.ok === 0 && t.n === 7, 'ما جاوب أبد'); }

sec('قرّبها');
{ const c = HL.closeRank({ a: 90, b: 120, c: 95, d: 300 }, 100, 4); ok(c.c.pts === 30 && c.a.pts === 20 && c.b.pts === 10 && c.d.pts === 0, 'الأقرب ٣٠/٢٠/١٠'); const t = HL.closeRank({ a: 90, b: 110, c: 80, d: 70 }, 100, 4); ok(t.a.pts === 30 && t.b.pts === 30 && t.c.pts === 10 && t.d.pts === 0, 'المتساوين نفس النقاط'); const t2 = HL.closeRank({ a: 100, b: 90, c: 110, d: 91.5 }, 100, 4); ok(t2.a.pts === 30 && t2.d.pts === 20 && t2.b.pts === 10 && t2.c.pts === 10, 'تعادل الثالث');
  const two = HL.closeRank({ a: 90, b: 95 }, 100, 2); ok(two.b.pts === 30 && two.a.pts === 0, 'لاعبين: الأول بس'); const tw = HL.closeRank({ a: 90, b: 110 }, 100, 2); ok(tw.a.pts === 30 && tw.b.pts === 30, 'لاعبين متعادلين'); const one = HL.closeRank({ a: 90 }, 100, 5); ok(one.a.pts === 30, 'واحد جاوب'); ok(!Object.keys(HL.closeRank({}, 100, 3)).length, 'محد جاوب');
  const st = [{ t: 'cmp', dir: 1 }, { t: 'close' }, { t: 'cmp', dir: 1 }], r = HL.tally(st, [{ v: 1 }, { x: 5 }, { v: 1 }], 1, { pts: 20, d: 3, rk: 2 }); ok(r.st[2].run === 3 && r.total === 10 + 20 + 15 && r.n === 2, 'ما تأثر بالسلسلة ولا بنسبة الصح'); }

sec('الرصيد بين الجولات والألقاب');
{ const c = d => ({ t: 'cmp', dir: d }), st = [c(1), c(1), c(1), c(1), { t: 'close', b: { v: 100 } }], T = (a, run, cr, bal) => HL.tally(st, a, run, cr, null, bal), y = (v, s) => ({ v, sure: s });
  let t = T([y(-1, 1), y(-1), y(-1), y(-1)], 0, null, 25); ok(t.total === 15 && t.add === -10, 'رصيد من جولة قبل: الغلط بـ«واثق» ينقص منه'); t = T([y(-1, 1), y(-1, 1), y(-1), y(-1)], 0, null, 15); ok(t.total === 0 && t.add === -15 && t.st[1].add === -5, 'ويوقف عند الصفر');
  const A = T([y(1), y(1), y(1), y(1), { x: 90 }], 0, { pts: 20, d: 10, rk: 2 }), B = T([y(1), y(-1, 1), y(1), y(-1), { x: 100 }], 0, { pts: 30, d: 0, rk: 1 }), L = T([null, null, null, y(1), null], 0), names = { a: 'أ', b: 'ب', l: 'ل' };
  const R = [{ p: { a: A, b: B, l: L }, st: [{ t: 'cmp', q: 'س١', n: 3, ok: 2 }, { t: 'cmp', q: 'س٢', n: 3, ok: 0 }, { t: 'close', q: 'س٣', n: 2, ok: 0 }] }], ti = Object.fromEntries(HL.titles(R, id => names[id]).map(x => [x[1], x]));
  ok(ti['الموسوعة'][2] === 'أ' && /100٪ صح \(4 من 4\)/.test(ti['الموسوعة'][3]), 'الموسوعة: أعلى نسبة صح'); ok(ti['نار'][2] === 'أ' && /4/.test(ti['نار'][3]), 'نار: أطول سلسلة'); ok(ti['واثق زيادة'][2] === 'ب' && /10/.test(ti['واثق زيادة'][3]), 'واثق زيادة: أكثر خسارة'); ok(ti['عينه ميزان'][2] === 'ب', 'عينه ميزان: أكثر نقاط قرّبها'); ok(ti['أصعب سؤال'][2] === 'س٢' && ti['أصعب سؤال'][3] === 'محد جابها', 'أصعب سؤال: أقل نسبة (المقارنات بس)');
  ok(HL.titles([], () => '').length === 0 && HL.titles(R, () => '').every(x => x[1] === 'أصعب سؤال'), 'بدون لاعبين: بدون ألقاب'); const calm = HL.titles([{ p: { a: T([y(-1), y(-1), y(-1), y(-1), null], 0) }, st: [] }], () => 'أ'); ok(calm.length === 0, 'ما نخترع لقب لأحد ما سوّى شي'); }

sec('بنود فيها خلاف ما تدخل');
ok(!items.some(x => x.mt === 'gyear' && /تتريس|ماينكرافت/.test(x.n)) && !items.some(x => x.mt === 'title' && /^(الهلال|النصر|الاتحاد|الأهلي السعودي|الشباب|الاتفاق)$/.test(x.n)) && !items.some(x => /أسرع إنسان/.test(x.n)), 'سنة تتريس/ماينكرافت، وألقاب الأندية السعودية، وأسرع إنسان');

sec('الأرقام: كتابة وقراءة');
{ const P = [['34', 1, 34], ['٣٤', 1e6, 34e6], ['٣٫٥', 1e6, 35e5], ['1,234,567', 1, 1234567], ['١٬٢٣٤', 1, 1234], ['۱۲', 1, 12], ['34 مليون', 1, 34e6], ['٣٤مليون', 1e3, 34e6], ['2.5 مليار', 1, 25e8], ['700 ألف', 1, 7e5], [' 12 ', 1, 12], ['.5', 1e6, 5e5]]; P.forEach(x => ok(HL.parse(x[0], x[1]) === x[2], 'قراءة ' + x[0] + ' = ' + HL.parse(x[0], x[1])));
  ['', 'كثير', '-5', '1e99', 'abc12', null, undefined, '12.3.4', '99999999999999999'].forEach(x => ok(isNaN(HL.parse(x)), 'مرفوض ' + x));
  const F = [[35300280, 'نسمة', '35.3 مليون نسمة'], [1450935791, 'نسمة', '1.45 مليار نسمة'], [334290, 'نسمة', '334 ألف نسمة'], [25652, 'نسمة', '25.7 ألف نسمة'], [2149690, 'كم²', '2.1 مليون كم²'], [800, 'كم²', '800 كم²'], [2923710708, 'دولار', '2.92 مليار دولار'], [94736, 'متفرج', '94,736 متفرج'], [6650, 'كم', '6,650 كم'], [136000, 'كيلو', '136 طن'], [4800, 'كيلو', '4.8 طن'], [0.3587, 'كيلو', '359 غرام'], [55, 'كيلو', '55 كيلو'], [1.25, 'كيلو', '1.3 كيلو'], [21, 'لقب', '21 لقب'], [9, 'لقب', '9 ألقاب'], [2, 'لقب', 'لقبين'], [3.9, 'سنة', '4 سنوات'], [44.35, 'كم/س', '44 كم/س'], [999999999, 'دولار', '1 مليار دولار']];
  F.forEach(x => ok(HL.fmt(x[0], { u: x[1] }) === x[2], 'عرض ' + x[0] + ' → ' + HL.fmt(x[0], { u: x[1] }))); ok(HL.fmt(1957, { y: 1, u: '' }) === '1957', 'السنة بدون فاصلة'); ok(HL.read(34e6, { u: 'نسمة' }) === '34 مليون نسمة' && HL.read(500, { u: 'كم' }) === '500 كم' && HL.read(NaN) === '', 'المقروء قبل الإرسال');
  items.forEach(x => { const s = HL.fmt(x.v, M[x.mt]); ok(s && s.length <= 22 && !/NaN|undefined|—/.test(s), x.id + ' ' + s); }); }

sec('استيراد CSV');
{ const r = HL.fromCsv('القياس,الاسم,الرقم,التاريخ,المصدر,إيموجي\nعدد السكان,"بلد, تجربة",1200000,2024,https://example.org/x,🏳️\npop,ثاني,٣٫٥ مليون,2023-05,https://example.org/y,\npop,بدون مصدر,5,2024,,\npop,بدون تاريخ,5,,https://example.org/z,\nشي,غلط,5,2024,https://example.org/z,\nسنة تأسيس النادي,نادي,57,2024,https://example.org/z,\npop,صفر,0,2024,https://example.org/z,', M);
  ok(r.ok.length === 2 && r.ok[0].n === 'بلد, تجربة' && r.ok[0].v === 1200000 && r.ok[1].v === 35e5 && r.ok[1].mt === 'pop', 'يقبل الكامل ' + JSON.stringify(r.ok)); ok(r.bad.length === 5 && r.bad.map(x => x.i).join() === '4,5,6,7,8' && /مصدر/.test(r.bad[0].why) && /تاريخ/.test(r.bad[1].why), 'يرفض الناقص برقم السطر ' + JSON.stringify(r.bad));
  ok(HL.fromCsv('metric;name;value;asOf;sourceUrl\r\npop;x;10;2024;https://a.co/b\r\n', M).ok.length === 1, 'فاصلة منقوطة وإنجليزي'); ok(/أعمدة ناقصة/.test(HL.fromCsv('a,b\n1,2', M).bad[0].why) && HL.fromCsv('', M).bad.length === 1, 'ملف غلط'); }
console.log(`\nhl-engine: ${n - f}/${n}` + (f ? ' FAILED ' + f : ' ok')); process.exit(f ? 1 : 0);
