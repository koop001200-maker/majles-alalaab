// طلب نسخة 0.99: «جربه — ما اقدر ادخل». زر «👀 طريقة اللعب» (0.98) كان على قفل صفحة اللعبة بس، والضيف من الرئيسية
// كان يطلع له الاشتراك على طول فما يوصله. الحين من الرئيسية: صفحة اللعبة تنفتح وفوقها قفلها.
// هذا الاختبار يمشي نفس طريق المستخدم بالضبط (بدون اختصارات): شاشة البداية ← بطاقة اللعبة ← القفل ← الشرح ← اشترك ← الدفع ← اللعبة
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
const GAMES = [['hu', 'hurouf.html'], ['sw', 'suwar.html']];
(async () => {
  const b = await chromium.launch(); const errs = [];
  const fresh = async (w, h) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(700);
    await p.click('#go', { force: true }).then(() => p.click('#whoskip')); await p.waitForTimeout(700); // شاشة البداية «يلا نلعب!»
    return [c, p];
  };
  const game = async p => { for (let i = 0; i < 30; i++) { const fr = p.frames().find(x => x.name() === 'majlis-play'); if (fr) { try { await fr.waitForLoadState('load', { timeout: 3000 }); return fr; } catch (e) {} } await p.waitForTimeout(150); } return null; };
  // ===== 1) الضيف يضغط بطاقة لعبة مشتركين: تنفتح اللعبة بقفلها (مو نافذة الاشتراك) =====
  for (const [w, h] of [[1280, 720], [390, 844]]) {
    for (const [g, page] of GAMES) {
      const [c, p] = await fresh(w, h); const tag = g + ' ' + w + 'x' + h + ': ';
      await p.click('a.game[data-g="' + g + '"]', { force: true }); await p.waitForTimeout(900);
      const fr = await game(p);
      ok(!!fr && !(await p.$('.mp-back')), tag + 'tapping the card opens the game (not the subscription window)');
      if (!fr) { await c.close(); continue; }
      await fr.waitForTimeout(300);
      const lock = await fr.evaluate(() => { const v = e => e && !e.hidden && e.getClientRects().length; return { gate: !!document.querySelector('[aria-label="للمشتركين فقط"]'), sub: v(document.getElementById('mpg-sub')), how: v(document.getElementById('mpg-how')), back: v(document.getElementById('mpg-back')) }; });
      ok(lock.gate && lock.sub && lock.how && lock.back, tag + 'its lock shows ⭐ اشترك · 👀 طريقة اللعب · → رجوع ' + JSON.stringify(lock));
      await fr.click('#mpg-how'); await fr.waitForTimeout(250);
      ok(await fr.evaluate(() => !document.querySelector('.mjh').hidden), tag + '«👀 طريقة اللعب» opens the howto');
      await c.close();
    }
  }
  // ===== 2) الطريق كامل: الشرح ← «⭐ اشترك» ← الدفع الوهمي ← تنفتح اللعبة، والرئيسية تنفتح بطاقاتها =====
  {
    const [c, p] = await fresh(1280, 720);
    await p.click('a.game[data-g="hu"]', { force: true }); await p.waitForTimeout(900);
    let fr = await game(p);
    await fr.click('#mpg-how'); await fr.waitForTimeout(200);
    for (let i = 0; i < 12; i++) { if (await fr.evaluate(() => document.querySelector('.mjh-foot').classList.contains('last'))) break; await fr.click('.mjh-next'); await fr.waitForTimeout(60); }
    await fr.click('.mjh-next'); await fr.waitForTimeout(300); // «⭐ اشترك»
    ok(await fr.evaluate(() => !!document.querySelector('.mp-back')), 'full path: «⭐ اشترك» opens the subscription inside the game');
    await fr.click('.mp-back [data-a="card"]'); await fr.waitForTimeout(150);
    await fr.click('.mp-back [data-a="saved"]'); await fr.waitForTimeout(100);
    await fr.click('.mp-back [data-a="pay"]'); await fr.waitForTimeout(2300);
    ok(await fr.evaluate(() => /تم الاشتراك/.test((document.querySelector('.mp-back') || {}).textContent || '') && !document.querySelector('[aria-label="للمشتركين فقط"]')), 'full path: «تم الاشتراك بنجاح» stays on screen (lock already gone)');
    await fr.click('.mp-back [data-a="finish"]'); await p.waitForTimeout(1500);
    fr = await game(p);
    const inGame = fr && await fr.evaluate(() => !document.querySelector('[aria-label="للمشتركين فقط"]') && !!document.querySelector('[data-mjhome="hu"] .mj-cta'));
    ok(inGame, 'full path: after subscribing the game itself opens (no lock, «ابدأ اللعب» there)');
    await fr.evaluate(() => { const b = document.querySelector('.home-pill'); b && b.click(); }); await p.waitForTimeout(700);
    const cards = await p.evaluate(() => ({ playHidden: document.getElementById('play').hidden, locked: [...document.querySelectorAll('a.game.sublocked')].length }));
    ok(cards.playHidden && cards.locked === 0, 'full path: back on the main page all subscriber games are unlocked ' + JSON.stringify(cards));
    await c.close();
  }
  // ===== 3) «→ رجوع» على القفل يرجع للرئيسية، والريموت (Enter على البطاقة) يفتح نفس الشي =====
  {
    const [c, p] = await fresh(1920, 1080);
    await p.focus('a.game[data-g="hu"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(1000);
    const fr = await game(p);
    ok(!!fr && await fr.evaluate(() => !!document.getElementById('mpg-how')), 'remote: Enter on the card opens the game lock with «طريقة اللعب»');
    if (fr) { await fr.click('#mpg-back'); await p.waitForTimeout(700); }
    ok(await p.evaluate(() => document.getElementById('play').hidden && !document.querySelector('.mp-back')), '«→ رجوع» on the lock returns to the main page');
    await c.close();
  }
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(f ? f + ' FAILED' : 'all passed');
  process.exit(f ? 1 : 0);
})();
