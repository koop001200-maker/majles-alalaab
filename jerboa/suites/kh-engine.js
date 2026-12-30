/* «النقاط والجولات» و«الخطفة»: المنطق بس (بدون متصفح) — الجدول، المراكز، التعادل، الصفر، الأعداد ٢–١٦ وأكثر، الأفكار ١٠٠٠ مرة، قبول الوقت */
const R = process.env.JROOT || require('path').resolve(__dirname, '../..'), S = require(R + '/js/jw-score.js'), K = require(R + '/js/jw-kh.js');
let f = 0, n = 0; const ok = (c, m) => { n++; if (!c) { f++; if (f < 40) console.log('FAIL', m); } }, eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ': ' + JSON.stringify(a) + ' ≠ ' + JSON.stringify(b)), sec = t => console.log('-- ' + t);
let seed = +process.env.SEED || Date.now() % 1e9; console.log('seed', seed); const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

sec('جدول المراكز (منسوخ من الطلب بشكل مستقل)');
const T = `2:100,0|3:100,50,0|4:100,70,25,0|5:100,80,50,20,0|6:100,80,60,35,15,0|7:100,85,70,50,25,15,0|8:100,85,75,55,40,20,10,0|9:100,90,80,65,50,30,20,10,0|10:100,90,80,70,55,40,25,15,10,0|11:100,90,80,75,60,50,35,25,15,10,0|12:100,90,85,75,65,55,40,30,20,15,5,0|13:100,95,85,80,70,60,50,35,25,20,15,5,0|14:100,95,85,80,70,65,55,40,30,25,15,10,5,0|15:100,95,85,80,75,65,55,50,40,30,20,15,10,5,0|16:100,95,90,80,75,70,60,50,45,35,25,20,15,10,5,0`;
T.split('|').forEach(l => { const [k, v] = l.split(':'), t = v.split(',').map(Number); eq(S.auto(+k), t, 'جدول ' + k); ok(S.okTable(t, +k), 'صالح ' + k); });
for (let k = 17; k <= 60; k++) { const t = S.auto(k); ok(S.okTable(t, k) && t[0] === 100 && Math.abs(t[k - 1]) < 1e-9, 'معادلة ' + k); }
{ const t = S.auto(31), near = (a, b) => Math.abs(a - b) < 1e-9; ok(near(t[10], 70) && near(t[20], 25) && near(t[5], 85), 'المعادلة عند ⅓ و⅔ و⅙ ' + [t[5], t[10], t[20]]); ok(S.auto(20).some(x => x % 5), 'بدون تقريب إلى ٥'); }

sec('بالمراكز');
const pts = (raws, first = 100, t) => { const r = S.places(raws.map((raw, i) => ({ i, raw })), first, t || S.auto(raws.length)); return raws.map((_, i) => r.find(x => x.i === i).pts); };
eq(pts([270, 240, 90, 40]), [100, 70, 25, 0], 'مثال الطلب'); eq(pts([40, 270, 90, 240]), [0, 100, 25, 70], 'أي ترتيب');
eq(pts([200, 200, 90, 40]), [100, 100, 25, 0], 'تعادل على الأول'); eq(pts([200, 90, 90, 40]), [100, 70, 70, 0], 'تعادل على الثاني'); eq(pts([50, 50, 50, 50]), [100, 100, 100, 100], 'الكل متعادل');
eq(pts([0, 0, 0, 0]), [0, 0, 0, 0], 'محد جاوب'); eq(pts([10, 0, 0, 0]), [100, 0, 0, 0], 'الصفر ما ياخذ'); eq(pts([-10, 20]), [0, 100], 'سالب'); eq(pts([-10, 0]), [0, 0], 'كلهم صفر أو أقل');
eq(pts([270, 240, 90, 40], 1000), [1000, 700, 250, 0], 'قيمة الأول ١٠٠٠'); eq(pts([4, 3, 2, 1], 50), [50, 35, 13, 0], 'قيمة الأول ٥٠ (النصف للأعلى)');
for (let k = 2; k <= 16; k++) { eq(pts(Array.from({ length: k }, (_, i) => 1000 - i * 10)), S.auto(k), 'كل المراكز بعدد ' + k); for (let z = 0; z < 40; z++) { const raw = Array.from({ length: k }, () => Math.floor(rnd() * 6) * 10), p = pts(raw), t = S.auto(k); ok(raw.every((x, i) => p[i] === (x <= 0 ? 0 : t[raw.filter(y => y > x).length])), 'عشوائي ' + k + ' ' + raw); } }

