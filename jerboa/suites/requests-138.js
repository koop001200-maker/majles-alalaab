// طلب 1.38: «إذا ضغطت الرئيسية يوديني للبطولة ليه» (شكل لمّة الجديد انشال بطلب المستخدم 1.40)
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const errs = [];
  const fresh = async (w, h) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    await c.addInitScript(() => { try { localStorage.setItem('majlis_fam_snd', '0'); } catch (e) {} });
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(700); return [c, p];
  };
  const famOpen = p => p.evaluate(() => !document.getElementById('famdlg').hidden);
  const frameOf = async p => { await p.waitForSelector('#play iframe'); return (await p.$('#play iframe')).contentFrame(); };
  const homePill = async p => { const fr = await frameOf(p); await fr.waitForSelector('a.home-pill', { timeout: 8000 }); await fr.click('a.home-pill'); await p.waitForTimeout(700); };
  // ١) بطولة شغّالة: «🏠 الرئيسية» من داخل لعبة البطولة → الرئيسية مو البطولة، والنتيجة تنتظر بزر البطولة
  {
    const [c, p] = await fresh(1366, 768);
    await p.keyboard.press('Enter'); await p.waitForTimeout(500);
    await p.fill('[data-ft="0"]', 'الشباب'); await p.fill('[data-ft="1"]', 'البنات');
    if (await p.isChecked('[data-f-ev]')) await p.uncheck('[data-f-ev]');
    await p.click('[data-f=start]'); await p.waitForTimeout(300);
    await p.click('[data-f=play]'); await p.waitForTimeout(1200);
    await homePill(p);
    ok(!(await famOpen(p)) && await p.evaluate(() => document.getElementById('play').hidden), 'لعبة البطولة + «🏠 الرئيسية» → الرئيسية (البطولة ما تنفتح)');
    await p.click('#fambtn'); await p.waitForTimeout(300);
    ok(await p.locator('#fambox [data-f=famok]').count() === 1, 'زر 🏆 البطولة → شاشة إدخال نتيجة اللعبة (ما ضاعت)');
    // «رجوع» (زر المتصفح/الريموت) من لعبة البطولة يرجّع للبطولة مثل قبل
    await p.evaluate(() => { const d = document.getElementById('famdlg'); if (d.close) try { d.close(); } catch (e) {} d.hidden = true; });
    await p.evaluate(() => document.getElementById('fambtn').click()); await p.waitForTimeout(200);
    await c.close();
  }
  // ٢) بطولة معلّقة + لعب حر: أي لعبة → «🏠 الرئيسية» → ما تنفتح البطولة
  {
    const [c, p] = await fresh(1366, 768);
    await p.keyboard.press('Enter'); await p.waitForTimeout(500);
    await p.fill('[data-ft="0"]', 'الشباب'); await p.fill('[data-ft="1"]', 'البنات');
    if (await p.isChecked('[data-f-ev]')) await p.uncheck('[data-f-ev]');
    await p.click('[data-f=start]'); await p.waitForTimeout(300);
    await p.click('[data-f=play]'); await p.waitForTimeout(900); await p.goBack(); await p.waitForTimeout(700);
    ok(await famOpen(p), 'رجوع من لعبة البطولة → البطولة تنفتح لإدخال النتيجة (مثل قبل)');
    await p.click('#fambox [data-f=hide]'); await p.waitForTimeout(300);
    ok(!(await famOpen(p)), 'إخفاء البطولة → الرئيسية (والبطولة تنتظر النتيجة)');
    await p.click('a.game[href="jawlat.html"]'); await p.waitForTimeout(2000);
    await homePill(p);
    ok(!(await famOpen(p)), 'لعب حر (لمّة) مع بطولة معلّقة + «🏠 الرئيسية» → الرئيسية مو البطولة');
    await p.click('a.game[href="jawlat.html"]'); await p.waitForTimeout(1500);
    await p.goBack(); await p.waitForTimeout(700);
    ok(!(await famOpen(p)), 'لعب حر + «رجوع» → الرئيسية مو البطولة');
    await c.close();
  }
  ok(errs.length === 0, 'بدون أخطاء JS ' + errs.slice(0, 3));
  await b.close(); process.exit(f ? 1 : 0);
})();
