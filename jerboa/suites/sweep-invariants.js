// 1.58: اختبار محلّل التقلّب نفسه (jerboa/sweep.js ← invariants) — الإيجابيات الكاذبة اللي كشفها «الجربوع الكامل» تختفي،
// والأخطاء الحقيقية تبقى تنصاد: (١) زر شفاف تماماً (شاشة البداية وهي تطلع ٤٨٠ms) ما يُحسب «تداخل»،
// (٢) زر داخل شريط/منطقة تمرير (شرائح التصنيفات بالصور) ما يُحسب «خارج الشاشة».
const lib = require('../lib.js');
const sweep = require('../sweep.js');
const { chromium, open, url, problems } = lib;
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
const run = async (p, tag) => { problems.length = 0; await sweep.invariants(p, tag, '360x640/unit', []); return problems.map(x => x.msg); };
(async () => {
  const b = await chromium.launch();
  // --- ضوابط مصطنعة (إيجابي حقيقي + إيجابي كاذب لكل فحص)
  { const p = await open(b, [360, 640], {});
    await p.setContent('<body style="margin:0">' +
      '<button style="position:absolute;left:10px;top:10px;width:100px;height:40px">a</button><button style="position:absolute;left:90px;top:10px;width:100px;height:40px">b</button>' + // تداخل حقيقي (مركز كل زر ظاهر)
      '<button style="position:absolute;left:-500px;top:100px;width:80px;height:30px">c</button>' +                                                                                 // خارج الشاشة فعلاً
      '<div style="position:absolute;top:200px;left:0;overflow:auto;width:100px"><div style="width:5000px"><button style="margin-left:2000px">d</button></div></div>' +        // بشريط تمرير: تصميم
      '<div style="opacity:0;position:absolute;top:300px;left:10px"><button style="position:absolute;left:10px;top:10px;width:100px;height:40px">e</button></div>' +           // شفاف
      '<button style="position:absolute;left:100px;top:300px;width:100px;height:40px">f</button></body>');
    const m = await run(p, 'synthetic');
    ok(m.some(x => /buttons overlap: a × b/.test(x)), 'تداخل حقيقي a×b يتصاد');
    ok(m.some(x => /element outside screen: c/.test(x)), 'عنصر خارج الشاشة فعلاً (c) يتصاد');
    ok(!m.some(x => /outside screen: d/.test(x)), 'زر داخل شريط تمرير (d) ما يُحسب خارج الشاشة');
    ok(!m.some(x => /overlap: (e|f)\b| × (e|f)\b/.test(x)), 'زر شفاف (e) ما يُحسب تداخل');
    await p.context().close(); }
  // --- الحالتان الحقيقيتان
  { const p = await open(b, [360, 390], { sub: true, init: 'try{localStorage.setItem("majlis_zoom","0.7")}catch(e){}' });
    await p.goto(url('index.html')); await p.waitForTimeout(600);
    await p.click('#hm', { timeout: 2000 }); await p.waitForTimeout(700);              // الشاشة الافتتاحية
    await p.click('#go', { timeout: 2000, noWaitAfter: true }).then(() => p.click('#whoskip')); await p.waitForTimeout(100); // تطلع بحركة، والرئيسية تحتها
    const raw = await p.evaluate(() => document.getElementById('splash').hidden === false && getComputedStyle(document.getElementById('splash')).opacity === '0');
    ok(raw, 'الحالة الأصلية: الشاشة الافتتاحية شفافة وما زالت بالصفحة (حركة الخروج)');
    const m = await run(p, 'index');
    const ov = m.filter(x => /buttons overlap/.test(x));
    ok(!ov.length, 'الرئيسية والافتتاحية تطلع: بدون «buttons overlap»' + (ov.length ? ' — ' + ov[0].slice(0, 90) : ''));
    await p.context().close(); }
  { const p = await open(b, [360, 640], { sub: true, init: 'try{localStorage.setItem("majlis_zoom","0.7")}catch(e){}' });
    await p.goto(url('suwar.html')); await p.waitForTimeout(500);
    await p.click('text=⚙️ الإعدادات', { timeout: 2000 }); await p.waitForTimeout(400);
    await p.click('[data-mjtab="sw:puzzles"]', { timeout: 2000 }); await p.waitForTimeout(300);
    const n = await p.evaluate(() => [...document.querySelectorAll('.sw-cats button')].filter(b => { const r = b.getBoundingClientRect(); return r.width && (r.right < -4 || r.left > innerWidth + 4); }).length);
    ok(n > 0, 'الحالة الأصلية: ' + n + ' شريحة تصنيف خارج الشاشة داخل شريط تمرير');
    const m = await run(p, 'suwar');
    ok(!m.some(x => /outside screen/.test(x)), 'سوّار: شرائح التصنيف ما تنحسب «خارج الشاشة»');
    await p.context().close(); }
  await b.close(); console.log(f ? 'FAILS ' + f : 'ALL OK'); process.exit(f ? 1 : 0);
})();
