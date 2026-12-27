// طلب 1.50: الرئيسية (زر شاشة كاملة بالبداية، ترتيب ألعاب الجوالات، زر الشيخ بدل بطولة المجلس) + ردهة لمّة مرتّبة (بدون خطة اللعب، المحتوى بالإعدادات، غرفة جديدة عند الباركود)
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const errs = [];
  const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' }); c.setDefaultTimeout(8000);
  const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(800);
  // شاشة البداية
  const r = await p.evaluate(() => { const e = document.getElementById('spfs'), q = e.getBoundingClientRect(), t = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); return { vis: q.width > 0, top: t === e }; });
  ok(r.vis && r.top, 'زر «شاشة كاملة» ظاهر وقابل للضغط بشاشة البداية');
  await p.click('#go').then(() => p.click('#whoskip')); await p.waitForTimeout(400);
  const order = await p.$$eval('.grp-t ~ a.game', l => l.map(a => a.getAttribute('data-g')));
  ok(order.slice(-4).join() === 'br,wsh,maf,jw', '(1.92) ترتيب ألعاب الجوالات: برا السالفة ← وش الصح ← المافيا ← لمّة (' + order.slice(-4).join() + ')');
  ok(await p.locator('#fambtn').isVisible() && (await p.evaluate(() => { const q = document.getElementById('fambtn').getBoundingClientRect(), a = document.getElementById('sub').getBoundingClientRect(); return q.width > 60 && Math.abs(q.top - a.top) < 4; })), 'زر «بطولة المجلس» ظاهر جنب «اشترك» (1.56)');
  ok(await p.evaluate(() => document.getElementById('honorbtn').hidden), 'بدون نتائج: زر الشيخ مخفي ('  + (await p.textContent('#honorbtn')).trim() + ')');
  // بعد نتيجة: «شيخكم …»
  await p.evaluate(() => { localStorage.setItem('majlis_honor', JSON.stringify([{ kind: 'game', game: 'sj', gname: 'سين جيم', team: true, winner: 'الصقور', date: new Date().toISOString(), rows: [{ n: 'الصقور', s: 10, r: 1 }, { n: 'النخيل', s: 5, r: 2 }] }])); });
  await p.reload(); await p.waitForTimeout(700); if (await p.locator('#go').isVisible()) await p.click('#go').then(() => p.click('#whoskip')); await p.waitForTimeout(400);
  const hb = (await p.textContent('#honorbtn')).trim(); ok(/شيخكم/.test(hb) && /الصقور/.test(hb), 'بعد فوز: «' + hb + '»');
  // ردهة لمّة
  await p.locator('a.game[href="jawlat.html"]').click(); await p.waitForTimeout(1500); await require('../jwopen.js')(p); const fr = p.frame({ name: 'majlis-play' });
  ok(await fr.locator('.jw-pcard').count() === 0 && await fr.locator('.jw-gl').count() === 0, 'ما فيه بطاقة «خطة اللعب» بالردهة');
  ok(await fr.locator('.jw-lobby [data-a=content]').count() === 0, 'زر المحتوى مو بالردهة');
  ok(await fr.locator('.jw-join [data-a=newcode]').count() === 1, 'زر «غرفة جديدة» جنب الباركود');
  const code0 = await fr.evaluate(() => JW_HOST.state().code); await fr.click('.jw-join [data-a=newcode]'); await fr.waitForTimeout(400);
  ok((await fr.evaluate(() => JW_HOST.state().code)) !== code0, 'الضغطة تغيّر رمز الغرفة');
  const ov = await fr.evaluate(() => { const bad = []; const box = q => document.querySelector(q).getBoundingClientRect(); const L = document.querySelector('.jw-lobby').getBoundingClientRect(); ['.jw-join', '.jw-tl', '.jw-plan', '.mj-cta', '.jw-newroom'].forEach(s => { const q = box(s); if (q.right > innerWidth + 1 || q.bottom > innerHeight + 1 || q.left < -1) bad.push(s); }); const a = box('.jw-newroom'), j = box('.jw-join'); if (a.bottom > j.bottom + 1) bad.push('newroom خارج البطاقة'); return bad; });
  ok(ov.length === 0, 'كل عناصر الردهة داخل الشاشة 1920 ' + ov.join(','));
  await fr.click('[data-a=settings]'); await fr.waitForTimeout(150); await fr.click('[data-mjtab="jw:games"]'); await fr.waitForTimeout(300);
  ok(await fr.locator('.jw-gset').isVisible(), '«🎮 الألعاب» يفتح الإعدادات على تبويب الألعاب');
  ok(await fr.locator('[data-a=content]').isVisible(), 'زر المحتوى داخل الإعدادات');
  await fr.click('[data-a=close]'); await fr.waitForTimeout(200);
  for (const [w, h] of [[1366, 768], [1024, 600], [390, 844]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(500);
    const bad = await fr.evaluate(() => { const q = document.querySelector('.mj-cta').getBoundingClientRect(); return q.right > innerWidth + 1 || q.left < -1 || (innerWidth > 900 && q.bottom > innerHeight + 1); });
    ok(!bad, 'زر البدء ظاهر بمقاس ' + w + '×' + h);
  }
  ok(errs.length === 0, 'بدون أخطاء ' + errs.join('|'));
  await b.close(); console.log(f ? f + ' FAIL' : 'ALL OK'); process.exit(f ? 1 : 0);
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
