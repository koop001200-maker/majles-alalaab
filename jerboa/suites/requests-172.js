// 1.72 (بطلب المستخدم): «ارجع لمجلس الألعاب» داخل كل لعبة، و«رجوع» لصفحة البداية حقت اللعبة، و«الرئيسية» بصفحة الألعاب ترجّع للبابين.
// من نفس طريق المستخدم: الرئيسية ← لعب حر ← اللعبة ← الإعدادات ← رجوع ← اللعب ← رجوع ← كمّل ← 🎮 مجلس الألعاب ← 🏠 الرئيسية. والوقت يوقف وهو بصفحة البداية.
const R = process.env.JROOT || '/home/user/-.'; const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); }; const errs = [];
const init = () => { try { if (localStorage.getItem('__i')) return; localStorage.setItem('__i', '1'); localStorage.setItem('majlis_dev', '1'); localStorage.setItem('majlis_dev_mig', '1'); localStorage.setItem('majlis_sub_v1', JSON.stringify({ plan: 'month', at: Date.now(), until: Date.now() + 9e11, name: '' }));
  localStorage.setItem('wsh_host_v1', JSON.stringify({ code: '12345', players: ['فهد', 'سارة', 'نورة'].map((n, i) => ({ id: 'p' + i, name: n, av: '🦊', color: '#f97316', score: 0, fooled: 0, truths: 0, online: true, team: 0 })), phase: 'lobby', round: 0, used: [], history: [] })); } catch (e) {} };
const state = () => { const vis = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden', n = document.querySelector('.mj-topnav'), hm = document.querySelector('[data-mjhome]:not([data-mjback])'), tx = e => e.textContent.replace(/\s+/g, ' ').trim();
  const bs = n ? [...n.children].filter(vis) : [], hit = bs.every(b => { const r = b.getBoundingClientRect(), e = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && (b === e || b.contains(e)); });
  const over = []; if (n) { const r = n.getBoundingClientRect(); for (const e of document.querySelectorAll('button,a,h1,h2,input,.chip,.pill')) { if (n.contains(e) || !vis(e)) continue; const q = e.getBoundingClientRect(); if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 2 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2) over.push(tx(e).slice(0, 20)); } }
  return { nav: bs.map(tx).join('|'), right: bs[0] ? innerWidth - bs[0].getBoundingClientRect().right : 999, hit, over, home: vis(hm), btns: hm && vis(hm) ? [...hm.querySelectorAll('button')].filter(vis).map(tx).join('|') : '', sw: document.documentElement.scrollWidth - innerWidth }; };
