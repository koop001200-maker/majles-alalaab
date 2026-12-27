// «وين هذي؟» — المحرّك بدون متصفح: ١٠٬٠٠٠ سؤال، الخيارات والتنويع، النقاط (حسابات باليد)، السلسلة، المضاعف، التعادل، الفرق، والأشكال بدون أسماء.
const R = process.env.JROOT || require('path').resolve(__dirname, '../..'), fs = require('fs');
const D = require(R + '/js/jw-mp-data.js'), MP = require(R + '/js/jw-mp.js'), CFG = JSON.parse(fs.readFileSync(R + '/data/geo/config.json', 'utf8'));
let f = 0, n = 0; const ok = (c, m) => { n++; if (!c) { f++; if (f < 40) console.log('FAIL', m); } }, eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ' ' + JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)), sec = t => console.log('-- ' + t);
let seed = +process.env.SEED || Date.now() % 1e9; console.log('seed', seed); const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const v0 = s => MP.ask(s, [0, 1, 2, 3]); const E = MP.engine(D, true), nm = x => x.n;

sec('المحتوى');
{ const c = { country: E.src.country.length, cap: E.src.cap.length, region: E.src.region.length }; console.log('  ', JSON.stringify(c)); ok(c.country >= 60 && c.cap >= 35 && c.region === 13, 'العدد المطلوب');
  ok(MP.TYPES.join() === 'country,cap,region' && !MP.hintOf && !Object.values(E.by).some(x => /^city/.test(x.t)) && !Object.values(MP.ASK).some(t => /مدينة/.test(t)), 'بدون أسئلة مدن ولا تلميحات');
  ok(new Set(D.items.map(x => x.id)).size === D.items.length, 'أرقام بدون تكرار');
  D.items.forEach(x => { ok(x.f && /^https:\/\//.test(x.s), 'معلومة بمصدر ' + x.n); ok(/^[2-9a-z]{8}$/.test(x.id), 'رقم ما يدل ' + x.id); if (/^city/.test(x.t)) ok(E.by[x.b] && x.p.length === 2 && x.ll.length === 2, 'خريطة ونقطة ' + x.n); });
  const bad = CFG.disputed.map(x => x.nameAr || x.name || x).concat('إسرائيل', 'الصحراء الغربية', 'كوسوفو', 'تايوان', 'قبرص'); ok(!D.items.some(x => [x.n].concat(x.al).some(a => bad.includes(a))), 'المتنازع عليه مو موجود'); ok(!/إسرائيل|Israel/.test(JSON.stringify(D)), 'ولا بأي نص');
  ok(D.items.some(x => x.n === 'فلسطين') && D.items.some(x => x.n === 'الصومال'), 'فلسطين والصومال موجودين');
  if (!CFG.approved.facts) { const L = MP.engine(D, false).src; ok(!D.ready && !Object.values(L).some(x => x.length), 'غير الموثّق ما يطلع للنشر'); eq(MP.engine(D, false).build({ n: 15 }), [], 'بدون محتوى موثّق: فاضي وما يعلّق'); } }

sec('الأشكال: إحداثيات شاشة بس');
{ const A = fs.readdirSync(R + '/mp').filter(x => !/^.{8}w\.js$/.test(x)), L = A.filter(x => /\.js$/.test(x)), need = D.items.filter(x => !x.b).map(x => x.id + '.js').sort(); eq(L.slice().sort(), need, 'ملف لكل شكل ولا شي زايد'); eq(A.filter(x => !/\.js$/.test(x)).sort(), need.map(x => x.replace('.js', '.webp')).concat(D.items.filter(x => x.cap).map(x => x.cap.m + '.webp')).sort(), 'تضاريس لكل خريطة وصورة لكل عاصمة');
  A.filter(x => /webp$/.test(x)).map(x => x.replace('.webp', '.js')).forEach(x => { const b = fs.readFileSync(R + '/mp/' + x.replace('.js', '.webp')); ok(b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' && !/EXIF|XMP /.test(b.toString('latin1')) && b.length < 130000, 'صورة نظيفة ' + x + ' ' + b.length); });
  L.forEach(x => { const t = fs.readFileSync(R + '/mp/' + x, 'utf8'); let got; new Function('JW_MP_SHAPE', t)((i, o) => got = [i, o]); ok(got[0] + '.js' === x, 'الرقم'); eq(Object.keys(got[1]).sort(), ['c', 'd', 'l', 'r', 'v', 'w'], 'حقول الشكل');
    ok(/^[MLZ\d .-]+$/.test(got[1].d) && /^[MLZ\d .-]*$/.test(got[1].c + got[1].r + got[1].w + got[1].l), 'مسار بس ' + x); ok(!/[؀-ۿ]/.test(t) && t.length < 130000, 'بدون أسماء، والحجم ' + t.length); }); }

sec('خرائط الكشف (تنطلب بعد الكشف بس)');
{ const base = D.items.filter(x => !x.b), names = new Set(D.items.map(x => x.n)), W = fs.readdirSync(R + '/mp').filter(x => /^.{8}w\.js$/.test(x)).sort(); eq(W, base.map(x => x.id + 'w.js').sort(), 'خريطة واسعة لكل شكل ولا شي زايد');
  base.forEach(x => { const t = fs.readFileSync(R + '/mp/' + x.id + 'w.js', 'utf8'), q = fs.readFileSync(R + '/mp/' + x.id + '.js', 'utf8'); let g, o; new Function('JW_MP_SHAPE', t)((i, z) => g = [i, z]); new Function('JW_MP_SHAPE', q)((i, z) => o = z); const z = g[1]; ok(g[0] === x.id + 'w' && t.length < 100000, 'رقمها وحجمها ' + x.n + ' ' + t.length);
    eq((Array.isArray(z.v) ? z.v : String(z.v).split(' ')).map(Number), (Array.isArray(o.v) ? o.v : String(o.v).split(' ')).map(Number), 'تبدأ من نفس إطار السؤال ' + x.n); ok(x.t === 'region' ? z.w[2] >= z.v[2] : z.w[0] <= z.v[0] + 1 && z.w[1] <= z.v[1] + 1 && z.w[0] + z.w[2] >= z.v[0] + z.v[2] - 1 && z.w[1] + z.w[3] >= z.v[1] + z.v[3] - 1, 'وتبتعد ما تقرّب ' + x.n);
    ok(z.t.length <= 9 && z.t.every(n => names.has(n[2]) && n[2] !== x.n) && !/سرائيل|srael/i.test(t), 'أسماء الجيران من المعتمد بس ' + x.n + ': ' + z.t.map(n => n[2])); }); }

sec('١٠٬٠٠٠ سؤال: جولة = ٥ منوّعة');
{ let q = 0, g = 0; const pos = [0, 0, 0, 0], ph = [0, 0, 0, 0], ty = {}, SETS = [[2, 2, 2, 2, 3], [2, 2, 2, 3, 3], [3, 3, 3, 3, 3]];
  while (q < 10000) { const lvls = SETS[g % 3], used = {}, rot = g % 7 === 6, G = E.build({ n: 5, cats: [], lvls, used, rot, rnd }); g++; ok(G.length === 5, 'العدد كامل'); const K = G.map(s => s.kd || s.x.t);
    ok(K.filter(k => k === 'country').length === 3 && K.includes('cap') && K.includes('region') && K.every((k, i) => !i || k !== K[i - 1]), 'المنوّع: ٣ أشكال وعاصمة ومنطقة، وما يجي نوع ورا نفسه ' + K); const C3 = G.filter(s => s.x.t === 'country').map(s => s.x.a.cont); ok(new Set(C3).size === 4, 'كل دولة من قارة ' + C3); if (!rot) ok(G.filter(s => s.rot && s.x.t === 'country').length === 1, 'دولة وحدة ملفوفة'); ok(new Set(G.map(s => s.x.id)).size === 5, 'بدون تكرار');
    G.forEach((s, i) => { q++; const x = s.x, C = s.ch, k = s.kd || x.t; ty[k] = (ty[k] || 0) + 1; pos[s.c]++; ok(s.lvl === lvls[i] && !('h' in s), 'الصعوبة، وبدون تلميح'); ok(C.length === 4 && C[s.c] === x && new Set(C.map(y => y.id)).size === 4, '٤ وواحد صح'); C.forEach((a, i) => C.forEach((b, j) => j > i && ok(!MP.same(a, b), 'اسمين لنفس المكان ' + a.n + '/' + b.n))); ok(C.every(y => y.t === x.t), 'من نفس النوع');
      ok(x.t === 'region' || (s.kd === 'cap' ? x.l === 1 : x.l > 1), 'ولا سؤال سهل ' + x.n); if (x.t === 'region' && x.l === 1 || rot && !s.kd) ok([90, 180, 270].includes(s.rot), 'ملفوفة ' + x.n); if (s.kd) ok(!s.rot, 'صورة الشوارع ما تنلف');
      if (x.t === 'country' && s.lvl === 2) ok(C.every(y => y.a.cont === x.a.cont), 'نفس القارة ' + C.map(nm)); if (x.t === 'country' && s.lvl === 3) { const w = C.filter(y => y !== x).map(y => E.sim(x, y)), top = E.pool.country.filter(y => y !== x).map(y => E.sim(x, y)).sort((a, b) => b - a); ok(Math.min(...w) >= top[24], 'الصعب من الأقرب له ' + C.map(nm)); }
      if (s.kd === 'cap') ok(v0(s).ask === 'عاصمة أي دولة؟' && !JSON.stringify(Object.assign(v0(s), { o: 0 })).includes(x.cap.n), 'سؤال العاصمة بدون اسمها');
      const o = MP.order(rnd); ph[o.indexOf(s.c)]++; const v = MP.ask(s, o), j = JSON.stringify(v); ok(Object.keys(v).every(k => ['ask', 'm', 'o', 'rot', 'cap'].includes(k)) && v.o.every(z => Object.keys(z).join() === 'k,n'), 'حقول الجوال (بدون تلميح ولا نقطة) ' + Object.keys(v)); ok(!j.includes(x.f) && !(s.kd === 'cap' && j.includes(x.id)), 'تسريب قبل الكشف'); }); }
  const pc = a => a.map(v => +(v / q * 100).toFixed(2)); console.log('   أسئلة', q, 'جولات', g, 'مكان الصح', pc(pos).join('/'), '· بالجوالات', pc(ph).join('/'), JSON.stringify(ty)); pc(pos).concat(pc(ph)).forEach(v => ok(v >= 23 && v <= 27, 'توزيع الصح ' + v)); }

sec('كل مكان يصلح سؤال');
Object.values(E.by).forEach(x => [2, 3].forEach(l => { const w = E.choices(x, l, rnd, {}); ok(w && w.length === 3, x.n + ' مستوى ' + l); }));
sec('العواصم');
{ const L = D.items.filter(x => x.cap); const b = s => s.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/(^|\s)ال/g, '').replace(/\s/g, '');
  L.forEach(x => { const p = b(x.cap.n), q = b(x.n); for (let i = 0; i + 4 <= p.length; i++) ok(!q.includes(p.substr(i, 4)), 'اسم العاصمة يفضح ' + x.n + '/' + x.cap.n); }); }
sec('الفئات والتكرار بين الألعاب');
{ [['country'], ['cap'], ['region'], ['country', 'cap'], ['cap', 'region']].forEach(cats => { const G = E.build({ n: 5, cats, rnd }), K = G.map(q => q.kd || q.x.t); ok(G.length === 5 && K.every(k => cats.includes(k)) && cats.every(c => K.includes(c)), 'فئات ' + cats + ': ' + K); });
  const seen = {}; let k = 0, rep = 0; for (let g = 0; g < 12; g++) { const G = E.build({ n: 5, seen, rnd }); G.forEach(q => { if (seen[q.x.id]) rep++; }); G.forEach(q => seen[q.x.id] = ++k); } ok(rep === 0, '١٢ لعبة ورا بعض بدون تكرار، تكرر ' + rep);
  const s2 = {}; E.pool.region.forEach((x, i) => s2[x.id] = i + 1); eq(E.build({ n: 5, cats: ['region'], seen: s2, rnd }).map(q => s2[q.x.id]).sort((a, b) => a - b), [1, 2, 3, 4, 5], 'كلهم انشافوا: من الأقدم');
  const u = {}; for (let r = 0; r < 3; r++) { const G = E.build({ n: 5, used: u, rnd }); ok(G.length === 5 && !G.some(q => u[q.x.id]), '٣ جولات بلعبة بدون تكرار'); G.forEach(q => u[q.x.id] = 1); } }

sec('النقاط باليد');
{ const T = 16000, q = (t = 'country') => ({ c: 2, x: { t } }), a = (k, t) => ({ k, t }), sc = (an, run, d) => { const r = MP.score(q(), an, T, run, d); return [r.pts, r.run]; };
  eq(sc(a(2, 100), 0), [15, 1], 'قبل التلميح'); eq(sc(a(2, 8000), 0), [15, 1], 'لحظة التلميح'); eq(sc(a(2, 8500), 0), [15, 1], 'سماح نص ثانية'); eq(sc(a(2, 8501), 0), [10, 1], 'بعد التلميح'); eq(sc(a(2, 16500), 0), [10, 1], 'آخر سماح'); eq(sc(a(2, 16501), 4), [0, 0], 'متأخر'); eq(sc(a(1, 10), 5), [0, 0], 'غلط يقطع السلسلة وما يخصم'); eq(sc(null, 5), [0, 0], 'ما جاوب'); eq(sc(a(7, 5), 1), [0, 0], 'خيار مو موجود');
  eq(sc(a(2, 1), 1), [15, 2], 'الثانية بدون زيادة'); eq(sc(a(2, 1), 2), [20, 3], 'الثالثة +٥'); eq(sc(a(2, 9000), 6), [15, 7], 'السابعة بعد التلميح'); eq(sc(a(2, 1), 2, 1), [40, 3], 'الأخير مضاعف مع السلسلة'); eq(sc(a(2, 9000), 0, 1), [20, 1], 'الأخير بعد التلميح');
  const qs = [q('country'), q('region'), q('city_sa'), q('country'), q('country')], log = [{ A: a(2, 1000), B: a(2, 9000) }, { A: a(2, 2000), B: a(0, 100) }, { A: a(2, 9000), B: a(2, 1000), C: a(2, 3000) }, { A: a(1, 10), C: a(2, 3000) }, { A: a(2, 500), B: a(2, 500), C: a(2, 3000) }], o = { len: T, n: 5 };
  const A = MP.tally(qs, log, 'A', o), B = MP.tally(qs, log, 'B', o), C = MP.tally(qs, log, 'C', Object.assign({ from: 2 }, o));
  eq([A.pts, A.ok, A.n, A.best, A.avg], [15 + 15 + 15 + 0 + 30, 4, 5, 3, 3125], 'A'); eq([B.pts, B.ok, B.best], [10 + 0 + 15 + 0 + 30, 3, 1], 'B'); eq([C.pts, C.ok, C.n, C.st[0]], [15 + 15 + 40, 3, 3, null], 'C دخل من الثالث'); eq(MP.tally(qs, log, 'A', o).pts, A.pts, 'الحساب مرتين نفس الرقم');
  qs[1].off = 1; const A2 = MP.tally(qs, log, 'A', o); eq([A2.pts, A2.n, A2.best], [15 + 10 + 0 + 30, 4, 2], 'الملغي ما ينحسب ولا يقطع'); qs[1].off = 0;
  const r = (id, pts, k, avg) => ({ id, pts, ok: k, avg }); eq(MP.rank([r('a', 50, 4, 900), r('b', 60, 4, 900), r('c', 50, 5, 5000), r('d', 50, 4, 800), r('e', 50, 4, 900), r('f', 0, 0, null)]).map(x => x.id + x.rk), ['b1', 'c2', 'd3', 'a4', 'e4', 'f6'], 'الترتيب والتعادل');
  const TM = MP.teams([A, B, C, MP.tally(qs, log, 'D', { len: T, n: 5, from: 5 })], id => ({ A: 0, B: 0, C: 1, D: 1 })[id]); eq(TM.map(t => [t.id, t.pts, t.rk]), [[1, 70, 1], [0, 65, 2]], 'متوسط الفريق، واللي ما لعب ما ينقّصه');
  const Z = MP.titles([A, B, C], qs); eq([Z.traveler.ids, Z.local.ids, Z.hard.i], [['C'], ['A'], 3], 'الألقاب'); eq(MP.titles([], []), { traveler: null, local: null, hard: null }, 'بدون لاعبين');
  const nq = { c: 0, x: { nb: ['z'] }, ch: [{ id: 'x' }, { id: 'z' }, { id: 'w' }] }; ok(MP.near(nq, 1) && !MP.near(nq, 2) && !MP.near(nq, 0), 'جارتها'); }
console.log(f ? 'فشل ' + f + ' من ' + n : 'تمام: ' + n + ' فحص'); process.exit(f ? 1 : 0);