sec('الخطفة: الحساب');
const sn = (list, full = 100, pct = 50) => { const r = S.snatch(list.map((x, i) => ({ i, ok: x != null, ms: x })), list.length, full, pct, S.auto(list.length)); return list.map((_, i) => r[i].pts); };
eq(sn([500, 700, 900, 1200]), [50, 35, 13, 0], 'الكل صح'); eq(sn([700, null, 500, null]), [35, 0, 50, 0], 'اثنين بس صح'); eq(sn([null, null, null, null]), [0, 0, 0, 0], 'محد صح');
eq(sn([500, 500, 900, 1200]), [50, 50, 13, 0], 'تعادل بالمللي ثانية'); eq(sn([1, 2, 3, 4], 300), [150, 105, 38, 0], 'تراكمي: ٣ أسئلة × ١٠٠'); eq(sn([1, 2, 3, 4], 100, 25), [25, 18, 6, 0], '٢٥٪'); eq(sn([1, 2, 3, 4], 100, 100), [100, 70, 25, 0], '١٠٠٪');
for (let k = 2; k <= 16; k++) { const r = sn(Array.from({ length: k }, (_, i) => 300 + i)); eq(r, S.auto(k).map(x => Math.floor(x / 2 + .5)), 'خطفة ' + k); }

sec('الإعدادات والجدول المخصص');
eq(S.cfg({}), { mode: 'cum', rq: 3, first: 100, tbl: 'auto', every: 1, pct: 50, custom: {}, off: {} }, 'الافتراضي'); eq(S.cfg(null), S.cfg({}), 'فاضي'); eq(S.cfg({ rq: 99, first: 7, pct: 33, every: 9, mode: 'x', custom: { 4: [1, 2, 3, 4], 3: [100, 60, 10] } }), { mode: 'cum', rq: 3, first: 100, tbl: 'auto', every: 1, pct: 50, custom: { 3: [100, 60, 10] }, off: {} }, 'قيم خربانة'); ok(S.cfg({ every: 0 }).every === 0, 'مطفأة');
eq(S.tableFor(3, { tbl: 'custom', custom: { 3: [100, 60, 10] } }), { t: [100, 60, 10], miss: false }, 'مخصص'); eq(S.tableFor(4, { tbl: 'custom', custom: { 3: [100, 60, 10] } }), { t: [100, 70, 25, 0], miss: true }, 'ما فيه مخصص لهالعدد');
for (let z = 0; z < 3000; z++) { const k = 2 + Math.floor(rnd() * 15); let t = S.auto(k); for (let j = 0; j < 12; j++) t = S.nudge(t, Math.floor(rnd() * k), rnd() < .5 ? 5 : -5); ok(S.okTable(t, k), 'تعديل ' + t); }

