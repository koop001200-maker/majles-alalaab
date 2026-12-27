/* مساعد اختبارات المافيا: كل جهاز بسياق متصفح مستقل (تخزين مستقل مثل الجوالات الحقيقية)، والوسيط العام محاكى هنا
   فنقدر نسجّل كل رسالة تمر، ونفكّها بمفتاح كل لاعب، ونقطع اتصال جهاز. */
const { chromium } = require('./lib.js');
const R = process.env.JROOT || require('path').resolve(__dirname, '..');
const INIT = `(() => { const subs = new Set(), L = {}; window.__mq = { got: (t, p) => { if (window.__cut) return; if (subs.has(t)) (L.message || []).forEach(f => f(t, { toString: () => p })); } };
  const fire = (n, ...a) => (L[n] || []).forEach(f => f(...a));
  const api = { connect: url => { if (!/hivemq/.test(url)) return { on() {}, subscribe() {}, publish() {}, end() {}, reconnect() {} };
    const M = {}; const c = { on: (n, f) => { (M[n] = M[n] || []).push(f); (L[n] = L[n] || []).push(f); }, subscribe: t => [].concat(t).forEach(x => subs.add(x)), publish: (t, s) => { if (!window.__cut) window.__pub(t, String(s)); }, end: () => { Object.keys(M).forEach(n => { L[n] = (L[n] || []).filter(f => !M[n].includes(f)); }); }, reconnect() {} };
    setTimeout(() => (M.connect || []).forEach(f => f()), 20); return c; } };
  Object.defineProperty(window, 'mqtt', { get: () => api, set() {} }); Object.defineProperty(window, 'Peer', { get: () => undefined, set() {} }); window.BroadcastChannel = undefined;
  try { sessionStorage.setItem('majlis_started', '1'); } catch (e) {} })();`;
const FAST = ';(() => { let v; Object.defineProperty(window, "MAFIA", { get: () => v, set: x => { v = x; Object.assign(x.T, window.__T || {}); } }); })();';
async function hub(o = {}) {
  const b = await chromium.launch(), pages = new Set(), log = [], errs = [];
  const dev = async (w, h, url, opt = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', hasTouch: w < 800, isMobile: !!opt.mobile, deviceScaleFactor: opt.dpr || +process.env.DPR || 1 }); c.setDefaultTimeout(8000);
    if (opt.dev !== false) await c.addInitScript("localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_dev_mig','1');");
    if (opt.dark) await c.addInitScript("localStorage.setItem('majlis_dark','1');"); // (1.95) للكل: كان الجوال (dev:false) ما ياخذ الداكن
    await c.addInitScript('window.__T=' + JSON.stringify(o.T || {}) + ';' + INIT + FAST);
    await c.exposeFunction('__pub', (t, p) => { log.push({ t, p, at: Date.now() }); pages.forEach(q => q.evaluate(([t, p]) => window.__mq && __mq.got(t, p), [t, p]).catch(() => {})); });
    const p = await c.newPage(); p.on('pageerror', e => errs.push((opt.name || w) + ': ' + e.message)); pages.add(p); p.__c = c;
    if (url) await p.goto(url); return p;
  };
  return { b, dev, log, errs, pages, R, url: 'file://' + R + '/mafia.html', close: () => b.close() };
}
const V = p => p.evaluate(() => window.MAFIA_PHONE && MAFIA_PHONE.view());
const until = async (f, m, ms = 15000) => { const t = Date.now(); for (;;) { try { const v = await f(); if (v) return v; } catch (e) {} if (Date.now() - t > ms) throw Error('انتظار: ' + m); await new Promise(r => setTimeout(r, 80)); } };
const NAMES = ['سعود', 'نورة', 'فهد', 'ريم', 'خالد', 'سارة', 'تركي', 'هند', 'ماجد', 'لمى', 'بندر', 'دانة', 'راكان', 'جود', 'نايف', 'العنود'];
async function join(p, name) { await p.waitForSelector('#jn'); await p.fill('#jn', name); await p.click('#jf button[type=submit]'); await until(async () => (await V(p)) && (await V(p)).me.name === name, 'دخول ' + name); return p; }
/* يضغط الزر من داخل الصفحة (أسرع مع ١٦ جهاز) */
const tap = (p, s) => p.evaluate(s => { const b = document.querySelector(s); if (!b || b.disabled) return false; b.click(); return true; }, s);
module.exports = { hub, join, until, V, NAMES, tap };
