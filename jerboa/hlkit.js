/* أدوات مشتركة لاختبارات «فوق ولا تحت؟»: تلفزيون (jawlat.html) + جوالات محلية، ولعبة وحدة بس */
const R = process.env.JROOT || require('path').resolve(__dirname, '..'), { chromium } = require('playwright');
module.exports = async (fn, title) => {
  let f = 0, cnt = 0; const ok = (c, m) => { cnt++; if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); }, errs = [], b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const room = async ({ w = 1366, h = 768, pw = 360, ph = 640, names = ['فهد', 'نورة', 'سعود'], set = {}, dark = false, motion = 'reduce', start = true, g = 'hl', route = null } = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: motion, hasTouch: true, acceptDownloads: true }); c.setDefaultTimeout(8000);
    if (route) await route(c); await c.addInitScript(d => { try { localStorage.setItem('majlis_fam_snd', '0'); if (d) { localStorage.setItem('majlis_dark', '1'); } } catch (e) {} }, dark);
    const tv = await c.newPage(); tv.on('pageerror', e => errs.push('tv: ' + e.message)); await tv.goto('file://' + R + '/jawlat.html?local=1'); await tv.waitForFunction(g => window.JW_HOST && JW_HOST.core.plan().includes(g), g);
    await tv.evaluate(([o, g]) => { const C = JW_HOST.core, s = C.S().settings; C.ORDER.forEach(k => { if (k !== g) s.off[k] = true; else delete s.off[k]; }); Object.assign(s, { solo: true, penalty: false }, o); C.save(); }, [set, g]); await tv.evaluate(() => { const e = document.querySelector('[data-a=open]'); if (e) e.click(); else JW_HOST.render(); }); await tv.waitForSelector('.codebig');
    const code = await tv.evaluate(() => JW_HOST.state().code); let k = 0;
    const T = { c, tv, ph: [], code,
      join: async (nm, vp) => { const p = await c.newPage(); k++; await p.setViewportSize(vp || { width: pw, height: ph }); p.on('pageerror', e => errs.push('ph: ' + e.message)); await p.goto('file://' + R + '/jawlat.html?room=' + code + '&local=1&p=' + k); await p.waitForSelector('#jn'); await p.fill('#jn', nm); await p.click('#jf button[type=submit]'); await p.waitForFunction(() => JW_PHONE.state()); T.ph.push(p); return p; },
      s: () => tv.evaluate(() => JSON.parse(JSON.stringify(JW_HOST.state()))), id: async nm => (await T.s()).players.find(p => p.name === nm).id,
      until: (g, a, t) => tv.waitForFunction(g, a, { timeout: t || 12000, polling: 50 }), next: () => tv.evaluate(() => JW_HOST.advance()),
      at: async q => { await T.until(q => { const s = JW_HOST.state(); return s.phase === 'play' && s.stage === q && !s.flash && !s.mgW && s.item; }, q); return (await T.s()).item.st[q]; },
      flash: () => T.until(() => !!JW_HOST.state().flash), ans: (p, v) => p.click(g === 'mp' ? '[data-p=mpgo][data-k="' + v + '"]' : '[data-p=hlgo][data-v="' + v + '"]') };
    for (const n of names) await T.join(n); if (start && names.length) { await tv.click('[data-a=start]'); await T.at(0); } return T;
  };
  const run = async (name, g) => { try { await g(); } catch (e) { ok(false, name + ' توقف: ' + e.message.split('\n').slice(0, 2).join(' ')); } };
  try { await fn({ ok, room, run, b, R }); } catch (e) { ok(false, 'توقف: ' + e.message.split('\n')[0]); }
  ok(!errs.length, 'بدون أخطاء كونسول ' + errs.slice(0, 3).join('|')); await b.close(); console.log(`${title}: ${cnt - f}/${cnt}` + (f ? ' FAILS ' + f : ' ALL OK')); process.exit(f ? 1 : 0);
};
