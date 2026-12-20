// 1.61: الشاشة الافتتاحية مع التكبير على جوال ضيق — زر «⛶ شاشة كاملة» (ثابت فوق) كان يغطي عنوان «مجلس الألعاب!» لأن المحتوى أطول من الشاشة.
// الحين مع التكبير يتحجز مكان الزر والمحتوى يتمرر؛ بدون تكبير ما تغيّر شي.
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  for (const [w, h, z] of [[320, 568, '1.3'], [320, 568, '1.15'], [360, 640, '1.3'], [390, 844, '1.3'], [412, 915, '1.3'], [844, 390, '1.3'], [320, 568, '1'], [360, 640, '1'], [1366, 768, '1']]) {
    const tag = 'الافتتاحية ' + w + '×' + h + ' تكبير ' + Math.round(z * 100) + '٪';
    const c = await b.newContext({ viewport: { width: w, height: h } }); await c.addInitScript('try{localStorage.setItem("majlis_zoom","' + z + '")}catch(e){}'); c.setDefaultTimeout(8000);
    const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(600);
    const o = await p.evaluate(() => { const f = document.getElementById('spfs').getBoundingClientRect(), rg = document.createRange(); rg.selectNodeContents(document.querySelector('#splash h1')); const t = rg.getBoundingClientRect(); return Math.min(f.right, t.right) - Math.max(f.left, t.left) > 1 && Math.min(f.bottom, t.bottom) - Math.max(f.top, t.top) > 1; });
    ok(!o, tag + ': زر ⛶ ما يغطي عنوان «مجلس الألعاب!»');
    for (const id of ['spfam', 'go', 'whobtn']) {
      const hit = await p.evaluate(i => { const d = document.getElementById(i); d.scrollIntoView({ block: 'nearest' }); const r = d.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, e = document.elementFromPoint(cx, cy); return !!e && (e === d || d.contains(e)) && cx >= 0 && cx <= innerWidth && cy >= 0 && cy <= innerHeight; }, id);
      ok(hit, tag + ': #' + id + ' يوصله ويتضغط');
    }
    ok(errs.length === 0, tag + ': بدون أخطاء كونسول');
    await c.close();
  }
  await b.close(); console.log(f ? 'FAILS ' + f : 'ALL OK'); process.exit(f ? 1 : 0);
})();
