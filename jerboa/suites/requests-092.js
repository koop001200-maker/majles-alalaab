// طلبات نسخة 0.92:
// 1) «تجربة سريعة» انشالت من كل الألعاب (لا زر ولا كود)
// 2) «طريقة اللعب» صارت زر مميّز لكل لعبة (لون + أيقونات + سؤال خاص فيها) يفتح شرح مصوّر بلقطات (MAJLIS_HOWTO في majlis.js)
//    كل لقطة تكفي بالشاشة (تلفزيون · لابتوب صغير · جوال)، ◀/▶ تتنقل، Escape يقفل ويرجّع التركيز للزر، وآخر زر «يلا نلعب» يضغط زر البدء
const R = process.env.JROOT || '/home/user/-.';
const fs = require('fs');
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
const sub = () => { try { sessionStorage.setItem('majlis_started', '1'); if (sessionStorage.getItem('__jinit')) return; sessionStorage.setItem('__jinit', '1'); localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1', JSON.stringify({ plan: 'month', at: Date.now(), until: Date.now() + 9e11, name: '' })); } catch (e) {} };
// [الصفحة، المفتاح، اسم اللعبة، زر البدء اللي يضغطه «يلا نلعب» (null = باللوبي وممكن يكون معطّل)]
const GAMES = [
  ['min-akoon.html', 'mak', 'من أنا', '[data-act="homestart"]'],
  ['khammen.html', 'kh', 'خمّن', '[data-ui="quick"]'],
  ['huruf.html', 'hf', 'لخبطة حروف', '#h-start'],
  ['rattebha.html', 'rt', 'رتّب', '[data-ui="homestart"]'],
  ['hurouf.html', 'hu', 'حروف وألوف', '.home [data-a="start"]'],
  ['seenjeem.html', 'sj', 'سين جيم', '.home .stack > button:not([data-a="resume"])'],
  ['suwar.html', 'sw', 'تحدي الصور', null],
  ['codenames.html', 'cn', 'كود نيمز', '.home [data-a="start"]'],
  ['wsh.html', 'wsh', 'وش الصح', null],
  ['bara.html', 'br', 'برا السالفة', '.home [data-a="start"]']
];
(async () => {
  // ===== 1) «تجربة سريعة» ما لها أثر بالمصدر =====
  const files = fs.readdirSync(R).filter(x => x.endsWith('.html')).concat(fs.readdirSync(R + '/js').filter(x => x.endsWith('.js')).map(x => 'js/' + x));
  const left = files.filter(file => { let t = fs.readFileSync(R + '/' + file, 'utf8'); if (file === 'index.html') t = t.replace(/<li>[\s\S]*?<\/li>/g, ''); return /تجربة سريعة|data-(a|ui|act)=\\?["']?trial\b|case ["']trial["']/.test(t); });
  ok(left.length === 0, 'no «تجربة سريعة» / trial action left in any page or script ' + left.join(', '));
  ok(!/id="view-howto"|'howto', 'display'/.test(fs.readFileSync(R + '/huruf.html', 'utf8')), 'huruf.html: old howto page removed');

  const b = await chromium.launch();
  const colors = new Set(), labels = new Set();
  for (const [page, key, name, startSel] of GAMES) {
    const errs = [];
    // ===== 2) تلفزيون 1920×1080: الزر + كل اللقطات + التنقل + الإغلاق + «يلا نلعب» =====
    {
      const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' }); await c.addInitScript(sub);
      const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
      await p.goto('file://' + R + '/' + page); await p.waitForTimeout(500);
      const btn = p.locator('[data-mjhow="' + key + '"]');
      ok(await btn.count() === 1 && await btn.isVisible(), key + ': one visible «طريقة اللعب» button');
      const info = await btn.evaluate(el => ({ color: el.style.getPropertyValue('--a'), text: el.innerText.replace(/\s+/g, ' ').trim(), icons: el.querySelectorAll('.mj-hw-ic i').length }));
      colors.add(info.color); labels.add(info.text);
      ok(info.icons >= 3 && /\?|؟/.test(info.text), key + ': button has its own icons + question label «' + info.text.slice(0, 40) + '»');
      await btn.click(); await p.waitForTimeout(250);
      const st = () => p.evaluate(() => { const q = s => document.querySelector(s), back = q('.mjh'), body = q('.mjh-body'), art = q('.mjh-art'), txt = q('.mjh-txt'), card = q('.mjh-card');
        card.classList.add('mjh-measure'); // القياس والحركة واقفة (مثل fit)
        const res = { open: !!back && !back.hidden, role: back && back.getAttribute('role'), title: (q('#mjh-t') || {}).textContent, n: (q('.mjh-n') || {}).textContent, k: +card.style.getPropertyValue('--k') || 1,
          over: Math.max(body.scrollHeight - body.clientHeight, txt.scrollHeight - txt.clientHeight, art.scrollHeight - art.clientHeight, art.scrollWidth - art.clientWidth),
          cardOut: card.getBoundingClientRect().bottom > innerHeight + 1 || card.getBoundingClientRect().right > innerWidth + 1, focus: document.activeElement && document.activeElement.className, go: !!q('.mjh-next.go') };
        card.classList.remove('mjh-measure'); return res; });
      let s = await st();
      ok(s.open && s.role === 'dialog' && s.title.includes(name), key + ': overlay opens as dialog titled ' + s.title);
      ok(/mjh-next/.test(s.focus), key + ': remote focus starts on «التالي»');
      const total = +s.n.split('/')[1];
      ok(total >= 4, key + ': ' + total + ' slides');
      let worst = 0, minK = 1;
      for (let i = 0; i < total; i++) {
        s = await st(); worst = Math.max(worst, s.over); minK = Math.min(minK, s.k);
        ok(s.n.trim() === (i + 1) + ' / ' + total, key + ': slide counter ' + s.n);
        if (i < total - 1) await p.keyboard.press('ArrowLeft');
      }
      ok(worst <= 2 && !s.cardOut, key + ': every slide fits on TV (max overflow ' + worst + 'px)');
      ok(minK >= 0.85, key + ': text stays readable on TV (min --k ' + minK + ')');
      ok(s.go, key + ': last slide shows «يلا نلعب»');
      await p.keyboard.press('ArrowRight'); s = await st(); ok(s.n.trim() === (total - 1) + ' / ' + total, key + ': ArrowRight goes back');
      await p.keyboard.press('Escape'); await p.waitForTimeout(100);
      ok(await p.evaluate(k => { const b = document.querySelector('.mjh'); return b.hidden && document.activeElement === document.querySelector('[data-mjhow="' + k + '"]'); }, key), key + ': Escape closes and focus returns to the button');
      // «يلا نلعب» من آخر لقطة
      await btn.click(); await p.waitForTimeout(150);
      await p.evaluate(sel => { window.__startHit = 0; if (sel) document.addEventListener('click', e => { if (e.target.closest && e.target.closest(sel) && !e.target.closest('.mjh')) window.__startHit = 1; }, true); }, startSel);
      for (let i = 1; i < total; i++) await p.keyboard.press('ArrowLeft');
      await p.click('.mjh-next.go'); await p.waitForTimeout(400);
      const closed = await p.evaluate(() => document.querySelector('.mjh').hidden);
      ok(closed, key + ': «يلا نلعب» closes the overlay');
      if (startSel) ok(await p.evaluate(() => window.__startHit) === 1, key + ': «يلا نلعب» presses the game start button');
      await c.close();
    }
    // ===== 3) لابتوب صغير 960×540 + جوال 390×664: كل لقطة تكفي =====
    for (const [W, H, dark] of [[960, 540], [390, 664], [1280, 720, 1]]) {
      const c = await b.newContext({ viewport: { width: W, height: H }, reducedMotion: 'reduce', isMobile: W < 500, hasTouch: W < 500 }); await c.addInitScript(sub);
      if (dark) await c.addInitScript(() => { try { localStorage.setItem('majlis_dark', '1'); } catch (e) {} });
      const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
      await p.goto('file://' + R + '/' + page); await p.waitForTimeout(400);
      await p.locator('[data-mjhow="' + key + '"]').click(); await p.waitForTimeout(200);
      const total = await p.locator('.mjh-dots button').count(); let worst = 0, out = false;
      for (let i = 0; i < total; i++) {
        const m = await p.evaluate(() => { /* القياس والحركة واقفة (مثل fit) — الهزّة/النطّة تتعدى الحد بكم بكسل وهي مو فيضان */ document.querySelector('.mjh-card').classList.add('mjh-measure'); const q = s => document.querySelector(s), body = q('.mjh-body'), art = q('.mjh-art'), txt = q('.mjh-txt'), r = q('.mjh-card').getBoundingClientRect(), x = q('.mjh-x').getBoundingClientRect();
          const res = { o: Math.max(body.scrollHeight - body.clientHeight, txt.scrollHeight - txt.clientHeight, art.scrollHeight - art.clientHeight, art.scrollWidth - art.clientWidth), out: r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < -1 || r.top < -1 || x.top < 0 }; q('.mjh-card').classList.remove('mjh-measure'); return res; });
        worst = Math.max(worst, m.o); out = out || m.out;
        await p.click('.mjh-next'); await p.waitForTimeout(60);
      }
      ok(worst <= 2 && !out, key + ': all ' + total + ' slides fit at ' + W + '×' + H + (dark ? ' dark' : '') + ' (max overflow ' + worst + 'px)');
      await c.close();
    }
    ok(errs.length === 0, key + ': no page errors ' + errs.slice(0, 3).join(' | '));
  }
  ok(colors.size === GAMES.length, 'every game has its own button colour (' + colors.size + '/' + GAMES.length + ')');
  ok(labels.size === GAMES.length, 'every game has its own button question (' + labels.size + '/' + GAMES.length + ')');

  // ===== رابط قديم huruf.html#howto: الرئيسية + الشرح =====
  {
    const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' }); await c.addInitScript(sub);
    const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/huruf.html#howto'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => !document.querySelector('#view-home').hidden && !document.querySelector('.mjh').hidden && location.hash === ''), 'huruf.html#howto (old link) → home + how-to overlay');
    ok(errs.length === 0, 'huruf legacy link: no page errors ' + errs.join(' | '));
    await c.close();
  }
  await b.close();
  console.log(f ? 'FAILS ' + f : 'ALL OK');
  process.exitCode = f ? 1 : 0;
})();
