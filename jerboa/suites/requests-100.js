// طلب نسخة 1.00: «ادارة الالغاز في تحدي الصور دخله ضمن الاعدادات + ازل سجل الجولات في كود نيمز».
// يمشي نفس طريق المستخدم: الرئيسية ← شاشة البداية ← بطاقة اللعبة (مشترك لأن تحدي الصور للمشتركين).
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const fresh = async (w, h) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    await c.addInitScript(() => { try { if (!localStorage.getItem('majlis_sub_v1')) localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1', JSON.stringify({ plan: 'month', at: Date.now(), until: Date.now() + 9e11, name: '' })); } catch (e) {} });
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(700);
    await p.click('#go', { force: true }).then(() => p.click('#whoskip')); await p.waitForTimeout(700);
    return [c, p];
  };
  const game = async p => { for (let i = 0; i < 30; i++) { const fr = p.frames().find(x => x.name() === 'majlis-play'); if (fr) { try { await fr.waitForLoadState('load', { timeout: 3000 }); return fr; } catch (e) {} } await p.waitForTimeout(150); } return null; };
  const vis = (fr, sel) => fr.evaluate(s => [...document.querySelectorAll(s)].some(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'), sel);
  for (const [w, h] of [[1920, 1080], [390, 844]]) {
    const tag = w + 'x' + h + ': ';
    // ===== 1) تحدي الصور: «إدارة الألغاز» صارت داخل الإعدادات ← تبويب الألغاز =====
    {
      const [c, p] = await fresh(w, h);
      await p.click('a.game[data-g="sw"]', { force: true }); await p.waitForTimeout(900);
      const fr = await game(p);
      ok(!!fr, tag + 'suwar opens from its card');
      if (fr) {
        await fr.waitForSelector('[data-mjhome="sw"]', { timeout: 5000 });
        const home = await fr.evaluate(() => document.querySelector('[data-mjhome="sw"]').textContent);
        ok(!/إدارة الألغاز/.test(home) && !(await vis(fr, '[data-mjhome="sw"] [data-a=bank]')), tag + 'home has no «إدارة الألغاز» button anymore');
        ok(/الإعدادات/.test(home), tag + 'home still has ⚙️ الإعدادات');
        await fr.click('[data-a=ui-setup]'); await fr.waitForTimeout(300);
        await fr.click('[data-mjtab="sw:puzzles"]'); await fr.waitForTimeout(250);
        ok(await vis(fr, '[data-mjpane="sw:puzzles"] [data-a=bank]'), tag + 'settings → 🧩 الألغاز shows «🗂 إدارة الألغاز»');
        const fit = await fr.evaluate(() => { const e = document.querySelector('[data-mjpane="sw:puzzles"]'); return e.scrollHeight <= e.clientHeight + 2 && document.scrollingElement.scrollHeight <= innerHeight + 2; });
        ok(fit, tag + 'the puzzles tab still fits one screen');
        await fr.click('[data-mjpane="sw:puzzles"] [data-a=bank]'); await fr.waitForTimeout(300);
        ok(await fr.locator('.bi').count() > 10, tag + 'the puzzle bank opens from settings');
        await fr.click('.modal [data-a=close]'); await fr.waitForTimeout(300);
        ok(await fr.evaluate(() => !document.querySelector('.bi') && !document.querySelector('.modal') && !!document.querySelector('[data-mjtab="sw:puzzles"]')), tag + 'closing the bank returns to the settings page');
        // الردهة: «⚙️ إعدادات سريعة» ← الألغاز ← البنك ← إغلاق يرجع للإعدادات
        await fr.click('[data-mjtab="sw:teams"]'); await fr.waitForTimeout(150);
        await fr.click('[data-a=playmode][data-v=phones]'); await fr.waitForTimeout(150);
        await fr.click('[data-a=go]'); await fr.waitForTimeout(500);
        ok(await fr.evaluate(() => window.SW_HOST.state().phase === 'lobby') && !(await vis(fr, '[data-a=bank]')), tag + 'lobby has no bank button');
        await fr.click('[data-a=settings]'); await fr.waitForTimeout(300);
        await fr.click('[data-mjtab="sw:puzzles"]'); await fr.waitForTimeout(200);
        await fr.click('.modal [data-a=bank]'); await fr.waitForTimeout(300);
        ok(await fr.locator('.bi').count() > 10, tag + 'lobby: bank opens from quick settings');
        await p.keyboard.press('Escape'); await fr.waitForTimeout(250);
        ok(await fr.evaluate(() => !document.querySelector('.bi') && !!document.querySelector('.modal [data-mjtab="sw:puzzles"]')), tag + 'lobby: Escape on the bank returns to quick settings');
      }
      await c.close();
    }
    // ===== 2) الكلمات المشفّرة: ما فيه «سجل الجولات»، والسجل القديم ينمسح =====
    {
      const [c, p] = await fresh(w, h);
      await p.evaluate(() => { localStorage.setItem('majlis_cn3', '0'); localStorage.setItem('cn_hist_v1', JSON.stringify([{ id: 1, win: 'r' }])); });
      await p.click('a.game[data-g="cn"]', { force: true }); await p.waitForTimeout(900);
      const fr = await game(p);
      ok(!!fr, tag + 'codenames opens from its card');
      if (fr) {
        await fr.waitForSelector('[data-mjhome]', { timeout: 5000 });
        const txt = await fr.evaluate(() => document.body.textContent);
        ok(!/سجل الجولات/.test(txt) && !(await fr.$('[data-a=hist]')), tag + 'codenames home has no «📜 سجل الجولات»');
        ok(/الإعدادات/.test(txt), tag + 'codenames home still has ⚙️ الإعدادات');
        // الحذف يصير بصفحة اللعبة نفسها؛ وصوله للرئيسية ممكن يتأخر شوي تحت الضغط (تزامن التخزين بين الإطارات) — ننتظره بدل ما نقرا مرة وحدة
        const gone = await fr.evaluate(() => localStorage.getItem('cn_hist_v1') === null) && await p.waitForFunction(() => localStorage.getItem('cn_hist_v1') === null, null, { timeout: 3000 }).then(() => true, () => false);
        ok(gone, tag + 'old stored round history is cleared');
      }
      await c.close();
    }
  }
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(f ? f + ' FAILED' : 'all passed');
  process.exit(f ? 1 : 0);
})();
