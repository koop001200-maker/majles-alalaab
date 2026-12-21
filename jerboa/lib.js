/* مكتبة مشتركة للجربوع: playwright، المسارات، وتجميع المشاكل بمستويين (خطأ / تحذير) */
const path = require('path'), fs = require('fs');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright')); }
{ const FA = '--allow-file-access-from-files', l = chromium.launch.bind(chromium); chromium = Object.assign(Object.create(chromium), { launch: (o, ...a) => { o = Object.assign({}, o); o.args = (o.args || []).concat((o.args || []).includes(FA) ? [] : [FA]); return l(o, ...a); } }); } // نفس سبب noshot.js: إطار file:// يشوف تخزين الصفحة الأم
const ROOT = path.resolve(__dirname, '..');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const QUICK = !!arg('quick', false);
const SEED = +arg('seed', Date.now() % 100000);
let s = SEED; const rnd = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
const pick = a => a[Math.floor(rnd() * a.length)];
const problems = [];
const note = (level, mod, where, msg) => { const k = `${level}|${mod}|${where}|${msg}`.slice(0, 260); if (!problems.some(p => p.k === k)) problems.push({ k, level, mod, where, msg }); };
const err = (mod, where, msg) => note('error', mod, where, msg);
const warn = (mod, where, msg) => note('warn', mod, where, msg);
/* كل صفحات html في جذر المشروع (تلقائياً، فأي صفحة جديدة تنفحص بدون تعديل) */
const pages = () => fs.readdirSync(ROOT).filter(f => f.endsWith('.html')).sort();
const url = f => 'file://' + path.join(ROOT, f);
/* مفاتيح التخزين: كل نص يشبه مفتاح محلي يظهر بقرب localStorage/Store في الشيفرة */
const files = (dir, ext) => { const out = []; (function walk(d) { for (const f of fs.readdirSync(d)) { if (f === 'node_modules' || f === '.git') continue; const p = path.join(d, f); const st = fs.statSync(p); if (st.isDirectory()) walk(p); else if (!ext || ext.some(e => f.endsWith(e))) out.push(p); } })(dir); return out; };
const SUB = () => { try { localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1', JSON.stringify({ plan: 'month', at: Date.now(), until: Date.now() + 9e11, name: '' })); } catch (e) {} };
const BASE_INIT = () => { try { sessionStorage.setItem('majlis_started', '1'); sessionStorage.setItem('majlis_jwhome', '1'); localStorage.setItem('majlis_dev_mig', '1'); } catch (e) {} };
/* سياق جديد بحجم وخيارات (اشتراك/داكن) */
async function open(browser, [w, h], o = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', hasTouch: w < 800, ...(o.ctx || {}) });
  await ctx.addInitScript(BASE_INIT);
  if (o.sub) await ctx.addInitScript(SUB);
  if (o.dark) await ctx.addInitScript(() => { try { localStorage.setItem('majlis_dark', '1'); } catch (e) {} });
  if (o.init) await ctx.addInitScript(o.init);
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push('pageerror: ' + e.message + ' @ ' + ((e.stack || '').split('\n')[1] || '').trim().replace(/file:\/\/.*\//, '')));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|favicon|MQTT|WebSocket|peerjs|PeerJS|socket|Fetch API cannot load file/i.test(m.text())) p.errs.push('console: ' + m.text().slice(0, 140)); });
  p.on('dialog', d => d.dismiss().catch(() => {}));
  p.on('requestfailed', r => { if (r.url().startsWith('file:') && r.resourceType() !== 'document' && !/ERR_ABORTED/.test((r.failure() || {}).errorText || '')) p.errs.push('missing file: ' + r.url().replace('file://' + ROOT, '')); });
  return p;
}
module.exports = { chromium, ROOT, arg, QUICK, SEED, rnd, pick, problems, note, err, warn, pages, url, files, open, SUB, BASE_INIT };
