/* (2.06) إعدادات لمّة «تدخل ولا تطلع» بس، والترتيب عشوائي كل جلسة (بطلب المستخدم). من طريق المستخدم: الرئيسية ← لمّة */
const { chromium } = require('playwright'), R = require('path').resolve(__dirname, '..', '..');
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); let n = 0, bad = 0;
  const ok = (v, m) => { n++; if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', m); };
  const c = await b.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }); c.setDefaultTimeout(9000);
  const p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + R + '/index.html?local=1'); await p.waitForTimeout(600); await p.click('#go').then(() => p.click('#whoskip')).catch(() => {}); await p.waitForTimeout(400);
  await p.locator('a.game[href="jawlat.html"]').click(); await p.waitForTimeout(1000); await require(R + '/jerboa/jwopen.js')(p);
  const fr = p.frame({ name: 'majlis-play' }); await fr.waitForFunction(() => window.JW_HOST); if (await fr.locator('[data-a=open]').count()) await fr.locator('[data-a=open]').first().click(); await fr.waitForSelector('.codebig');
  for (const nm of ['سعد', 'نورة']) { await fr.fill('#jw-tvname', nm); await fr.click('[data-a=tvadd]'); }
  const code = await fr.evaluate(() => JW_HOST.state().code);
  const q = await c.newPage(); await q.goto('file://' + R + '/jawlat.html?room=' + code + '&local=1'); await q.fill('#jn', 'فهد'); await q.click('#jf button[type=submit]'); await q.waitForFunction(() => JW_PHONE.state()); await p.waitForTimeout(400);
  await fr.click('[data-a=settings]');
  ok(await fr.locator('[data-a=gup], [data-a=gdn], .jw-gs-kh').count() === 0, 'بدون أسهم ترتيب');
  ok(await fr.locator('[data-a=kh-every]').count() >= 5, 'خيارات الخطفة موجودة');
  await fr.click('[data-a=gon][data-v=price]'); ok(await fr.locator('.jw-gs.off [data-v=price]').count() === 1, 'اللعبة تطلع بضغطة');
  await fr.click('[data-a=close]');
  const want = await fr.evaluate(() => { const s = JW_HOST.core.S().settings; return s.games.filter(k => !s.off[k]); });
  await fr.locator('[data-a=start]').first().click(); await fr.waitForFunction(() => JW_HOST.state().phase !== 'lobby');
  const plans = [await fr.evaluate(() => JW_HOST.state().plan.join())];
  for (let i = 0; i < 4; i++) plans.push(await fr.evaluate(() => { JW_HOST.core.startSession(); return JW_HOST.state().plan.join(); }));
  ok(plans.every(x => !x.split(',').includes('price')), 'اللعبة الطالعة ما تنلعب');
  ok(plans.every(x => x.split(',').sort().join() === plans[0].split(',').sort().join() && x.split(',').every(k => want.includes(k))), 'كل جلسة فيها نفس الألعاب المختارة (' + plans[0].split(',').length + ')');
  ok(new Set(plans).size >= 4, 'الترتيب يتغيّر كل جلسة (' + new Set(plans).size + ' من 5)');
  ok(!errs.length, 'بدون أخطاء ' + errs.slice(0, 2));
  await b.close(); console.log('jw-mix: ' + (n - bad) + '/' + n + (bad ? ' FAILS ' + bad : ' ALL OK')); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message.slice(0, 300)); process.exit(1); });
