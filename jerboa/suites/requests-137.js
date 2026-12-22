// طلب 1.37: «حط زر انهاء البطولة» — زر 🏁 بالهيدر طول البطولة: نتوّج الحين بالترتيب الحالي / إلغاء بدون تتويج / رجوع
const R = process.env.JROOT || '/home/user/-.';
const W = require('../famwiz.js');
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const fresh = async (w, h) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    await c.addInitScript(() => { try { localStorage.setItem('majlis_fam_snd', '0'); } catch (e) {} });
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(700); return [c, p];
  };
  const F = p => p.evaluate(() => JSON.parse(localStorage.getItem('majlis_fam')));
  const setup = async p => {
    await p.keyboard.press('Enter'); await p.waitForTimeout(500);
    ok(await p.locator('#fambox .f-end').count() === 0, 'التجهيز: ما فيه زر إنهاء (البطولة ما بدت)');
    await p.fill('[data-ft="0"]', 'الشباب'); await p.fill('[data-ft="1"]', 'البنات');
    await W.step(p, 3); await p.uncheck('[data-f-ev]');
    await W.begin(p); await p.waitForTimeout(300);
  };
  const game = async (p, order) => {
    await p.click('[data-f=play]'); await p.waitForTimeout(900); await p.goBack(); await p.waitForTimeout(700);
    for (const i of order) { await p.click('[data-fw="' + i + '"]'); await p.waitForTimeout(60); }
    await p.click('[data-f=famok]'); await p.waitForTimeout(250);
  };
  for (const [w, h] of [[1920, 1080], [1366, 768], [390, 844]]) {
    const [c, p] = await fresh(w, h);
    await setup(p);
    const vis = async () => { const bx = await p.locator('#fambox .f-end').boundingBox(); return !!bx && bx.y >= 0 && bx.y + bx.height <= h && bx.x >= 0 && bx.x + bx.width <= w; };
    ok(await p.locator('#fambox .f-end').count() === 1 && await vis(), w + ': زر «🏁 إنهاء البطولة» ظاهر بالهيدر من أول البطولة');
    // قبل أي نتيجة: ما فيه تتويج، بس رجوع وإلغاء
    await p.click('#fambox .f-end'); await p.waitForTimeout(200);
    ok(await p.locator('#fambox [data-f=endcrown]').count() === 0 && await p.locator('#fambox [data-f=endback]').count() === 1 && /ما لعبتوا/.test(await p.textContent('#fambox')), w + ': قبل أي لعبة: «ما لعبتوا» بدون زر تتويج');
    await p.click('#fambox [data-f=endback]'); await p.waitForTimeout(200);
    ok(await p.locator('#fambox [data-f=play]').count() === 1, w + ': «رجوع» يرجّع للبطولة');
    await game(p, [1, 0]);
    ok(await p.locator('#fambox .f-end').count() === 1, w + ': الزر موجود بشاشة نتيجة اللعبة');
    for (let i = 0; i < 4 && await p.locator('#fambox [data-f=next]').count(); i++) { await p.click('#fambox [data-f=next]'); await p.waitForTimeout(250); }
    await p.click('#fambox .f-end'); await p.waitForTimeout(200);
    ok(/البنات/.test(await p.textContent('#fambox .f-main')) && await p.locator('#fambox [data-f=endcrown]').count() === 1, w + ': بعد لعبة: المتصدّر «البنات» وزر «نتوّج الحين»');
    const bx = await p.locator('#fambox [data-f=endcrown]').boundingBox(); ok(bx && bx.y + bx.height <= h, w + ': زر التتويج داخل الشاشة');
    await p.click('#fambox [data-f=endcrown]'); await p.waitForTimeout(400);
    const s = await F(p);
    ok(s.idx === s.nReg && s.results.slice(1).every(r => r.skipped && r.early), w + ': الباقي انشال (early) والبطولة وصلت للتتويج');
    ok(await p.locator('#fambox [data-f=results]').count() === 1 && await p.locator('#fambox .f-end').count() === 0, w + ': مسرح التتويج بدون زر إنهاء');
    await p.click('#fambox [data-f=results]'); await p.waitForTimeout(300);
    ok(/البنات/.test(await p.textContent('#fambox')), w + ': النتائج: البطل البنات');
    // التراجع يرجّع كل الألعاب
    await p.click('#fambox [data-f=undo]'); await p.waitForTimeout(300);
    const s2 = await F(p); ok(s2.idx === 1 && s2.results.length === 1, w + ': التراجع يرجّع الألعاب الباقية (idx=1)');
    // الإلغاء بدون تتويج: ضغطتين
    await p.click('#fambox .f-end'); await p.waitForTimeout(200);
    await p.click('#fambox [data-f=quit]'); await p.waitForTimeout(150);
    ok(await F(p) !== null, w + ': أول ضغطة إلغاء = تأكيد بس');
    await p.click('#fambox [data-f=quit]'); await p.waitForTimeout(300);
    ok(await F(p) === null && await p.evaluate(() => document.getElementById('famdlg').hidden), w + ': الضغطة الثانية تلغي البطولة وتسكّر');
    await c.close();
  }
  ok(errs.length === 0, 'بدون أخطاء JS ' + errs.slice(0, 3));
  await b.close(); process.exit(f ? 1 : 0);
})();
