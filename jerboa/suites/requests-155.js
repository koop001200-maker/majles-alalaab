// طلب 1.55: سين جيم وكود نيمز للمطورين بس (رمز ⚙️، والاشتراك ما يفتحها)، «الأكثر اختياراً»، زر الشيخ يختفي بدون شيخ، وردهة وش الصح؟ (بدون أوضاع/رابط، غرفة جديدة، خيارات السرعة)
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const errs = [];
  const mk = async (init) => { const c = await b.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }); await c.addInitScript(i => { try { sessionStorage.setItem('majlis_started', '1'); if (i === 'sub') localStorage.setItem('majlis_sub_v1', JSON.stringify({ plan: 'month', at: Date.now(), until: Date.now() + 9e11, name: '' })); if (i === 'dev') localStorage.setItem('majlis_dev', '1'); } catch (e) {} }, init); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(700); return [c, p]; };
  const st = p => p.evaluate(() => ['sj', 'cn'].map(g => { const a = document.querySelector('a.game[data-g=' + g + ']'); return a.classList.contains('locked') + ':' + a.classList.contains('sublocked'); }).join(' '));
  let [c, p] = await mk('none'); ok(await st(p) === 'true:true false:false', '(1.92) بدون اشتراك: سين جيم للمشتركين (' + await st(p) + ')');
  ok(await p.evaluate(() => { const e = document.querySelector('a.game[data-g=sj] .subonly'); return !!e && !e.hidden && !document.querySelector('.soonbadge'); }), 'شارة «للمشتركين» على سين جيم وما فيه «قريباً»');
  ok(await p.evaluate(() => !!document.querySelector('a.game[data-g=kh] .top-pick') && !!document.querySelector('a.game[data-g=hf] .top-pick') && !!document.querySelector('a.game[data-g=jw] .top-pick') && document.querySelectorAll('.top-pick').length === 3), 'شارة «الأكثر اختياراً» على خمّن ولخبطة حروف ولمّة');
  ok(await p.evaluate(() => document.getElementById('honorbtn').hidden && !/لسا ما/.test(document.body.innerText)), 'بدون شيخ: الزر مخفي وما فيه «لسا»');
  await c.close();
  [c, p] = await mk('sub'); ok(await st(p) === 'false:false false:false', 'المشترك: مفتوحة (' + await st(p) + ')'); await c.close();
  [c, p] = await mk('dev'); ok(await st(p) === 'true:true false:false', 'رمز ⚙️ بدون اشتراك: ما يفتحها (' + await st(p) + ')');
  ok(await p.evaluate(() => [...document.querySelectorAll('a.game:not(.locked)')].some(a => a.dataset.g === 'maf') && [...document.querySelectorAll('a.game:not(.locked)')].some(a => a.dataset.g === 'cn')), 'المافيا وشفرة المجلس مفتوحة للكل'); await c.close();
  // وش الصح؟
  for (const [W, H] of [[1920, 1080], [1366, 768], [1024, 600]]) {
    const c2 = await b.newContext({ viewport: { width: W, height: H }, reducedMotion: 'reduce' }); const q = await c2.newPage(); q.on('pageerror', e => errs.push(e.message));
    await q.goto('file://' + R + '/wsh.html'); await q.waitForTimeout(900); const t = W + '×' + H + ': ';
    const l = await q.evaluate(() => { const o = []; document.querySelectorAll('.lobby *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width > 2 && (r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1)) o.push(e.className.toString().slice(0, 20)); }); return { modes: !!document.querySelector('.modes'), url: !!document.querySelector('.lobby .url'), how: !!document.querySelector('.lobby .howjoin'), nr: !!document.querySelector('.wsh-newroom'), out: o.slice(0, 3), qr: document.querySelector('.qr').getBoundingClientRect().width, nrTop: document.querySelector('.wsh-newroom').getBoundingClientRect().top, qrB: document.querySelector('.qr').getBoundingClientRect().bottom, foot: !!document.querySelector('.lfoot [data-a=start]') && !!document.querySelector('.lfoot [data-a=settings]') }; });
    ok(!l.modes && !l.url && !l.how && l.nr && l.foot && l.out.length === 0 && l.nrTop >= l.qrB - 2, t + 'ردهة وش الصح؟ مرتبة (' + JSON.stringify(l) + ')');
    if (W === 1366) {
      await q.click('[data-a=settings]'); await q.waitForSelector('.modal'); await q.click('[data-mjtab="wsh:time"]');
      await q.click('[data-a=pace][data-v=fast]'); await q.waitForTimeout(100);
      ok(await q.evaluate(() => JSON.parse(localStorage.getItem('wsh_host_v1')).settings.rounds === 5 && JSON.parse(localStorage.getItem('wsh_host_v1')).settings.writeSec === 45 && document.querySelector('[data-a=pace][data-v=fast]').getAttribute('aria-pressed') === 'true'), 'خيار «سريع» يضبط الجولات والكتابة والتصويت');
      await q.click('[data-a=pace][data-v=fun]'); ok(await q.evaluate(() => JSON.parse(localStorage.getItem('wsh_host_v1')).settings.rounds === 12), 'خيار «ممتع»');
      await q.click('[data-mjtab="wsh:room"]'); await q.click('[data-a=mode][data-v=teams]'); ok(await q.evaluate(() => JSON.parse(localStorage.getItem('wsh_host_v1')).settings.mode === 'teams'), 'نظام «فرق» من الإعدادات');
    }
    await c2.close();
  }
  ok(errs.length === 0, 'بدون أخطاء ' + errs.join('|'));
  await b.close(); console.log(f ? 'FAILED ' + f : 'ALL OK'); process.exit(f ? 1 : 0);
})();
