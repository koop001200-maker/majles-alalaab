// فخاخ الريموت (نسخة 0.86): أماكن كان اللي معه ريموت بس (أسهم + OK) يعلق فيها
// 1) خمّن: خانة «التخمين» تاخذ التركيز — ▼ تطلع منها لـ«تحقق» ثم «قلتها بصوت»، والأسهم تبقى داخل النافذة (كانت ◀▶ تروح لـ«⏸ وقف» وراها)
// 2) الكلمات المشفّرة: نافذة «سجل التلميحات» — الأسهم ما تطلع لكلمات اللوحة وراها (▼ ثم OK كان يختار كلمة مخفية)
//    وخانة التلميح (وضع الكتابة): ▼ توصل الأرقام بنفس السطر
// 3) رتّبها: شاشة الترتيب — ▼ بعد آخر بطاقة توصل «اعتماد الترتيب»، ▲ فوق أول بطاقة توصل الشريط العلوي، والتركيز يمشي مع البطاقة
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
const at = p => p.evaluate(() => { const a = document.activeElement; return { tag: a.tagName, id: a.id, pos: a.dataset ? a.dataset.pos : null, t: (a.getAttribute('aria-label') || a.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30), modal: !!a.closest('dialog[open],[aria-modal="true"],[role="dialog"]') }; });
const keys = async (p, ks, wait = 120) => { const out = []; for (const k of ks) { await p.keyboard.press(k); await p.waitForTimeout(wait); out.push(await at(p)); } return out; };
const clickUntil = async (p, done, sel, re, n = 12) => { for (let i = 0; i < n; i++) { if (await p.evaluate(done)) return true; await p.evaluate(([s, r]) => { const b = document.querySelector(s) || [...document.querySelectorAll('button:not([disabled]):not(.cn-card)')].find(e => new RegExp(r).test(e.textContent)); b && b.click(); }, [sel, re]); await p.waitForTimeout(650); } return p.evaluate(done); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(() => { try { sessionStorage.setItem('majlis_started', '1'); localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1', JSON.stringify({ plan: 'year', at: Date.now(), until: Date.now() + 9e11, name: '' })); } catch (e) {} });
  const errs = [];
  const page = async f => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(f + ': ' + e.message)); await p.goto('file://' + R + '/' + f); await p.waitForTimeout(900); return p; };

  // 1) خمّن
  {
    const p = await page('khammen.html');
    const got = await clickUntil(p, () => !!document.querySelector('[data-act="guess"]'), '[data-act=memdone],[data-act=peek],[data-act=start]:not([disabled]),[data-act=next],[data-ui=quick],[data-ui=start]:not([disabled])', 'ابد|يلا|سريع|العب|جاهز|التالي|ابدأ');
    ok(got, 'khammen: reached a turn with «تخمين»');
    await p.focus('[data-act="guess"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
    const a0 = await at(p); ok(a0.tag === 'INPUT', 'khammen: OK on «تخمين» puts focus in the guess field (' + a0.tag + ')');
    await p.keyboard.type('جمل');
    const s = await keys(p, ['ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
    ok(/تحقق/.test(s[0].t), 'khammen: ▼ leaves the guess field to «تحقق» (' + s[0].t + ')');
    ok(s.some(x => /قلتها بصوت/.test(x.t)), 'khammen: «قلتها بصوت» reachable by arrows');
    ok(s.every(x => x.modal), 'khammen: arrows never leave the guess window (' + s.filter(x => !x.modal).map(x => x.t).join(',') + ')');
    await p.close();
  }
  // 2) الكلمات المشفّرة
  {
    const p = await page('codenames.html?cn=solo');
    const got = await clickUntil(p, () => !!document.querySelector('.cn-clueform'), '[data-a=start]:not([disabled]),[data-a=play]:not([disabled]),[data-a=go]:not([disabled]),[data-a=new]:not([disabled])', 'ابد|يلا|العب|جاهز|نبدأ');
    ok(got, 'codenames: reached the clue form');
    if (await p.$('#cn-in')) {
      await p.focus('#cn-in'); await p.keyboard.type('بحر');
      const [d] = await keys(p, ['ArrowDown']);
      ok(d.tag === 'BUTTON' && /^\d$/.test(d.t), 'codenames: ▼ from the clue field reaches the numbers on the same row (' + d.t + ')');
    }
    await p.evaluate(() => document.querySelector('[data-a=log]').click()); await p.waitForTimeout(500);
    const s = await keys(p, ['ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown']);
    ok(s.every(x => x.modal), 'codenames: arrows stay inside «سجل التلميحات» (' + s.filter(x => !x.modal).map(x => x.t).join(',') + ')');
    const before = await p.evaluate(() => document.querySelectorAll('.revealed').length);
    await p.keyboard.press('Enter'); await p.waitForTimeout(400);
    ok(await p.evaluate(b => document.querySelectorAll('.revealed').length === b, before), 'codenames: OK in the log window does not reveal a hidden word');
    await p.close();
  }
  // 3) رتّبها
  {
    const p = await page('rattebha.html');
    // الإعداد ← «ابدأ المباراة» ← رقم من اللوحة ← «جاهزين 🚀» ← شاشة الترتيب
    const got = await clickUntil(p, () => !!document.getElementById('submit-btn'), '[data-ui=start],[data-tile]:not([disabled]),[data-ui=start-play]', 'ابد|يلا|العب|جاهز', 16);
    ok(got, 'rattebha: reached the arrange screen');
    await p.evaluate(() => document.activeElement && document.activeElement.blur());
    const n = await p.evaluate(() => document.querySelectorAll('#cards .card').length);
    const down = await keys(p, Array(n + 1).fill('ArrowDown'), 90);
    ok(down.slice(0, n - 1).every((x, i) => x.pos === String(i + 1)), 'rattebha: ▼ walks the cards and focus follows the cursor (' + down.map(x => x.pos || x.t).join(' ') + ')');
    ok(/اعتماد/.test(down[n].t), 'rattebha: ▼ after the last card reaches «اعتماد الترتيب» (' + down[n].t + ')');
    const [up] = await keys(p, ['ArrowUp']); ok(up.pos === String(n - 1), 'rattebha: ▲ from «اعتماد» returns to the last card');
    const order0 = await p.evaluate(() => [...document.querySelectorAll('#cards .card .tx')].map(e => e.textContent).join('|'));
    await keys(p, ['Enter', 'ArrowUp', 'Enter']);
    ok(await p.evaluate(o => [...document.querySelectorAll('#cards .card .tx')].map(e => e.textContent).join('|') !== o, order0), 'rattebha: OK + ▲ + OK moves a card with the remote');
    const top = await keys(p, Array(n + 1).fill('ArrowUp'), 90);
    ok(top.some(x => x.tag === 'BUTTON' && !x.pos), 'rattebha: ▲ above the first card reaches the top bar (' + top[top.length - 1].t + ')');
    const [back] = await keys(p, ['ArrowDown']); ok(back.pos != null, 'rattebha: ▼ from the top bar returns to the cards');
    await p.waitForTimeout(2200); const still = await at(p); ok(still.pos === back.pos, 'rattebha: focus survives the timer redraw');
    // ماسك بطاقة ونزل فيها للآخر: ▼ زيادة تفلتها وتوصل «اعتماد» (كان السهم ما يسوي شي)
    await keys(p, ['Enter']); const g = await keys(p, Array(n + 1).fill('ArrowDown'), 80);
    ok(/اعتماد/.test(g[g.length - 1].t) && !(await p.$('.card.grab')), 'rattebha: a grabbed card at the bottom drops and ▼ reaches «اعتماد» (' + g.map(x => x.pos || x.t).join(' ') + ')');
    await p.keyboard.press('Enter'); await p.waitForTimeout(800);
    ok(!(await p.$('#submit-btn')), 'rattebha: OK on «اعتماد» submits the order');
    await p.close();
  }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(f ? 'FAILS ' + f : 'ALL OK'); process.exit(f ? 1 : 0);
})();
