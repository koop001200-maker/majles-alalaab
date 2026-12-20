// حروف وألوف — تبديل «وضع اللعب» (👥 فريقان ↔ ⬡ ثلاث جهات / 🧫 مستعمرات) بنفس الصفحة (نسخة 0.88)
// كان ينتقل بين hurouf.html وhurouf-lab.html = تحميل صفحة كاملة والشاشة توقف، والرجوع لـ«فريقان» يطلّعك لبداية اللعبة بدل الإعدادات
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(() => { try { sessionStorage.setItem('majlis_started', '1'); localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1', JSON.stringify({ plan: 'month', at: Date.now(), until: Date.now() + 9e11, name: '' })); } catch (e) {} });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  let navs = 0; p.on('framenavigated', fr => { if (fr === p.mainFrame()) navs++; });
  await p.goto('file://' + R + '/hurouf.html'); await p.waitForTimeout(600);
  await p.click('[data-a=setup]'); await p.click('[data-mjtab="hu:board"]'); await p.mouse.move(5, 1075); await p.waitForTimeout(500); // «وضع اللعب» بتبويب «اللوحة» (نسخة 0.89)
  const geo = () => p.evaluate(() => [...document.querySelectorAll('#app *')].filter(x => x.getClientRects().length).map(x => { const r = x.getBoundingClientRect(), s = getComputedStyle(x); return x.tagName + '|' + [r.x, r.y, r.width, r.height].map(Math.round) + '|' + s.backgroundColor + '|' + s.color + '|' + s.fontSize; }).join('\n'));
  const g0 = await geo();
  await p.evaluate(() => { window.__same = 1; });
  const st = () => p.evaluate(() => ({ lab: document.body.classList.contains('lab'), css: document.getElementById('hulab-css').media, sec: (document.querySelector('#app .sec-t') || {}).textContent, focus: document.activeElement.getAttribute('data-a') + ':' + (document.activeElement.getAttribute('data-v') || ''), same: window.__same === 1, sum: (document.querySelector('#app .summary') || {}).textContent || '' }));
  // بالريموت: OK على «ثلاث جهات»
  await p.focus('[data-a="hu-lab"][data-v="tri"]'); navs = 0; await p.keyboard.press('Enter'); await p.waitForTimeout(250);
  let s = await st();
  ok(s.same && navs === 0, 'OK on «ثلاث جهات» switches without loading a page');
  ok(s.lab && s.css === 'all' && s.sec === 'الفرق الثلاثة', 'three-sides settings shown (lab style on)');
  ok(s.focus === 'mode:tri', 'remote focus lands on «ثلاث جهات» (' + s.focus + ')');
  ok(/^الأزرق ضد البرتقالي ضد /.test(s.sum), 'two-team names carry into the lab: ' + s.sum.slice(0, 40));
  await p.click('[data-a="mode"][data-v="colony"]'); await p.waitForTimeout(150);
  ok((await st()).sec === 'الفرق', 'switch to «مستعمرات» inside the lab');
  await p.click('[data-mjtab="hulab:questions"]'); await p.click('[data-a="level"][data-v="hard"]'); await p.waitForTimeout(150);
  await p.click('[data-mjtab="hulab:board"]');
  // بالريموت: OK على «فريقان»
  await p.focus('[data-a="hu-two"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  s = await st();
  ok(s.same && navs === 0 && !s.lab && s.css === 'not all' && s.sec === 'الفريقان', '«فريقان» returns to the two-team settings in place (not the start screen)');
  ok(s.focus === 'hu-two:', 'remote focus lands on «👥 فريقان» (' + s.focus + ')');
  ok(await p.getAttribute('[data-a="level"][data-v="hard"]', 'aria-pressed') === 'true', 'level chosen in the lab shows in the two-team settings');
  await p.click('[data-mjtab="hu:questions"]'); await p.click('[data-a="level"][data-v="mixed"]'); await p.click('[data-mjtab="hu:board"]'); await p.mouse.move(5, 1075); await p.waitForTimeout(200); // الماوس بعيد: تأثير المرور (hover) يحرّك الزر ٢px
  ok(await geo() === g0, 'two-team settings look exactly the same after the round trip (lab style fully off)');
  // «→ رجوع» من المختبر = بداية حروف وألوف
  await p.click('[data-a="hu-lab"][data-v="tri"]'); await p.waitForTimeout(200);
  await p.click('[data-a="hu-back"]'); await p.waitForTimeout(250);
  ok(await p.$('[data-a=setup]') && !(await st()).lab && navs === 0, '«→ رجوع» from the lab goes to the start screen in place');
  // مباراة ثلاث جهات بنفس الصفحة، وأزرار الفريقين ما تتدخل
  await p.click('[data-a=setup]'); await p.waitForTimeout(200);
  await p.click('[data-a="hu-lab"][data-v="tri"]'); await p.waitForTimeout(200);
  await p.click('[data-a=start]'); await p.waitForTimeout(400);
  const gm = await p.evaluate(() => ({ cells: document.querySelectorAll('.hxc').length, G: !!(window.HULAB && HULAB.G), tv: window.__hu && __hu.M }));
  ok(gm.cells > 30 && gm.G && !gm.tv, 'a three-sides match starts in the same page (' + gm.cells + ' cells) and the two-team engine stays idle');
  // الصفحة المستقلة للمختبر لسا تشتغل (روابط قديمة)
  const q = await ctx.newPage(); q.on('pageerror', e => errs.push('lab page: ' + e.message));
  await q.goto('file://' + R + '/hurouf-lab.html?mode=colony'); await q.waitForTimeout(500);
  ok(await q.evaluate(() => (document.querySelector('#app .sec-t') || {}).textContent === 'الفرق' && !!document.querySelector('a.chip[href="hurouf.html"]')), 'standalone hurouf-lab.html still works');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(f ? 'FAILS ' + f : 'ALL OK'); process.exit(f ? 1 : 0);
})();