// الأرقام اللي تنقص (العدّاد مهما كان شكله)
const nums = () => { const o = {}; for (const e of document.querySelectorAll('body *')) { if (e.children.length || !e.getClientRects().length) continue; const m = e.textContent.trim().match(/^[^\d]{0,3}(?:(\d+):)?(\d+)[^\d]{0,4}$/); if (m) o[e.tagName + '.' + String(e.className.baseVal === undefined ? e.className : e.className.baseVal).replace(/ ?(low|crit|urgent)/g, '') + '#' + e.id + '<' + e.parentNode.tagName] = (+(m[1] || 0)) * 60 + +m[2]; } const br = document.querySelector('.dbar'); if (br) o.bar = Math.round(parseFloat(br.style.getPropertyValue('--p')) * 10); return o; };
const GAMES = [['min-akoon', 'من أنا', 'mak'], ['khammen', 'خمّن', 'kh'], ['huruf', 'لخبطة', 'hf'], ['rattebha', 'رتّب', 'rt'], ['hurouf', 'حروف وألوف', 'hu'], ['suwar', 'تحدي الصور', 'sw'], ['seenjeem', 'سين جيم', 'sj'], ['codenames', 'كود نيمز', 'cn'], ['wsh', 'وش الصح', 'wsh'], ['bara', 'برا السالفة', 'br'], ['jawlat', 'لمّة', 'jw']];
async function one(b, W, H, g, name, tick) {
  const tag = name + ' ' + W, sj = g === 'seenjeem', c = await b.newContext({ viewport: { width: W, height: H }, reducedMotion: 'reduce', isMobile: W < 700, hasTouch: W < 900 }); await c.addInitScript(init); await c.addInitScript('try{sessionStorage.removeItem("majlis_jwhome");if(!sessionStorage.getItem("__once")){sessionStorage.setItem("__once","1");sessionStorage.removeItem("majlis_started")}}catch(e){}'); c.setDefaultTimeout(6000);
  const p = await c.newPage(); p.on('pageerror', e => errs.push(tag + ' ' + e.message)); const w = ms => p.waitForTimeout(ms);
  try {
    const hub = g !== 'rattebha'; let fr; // «رتّب وفوز» ما لها بطاقة بالرئيسية: من رابطها
    if (hub) { await p.goto('file://' + R + '/index.html?local=1'); await p.click('#go').then(() => p.click('#whoskip')); await w(900); await p.locator('a.game[href="' + g + '.html"]').click(); for (let i = 0; i < 60 && !fr; i++) { fr = p.frames().find(x => x.url().includes('/' + g + '.html')); await w(100); } }
    else { await p.goto('file://' + R + '/' + g + '.html?local=1'); fr = p.mainFrame(); } await fr.waitForSelector('[data-mjhome]'); await w(500);
    const S = () => fr.evaluate(state), back = async () => { await fr.locator('.mj-back:visible').click(); await w(350); if (await fr.locator('[data-a=leave]').count()) { await fr.locator('[data-a=leave]').click(); await w(400); } }, cl = async s => { await fr.locator(s).first().click(); await w(250); };
    let s = await S(); ok(s.nav === '🎮 مجلس الألعاب' && s.home && s.hit && s.right < 30, tag + ': صفحة البداية فيها «🎮 مجلس الألعاب» فوق يمين وبدون رجوع (' + s.nav + ')');
    ok(/ابدأ|كمّل/.test(s.btns) && /كيف/.test(s.btns) && (sj || /الإعدادات/.test(s.btns)), tag + ': وفيها ابدأ وكيف نلعب والإعدادات');
    // الإعدادات (بعض الألعاب نافذة فوق الصفحة: زر الرجوع ما ينطبق عليها)
    if (!sj) { // (1.90) سين جيم خياراتها داخل خطوات البداية، بدون زر ⚙️
    await cl('[data-mjhome] button:has-text("الإعدادات")'); await w(200); s = await S();
    if (g === 'min-akoon' && tick) { await fr.locator('[role=tab]:has-text("الأوضاع"), button:has-text("الأوضاع")').first().click(); await w(150); await fr.evaluate(() => { const o = document.getElementById('opt-timer'); if (!o.checked) o.click(); }); await w(100); }
    if (!s.home) { ok(/رجوع/.test(s.nav) && s.hit && !s.over.length && s.sw <= 0, tag + ': الإعدادات فيها رجوع ظاهر وما يغطيه شي ' + s.over); await back(); s = await S(); ok(s.home && !/رجوع/.test(s.nav), tag + ': رجوع من الإعدادات → صفحة البداية'); }
    else { ok(await fr.evaluate(() => !!document.querySelector('.modal-back, .modal, [role=dialog]')), tag + ': الإعدادات نافذة فوق صفحة البداية'); await fr.locator('button:has-text("تم"):visible').last().click(); await w(200); }
    }
    // نبدأ
    if (g === 'huruf') { await cl('#h-setup'); for (const n of ['فهد', 'سارة', 'نورة']) await fr.locator('#view-control button:text-is("' + n + '")').first().click(); await cl('#view-control button:has-text("ابدأ")'); }
    else {
      if (g === 'codenames') { await cl('[data-a=set]'); await cl('[data-mjtab="cn:room"]'); await cl('[data-a=solo]'); await fr.waitForSelector('.home [data-a=start]'); } // 1.81: لعبة الشاشة الوحدة من «بدون جوالات»
      await w(200); await cl('[data-mjhome] .mj-cta'); if (g === 'seenjeem') { await w(200); await cl('[data-a=tocats]'); await w(200); await cl('[data-a=fill]'); }
      if (g === 'jawlat') { s = await S(); ok(/رجوع/.test(s.nav) && !s.over.length, tag + ': صفحة الدخول فيها رجوع'); for (const n of ['فهد', 'سارة', 'نورة']) { await fr.fill('#jw-tvname', n); await fr.click('[data-a=tvadd]'); await w(120); } }
      for (let k = 0; k < 3; k++) { const n = fr.locator('.setup-foot .btn.go:visible, .setup-foot .btn.primary:visible, .br-go .btn.go:visible, #c-here:visible, [data-a=start]:visible:enabled').first(); if (!(await n.count())) break; await n.click({ timeout: 1500 }).catch(() => {}); await w(400); }
    }
    if (g === 'jawlat') await w(2600); /* التنبيه فوق يختفي */ s = await S(); ok(!s.home && s.nav === '🎮 مجلس الألعاب|→ رجوع' && s.hit && !s.over.length && s.sw <= 0, tag + ': وقت اللعب «مجلس الألعاب» و«رجوع» ظاهرين وما يغطيهم شي (' + s.nav + ') ' + s.over);
    let k = null;
    if (tick) {
      if (g === 'khammen') { await cl('button:has-text("وريني"):visible'); await fr.locator('button:has-text("يلا نبدأ"):visible').click({ timeout: 20000 }); }
      if (g === 'rattebha') await cl('[data-n]:visible, .tile:visible'); if (g === 'seenjeem') await cl('.s2-b'); if (g === 'hurouf') await fr.locator('.hx.free').nth(12).click({ position: { x: 20, y: 20 } });
      if (g === 'bara') for (let i = 0; i < 14 && !(await fr.evaluate(() => /\d:\d\d/.test(document.body.textContent) || !!document.querySelector('.ring'))); i++) await cl('#app .btn.go:visible, #app .btn.primary:visible');
      if (g === 'codenames') await cl('button:has-text("ابدأوا الجولة")');
      if (g !== 'codenames') { let a, z; for (let t = 0; t < 16 && !k; t++) { a = await fr.evaluate(nums); await w(1150); z = await fr.evaluate(nums); k = Object.keys(a).find(x => z[x] > (g === 'hurouf' ? 3 : 5) && (a[x] - z[x] === 1 || a[x] - z[x] === 2)); } ok(!!k, tag + ': فيه وقت يمشي'); }
    }
    const v0 = k ? (await fr.evaluate(nums))[k] : 0; await back(); s = await S();
    ok(s.home && !/رجوع/.test(s.nav) && /كمّل|نكمل/.test(s.btns) && /كيف/.test(s.btns) && (sj || /الإعدادات/.test(s.btns)), tag + ': رجوع من نص اللعب → صفحة البداية وفيها «كمّل» (' + s.btns.slice(0, 60) + ')');
    if (k) await w(g === 'hurouf' ? 2500 : 4000); await fr.locator('.mj-resume:visible, [data-a=resume]:visible').first().click(); await w(400); s = await S(); ok(!s.home && /رجوع/.test(s.nav), tag + ': «كمّل» يرجّع لنفس اللعبة');
    if (k) { let v1; for (let t = 0; t < 14 && v1 == null; t++) { v1 = (await fr.evaluate(nums))[k]; if (v1 == null) await w(300); } await w(2200); const v2 = (await fr.evaluate(nums))[k]; ok(v0 - v1 >= 0 && v0 - v1 <= 2 && v2 < v1, tag + ': الوقت وقف وهو بصفحة البداية وكمّل من مكانه (' + v0 + ' ← ' + v1 + ' ← ' + v2 + ')'); }
    // 🎮 مجلس الألعاب ← 🏠 الرئيسية
    await fr.locator('.mj-topnav a.home-pill').click(); if (g === 'seenjeem') { await w(400); await fr.locator('[data-a=leave]').click(); } await w(hub ? 600 : 1200);
    let t = await p.evaluate(() => ({ play: document.getElementById('play').hidden, sp: document.getElementById('splash').hidden, grid: document.querySelector('a.game').getClientRects().length > 0, hm: document.getElementById('hm').textContent.trim() }));
    ok(t.play && t.sp && t.grid && t.hm === '🏠 الرئيسية', tag + ': «مجلس الألعاب» → صفحة الألعاب وزرها «🏠 الرئيسية»');
    await p.click('#hm'); await w(300); t = await p.evaluate(() => ({ sp: !document.getElementById('splash').hidden, a: document.getElementById('spfam').textContent, b: document.getElementById('go').textContent }));
    ok(t.sp && /بطولة المجلس/.test(t.a) && /لعب حر/.test(t.b), tag + ': «الرئيسية» → بطولة المجلس ولعب حر');
  } catch (e) { ok(false, tag + ' توقف: ' + e.message.split('\n')[0]); }
  await c.close();
}
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }), only = process.env.ONLY, q = [];
  for (const [g, n] of GAMES) if (!only || only.split(',').includes(g)) { q.push([1366, 768, g, n, true]); q.push([390, 844, g, n, false]); }
  const lane = async () => { let j; while ((j = q.shift())) await one(b, ...j); }; await Promise.all([lane(), lane(), lane(), lane(), lane()]);
  // المسابقة الموسوعية + رابط لعبة مباشر (بدون الرئيسية): «مجلس الألعاب» يودّي لصفحة الألعاب مو شاشة البداية
  const c = await b.newContext({ viewport: { width: 1366, height: 768 } }); await c.addInitScript(init); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + R + '/khammen.html'); await p.waitForTimeout(500); await p.click('.mj-topnav a.home-pill'); await p.waitForTimeout(900); ok(/index\.html/.test(p.url()) && await p.evaluate(() => document.getElementById('splash').hidden), 'رابط مباشر: «مجلس الألعاب» → صفحة الألعاب على طول');
  await p.goto('file://' + R + '/encyclopedia.html'); await p.waitForTimeout(400); const s = await p.evaluate(state); ok(s.nav === '🎮 مجلس الألعاب' && s.hit && !s.over.length, 'الموسوعة: «مجلس الألعاب» (' + s.nav + ') ' + s.over);
  ok(!errs.length, 'بدون أخطاء ' + errs.slice(0, 4).join(' | ')); await b.close(); console.log(f ? 'FAILS ' + f : 'ALL OK'); process.exit(f ? 1 : 0);
})();
