/* مساعد اختبارات «شفرة المجلس»: كل جهاز بمتصفح مستقل ووسيط محاكى (من mafnet.js)، ونسجّل كل رسالة ونقدر نفكّها */
const M = require('./mafnet.js'); const { NAMES, until, tap } = M;
async function hub(o = {}) { const H = await M.hub(o); H.url = 'file://' + H.R + '/codenames.html'; H.mk = async (w, h, url, opt = {}) => { const p = await H.dev(w, h, null, opt); await p.__c.addInitScript("try{localStorage.setItem('majlis_cn3','1')}catch(e){}" + (o.T ? ';(()=>{let v;Object.defineProperty(window,"SHAFRA",{get:()=>v,set:x=>{v=x;Object.assign(x,' + JSON.stringify(o.T) + ')}});let r;Object.defineProperty(window,"SHAFRA_ROOM",{get:()=>r,set:x=>{r=x;Object.assign(x.T,' + JSON.stringify(o.RT || {}) + ')}})})()' : '')); await p.goto(url); return p; }; return H; }
const V = p => p.evaluate(() => window.SHAFRA_PHONE ? SHAFRA_PHONE.view() : SHAFRA_TV.view());
async function join(p, name) { await p.waitForSelector('#s-jn'); await p.fill('#s-jn', name); await p.click('#s-jf button[type=submit]'); await until(async () => { const v = await V(p); return v && v.me && v.me.name === name; }, 'دخول ' + name); return p; }
const url = p => p.evaluate(() => { const v = window.SHAFRA_PHONE ? SHAFRA_PHONE.view() : SHAFRA_TV.view(); return SHAFRA_UI.joinUrl(v.code, v.k); });
/* (1.82) «شاشة عرض / جوالي» صارت بالإعدادات ← الجهاز */
async function dev(p, m) { await p.click('[data-a=set]'); await p.click('[data-mjtab="cn:room"]'); await p.click('[data-dev=' + m + ']'); await p.click('.s-set [data-a=close]'); }
/* غرفة: شاشة أو جوال مضيف + n لاعب، موزّعين والكباتن أول اثنين */
async function room(H, n, mode = 'tv', dark = false, size = [360, 740]) {
  const main = mode === 'tv' ? await H.mk(1366, 768, H.url, { name: 'tv', dark }) : await H.mk(...size, H.url, { name: 'host', mobile: true, dark }), ph = [];
  await dev(main, mode); await main.click('[data-a=play]'); if (mode === 'phone') { await main.waitForURL(/host=1/); ph.push(await join(main, NAMES[0])); }
  await until(async () => /k=\w{12}/.test(await url(main)), 'الباركود'); const u = await url(main);
  if (!ph.length) ph.push(await join(await H.mk(...size, u, { name: NAMES[0], mobile: true, dev: false, dark }), NAMES[0])); // الأول لحاله: هو المضيف بوضع الشاشة
  for (let i = ph.length; i < n; i += 4) ph.push(...await Promise.all(NAMES.slice(i, Math.min(n, i + 4)).map(async nm => join(await H.mk(...size, u, { name: nm, mobile: true, dev: false, dark }), nm))));
  await Promise.all(ph.map((p, i) => tap(p, '[data-seat=' + (i % 2 ? 'b' : 'r') + (i < 2 ? '1' : '0') + ']'))); await until(async () => (await V(main)).why === '' && (await V(main)).players.every(x => x.team), 'الأماكن'); return { main, ph, u, act: s => tap(mode === 'tv' ? main : ph[0], s) };
}
const hold = async (p, i) => { const b = p.locator('.s-w[data-w="' + i + '"]'), r = await b.boundingBox(); await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down(); await p.waitForTimeout(780); await p.mouse.up(); };
/* غرفة ثنائي: n لاعب على الطرفين */
async function duo(H, n, mode = 'phone', dark = false, size = [360, 740]) {
  const main = mode === 'tv' ? await H.mk(1366, 768, H.url, { name: 'tv', dark }) : await H.mk(...size, H.url, { name: 'host', mobile: true, dark }), ph = [];
  await dev(main, mode); await main.click('[data-a=play]'); if (mode === 'phone') { await main.waitForURL(/host=1/); ph.push(await join(main, NAMES[0])); }
  await until(async () => /k=\w{12}/.test(await url(main)), 'الباركود'); const u = await url(main); while (ph.length < n) { const nm = NAMES[ph.length]; ph.push(await join(await H.mk(...size, u, { name: nm, mobile: true, dev: false, dark }), nm)); }
  return { main, ph, u, act: s => tap(mode === 'tv' ? main : ph[0], s) };
}
module.exports = { dev, duo, hub, room, join, V, until, tap, url, hold, NAMES };
