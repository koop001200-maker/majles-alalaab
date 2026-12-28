/* (2.00) «الجولة = ٣ أسئلة» بكل الألعاب، والخطفة بعد كل ١/٢/٤ ألعاب (ومع جوال واحد) — من الرئيسية، والجوالات تجاوب */
const R = process.env.JROOT || require('path').resolve(__dirname, '..', '..'), { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }), errs = []; let n = 0, bad = 0;
  const ok = (c, m) => { n++; if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', m); };
  for (const C of [
    { n: 'جوال واحد', phones: 1, rq: 3, every: 2, upto: 5, want: [2, 4] },
    { n: 'جولتين وكل ٤', phones: 2, rq: 6, every: 4, upto: 9, want: [4, 8] },
    { n: 'المجموعات', phones: 2, rq: 6, every: 1, upto: 4, want: [1, 2, 3, 4], plan: ['hl', 'mp', 'quick', 'desc', 'quiz', 'price'] }]) {
    try {
      const c = await b.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }); c.setDefaultTimeout(9000);
      const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && /Error/.test(m.text()) && !/WebSocket|ERR_/.test(m.text())) errs.push(m.text().slice(0, 200)); });
      await p.goto('file://' + R + '/index.html?local=1'); await p.waitForTimeout(600); await p.click('#go').then(() => p.click('#whoskip')).catch(() => {}); await p.waitForTimeout(400);
      await p.locator('a.game[href="jawlat.html"]').click(); await p.waitForTimeout(1000); await require(R + '/jerboa/jwopen.js')(p);
      const fr = p.frame({ name: 'majlis-play' }); await fr.waitForFunction(() => window.JW_HOST); if (await fr.locator('[data-a=open]').count()) await fr.locator('[data-a=open]').first().click(); await fr.waitForSelector('.codebig');
      const code = await fr.evaluate(() => JW_HOST.state().code), ph = [];
      for (let i = 0; i < C.phones; i++) { const q = await c.newPage(); q.on('pageerror', e => errs.push('ph ' + e.message)); await q.setViewportSize({ width: 360, height: 640 }); await q.goto('file://' + R + '/jawlat.html?room=' + code + '&local=1&p=' + i); await q.fill('#jn', ['سعد', 'نورة'][i]); await q.click('#jf button[type=submit]'); await q.waitForFunction(() => JW_PHONE.state()); ph.push(q); }
      if (C.phones < 2) { await fr.fill('#jw-tvname', 'فهد'); await fr.click('[data-a=tvadd]'); }
      await fr.evaluate(C => { const K = JW_HOST.core, s = K.S().settings; s.kh.rq = C.rq; s.kh.every = C.every; if (C.plan) { K.ORDER.forEach(x => { if (!C.plan.includes(x)) s.off[x] = true; else delete s.off[x]; }); s.games = C.plan.concat(K.ORDER.filter(x => !C.plan.includes(x))); } K.save(); JW_HOST.render(); }, C);
      await fr.click('[data-a=settings]'); await fr.locator('[data-mjtab="jw:games"]').click().catch(() => {}); await p.waitForTimeout(300);
      const marks = await fr.locator('.jw-gs-kh').count(), games = await fr.locator('.jw-gs:not(.off):not(.jw-gs-kh)').count(); ok(marks === Math.floor((games - 1) / C.every), C.n + ': الخطفة بمكانها بين الألعاب بالقائمة (' + marks + ' بين ' + games + ')'); await fr.click('[data-a=close]');
      await fr.locator('[data-a=start]').first().click(); await fr.waitForFunction(() => JW_HOST.state().phase !== 'lobby');
      const traps = [], per = {}, got = {};
      for (let k = 0; k < 500; k++) {
        const s = await fr.evaluate(() => { const s = JW_HOST.state(), g = s.plan[s.gi]; return { p: s.phase, gi: s.gi, ri: s.ri, st: s.stage, k: g, fl: !!s.flash }; });
        if (s.p === 'final' || s.p === 'lobby' || s.gi >= C.upto) break;
        if (s.p === 'trap') { await ph[0].waitForSelector('[data-kh]'); traps.push(s.gi + 1); await fr.click('[data-a=skip]'); await p.waitForTimeout(200); continue; }
        if (s.p === 'play' && !s.fl) {
          const key = s.gi + ':' + s.k, q = s.ri + '.' + (['quick', 'desc', 'hl', 'mp'].includes(s.k) ? s.st : 0); per[key] = per[key] || new Set();
          if (!per[key].has(q)) { per[key].add(q); if (C.plan && (s.k === 'hl' || s.k === 'mp')) { for (let i = 0; i < ph.length; i++) { const bt = ph[i].locator('.pbody button:not([disabled])'); await ph[i].waitForTimeout(300); const c_ = await bt.count(); if (c_) await bt.nth(i ? c_ - 1 : 0).click({ timeout: 1500 }).catch(() => {}); } await p.waitForTimeout(300); got[s.k] = (got[s.k] || 0) + await fr.evaluate(() => { const s = JW_HOST.state(), a = (s.qa || [])[s.stage] || {}; return Object.keys(a).length; }); } }
        }
        const nb = fr.locator('.hostbar [data-a=skip]'); if (await nb.count()) await nb.first().click({ timeout: 2000 }).catch(() => {}); else await fr.evaluate(() => JW_HOST.core.advance()); await p.waitForTimeout(150);
      }
      ok(JSON.stringify(traps) === JSON.stringify(C.want), C.n + ': الخطفة بعد ' + C.want + ' (طلعت ' + traps + ')');
      ok(Object.keys(per).length >= C.upto - 1 && Object.values(per).every(v => v.size === C.rq), C.n + ': كل لعبة ' + C.rq + ' أسئلة ' + Object.entries(per).map(([a, v]) => a + '=' + v.size).join(' '));
      if (C.plan) ok(got.hl > 0 && got.mp > 0, C.n + ': أجوبة الجوالات انحسبت بفوق ولا تحت ووين هذي ' + JSON.stringify(got));
      await c.close();
    } catch (e) { ok(false, C.n + ' توقف: ' + e.message.split('\n')[0]); }
  }
  ok(!errs.length, 'بدون أخطاء ' + errs.slice(0, 3).join(' | ')); await b.close(); console.log(`kh-rounds: ${n - bad}/${n}` + (bad ? ' FAILS ' + bad : ' ALL OK')); process.exit(bad ? 1 : 0);
})();
