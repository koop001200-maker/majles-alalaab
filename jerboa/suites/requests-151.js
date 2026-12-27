// طلب 1.51: شرح لمّة قبل اللعب بالرسوم (JW_DEMO): ٣ خطوات لكل لعبة، زر «يلا نبدأ» بالشاشة، النص باقي للقارئ، وبدون حركة تظهر كلها
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const errs = [];
  for (const [W, H, rm] of [[1920, 1080, false], [1366, 768, false], [1024, 600, true]]) {
    const c = await b.newContext({ viewport: { width: W, height: H }, reducedMotion: rm ? 'reduce' : 'no-preference' }); c.setDefaultTimeout(8000);
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(600); await p.click('#go').then(() => p.click('#whoskip')); await p.waitForTimeout(300);
    await p.locator('a.game[href="jawlat.html"]').click(); await p.waitForTimeout(1400); await require('../jwopen.js')(p); const fr = p.frame({ name: 'majlis-play' });
    for (const n of ['فهد', 'نورة', 'جدي']) { await fr.fill('#jw-tvname', n); await fr.click('[data-a=tvadd]'); await fr.waitForTimeout(100); }
    const games = await fr.evaluate(() => JW_HOST.state().settings.games.slice());
    ok(games.length === 15, W + '×' + H + ': ١٥ لعبة (' + games.length + ')');
    const bad = [];
    for (const g of games) {
      await fr.evaluate(g => { const S = JW_HOST.state(); S.settings.games = [g].concat(S.settings.games.filter(k => k !== g)); S.settings.off = {}; S.settings.games.forEach(k => { if (k !== g) S.settings.off[k] = true; }); S.settings.rounds = 1; JW_HOST.core.save(); JW_HOST.render(); }, g);
      await fr.click('[data-a=start]'); await fr.evaluate(() => JW_HOST.core.go('intro')); await fr.waitForSelector('.jw-demo', { timeout: 5000 }).catch(() => {}); await fr.waitForTimeout(150);
      const r = await fr.evaluate(() => { const d = document.querySelector('.jw-demo'); if (!d) return null; const bt = document.querySelector('[data-a=skip]').getBoundingClientRect(), dr = d.getBoundingClientRect();
        return { st: d.querySelectorAll('.dm-cp').length, cap: [].every.call(d.querySelectorAll('.dm-cp span'), e => e.textContent.trim().length > 0), img: [].every.call(d.querySelectorAll('img'), im => im.complete && im.naturalWidth > 0), sr: (document.querySelector('.jw-intro .sr-only') || { children: [] }).children.length, inView: bt.bottom <= innerHeight && bt.top >= 0 && bt.right <= innerWidth && bt.left >= 0, noOver: dr.bottom <= bt.top + 1 && bt.bottom <= ((document.querySelector('footer.hostbar') || { getBoundingClientRect: () => ({ top: 1e5 }) }).getBoundingClientRect().top) + 1, wide: dr.right <= innerWidth + 1 && dr.left >= -1, op: [].map.call(d.querySelectorAll('.dm-cp'), e => getComputedStyle(e).opacity), clip: [].filter.call(d.querySelectorAll('.dm-sc *'), e => { const c = d.querySelector('.dm-sc').getBoundingClientRect(), q = e.getBoundingClientRect(); return q.width > 0 && getComputedStyle(e).position !== 'absolute' && !e.closest('.dm-f') && !e.closest('svg') && !e.classList.contains('dm-win') && (q.bottom > c.bottom + 3 || q.top < c.top - 3); }).length, cl: [].every.call(d.querySelectorAll('.dm-cp'), e => e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().left >= 0 && e.getBoundingClientRect().right <= innerWidth) }; });
      if (!r) bad.push(g + ':بدون شرح'); else {
        if (r.st !== 3 || !r.cap) bad.push(g + ':خطوات ' + r.st);
        if (!r.img) bad.push(g + ':لقطات ناقصة'); if (!r.cl) bad.push(g + ':عنوان يطلع برا'); if (r.clip) bad.push(g + ':مثال مقصوص ' + r.clip);
        if (!r.sr) bad.push(g + ':النص مفقود'); if (!r.inView) bad.push(g + ':الزر برا الشاشة أو تحت شريط المقدّم'); if (!r.noOver) bad.push(g + ':الشرح يركب الزر'); if (!r.wide) bad.push(g + ':يطلع يمين/يسار');
        if (rm && r.op.some(o => +o < 0.99)) bad.push(g + ':الحركة مطفية والعنوان باهت');
      }
      await fr.evaluate(() => JW_HOST.act('end-yes')); await fr.waitForTimeout(250); await fr.click('[data-a=lobby]').catch(() => {}); await fr.waitForTimeout(250);
    }
    ok(bad.length === 0, W + '×' + H + (rm ? ' (حركة أقل)' : '') + ': كل الألعاب فيها شرح مصوّر مرتب ' + bad.join(' | '));
    await c.close();
  }
  ok(errs.length === 0, 'بدون أخطاء ' + errs.join('|'));
  await b.close(); console.log(f ? 'FAILED ' + f : 'ALL OK'); process.exit(f ? 1 : 0);
})();
