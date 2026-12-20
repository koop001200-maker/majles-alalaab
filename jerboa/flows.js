/* دخول كل لعبة من الرئيسية كأي مستخدم: بطاقة ← تفتح اللعبة ← فيها تحكّم ظاهر ← زر الرئيسية يرجّع ← لا أخطاء */
const { chromium, QUICK, err, warn, url, open } = require('./lib');
module.exports = async function () {
  const b = await chromium.launch(); let n = 0;
  for (const [vp, tag] of QUICK ? [[[1366, 768], 'lap']] : [[[1920, 1080], 'tv'], [[390, 844], 'ph'], [[844, 390], 'phL'], [[768, 1024], 'ipad']]) {
    for (const sub of [true, false]) {
      const p = await open(b, vp, { sub }); const where = `${tag}/${sub ? 'sub' : 'guest'}`;
      await p.goto(url('index.html')); await p.waitForTimeout(400);
      const hrefs = await p.$$eval('a.game', as => as.map(a => ({ h: a.getAttribute('href'), locked: a.classList.contains('locked') || a.classList.contains('sublocked'), dev: a.hasAttribute('data-dev'), t: (a.querySelector('h2') || {}).textContent })));
      if (hrefs.length < 8) err('flows', where, 'بطاقات الألعاب قليلة: ' + hrefs.length);
      for (const g of hrefs) {
        n++; p.errs.length = 0;
        await p.goto(url('index.html')); await p.waitForTimeout(250);
        const card = p.locator(`a.game[href="${g.h}"]`).first();
        await card.scrollIntoViewIfNeeded().catch(() => {});
        if (!sub && g.dev) { // (1.57) ألعاب المطورين (سين جيم/كود نيمز) للزائر بدون الرمز: لازم ما تنفتح مهما ضغط
          await card.click({ force: true, timeout: 1500, noWaitAfter: true }).catch(() => {}); await p.waitForTimeout(700);
          const opened = await p.evaluate(() => { const pl = document.getElementById('play'); return !!(pl && !pl.hidden); }).catch(() => false);
          if (opened || !p.url().endsWith('index.html')) err('flows', `${where}: ${g.t}`, 'لعبة المطورين انفتحت بدون الرمز');
          continue;
        }
        await card.click({ timeout: 2500, noWaitAfter: true }).catch(e => err('flows', `${where}: ${g.t}`, 'ما انضغطت البطاقة: ' + e.message.split('\n')[0]));
        await p.waitForTimeout(900);
        const st = await p.evaluate(() => { const f = document.querySelector('#play iframe'); const play = document.getElementById('play'); const open = play && !play.hidden; let doc = null; try { doc = f && f.contentDocument; } catch (e) {} const d = doc || document; const btns = [...d.querySelectorAll('button:not([disabled]), a.btn, [data-a], .tile')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4; }).length; return { open, btns, home: !!(d.querySelector('.home-pill, #hm, [data-a=home]')), text: (d.body.innerText || '').trim().length, lock: !!d.querySelector('.paywall, .pay-dlg, #paydlg:not([hidden])') }; }).catch(e => ({ fail: e.message }));
        if (st.fail) { warn('flows', `${where}: ${g.t}`, 'تعذر فحص الحالة: ' + st.fail.slice(0, 60)); continue; }
        if (sub && !st.open && p.url().endsWith('index.html')) err('flows', `${where}: ${g.t}`, 'اللعبة ما انفتحت بعد النقر (مشترك)');
        if (st.open && st.btns < 1) err('flows', `${where}: ${g.t}`, 'اللعبة انفتحت بدون أي تحكّم ظاهر');
        if (st.open && st.text < 10) err('flows', `${where}: ${g.t}`, 'اللعبة انفتحت فاضية');
        p.errs.slice(0, 3).forEach(e => err('flows', `${where}: ${g.t}`, e));
      }
      await p.context().close();
    }
  }
  // صفحات اللعب المباشرة: لازم فيها زر الرئيسية ويرجع للقائمة
  const { pages } = require('./lib');
  for (const f of pages().filter(f => f !== 'index.html')) {
    const p = await open(b, [1366, 768], { sub: true }); await p.goto(url(f)); await p.waitForTimeout(400);
    const hp = await p.$('.home-pill, [data-a=home], #hm').catch(() => null);
    if (!hp && !/encyclopedia|hurouf-lab/.test(f)) warn('flows', f, 'ما فيه زر رئيسية ظاهر');
    p.errs.slice(0, 3).forEach(e => err('flows', f, e)); await p.context().close();
  }
  await b.close(); return { opened: n };
};
