// 1.65: لمّة بدون شاشة شرح قبل اللعبة، بدون سطر مفاتيح السنة ولا سطر «ثبّتوا دبوسكم»، وخريطة بخطوط ناعمة.
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const c = await b.newContext({ viewport: { width: 1366, height: 768 } }); c.setDefaultTimeout(8000);
  await c.addInitScript('try{sessionStorage.setItem("majlis_started","1")}catch(e){}');
  await c.addInitScript('try{sessionStorage.removeItem("majlis_jwhome");localStorage.removeItem("jw_host_v1")}catch(e){}');
  const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + R + '/jawlat.html'); await p.waitForTimeout(700);
  await p.click('[data-a=open]'); await p.waitForTimeout(300);
  for (const n of ['سعود', 'نورة']) { await p.fill('#jw-tvname', n); await p.click('[data-a=tvadd]'); await p.waitForTimeout(150); }
  const only = g => p.evaluate(g => { const S = JW_HOST.state(); S.settings.games = [g].concat(S.settings.games.filter(k => k !== g)); S.settings.off = {}; S.settings.games.forEach(k => { if (k !== g) S.settings.off[k] = true; }); S.settings.rounds = 1; JW_HOST.core.save(); JW_HOST.render(); }, g);
  const ph = () => p.evaluate(() => JW_HOST.state().phase);
  for (const g of ['pin', 'year', 'snap']) {
    await p.evaluate(() => { const S = JW_HOST.state(); S.phase = 'lobby'; JW_HOST.core.save(); JW_HOST.render(); }); await only(g);
    await p.click('[data-a=start]'); await p.waitForTimeout(300);
    ok(await ph() === 'ready', g + ': تبدأ بـ«استعدوا» مباشرة بدون شاشة شرح');
    const t = await p.evaluate(() => document.body.innerText + (document.querySelector('.jw-demo') ? 'DEMO' : '')); ok(!/كل واحد يجاوب من جواله|يلا نبدأ|DEMO/.test(t), g + ': ما في جملة الطريقة ولا مثال ولا «يلا نبدأ»');
    await p.evaluate(() => JW_HOST.act('skip')); await p.waitForTimeout(700);
    const tp = await p.evaluate(() => document.body.innerText);
    if (g === 'year') ok(!/PgUp|للتأكيد · Enter/.test(tp), 'السنة: ما في سطر المفاتيح');
    if (g === 'pin') ok(!/ثبّتوا دبوسكم/.test(tp) && await p.evaluate(() => { const l = document.querySelector('.jw-map .jw-grid'); return !l || getComputedStyle(l).shapeRendering === 'geometricprecision'; }), 'الدبوس: ما في جملة «ثبّتوا دبوسكم» والخريطة ناعمة');
  }
  ok(errs.length === 0, 'بدون أخطاء ' + errs.join('|'));
  await b.close(); console.log(f ? 'FAILS ' + f : 'ALL OK'); process.exit(f ? 1 : 0);
})();
