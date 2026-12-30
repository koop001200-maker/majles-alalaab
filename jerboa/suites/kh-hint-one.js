/* (2.08) «خمّن وش هو»: تلميح واحد بس — يا «كلمة من العائلة» (ثلث الوقت) يا «٦ خيارات» (١٠ ثواني وقلب واحد). من طريق المستخدم: الرئيسية ← خمّن */
const { chromium } = require('playwright'), R = require('path').resolve(__dirname, '..', '..');
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); let n = 0, bad = 0;
  const ok = (v, m) => { n++; if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', m); };
  for (const [w, h] of [[1366, 768], [390, 844]]) for (const pick of [1, 2]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); c.setDefaultTimeout(9000);
    await c.addInitScript(() => { try { localStorage.setItem('majlis_dev', '1'); localStorage.setItem('majlis_sub_v1', JSON.stringify({ plan: 'month', at: Date.now(), until: Date.now() + 9e11, name: '' })); } catch (e) {} });
    const p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(700); await p.click('#go').then(() => p.click('#whoskip')).catch(() => {}); await p.waitForTimeout(400);
    await p.locator('a.game[href="khammen.html"]').click(); await p.waitForTimeout(1500);
    const fr = p.frame({ name: 'majlis-play' });
    await fr.click('[data-ui=setup]'); await fr.waitForTimeout(250); await fr.click('.setup-foot [data-ui=start]'); await fr.waitForTimeout(300);
    for (const a of ['peek', 'memdone', 'start']) { await fr.click('[data-act=' + a + ']'); await fr.waitForTimeout(250); }
    const st = () => fr.evaluate(() => ({ t: parseInt(document.getElementById('time-left').textContent, 10), h: document.querySelectorAll('.hearts span:not(.off)').length, o: document.querySelectorAll('[data-act=pickopt]').length, w: document.querySelectorAll('.hint-box .hint-row').length, btn: [...document.querySelectorAll('[data-act=hint]')].map(x => x.disabled ? 'off' : 'on').join(), fam: /كلمة وحدة/.test((document.querySelector('.hint-box') || {}).innerText || ''), sw: document.documentElement.scrollWidth - innerWidth }));
    const tag = w + 'x' + h + (pick === 1 ? ' كلمة' : ' خيارات'), a = await st();
    ok(a.btn === 'on,on' && a.h === 5, tag + ': قبل — زرين وخمس قلوب (' + a.btn + ' ' + a.h + ')');
    await fr.click('[data-act=hint][data-v="' + pick + '"]'); await p.waitForTimeout(300); const z = await st();
    if (pick === 1) ok(Math.abs(z.t - Math.ceil(a.t * 2 / 3)) <= 1 && z.h === 5 && z.o === 0 && z.fam, tag + ': راح ثلث الوقت (' + a.t + '←' + z.t + ') والقلوب كاملة وبدون خيارات');
    else ok(z.t <= 10 && z.h === 1 && z.o === 6 && !z.fam, tag + ': ١٠ ثواني وقلب واحد و٦ خيارات بدون «كلمة» (' + z.t + ' ' + z.h + ' ' + z.o + ')');
    ok(z.btn === 'off' && z.sw <= 0, tag + ': ما يقدر يأخذ الثاني (' + z.btn + ')');
    ok(!errs.length, tag + ': بدون أخطاء ' + errs.slice(0, 2));
    await p.screenshot({ path: (process.env.SHOT || '/tmp') + '/kh-' + w + '-' + pick + '.png' }); await c.close();
  }
  await b.close(); console.log('kh-hint-one: ' + (n - bad) + '/' + n + (bad ? ' FAILS ' + bad : ' ALL OK')); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message.slice(0, 300)); process.exit(1); });
