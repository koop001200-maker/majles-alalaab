// طلب نسخة 0.96: «وحّد أزرار الصفحة الأولى لكل لعبة بأسلوبها، وتأكد من التنسيق، وخلفية تراثية مريحة»
// MAJLIS_HOME في majlis.js: نفس الترتيب والمقاسات بكل لعبة (كمّل/ابدأ ← لعبة جديدة ← صف: طريقة اللعب · ⚙️ الإعدادات · …)
// وأول زر بلون اللعبة وعليه data-nav-first، وخلفية: نور بالوسط + شريط سدو تحت (html.mj-at-home) بس وهي بالصفحة الأولى
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
const sub = () => { try { sessionStorage.setItem('majlis_started', '1'); if (sessionStorage.getItem('__jinit')) return; sessionStorage.setItem('__jinit', '1'); localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1', JSON.stringify({ plan: 'month', at: Date.now(), until: Date.now() + 9e11, name: '' })); } catch (e) {} };
const GAMES = [['min-akoon.html', 'mak'], ['khammen.html', 'kh'], ['huruf.html', 'hf'], ['rattebha.html', 'rt'], ['hurouf.html', 'hu'], ['seenjeem.html', 'sj'], ['suwar.html', 'sw'], ['codenames.html', 'cn'], ['bara.html', 'br'], ['wsh.html', 'wsh']];
const rgb = hex => { const n = parseInt(hex.slice(1), 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };
const state = () => {
  const vis = e => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden]');
  const home = document.querySelector('[data-mjhome]'), key = home && home.getAttribute('data-mjhome');
  const cta = [...document.querySelectorAll('[data-mjhome] .mj-cta')].filter(vis), sec = [...document.querySelectorAll('[data-mjhome] .mj-row > .btn, [data-mjhome] .mj-lrow > .btn')].filter(vis);
  const r = e => { const b = e.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height), l: b.left, rt: b.right, t: b.top, b: b.bottom }; };
  const title = document.querySelector('.mj-home .mj-title'), bg = document.querySelector('.mj-home-bg'), pill = document.querySelector('.home-pill');
  const btns = [...document.querySelectorAll('[data-mjhome] button, .home-pill')].filter(vis);
  let overlap = ''; for (let i = 0; i < btns.length && !overlap; i++) for (let j = i + 1; j < btns.length; j++) { if (btns[i].contains(btns[j]) || btns[j].contains(btns[i])) continue; const a = btns[i].getBoundingClientRect(), b = btns[j].getBoundingClientRect(); if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3) { overlap = btns[i].textContent.trim().slice(0, 12) + ' × ' + btns[j].textContent.trim().slice(0, 12); break; } }
  return { key, color: window.MAJLIS_HOWTO && MAJLIS_HOWTO.color(key), at: document.documentElement.classList.contains('mj-at-home'), bg: !!bg && getComputedStyle(bg).display !== 'none',
    cta: cta.map(e => Object.assign(r(e), { bgc: getComputedStyle(e).backgroundColor, first: e.hasAttribute('data-nav-first'), txt: e.textContent.trim(), dis: e.disabled })),
    sec: sec.map(e => Object.assign(r(e), { txt: e.textContent.replace(/\s+/g, ' ').trim(), how: e.classList.contains('mj-howbtn') })),
    titleFs: title ? parseFloat(getComputedStyle(title).fontSize) : 0, pill: pill && vis(pill) ? pill.textContent.trim() : '',
    off: btns.filter(e => { const b = e.getBoundingClientRect(); return b.left < -2 || b.right > innerWidth + 2 || b.top < -2 || b.bottom > innerHeight + 2; }).map(e => e.textContent.trim().slice(0, 14)),
    scroll: document.scrollingElement.scrollHeight > innerHeight + 2, overlap };
};
(async () => {
  const b = await chromium.launch(); const errs = [];
  // ===== 1) تلفزيون 1920×1080: نفس الترتيب والمقاسات بكل لعبة، وكل لعبة بلونها =====
  {
    const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' }); await c.addInitScript(sub);
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    const ctaSizes = [], titleSizes = [], colors = new Set();
    for (const [page, key] of GAMES) {
      await p.goto('file://' + R + '/' + page); await p.waitForTimeout(700);
      const s = await p.evaluate(state);
      ok(s.key === key && s.at && (s.bg || key === 'sj' || key === 'cn'), key + ': home marked [data-mjhome] with the heritage background on (sj خلفيته الطوبية 1.75، وcn بأسلوبه 1.95)');
      ok(s.cta.length === 1 && s.cta[0].bgc === rgb(s.color) && (s.cta[0].first || s.cta[0].dis), key + ': one main button in the game color ' + s.color + ' (' + (s.cta[0] || {}).bgc + ') with data-nav-first (wsh: disabled until 2 players)');
      ok(/ابدأ اللعب 🎮/.test((s.cta[0] || {}).txt), key + ': main button says «ابدأ اللعب 🎮» (' + (s.cta[0] || {}).txt + ')');
      const how = s.sec.filter(x => x.how), set = s.sec.filter(x => /^⚙️ الإعدادات$/.test(x.txt));
      ok(how.length === 1 && set.length === (key === 'sj' ? 0 : 1) /* (1.90) سين جيم: إعداداتها نفس «لعبة جديدة» فانشال زرها بطلب المستخدم */, key + ': second row = طريقة اللعب + «⚙️ الإعدادات» ' + s.sec.map(x => x.txt.slice(0, 14)).join(' | '));
      if (key !== 'wsh') {
        const hs = s.sec.map(x => x.h); ok(Math.max(...hs) - Math.min(...hs) <= 2, key + ': second-row buttons share one height ' + hs.join(','));
        ok(s.cta[0].t > (s.sec[0] || {}).t - 1e9 && s.cta[0].b < Math.min(...s.sec.map(x => x.t)), key + ': main button sits above the second row');
        ctaSizes.push(s.cta[0].h); titleSizes.push(s.titleFs);
      }
      ok(s.pill === '🎮 مجلس الألعاب', key + ': top button says «🎮 مجلس الألعاب» (' + s.pill + ')');
      ok(!s.overlap && !s.off.length && !s.scroll, key + ': nothing overlaps, nothing off screen, no scroll ' + s.overlap + ' ' + s.off.join(','));
      colors.add(s.color);
    }
    ok(Math.max(...ctaSizes) - Math.min(...ctaSizes) <= 2, 'TV: main button has the same height in every game ' + ctaSizes.join(','));
    ok(Math.max(...titleSizes) - Math.min(...titleSizes) <= 1, 'TV: game titles share one size ' + titleSizes.join(','));
    ok(colors.size === GAMES.length, 'each game keeps its own color (' + colors.size + ' colors)');
    await c.close();
  }
  // ===== 2) كل المقاسات: ولا شي يطلع برا الشاشة أو يركب على شي =====
  for (const [W, H] of [[1280, 720], [1024, 768], [768, 1024], [390, 844], [360, 640], [844, 390], [667, 375]]) {
    const c = await b.newContext({ viewport: { width: W, height: H }, reducedMotion: 'reduce', isMobile: W < 700, hasTouch: W < 700 }); await c.addInitScript(sub);
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    const bad = [];
    for (const [page, key] of GAMES) {
      if (key === 'wsh' && H < 700) continue; // لوبي وش الصح؟ له تخطيطه الخاص بالشاشات القصيرة (مستثنى بالجربوع من قبل)
      await p.goto('file://' + R + '/' + page); await p.waitForTimeout(500);
      const s = await p.evaluate(state);
      if (s.overlap || s.off.length || (s.scroll && H > 420) || s.cta.length !== 1) bad.push(`${key}: ${s.overlap} ${s.off.join(',')} ${s.scroll ? 'scroll' : ''} cta=${s.cta.length}`);
    }
    ok(bad.length === 0, `${W}x${H}: every home fits ${bad.slice(0, 3).join(' | ')}`);
    await c.close();
  }
  // ===== 3) مباراة محفوظة (سين جيم): «كمّل» فوق بلون اللعبة و«لعبة جديدة» تحته فاتح =====
  for (const dark of [false, true]) {
    const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' }); await c.addInitScript(sub);
    if (dark) await c.addInitScript(() => { try { localStorage.setItem('majlis_dark', '1'); } catch (e) {} });
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/seenjeem.html?sj=old'); await p.waitForTimeout(500);
    await p.locator('.home .stack > button:not([data-a="resume"])').first().click(); await p.waitForTimeout(400);
    if (await p.locator('.screen.ts').count()) { if (!(await p.locator('.setup-foot [data-a="start"]:not([disabled])').count())) { await p.evaluate(() => { const t = document.querySelector('[data-mjtab="sj:cats"]'); if (t) t.click(); }); await p.locator('[data-a="rand"]').first().click(); await p.waitForTimeout(200); } await p.locator('.setup-foot [data-a="start"]:not([disabled])').first().click(); await p.waitForTimeout(500); }
    // (0.97) انتظار حفظ المباراة فعلاً بدل وقت ثابت — مرة من ثلاث تحت الضغط ما لحق
    const savedOk = await p.waitForFunction(() => { try { const m = JSON.parse(localStorage.getItem('sj_match_v1')); return !!(m && m.state); } catch (e) { return false; } }, null, { timeout: 6000 }).then(() => true).catch(() => false);
    ok(savedOk, 'sj: starting a match saves it' + (dark ? ' (dark)' : ''));
    ok(!(await p.evaluate(() => document.documentElement.classList.contains('mj-at-home'))), 'sj: inside the game the home background is off' + (dark ? ' (dark)' : ''));
    await p.goto('file://' + R + '/seenjeem.html?sj=old'); await p.waitForSelector('[data-a="resume"]', { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(300);
    const s = await p.evaluate(() => { const q = s => document.querySelector(s); const r = q('[data-a="resume"]'), n = q('.mj-acts > [data-a="start"], .mj-acts > [data-a="setup"]'); return { rc: r && r.className, rf: r && r.hasAttribute('data-nav-first'), rbg: r && getComputedStyle(r).backgroundColor, nc: n && n.className, nt: n && n.textContent.trim(), nf: n && n.hasAttribute('data-nav-first'), gc: MAJLIS_HOWTO.color('sj') }; });
    ok(/mj-cta/.test(s.rc) && s.rf && s.rbg === rgb(s.gc), 'sj saved' + (dark ? ' (dark)' : '') + ': «كمّل» is the main button in the game color ' + s.rbg);
    ok(/mj-new/.test(s.nc) && !s.nf && s.nt === 'لعبة جديدة 🎮', 'sj saved' + (dark ? ' (dark)' : '') + ': start becomes «لعبة جديدة 🎮» (' + s.nt + ')');
    await c.close();
  }
  // ===== 4) الريموت: أول سهم يوصل الزر الكبير =====
  {
    const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' }); await c.addInitScript(sub);
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    const bad = [];
    for (const [page, key] of GAMES.filter(g => g[1] !== 'wsh')) {
      await p.goto('file://' + R + '/' + page); await p.waitForTimeout(600);
      await p.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
      await p.keyboard.press('ArrowDown'); await p.waitForTimeout(80);
      const fc = await p.evaluate(() => document.activeElement && document.activeElement.className);
      if (!/mj-cta/.test(fc || '')) bad.push(key + ':' + fc);
    }
    ok(bad.length === 0, 'remote: first arrow lands on the main button in every game ' + bad.join(' | '));
    await c.close();
  }
  // ===== 5) سين جيم: «الفئات والوقت» صارت داخل ⚙️ الإعدادات (طلب المستخدم) — زر واحد بالصفحة الأولى =====
  {
    const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' }); await c.addInitScript(sub);
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/seenjeem.html?sj=old'); await p.waitForTimeout(600);
    const homeTxt = async () => p.evaluate(() => [...document.querySelectorAll('[data-mjhome] button')].filter(e => e.getClientRects().length).map(e => e.textContent.replace(/\s+/g, ' ').trim()));
    let t = await homeTxt();
    ok(!t.some(x => /الفئات والوقت/.test(x)) && t.filter(x => /الإعدادات/.test(x)).length === 1, 'sj home: one ⚙️ الإعدادات, no «الفئات والوقت» button: ' + t.join(' · '));
    await p.click('[data-mjhome] [data-a="settings"]'); await p.waitForTimeout(400);
    const tabs = await p.$$eval('[data-mjtabs="sj"] [data-mjtab]', e => e.map(x => x.getAttribute('data-mjtab')));
    ok(['sj:teams', 'sj:rules', 'sj:cats', 'sj:order', 'sj:more'].every(x => tabs.includes(x)), 'sj ⚙️: one page with teams · time · categories · order · sound tabs (' + tabs.join(',') + ')');
    ok(/إعدادات سين جيم/.test(await p.textContent('.screen.ts h2')), 'sj ⚙️: titled «إعدادات سين جيم»');
    // اختيار ٦ فئات من داخل الإعدادات ثم الرجوع: الصفحة الأولى تبقى بزر إعدادات واحد
    await p.click('[data-mjtab="sj:cats"]'); await p.click('[data-a="rand"]'); await p.waitForTimeout(200);
    await p.click('[data-mjtab="sj:more"]'); await p.waitForTimeout(150);
    ok(await p.locator('[data-mjpane="sj:more"] [data-a="sfx"]').isVisible() && await p.locator('[data-mjpane="sj:more"] [data-a="editor"]').isVisible(), 'sj ⚙️ sound tab: sound toggle + question editor');
    await p.click('[data-a="editor"]'); await p.waitForTimeout(200); await p.click('[data-a="settings"][data-v="more"]'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => MAJLIS_TABS.get('sj') === 'more' && !!document.querySelector('.screen.ts')), 'sj: «رجوع للإعدادات» from the editor returns to the sound tab');
    await p.click('[data-a="home"]'); await p.waitForTimeout(300);
    t = await homeTxt();
    ok(!t.some(x => /الفئات والوقت/.test(x)) && t.filter(x => /الإعدادات/.test(x)).length === 1, 'sj home after picking 6 categories: still one ⚙️ الإعدادات: ' + t.join(' · '));
    await c.close();
  }
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(f ? f + ' FAILED' : 'all passed');
  process.exit(f ? 1 : 0);
})();
