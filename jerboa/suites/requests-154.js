// طلب 1.54: «وش سنة الصورة؟» — كل دور تلفزيون له وقته الكامل (يبدأ جديد بعد تأكيد اللي قبله أو انتهاء وقته)
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const errs = [];
  const c = await b.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }); c.setDefaultTimeout(8000);
  const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(600); await p.click('#go').then(() => p.click('#whoskip')); await p.waitForTimeout(300);
  await p.locator('a.game[href="jawlat.html"]').click(); await p.waitForTimeout(1400); await require('../jwopen.js')(p); const fr = p.frame({ name: 'majlis-play' });
  await fr.evaluate(() => { const S = JW_HOST.state(); S.settings.teamsN = 3; JW_HOST.core.save(); JW_HOST.render(); });
  for (const n of ['فهد', 'نورة', 'جدي']) { await fr.fill('#jw-tvname', n); await fr.click('[data-a=tvadd]'); await fr.waitForTimeout(80); }
  await fr.evaluate(() => { const S = JW_HOST.state(); S.settings.games = ['year'].concat(S.settings.games.filter(k => k !== 'year')); S.settings.off = {}; S.settings.games.forEach(k => { if (k !== 'year') S.settings.off[k] = true; }); S.settings.rounds = 1; S.settings.yrN = 3; S.settings.yrTimer = 'img'; S.settings.yrSec = 30; JW_HOST.core.save(); JW_HOST.render(); });
  await fr.click('[data-a=start]'); await fr.waitForTimeout(300);
  const st = () => fr.evaluate(() => { const s = JW_HOST.state(); return { ph: s.phase, key: JW_HOST.core.yrTurnKey(), left: JW_HOST.core.timeLeft ? JW_HOST.core.timeLeft() : (s.timer ? s.timer.endsAt - Date.now() : 0), skip: JSON.stringify(s.yr && s.yr.skip) }; });
  for (let i = 0; i < 6 && (await st()).ph !== 'play'; i++) { await fr.evaluate(() => JW_HOST.act('skip')); await fr.waitForTimeout(250); }
  let s = await st(); ok(s.ph === 'play' && s.key === 0, 'بدأ الدور الأول (' + s.key + ')');
  await fr.evaluate(() => { JW_HOST.state().timer.endsAt = Date.now() + 5000; }); // الدور الأول استهلك وقته تقريباً
  await fr.evaluate(() => JW_HOST.core.yrOk(1950)); await fr.waitForTimeout(150);
  s = await st(); ok(s.key === 1 && s.left > 27000, 'بعد التأكيد: دور الفريق ٢ بوقت كامل (' + Math.round(s.left) + ')');
  await fr.evaluate(() => { JW_HOST.state().timer.endsAt = Date.now() - 1; }); await fr.waitForTimeout(1500);
  s = await st(); ok(s.ph === 'play' && s.key === 2 && s.left > 26000 && /"1":1/.test(s.skip), 'انتهى وقت الفريق ٢ → الفريق ٣ بوقت كامل (' + s.key + ',' + Math.round(s.left) + ',' + s.skip + ')');
  await fr.evaluate(() => JW_HOST.core.yrOk(1900)); await fr.waitForTimeout(400);
  s = await st(); ok(s.ph === 'reveal', 'بعد آخر دور ينكشف (' + s.ph + ')');
  await fr.waitForTimeout(800); ok(await fr.evaluate(() => { const r = JW_HOST.state().res; return !!r && r.t[1] && r.t[1].v == null; }), 'اللي خلص وقته = ما أرسل');
  ok(errs.length === 0, 'بدون أخطاء ' + errs.join('|'));
  await b.close(); console.log(f ? 'FAILED ' + f : 'ALL OK'); process.exit(f ? 1 : 0);
})();