sec('الأفكار الـ٣٦: ١٠٠٠ نسخة من كل فكرة وكل صيغة');
const by = Object.fromEntries(K.COLORS.map(c => [c.k, c])), hex = h => K.COLORS.find(c => c.h === h), named = n => K.COLORS.find(c => c.n === n || c.d === n), D = K.DIRS, ang = a => D.find(d => d.a === a).k, opp = a => (a + 180) % 360, dn = w => D.find(d => d.n === w);
const shp = n => K.SHAPES.find(x => x.n === n || x.d === n), last = q => (q.ph || []).reduce((s, p) => p.s || s, q.s), lastO = q => (q.ph || []).reduce((o, p) => p.o || o, q.o);
const inQ = (q, re) => re.test(q.q), by_n = (q, n) => q.o.find(o => o.n === n).v, nums = q => q.o.map(o => +o.v);
const solve = { // حل مستقل من التعليمة واللي ينعرض ويظهر على الأزرار
  1: q => hex(q.s.h).k, 2: q => named(q.s.w).k,
  3: q => { const m = q.q.match(/«(.+)»/); return m ? q.o.find(o => o.n === m[1]).v : q.o.find(o => hex(o.h).d === q.q.split(' ').pop()).v; },
  4: q => hex(inQ(q, /الخلفية/) ? q.s.bg : q.s.h).k,
  5: q => { const lie = inQ(q, /الكذابة/), m = q.o.filter(o => (hex(o.fg).n === o.n) !== lie); return m.length === 1 ? m[0].v : 'غامض'; },
  6: q => q.o.filter(o => hex(o.h).d !== q.q.split(' ').pop()).map(o => o.v),
  7: q => ang(inQ(q, /عكس/) ? opp(q.s.a) : q.s.a), 8: q => ang((q.q.match(/عكس/g).length % 2) ? opp(q.s.a) : q.s.a),
  9: q => inQ(q, /المكتوب/) ? dn(q.s.w).k : ang(q.s.a), 10: q => ang(inQ(q, /الأوسط/) ? q.s.l[2] : q.s.l[0]),
  11: q => { const blue = q.s.h === by.blue.h, withBlue = /^الأزرق معه|عكسه.*معه$/.test(q.q) && q.q.startsWith('الأزرق معه'); return ang(blue === withBlue ? q.s.a : opp(q.s.a)); },
  12: q => inQ(q, /الكلمة المكتوبة/) ? dn(q.s.w).k : q.s.at,
  13: () => 'go', 14: q => { const t = last(q).t2.split(' ').pop(); return q.o.find(o => shp(o.n) ? shp(o.n).d === t : by[o.v].d === t).v; },
  15: q => by_n(q, q.q.match(/«(.+)»/)[1]), 16: q => by_n(q, q.q.match(/«(.+)»/)[1]), 17: q => 'n' + (inQ(q, /ثلاث/) ? 3 : 2),
  18: () => 'go', 19: q => { const t = last(q).t2.split(' ').pop(); return q.o.find(o => shp(o.n) ? shp(o.n).d === t : by[o.v].d === t).v; },
  20: q => { const m = q.o.filter(o => !o.shake); return m.length === 1 ? m[0].v : 'غامض'; }, 21: () => 'go', 22: () => 'go', 23: () => 'up',
  24: q => String((inQ(q, /الأصغر/) ? Math.min : Math.max)(...q.s.l.map(x => x.n))), 25: q => String(q.s.l.find(x => !!x.big !== inQ(q, /أصغر/)).n),
  26: q => String(q.s.l.length), 27: q => String([...q.s.t2].length),
  28: q => { const real = K.SIZES.find(p => q.o.some(o => o.n === p[0][0])); return by_n(q, real[inQ(q, /أصغر/) ? 1 : 0][0]); },
  29: () => 'done', 30: q => inQ(q, /المكتوب/) ? shp(q.s.w).k : q.s.k,
  31: q => inQ(q, /المكتوب/) ? K.FACES.find(f => f[1] === q.s.w)[0] : K.FACES.find(f => f[2] === q.s.e)[0],
  32: q => inQ(q, /المكتوب/) ? K.ANIMALS.find(a => a[1] === q.s.w)[0] : K.ANIMALS.find(a => a[2] === q.s.e)[0],
  33: q => { const sun = last(q).e === '☀️', m = q.q.match(new RegExp((sun ? 'الشمس' : 'القمر') + ' = (ليل|نهار)')); return by_n(q, m[1]); },
  34: q => { const h = K.HANDS.find(x => x.e === q.s.e); return (inQ(q, /^فوز/) ? K.HANDS.find(x => x.beats === h.k) : K.HANDS.find(x => x.k === h.beats)).k; },
  35: q => K.FACTS.find(f => f[0] === q.s.t2)[1] ? 'no' : 'yes', 36: q => q.o[['الأول', 'الثاني', 'الثالث'].indexOf(q.q.split(' ')[2])].v };
