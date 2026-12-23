// إعدادات كل لعبة بتبويبات فوق (مثل «من أنا») وكل تبويب يكفي بشاشة وحدة بدون نزول (نسخة 0.89)
// يفحص لكل لعبة ومقاس: التبويبات ظاهرة، تبويب واحد بس ظاهر، ما فيه نزول (الصفحة أو أي صندوق) والتصغير ما ينزل تحت 0.75
// + الريموت: السهم على التبويب يفتحه، و▲ من المحتوى يرجع للتبويب المختار، وضغطة الماوس على تبويب النافذة ما تسكّرها
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
const G = [
  ['min-akoon', 'min-akoon', ['[data-act=setup]']],
  ['khammen', 'khammen', ['[data-ui=setup]']],
  ['rattebha', 'rattebha', ['[data-ui=setup]']],
  ['huruf', 'huruf', ['text=الإعدادات']],
  ['hurouf', 'hurouf', ['[data-a=setup]']],
  ['hurouf-tri', 'hurouf', ['[data-a=setup]', '[data-mjtab="hu:board"]', '[data-a="hu-lab"][data-v=tri]']],
  ['seenjeem', 'seenjeem', ['[data-a=setup]']],
  ['seenjeem-settings', 'seenjeem', ['[data-a=settings]']], // (0.96) ⚙️ نفس صفحة التجهيز: الفرق، الوقت، الفئات، الترتيب، الصوت والأسئلة
  ['suwar', 'suwar', ['[data-a=ui-setup]']],
  ['suwar-modal', 'suwar', ['[data-a=ui-setup]', '[data-a=playmode][data-v=phones]', '[data-a=go]', '+[data-a=settings]']],
  ['codenames', 'codenames', ['[data-a=settings]']],
  ['codenames-setup', 'codenames', ['[data-a=start]']],
  ['wsh', 'wsh', ['[data-a=settings]']],
  ['bara', 'bara', ['[data-a=setup]']]
];
const VPS = (process.env.VP || '1920x1080,960x540,390x664').split(',').map(s => s.split('x').map(Number));
const TABS = '[role=tab]';
const init = () => { try { localStorage.setItem('majlis_cn3', '0'); } catch (e) {} try { sessionStorage.setItem('majlis_started', '1'); if (sessionStorage.getItem('__jinit')) return; sessionStorage.setItem('__jinit', '1'); localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1', JSON.stringify({ plan: 'month', at: Date.now(), until: Date.now() + 9e11, name: '' })); } catch (e) {} };
// ما يكفي بالشاشة: نزول بالصفحة، صندوق يتمرر، أو تصغير أقل من 0.75
const overflow = (p) => p.evaluate(() => {
  const H = innerHeight, W = innerWidth, se = document.scrollingElement, r = [];
  if (se.scrollHeight > H + 2) r.push('page ' + se.scrollHeight + '/' + H);
  if (se.scrollWidth > W + 2) r.push('page-x ' + se.scrollWidth + '/' + W);
  document.querySelectorAll('*').forEach(el => {
    if (!el.getClientRects().length) return;
    const s = getComputedStyle(el);
    if (/(auto|scroll)/.test(s.overflowY) && el.clientHeight > 0 && el.scrollHeight > el.clientHeight + 2) r.push((el.id ? '#' + el.id : String(el.className).split(' ')[0] || el.tagName) + ' ' + el.scrollHeight + '/' + el.clientHeight);
  });
  document.querySelectorAll('[style*=zoom]').forEach(el => { const z = parseFloat(el.style.zoom); if (el.getClientRects().length && z < 0.749) r.push('zoom ' + z); });
  return r;
});
(async () => {
  const b = await chromium.launch();
  const errs = [];
  for (const [w, h] of VPS) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    await ctx.addInitScript(init);
    for (const [name, file, steps, mode] of G) {
      const p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ' ' + w + 'x' + h + ': ' + e.message));
      await p.goto('file://' + R + '/' + file + '.html' + (file === 'seenjeem' ? '?sj=old' : '')); await p.waitForTimeout(500);
      const tag = name + ' ' + w + 'x' + h;
      try { for (const s of steps) { if (s[0] === '+') await p.waitForTimeout(300); await p.click(s.replace(/^\+/, ''), { timeout: 3000 }); } }
      catch (e) { ok(false, tag + ': could not open settings (' + e.message.split('\n')[0] + ')'); await p.close(); continue; }
      await p.mouse.move(1, h - 1); await p.waitForTimeout(400);
      const n = (await p.$$(TABS + ':visible')).length;
      if (mode === 'fit') { const o = await overflow(p); ok(!o.length, tag + ': fits one screen ' + o.join('; ')); await p.close(); continue; }
      ok(n >= 2, tag + ': ' + n + ' tabs on top');
      const bad = [];
      for (let i = 0; i < n; i++) {
        const t = (await p.$$(TABS + ':visible'))[i]; if (!t) break;
        const label = (await t.textContent()).trim();
        await t.click(); await p.mouse.move(1, h - 1); await p.waitForTimeout(300);
        const st = await p.evaluate(() => {
          const sel = [...document.querySelectorAll('[role=tab][aria-selected=true]')].filter(x => x.getClientRects().length).length;
          const panes = [...document.querySelectorAll('[role=tabpanel], .c-grid > .col')].filter(x => x.getClientRects().length).length;
          return { sel, panes };
        });
        const o = await overflow(p);
        if (st.sel !== 1 || st.panes !== 1 || o.length) bad.push(label + ' [' + (st.sel !== 1 ? 'selected=' + st.sel + ' ' : '') + (st.panes !== 1 ? 'panes=' + st.panes + ' ' : '') + o.join('; ') + ']');
      }
      ok(!bad.length, tag + ': every tab fits one screen with one pane shown' + (bad.length ? ' — ' + bad.join(' | ') : ''));
      await p.close();
    }
    await ctx.close();
  }
  // ===== الريموت (أسهم) =====
  {
    const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' });
    await ctx.addInitScript(init);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push('remote: ' + e.message));
    await p.goto('file://' + R + '/khammen.html'); await p.waitForTimeout(500);
    await p.click('[data-ui=setup]'); await p.waitForTimeout(300);
    const shown = () => p.evaluate(() => [...document.querySelectorAll('[data-mjpane]')].filter(x => x.getClientRects().length).map(x => x.getAttribute('data-mjpane')).join(','));
    const foc = () => p.evaluate(() => document.activeElement.getAttribute('data-mjtab') || document.activeElement.className);
    await p.focus('[data-mjtab="kh:players"]'); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(250);
    ok(await foc() === 'kh:items' && await shown() === 'kh:items', 'remote: arrow onto a tab opens it (' + await foc() + ' → ' + await shown() + ')');
    await p.keyboard.press('ArrowDown'); await p.waitForTimeout(150);
    const inPane = await p.evaluate(() => !!document.activeElement.closest('[data-mjpane="kh:items"]'));
    await p.keyboard.press('ArrowUp'); await p.waitForTimeout(150);
    ok(inPane && await foc() === 'kh:items', 'remote: ▼ goes into the tab, ▲ comes back to the selected tab (' + await foc() + ')');
    ok(await shown() === 'kh:items', 'remote: going back up keeps the same tab open');
    await p.focus('[data-mjtab="kh:extras"]'); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(150);
    ok(await foc() === 'kh:extras', 'remote: ◀ on the last tab stays on it (does not jump into the settings)');
    await ctx.close();
  }
  // ===== جوال: ضغطة الماوس على تبويب داخل نافذة الإعدادات ما تسكّرها =====
  {
    const ctx = await b.newContext({ viewport: { width: 390, height: 664 }, reducedMotion: 'reduce', hasTouch: true });
    await ctx.addInitScript(init);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push('wsh modal: ' + e.message));
    await p.goto('file://' + R + '/wsh.html'); await p.waitForTimeout(500);
    await p.click('[data-a=settings]'); await p.waitForTimeout(300);
    for (const id of ['time', 'room', 'cats']) {
      await p.click('[data-mjtab="wsh:' + id + '"]'); await p.waitForTimeout(250);
      const s = await p.evaluate(k => ({ open: !!document.querySelector('.modal.tabbed'), pane: [...document.querySelectorAll('[data-mjpane]')].filter(x => x.getClientRects().length).map(x => x.getAttribute('data-mjpane')).join(',') }), id);
      ok(s.open && s.pane === 'wsh:' + id, 'wsh phone: clicking «' + id + '» tab keeps the settings window open and shows it (' + s.pane + ')');
    }
    await ctx.close();
  }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(f ? 'FAILS ' + f : 'ALL OK'); process.exit(f ? 1 : 0);
})();
