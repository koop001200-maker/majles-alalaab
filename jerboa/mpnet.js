/* مساعد اختبارات «وين هذي؟»: كل جهاز بمتصفح مستقل ووسيط محاكى (mafnet.js). T أوقات اللعبة، RT أوقات الاستلام */
const M = require('./mafnet.js'), { NAMES, until, tap } = M;
const V = p => p.evaluate(() => MP_APP.view());
async function hub(o = {}) {
  const H = await M.hub(o); H.url = 'file://' + H.R + '/wayn.html'; const T = Object.assign({ reveal: 900, scores: 500 }, o.T);
  const init = ';(()=>{const h=(k,t)=>{let v;Object.defineProperty(window,k,{get:()=>v,set:x=>{v=x;Object.assign(x.T,t)}})};h("MP_GAME",' + JSON.stringify(T) + ');h("SHAFRA_ROOM",' + JSON.stringify(o.RT || {}) + ')})()';
  H.mk = async (w, h, url, opt = {}) => { const p = await H.dev(w, h, null, opt); await p.__c.addInitScript(init); p.__req = []; H.watch(p); await p.goto(url); return p; };
  H.watch = p => { p.__req = p.__req || []; p.on('request', r => { const u = r.url(); if (/^file/.test(u)) p.__req.push(u.split('/-./')[1] || u); }); };
  H.again = async (old, url) => { const p = await old.__c.newPage(); p.__c = old.__c; H.pages.add(p); p.on('pageerror', e => H.errs.push('again ' + e.message)); H.watch(p); await p.goto(url || old.__url); return p; };
  H.kill = async p => { p.__url = p.url(); H.pages.delete(p); await p.close(); }; return H;
}
async function join(p, name) { await p.waitForSelector('#mp-jn'); await p.fill('#mp-jn', name); await p.click('#mp-jf [type=submit]'); await until(async () => { const v = await V(p); return v && v.me && v.me.name === name; }, 'دخول ' + name); return p; }
async function room(H, n, mode = 'tv', o = {}) {
  const sz = o.size || [360, 740], main = mode === 'tv' ? await H.mk(...(o.tv || [1366, 768]), H.url, { name: 'tv', dark: o.dark }) : await H.mk(...sz, H.url, { name: 'host', mobile: true, dark: o.dark }), ph = [];
  await main.click('[data-a=set]'); await main.click('[data-dev=' + mode + ']'); for (const [k, v] of o.set || []) await main.click('[data-set="' + k + '"][data-v="' + v + '"]'); await main.click('.mp-set [data-a=close]'); await main.click('[data-a=play]');
  if (mode === 'phone') { await main.waitForURL(/host=1/); ph.push(await join(main, NAMES[0])); }
  const u = await until(async () => { const l = await main.evaluate(() => MP_APP.link()); return /k=\w{12}/.test(l || '') && l; }, 'الباركود');
  if (!ph.length) ph.push(await join(await H.mk(...sz, u, { name: NAMES[0], mobile: true, dev: false, dark: o.dark }), NAMES[0]));
  for (let i = ph.length; i < n; i += 4) ph.push(...await Promise.all(NAMES.slice(i, Math.min(n, i + 4)).map(async nm => join(await H.mk(...sz, u, { name: nm, mobile: true, dev: false, dark: o.dark }), nm))));
  await until(async () => (await V(main)).players.length === n, 'كلهم دخلوا'); return { main, ph, u, act: a => tap(mode === 'tv' ? main : ph[0], '[data-a=' + a + ']') };
}
/* المضيف (صفحته) يعرف الصح: للاختبار بس */
const truth = p => p.evaluate(() => { const S = MP_APP.room.state(); return { c: S.qs[S.i].c, f: S.qs[S.i].x.f, id: S.qs[S.i].x.id, n: S.qs[S.i].x.n, kd: S.qs[S.i].kd }; });
const phase = (p, ph, i, ms) => until(async () => { const v = await V(p); return v && v.phase === ph && (i == null || v.i === i) && !v.wait && v; }, ph + ' ' + i, ms);
module.exports = { hub, room, join, V, until, tap, truth, phase, NAMES };