eq(K.IDEAS.map(d => d.id), Array.from({ length: 36 }, (_, i) => i + 1), '٣٦ فكرة'); eq(K.IDEAS.filter(d => d.star).map(d => d.id), [1, 7, 8, 13, 14, 15, 19, 23, 24, 27, 28, 34], 'المرشحة ⭐'); eq(K.IDEAS.filter(d => d.moving).map(d => d.id), [20, 21], 'المتحركة');
K.IDEAS.forEach(d => { const seen = new Set(); let bad = {}; const chk = (c, m) => { n++; if (!c) { f++; if (!bad[m]) { bad[m] = 1; console.log('FAIL', d.id, m); } } };
  for (let v = 0; v < 2; v++) for (let z = 0; z < 1000; z++) { const q = K.make(d.id, v, rnd), vs = lastO(q).map(o => o.v), oks = [].concat(q.ok); seen.add(JSON.stringify([q.q, q.s, q.o, q.ok, q.sig, q.path, q.ph]));
    chk(new Set(vs).size === vs.length, 'أزرار مكررة ' + vs);
    chk(q.kind === 'twice' ? q.ok === 'n' + q.times : q.kind === 'order' ? q.ok === 'done' : oks.every(x => vs.includes(x)) && (d.id === 6 ? oks.length === 3 : oks.length === 1), 'الجواب من الأزرار ' + JSON.stringify([q.ok, vs]));
    chk(String([].concat(solve[d.id](q)).sort()) === String([].concat(q.ok).sort()), 'الحل المستقل ' + JSON.stringify(q));
    chk(q.q.split(/\s+/).length <= 6, '٦ كلمات أو أقل: ' + q.q); chk(q.sol && !/undefined/.test(JSON.stringify(q)), 'نص الحل'); chk(q.play > 0 && q.play <= 12000, 'الوقت ' + q.play);
    chk(!q.sig || q.play > q.sig, 'الإشارة قبل نهاية الوقت'); chk(!q.sig || (q.ph && q.ph.some(p => p.at === q.sig)) , 'تغيير عند الإشارة'); chk(!q.ph || q.ph.every((p, i) => p.at > (i ? q.ph[i - 1].at : 0) && p.at < q.play), 'ترتيب التغييرات');
    const cols = q.o.filter(o => by[o.v] && (o.h || o.fg || o.n === by[o.v].n)).map(o => o.v); chk(cols.every(a => cols.every(b => a === b || !by[a].bad.includes(b))), 'ألوان متقاربة ' + cols);
    if (d.id === 1 || d.id === 2 || d.id === 4) chk(named(q.s.w).h !== q.s.h && q.s.h !== q.s.bg && named(q.s.w).h !== q.s.bg, 'الكلمة بغير لونها');
    if (d.id === 36) chk(q.o.every((o, i) => i !== +q.ok.slice(1) || o.n !== q.q.split(' ')[2]), 'الزر الصح مكتوب عليه غير ترتيبه');
    if (d.id === 24) { const [x, y] = q.s.l, big = x.big ? x : y; chk(x.n !== y.n && !!x.big !== !!y.big && String(big.n) !== q.ok, 'الضخم هو الفخ'); } }
  chk(seen.size > (d.id === 17 || d.id === 22 ? 1 : 3), 'القيم تتغير ' + seen.size); });

sec('اختيار الفكرة');
for (let z = 0; z < 300; z++) { const mem = {}, off = {}; if (z % 3 === 0) off[K.IDEAS[z % K.IDEAS.length].id] = 1; const N = K.IDEAS.length - Object.keys(off).length; let last = null, cyc = []; for (let j = 0; j < N * 4; j++) { const p = K.pick(mem, off, rnd), d = K.idea(p.id); ok(!off[p.id], 'المطفية ما تطلع'); ok(N < 2 || d.g !== last, 'نفس المجموعة مرتين ' + d.g); ok(!cyc.includes(p.id), 'تكررت قبل ما تخلص ' + cyc); cyc.push(p.id); if (cyc.length === N) cyc = []; ok(p.v === Math.floor(j / N), 'الصيغة تتبدل ' + p.v); last = d.g; } }
ok(K.pick({}, Object.fromEntries(K.IDEAS.map(x => [x.id, 1])), rnd) === null, 'كلها مطفية');

