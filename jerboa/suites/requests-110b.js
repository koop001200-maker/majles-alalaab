// طلب نسخة 1.10 ③: «رتّب وفوز» ما تلعب نفسها — انفصل عن requests-110 بنسخة 1.19 (المهلة) (1920 — و1366 بـrequests-110c.js)
// 1.19: «رتّب وفوز» انشالت من قائمة الألعاب (صارت «رتّبها» داخل لمّة)، وصفحتها باقية للبطولات المحفوظة فنفحصها مباشرة
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  // ===== 5) «رتّب وفوز» ما تلعب نفسها + ⑤ شريط النهاية ما يغطي شي =====
  for (const [w, h] of [[1920, 1080]]) {
    // (1.19) «رتّب وفوز» انشالت من قائمة الألعاب (صارت «رتّبها» داخل لمّة) — صفحتها باقية للبطولات المحفوظة، فنفحصها مباشرة
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    await c.addInitScript(() => { try { localStorage.setItem('majlis_fam_snd', '0'); } catch (e) {} });
    if (w === 1366) await c.addInitScript(() => { try { localStorage.setItem('rt_settings_v1', JSON.stringify({ timer: 30 })); } catch (e) {} }); // دور أقصر للاختبار
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/rattebha.html'); await p.waitForTimeout(700);
    const g = p.mainFrame();
    ok(!!g, w + 'x' + h + ': rattebha page still opens (for saved tournaments)');
    // نبدأ المباراة (الإعدادات ← ابدأ)
    for (let i = 0; i < 4 && !(await g.locator('.tile').count()); i++) {
      const st = g.locator('button:visible', { hasText: /ابدأ|يلا|العب/ }).first();
      if (await st.count()) await st.click(); await p.waitForTimeout(700);
    }
    ok(await g.locator('.tile').count() > 0, 'the number board is up');
    if (w === 1920) {
      // نسرّع الساعة: أول دور محد يختار ← الرقم ينفتح لحاله (تصرف تلقائي واحد مسموح)، ومحد يلمس ← خلص الوقت = توقف بدل ما يعتمد
      await p.waitForTimeout(26500);
      let ph = await g.evaluate(() => JSON.parse(localStorage.getItem('rt_game_v1')).phase);
      ok(ph === 'intro' || ph === 'play', 'nobody picked for 25 s → a number opens by itself (one auto step) — phase ' + ph);
      const lim = await g.evaluate(() => JSON.parse(localStorage.getItem('rt_game_v1')).cur.limit);
      await p.waitForTimeout((lim + 4) * 1000);
      const st = await g.evaluate(() => { const s = JSON.parse(localStorage.getItem('rt_game_v1')); return { ph: s.phase, paused: s.cur && s.cur.paused, idle: s.cur && s.cur.idle, left: s.cur && s.cur.timeLeft, lim: s.cur && s.cur.limit, res: s.cur && s.cur.results.length }; });
      ok(st.ph === 'play' && st.paused && st.idle && st.left === st.lim && st.res === 0, 'nobody touched the auto-opened question → no auto-submit: paused, timer back to full ' + JSON.stringify(st));
      ok(await g.locator('.idle-note').isVisible() && (await g.textContent('.idle-note')).includes('محد لعب'), 'the screen says the game stopped because nobody played');
      await p.waitForTimeout(3000);
      ok((await g.evaluate(() => JSON.parse(localStorage.getItem('rt_game_v1')).cur.timeLeft)) === st.lim, 'while stopped the clock does not run');
      await g.click('[data-ui=pause]'); await p.waitForTimeout(1300);
      const s2 = await g.evaluate(() => { const s = JSON.parse(localStorage.getItem('rt_game_v1')); return { paused: s.cur.paused, idle: s.cur.idle, left: s.cur.timeLeft }; });
      ok(!s2.paused && !s2.idle && s2.left < st.lim && !(await g.locator('.idle-note').count()), '«▶ كمّلوا» → the question runs again ' + JSON.stringify(s2));
      // دور يدوي: يعتمدون ← بعدها اللوحة؛ محد يختار ← رقم لحاله (مسموح لأن فيه ضغطة قبل)، … ثم المرة الثانية بدون لمس: الاختيار يوقف
      await g.click('#submit-btn'); await p.waitForTimeout(400);
      for (let i = 0; i < 20 && (await g.evaluate(() => JSON.parse(localStorage.getItem('rt_game_v1')).phase)) !== 'pick'; i++) await p.waitForTimeout(1000);
      ok((await g.evaluate(() => JSON.parse(localStorage.getItem('rt_game_v1')).phase)) === 'pick', 'after the reveal and scores the board comes back for the next team');
      await p.waitForTimeout(26500); // تصرف تلقائي ١: الرقم ينفتح لحاله (آخر ضغطة كانت «اعتماد»… والعد التلقائي للنتايج ما يحسب)
      ph = await g.evaluate(() => JSON.parse(localStorage.getItem('rt_game_v1')).phase);
      ok(ph === 'intro' || ph === 'play', 'second team: one auto-pick still allowed (someone pressed «اعتماد» before) — ' + ph);
    }
    if (w === 1366) {
      // فريق يختار رقم بيده ثم يسكت لين يخلص الوقت ← يعتمد تلقائي (مسموح، فيه ضغطة قبله)، والفريق الجاي محد يختار ← ما ينفتح رقم لحاله
      await g.click('.tile:not([disabled])'); await p.waitForTimeout(500);
      const lim = await g.evaluate(() => JSON.parse(localStorage.getItem('rt_game_v1')).cur.limit);
      for (let i = 0; i < lim + 40 && (await g.evaluate(() => JSON.parse(localStorage.getItem('rt_game_v1')).phase)) !== 'pick'; i++) await p.waitForTimeout(1000);
      const r1 = await g.evaluate(() => { const s = JSON.parse(localStorage.getItem('rt_game_v1')); return { ph: s.phase, log: s.log.length }; });
      ok(r1.ph === 'pick' && r1.log === 1, 'picked by hand, then silence: the time-out submits once and the board comes back ' + JSON.stringify(r1));
      await p.waitForTimeout(27000);
      const r2 = await g.evaluate(() => ({ ph: JSON.parse(localStorage.getItem('rt_game_v1')).phase, t: (document.querySelector('.pickcd') || {}).textContent || '' }));
      ok(r2.ph === 'pick' && r2.t.includes('واقفة'), 'second thing in a row with nobody there: no number opens by itself, it waits ' + JSON.stringify(r2));
      await g.click('.spot'); await p.waitForTimeout(1600);
      const r3 = await g.evaluate(() => (document.querySelector('.pickcd') || {}).textContent || '');
      ok(r3.includes('يُفتح رقم عشوائي بعد'), 'any touch → the countdown starts again ' + r3);
    }
    await c.close();
  }

  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(f ? 'FAILS ' + f : 'all passed'); process.exit(f ? 1 : 0);
})().catch(e => { console.log('FAIL crash', e.message); process.exit(1); });
