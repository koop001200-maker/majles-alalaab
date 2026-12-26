// «وين هذي؟» — المحرّك بدون متصفح: ١٠٬٠٠٠ سؤال، الخيارات والتلميح والتوزيع، النقاط (حسابات باليد)، السلسلة، المضاعف، التعادل، الفرق، لحالك، والأشكال بدون أسماء.
const R = process.env.JROOT || require('path').resolve(__dirname, '../..'), fs = require('fs');
const D = require(R + '/js/jw-mp-data.js'), MP = require(R + '/js/jw-mp.js'), CFG = JSON.parse(fs.readFileSync(R + '/data/geo/config.json', 'utf8'));
let f = 0, n = 0; const ok = (c, m) => { n++; if (!c) { f++; if (f < 40) console.log('FAIL', m); } }, eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ' ' + JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)), sec = t => console.log('-- ' + t);
let seed = +process.env.SEED || Date.now() % 1e9; console.log('seed', seed); const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const v0 = s => MP.ask(s, [0, 1, 2, 3], false); const E = MP.engine(D, true), nm = x => x.n;

sec('المحتوى');
{ const c = E.count(); console.log('  ', JSON.stringify(c)); ok(c.country >= 100 && c.region === 13 && c.city_sa >= 40 && c.city_world >= 60, 'العدد المطلوب');
  ok(new Set(D.items.map(x => x.id)).size === D.items.length, 'أرقام بدون تكرار');
  D.items.forEach(x => { ok(x.f && /^https:\/\//.test(x.s), 'معلومة بمصدر ' + x.n); ok(/^[2-9a-z]{8}$/.test(x.id), 'رقم ما يدل ' + x.id); if (/^city/.test(x.t)) ok(E.by[x.b] && x.p.length === 2 && x.ll.length === 2, 'خريطة ونقطة ' + x.n); });
  const bad = CFG.disputed.map(x => x.nameAr || x.name || x).concat('إسرائيل', 'الصحراء الغربية', 'كوسوفو', 'تايوان', 'قبرص'); ok(!D.items.some(x => [x.n].concat(x.al).some(a => bad.includes(a))), 'المتنازع عليه مو موجود'); ok(!/إسرائيل|Israel/.test(JSON.stringify(D)), 'ولا بأي نص');
  ok(D.items.some(x => x.n === 'فلسطين') && D.items.some(x => x.n === 'الصومال'), 'فلسطين والصومال موجودين');
  if (!CFG.approved.facts) { const L = MP.engine(D, false).count(); ok(!D.ready && !Object.values(L).some(Boolean), 'غير الموثّق ما يطلع للنشر'); eq(MP.engine(D, false).build({ n: 15 }), [], 'بدون محتوى موثّق: فاضي وما يعلّق'); } }

const B0 = o => E.build(Object.assign({ easy: 1 }, o)); // قواعد التركيب العامة على كل المستويات (السهل القديم معها)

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

sec('بدون أسئلة سهلة (الافتراضي)');
{ let q = 0; const ty = {}, bad = [], tell = [], hN = {}; for (let g = 0; q < 6000; g++) { const cats = [[], [], [], ['country'], ['region'], ['city_sa'], ['city_world']][g % 7], lvls = g % 2 ? [1, 1, 2, 3] : undefined, G = E.build({ n: lvls ? 4 : cats[0] === 'region' ? 10 : 15, lvls, cats, rot: g % 5 === 0, level: g % 3 ? 'mix' : 'easy', rnd }); ok(G.length === (lvls ? 4 : cats[0] === 'region' ? 10 : 15), 'العدد كامل ' + cats + G.length);
    G.forEach(s => { q++; const x = s.x, C = s.ch, k = x.t + (s.kd ? ':' + s.kd : '') + (s.rot ? ':ملفوفة' : ''); ty[k] = (ty[k] || 0) + 1; if (s.lvl < 2 || s.kd === 'seat' || x.l === 1 && !(s.kd === 'cap' || x.t === 'region' && s.rot) || s.kd === 'cap' && x.l !== 1) bad.push(x.n + s.kd + s.lvl); ok(C.length === 4 && C[s.c] === x && new Set(C.map(y => y.id)).size === 4, '٤ وواحد صح');
      const h = s.h, y = C[s.c], T = h.k === 'not' ? C.filter(c => 'مو ' + c.n === h.x) : C.filter(c => c !== y && c.a[h.k] != null && c.a[h.k] === y.a[h.k]); hN[h.left] = (hN[h.left] || 0) + 1;
      if (h.k === 'not' ? T.length !== 1 || T[0] === y : !T.length || C.some(c => h.x.includes(c.n)) || C.every(c => c.a[h.k] == null || c.a[h.k] === y.a[h.k])) tell.push(h.x + ' | ' + x.n + ' | ' + C.map(nm));
      if (x.t === 'country' && s.lvl === 2 && C.some(y => y.a.cont !== x.a.cont)) bad.push('قارة ' + C.map(nm)); }); }
  eq(tell.slice(0, 5), [], 'التلميح صحيح على الجواب، وينطبق أكيد على خيار ثاني، وما فيه اسم خيار'); console.log('   التلميح يبقّي', JSON.stringify(hN));
  eq(bad.slice(0, 5), [], 'ولا سؤال سهل من ' + q); const cp = ty['country:cap'] / (ty['country:cap'] + ty.country + (ty['country:ملفوفة'] || 0)); ok(cp > .25 && cp < .42, 'ثلث الدول بالعاصمة ' + cp.toFixed(2)); console.log('  ', JSON.stringify(ty)); }

sec('١٠٬٠٠٠ سؤال');
{ let q = 0, games = 0; const kds = {}, pos = [0, 0, 0, 0], ph = [0, 0, 0, 0], ty = {}, hk = {}, lvN = {}, left = {}; const conf = ['mix', 'mix', 'mix', 'easy', 'hard'];
  while (q < 10000) { const N = MP.COUNTS[games % 3], level = conf[games % 5], G = B0({ n: N, level, rnd }); games++; ok(G.length === N, 'العدد ' + G.length + '/' + N); const seen = new Set();
    if (level === 'mix') eq([1, 2, 3].map(l => G.filter(x => x.lvl === l).length), N === 10 ? [3, 4, 3] : N === 15 ? [5, 6, 4] : [7, 8, 5], 'التدرّج');
    G.forEach((s, i) => { q++; const x = s.x, C = s.ch; if (s.lvl === 1 && /country|region/.test(x.t)) kds[x.t + (s.kd ? ':' + s.kd : '')] = (kds[x.t + (s.kd ? ':' + s.kd : '')] || 0) + 1; const st = s.kd === 'seat'; ok(!s.kd || s.lvl === 1, 'العواصم بالسهل بس'); if (st) { ok(C[s.c].n === x.seat.n && C.every(y => x.seat.cs.some(z => z.n === y.n)), 'مدن المنطقة نفسها ' + x.n); ok(MP.sides(C, x.seat.v).bad === 0, 'أسماء المدن تتراكب ' + C.map(nm)); ok(s.h.x !== 'مو ' + x.seat.n, 'التلميح ما ينفي الصح'); } pos[s.c]++; ty[x.t] = (ty[x.t] || 0) + 1; hk[s.h.k] = (hk[s.h.k] || 0) + 1; left[s.h.left] = (left[s.h.left] || 0) + 1; lvN[s.lvl] = (lvN[s.lvl] || 0) + 1; ok(!i || s.lvl >= G[i - 1].lvl, 'الصعوبة تزيد');
      ok(C.length === 4 && (st || C[s.c] === x) && new Set(C.map(y => y.id)).size === 4, '٤ وواحد صح'); C.forEach((a, i) => C.forEach((b, j) => j > i && ok(!MP.same(a, b), 'اسمين لنفس المكان ' + a.n + '/' + b.n))); ok(C.every(y => y.t === (st ? 'seat' : x.t)), 'من نفس النوع');
      ok(!seen.has(x.id), 'يتكرر باللعبة ' + x.n); seen.add(x.id);
      const ct = new Set(C.map(y => y.a.cont)).size; if (x.t === 'country') ok(s.lvl === 3 || ct === 1, 'قارة وحدة بالمستوى ' + s.lvl + ' ' + C.map(nm));
      if (x.t === 'country' && s.lvl === 3) { const w = C.filter(y => y !== x).map(y => E.sim(x, y)), top = E.pool.country.filter(y => y !== x).map(y => E.sim(x, y)).sort((a, b) => b - a); ok(Math.min(...w) >= top[24], 'الصعب من الأقرب له ' + C.map(nm)); }
      if (x.t === 'city_sa') C.forEach((a, i) => C.forEach((b, j) => j > i && ok(MP.km(a.ll, b.ll) >= 100, 'أقل من ١٠٠ كم ' + a.n + '/' + b.n)));
      if (x.t === 'city_world') { const cs = new Set(C.map(y => y.c)).size; ok(s.lvl === 1 || cs < 4, 'دول مدن العالم ' + s.lvl + ' ' + C.map(nm)); }
      if (s.h.k === 'not') ok(s.h.x !== 'مو ' + x.n && C.some(y => 'مو ' + y.n === s.h.x), 'يشيل غلط'); else { const v = x.a[s.h.k], m = C.filter(y => y.a[s.h.k] == null || y.a[s.h.k] === v).length; ok(v != null && m >= 2 && m <= 3, 'التلميح ما يحسم ' + s.h.x + ' ' + C.map(nm)); }
      if (s.kd === 'cap') ok(v0(s).ask === 'عاصمة أي دولة؟' && !JSON.stringify(Object.assign(v0(s), { o: 0 })).includes(x.cap.n), 'سؤال العاصمة بدون اسمها'); ok(s.h.x && !/undefined|null/.test(s.h.x) && !s.h.x.includes(x.n), 'نص التلميح ' + s.h.x);
      const o = MP.order(rnd); ph[o.indexOf(s.c)]++; const v = MP.ask(s, o, false), j = JSON.stringify(v); ok(!v.h && Object.keys(v).every(k => ['ask', 'm', 'o', 'p', 'rot', 'cap', 'dots'].includes(k)) && v.o.every(z => Object.keys(z).join() === 'k,n'), 'حقول الجوال ' + Object.keys(v)); ok(!j.includes(x.f) && !(s.kd === 'cap' && j.includes(x.id)) && (!st || !j.includes(x.n) || C.some(y => y.n.includes(x.n))) && !j.includes(s.h.x) && !(x.b && j.includes(x.id)), 'تسريب قبل الكشف'); ok(MP.ask(s, o, true).h === s.h.x, 'التلميح بوقته'); }); }
  const pc = a => a.map(v => +(v / q * 100).toFixed(2)); console.log('   أسئلة', q, 'ألعاب', games, 'مكان الصح', pc(pos).join('/'), '· بالجوالات', pc(ph).join('/'), JSON.stringify(ty), JSON.stringify(lvN), 'تلميح', JSON.stringify(hk), 'يبقى', JSON.stringify(left), 'السهل', JSON.stringify(kds)); ok(kds['country:cap'] / (kds['country:cap'] + kds.country) > .4 && kds['region:seat'] / (kds['region:seat'] + kds.region) > .4, 'نص السهل عواصم');
  pc(pos).concat(pc(ph)).forEach(v => ok(v >= 23 && v <= 27, 'توزيع الصح ' + v)); ok(Math.abs(ty.country / q - .6) < .03 && Math.abs(ty.region / q - .15) < .03 && Math.abs(ty.city_sa / q - .15) < .03 && Math.abs(ty.city_world / q - .1) < .03, 'نسب المنوّع'); }

sec('كل مكان يصلح سؤال بكل مستوى');
D.items.forEach(x => [1, 2, 3].forEach(l => { const w = E.choices(x, l, rnd, {}); ok(w && w.length === 3, x.n + ' مستوى ' + l); }));
sec('العواصم');
{ const L = D.items.filter(x => x.cap); console.log('   عواصم', L.length, 'مناطق', D.items.filter(x => x.seat).length); ok(L.length >= 90 && D.items.filter(x => x.seat).length === 13, 'العدد'); const b = s => s.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/(^|\s)ال/g, '').replace(/\s/g, '');
  L.forEach(x => { const p = b(x.cap.n), q = b(x.n); for (let i = 0; i + 4 <= p.length; i++) ok(!q.includes(p.substr(i, 4)), 'اسم العاصمة يفضح ' + x.n + '/' + x.cap.n); });
  D.items.filter(x => x.seat).forEach(x => ok(x.seat.cs.length >= 4 && x.seat.cs.filter(c => c.n === x.seat.n).length === 1 && new Set(x.seat.cs.map(c => c.n)).size === x.seat.cs.length, 'مدن ' + x.n));
  ok(B0({ n: 20, level: 'easy', plain: 1, rnd }).every(q => !q.kd), 'تنطفي'); }
sec('الفئات والتكرار بين الجولات');
{ MP.TYPES.forEach(t => { const G = B0({ n: 20, cats: [t], rnd }); ok(G.length === (t === 'region' ? 13 : 20) && G.every(q => q.x.t === t), 'فئة وحدة ' + t + ' ' + G.length); });
  const G2 = B0({ n: 20, cats: ['region', 'city_sa'], rnd }); ok(G2.length === 20 && G2.every(q => /region|city_sa/.test(q.x.t)), 'فئتين');
  const seen = {}; let k = 0, rep = 0; for (let g = 0; g < 5; g++) { const G = B0({ n: 15, seen, rnd }); G.forEach(q => { if (seen[q.x.id]) rep++; }); G.forEach(q => seen[q.x.id] = ++k); } ok(rep === 0, '٥ جولات ورا بعض بدون تكرار، تكرر ' + rep);
  const s2 = {}; E.pool.region.forEach((x, i) => s2[x.id] = i + 1); const G = B0({ n: 5, cats: ['region'], seen: s2, rnd }); eq(G.map(q => s2[q.x.id]).sort((a, b) => a - b), [1, 2, 3, 4, 5], 'كلهم انشافوا: من الأقدم');
  ok(B0({ n: 15, rot: 1, rnd }).every(q => q.kd ? q.rot === 0 : [90, 180, 270].includes(q.rot)) && B0({ n: 15, rnd }).every(q => !q.rot), 'الدوران اختياري'); eq(B0({ n: 12, lvls: Array.from({ length: 12 }, (_, i) => MP.soloLvl(i)), rnd }).map(q => q.lvl), [1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3], 'تدرّج لحالك'); }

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
  let s = MP.solo(); [1, 1, 0, 1, 1, 1, 0, 0].forEach(v => s = MP.soloAdd(s, v)); eq([s.h, s.ok, s.best, s.over, MP.soloAdd(s, 1).ok], [0, 5, 3, true, 5], 'لحالك ٣ قلوب'); eq(MP.soloBest({ ok: 7, best: 2 }, s), { ok: 7, best: 3 }, 'الأفضل ينحفظ');
  const nq = { c: 0, x: { nb: ['z'] }, ch: [{ id: 'x' }, { id: 'z' }, { id: 'w' }] }; ok(MP.near(nq, 1) && !MP.near(nq, 2) && !MP.near(nq, 0), 'جارتها'); }
console.log(f ? 'فشل ' + f + ' من ' + n : 'تمام: ' + n + ' فحص'); process.exit(f ? 1 : 0);