sec('قبول الوقت');
const q1 = K.make(1, 0, rnd), q17 = K.make(17, 0, rnd), q22 = K.make(22, 0, rnd), q33 = K.make(33, 0, rnd), q23 = K.make(23, 0, rnd), q13 = K.make(13, 0, rnd), at = 1e6, bad1 = q1.o.find(o => o.v !== q1.ok).v;
eq(K.judge(q1, { v: q1.ok, ms: 800 }, at, at + 950, 0), { v: q1.ok, ms: 800, ok: true, early: 0 }, 'عادي'); ok(K.judge(q1, { v: bad1, ms: 800 }, at, at + 950, 0).ok === false, 'غلط'); ok(K.judge(q1, { v: q1.ok, ms: 60 }, at, at + 200, 0) === null, 'أقل من ١٠٠ يُهمل'); ok(K.judge(q1, { v: 'xx', ms: 600 }, at, at + 700, 0) === null, 'خيار غريب'); ok(K.judge(q1, { v: q1.ok, ms: 'x' }, at, at + 700, 0) === null, 'وقت خربان'); ok(K.judge(q1, { early: 1 }, at, at + 700, 0) === null, 'ما فيها إشارة فما فيه «بدري»');
ok(K.judge(q1, { v: q1.ok, ms: 150 }, at, at + 3000, 0).ms === 2600, 'يدّعي ٠٫١٥ ووصل بعد ٣ ث ← ٢٫٦'); ok(K.judge(q1, { v: q1.ok, ms: 1500 }, at, at + 2500, 900).ms === 1500, 'شبكة بطيئة (٩٠٠) ما تخسره'); ok(K.judge(q1, { v: q1.ok, ms: 900 }, at, at + 500, 0).ms === 900, 'ساعة متقدمة شوي');
ok(K.judge(q13, { early: 1 }, at, at + 900, 0).early === 1, '١٣: ضغط بدري'); eq(K.judge(q13, { v: 'go', ms: 40 }, at, at + q13.sig + 150, 0), { v: 'go', ms: 40, ok: true, early: 0 }, '١٣: السريع بعد الإشارة ينحسب'); ok(K.judge(q13, { v: 'go', ms: 300 }, at, at + 500, 0).early === 1, '١٣: وصل قبل الإشارة بكثير'); ok(K.judge(q13, { v: 'go', ms: -5 }, at, at + q13.sig + 100, 0) === null, '١٣: سالب');

eq(K.judge(q17, { v: 'n2', ms: 700, w: 700 }, at, at + 1500, 0), { v: 'n2', ms: 700, ok: true, early: 0 }, '١٧: انتظار الثالثة ما ينحسب عليه'); ok(K.judge(q17, { v: 'x', ms: 800 }, at, at + 900, 0).ok === false, '١٧: ثلاث ← غلط'); ok(K.judge(q17, { v: 'n2', ms: 200, w: 99999 }, at, at + 5000, 0).ms >= 3900, '١٧: ما يقدر يدّعي انتظار طويل');
eq(K.judge(q22, { v: 'go', ms: q22.zero - 120 }, at, at + q22.zero, 0).ms, 120, '٢٢: قبل الصفر'); eq(K.judge(q22, { v: 'go', ms: q22.zero + 90 }, at, at + q22.zero + 200, 0).ms, 90, '٢٢: بعد الصفر');
ok(K.judge(q33, { early: 1 }, at, at + 500, 0) === null, 'مقفلة: ما فيه بدري'); ok(K.judge(q23, { early: 1 }, at, at + 900, 0).early === 1, '٢٣: رفع بدري'); ok(K.judge(q23, { v: 'up', ms: 60 }, at, at + q23.sig + 200, 0).ok, '٢٣: رفع سريع');

console.log(`kh-engine: ${n - f}/${n}` + (f ? ' FAILS ' + f : ' ALL OK')); process.exit(f ? 1 : 0);
