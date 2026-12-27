/* أدوات «الخطفة» و«النقاط والجولات»: شاشة لمّة (?kh=new) + جوالات محلية. سؤال وجواب بس بالخطة إلا لو تحدد غيرها */
const R = process.env.JROOT || require('path').resolve(__dirname, '..'), { chromium } = require('playwright');
module.exports = async (fn, title) => {
  let f = 0, cnt = 0; const ok = (c, m) => { cnt++; if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); }, eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + (JSON.stringify(a) === JSON.stringify(b) ? '' : ': ' + JSON.stringify(a) + ' ≠ ' + JSON.stringify(b))), errs = [], b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const room = async ({ w = 1366, h = 768, pw = 360, ph = 640, names = ['سعد', 'نورة', 'فهد', 'ريم'], kh = {}, set = {}, plan = ['quiz', 'price'], dark = false, motion = 'reduce', flag = 'new', start = true } = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: motion, hasTouch: true, deviceScaleFactor: 1 }); c.setDefaultTimeout(9000);
    await c.addInitScript(d => { try { localStorage.setItem('majlis_fam_snd', '0'); if (d) localStorage.setItem('majlis_dark', '1'); } catch (e) {} }, dark);
    const tv = await c.newPage(); tv.on('pageerror', e => errs.push('tv: ' + e.message)); tv.on('console', m => { if (/khatfa/.test(m.text())) errs.push(m.text()); });
    await tv.goto('file://' + R + '/jawlat.html?local=1' + (flag ? '&kh=' + flag : '')); await tv.waitForFunction(() => window.JW_HOST);
    await tv.evaluate(([o, k, pl]) => { const C = JW_HOST.core, s = C.S().settings; C.ORDER.forEach(x => { if (!pl.includes(x)) s.off[x] = true; else delete s.off[x]; }); s.games = pl.concat(C.ORDER.filter(x => !pl.includes(x))); Object.assign(s, { penalty: false, solo: true }, o); if (s.kh) s.kh = JW_SCORE.cfg(Object.assign({}, s.kh, k)); C.save(); }, [set, kh, plan]);
    await tv.evaluate(() => { const e = document.querySelector('[data-a=open]'); if (e) e.click(); else JW_HOST.render(); }); await tv.waitForSelector('.codebig');
    await tv.evaluate(v => { JW_HOST.core.setSolo(v); JW_HOST.render(); }, set.solo !== false);
    const code = await tv.evaluate(() => JW_HOST.state().code); let k = 0;
    const T = { c, tv, ph: [], code, by: {},
      join: async nm => { const p = await c.newPage(); k++; await p.setViewportSize({ width: pw, height: ph }); p.on('pageerror', e => errs.push('ph: ' + e.message)); await p.goto('file://' + R + '/jawlat.html?room=' + code + '&local=1&p=' + k); await p.waitForSelector('#jn'); await p.fill('#jn', nm); await p.click('#jf button[type=submit]'); await p.waitForFunction(() => JW_PHONE.state()); T.ph.push(p); T.by[nm] = p; return p; },
      s: () => tv.evaluate(() => JSON.parse(JSON.stringify(JW_HOST.state()))), until: (g, a, t) => tv.waitForFunction(g, a, { timeout: t || 15000, polling: 40 }), next: () => tv.evaluate(() => JW_HOST.core.advance()),
      scores: async () => { const s = await T.s(); return s.players.map(p => s.teams[p.team].score); }, tot: async () => { const s = await T.s(); return Object.fromEntries(s.players.map(p => [p.name, s.teams[p.team].score])); },
      phase: x => T.until(x => JW_HOST.state().phase === x, x),
      /* يجاوب السؤال من المضيف مباشرة بنقاط محددة (نفس مسار applyRes): raw = {اسم: نقاط} */
      q: async raw => { await tv.evaluate(async raw => { const C = JW_HOST.core, s = C.S(); if (s.phase === 'board') C.advance(); if (s.phase !== 'ready') throw new Error('phase ' + s.phase); C.advance(); for (let i = 0; i < 6 && s.phase === 'play'; i++) C.advance(); const r = JSON.parse(JSON.stringify(s.res)); s.players.forEach(p => { if (r.t[p.team]) r.t[p.team].pts = raw[p.name] || 0; }); C.applyRes(r); C.advance(); }, raw); },
      skipQ: async () => { await tv.evaluate(() => { const C = JW_HOST.core, s = C.S(); let g = s.gi + '.' + s.ri; for (let i = 0; i < 6 && s.phase !== 'trap' && s.phase !== 'final' && g === s.gi + '.' + s.ri; i++) C.advance(); }); },
      press: (p, v) => p.locator('[data-kh="' + v + '"]').dispatchEvent('pointerdown') };
    for (const n of names) await T.join(n); if (start && names.length) { await tv.evaluate(() => JW_HOST.core.startSession()); await T.phase('ready'); } return T;
  };
  const run = async (name, g) => { if (process.env.PART && !process.env.PART.split(',').includes(name)) return; console.log('-- ' + name); try { await g(); } catch (e) { ok(false, name + ' توقف: ' + e.message.split('\n').slice(0, 2).join(' ')); } };
  try { await fn({ ok, eq, room, run, b, R }); } catch (e) { ok(false, 'توقف: ' + e.message.split('\n')[0]); }
  const bad = errs.filter(e => !/boom/.test(e)); ok(!bad.length, 'بدون أخطاء كونسول ' + bad.slice(0, 3).join('|')); await b.close(); console.log(`${title}: ${cnt - f}/${cnt}` + (f ? ' FAILS ' + f : ' ALL OK')); process.exit(f ? 1 : 0);
};
