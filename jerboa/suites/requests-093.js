// نسخة 0.93 (من التجربة الحيّة): سين جيم بالريموت
// كان OK على أي زر وقت السؤال (×2 دبل، ② جوابين، وقف…) يكشف الإجابة بدل ما يضغط الزر،
// وعلى اللوحة OK على زر مو خانة (✕ إنهاء…) يفتح آخر خانة. الحين الزر المركّز ينضغط هو، وOK بدون زر يكشف مثل قبل.
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const c = await b.newContext({ viewport: { width: 1920, height: 1080 } });
  await c.addInitScript(() => { try { sessionStorage.setItem('majlis_started', '1'); if (sessionStorage.getItem('__jinit')) return; sessionStorage.setItem('__jinit', '1'); localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1', JSON.stringify({ plan: 'month', at: Date.now(), until: Date.now() + 9e11, name: '' })); } catch (e) {} });
  const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + R + '/seenjeem.html?sj=old'); await p.waitForTimeout(600);
  await p.click('.home .stack > button:not([data-a="resume"])'); await p.waitForTimeout(400);
  await p.click('[data-a="start"]'); await p.waitForTimeout(1200);
  const st = () => p.evaluate(() => { const a = document.activeElement; return { focus: a === document.body ? 'BODY' : (a.getAttribute('data-a') || a.tagName) + ':' + (a.getAttribute('data-v') || ''), lives: [...document.querySelectorAll('[data-a="life"]')].map(x => x.getAttribute('data-v') + (x.disabled ? '-used' : '')).join(' '), reveal: !!document.querySelector('[data-a="reveal"]'), award: document.querySelectorAll('[data-a="award"]').length, quit: !!document.querySelector('[data-a="quityes"]'), q: !!document.querySelector('[data-a="life"]') }; });
  ok((await st()).focus.startsWith('pick'), 'board: remote focus starts on a cell');
  // ===== اللوحة: OK على «✕ إنهاء» يفتح تأكيد الإنهاء، مو خانة =====
  await p.focus('[data-a="quit"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  let s = await st(); ok(s.quit && !s.q, 'board: OK on «✕ إنهاء» opens the end dialog (not the last cell) ' + JSON.stringify(s));
  if (s.quit) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); if ((await st()).quit) { await p.click('[data-a="close"]').catch(() => {}); await p.waitForTimeout(300); } }
  // ===== السؤال: OK على الخانة يفتحه =====
  await p.focus('[data-a="pick"]:not([disabled])'); await p.keyboard.press('Enter'); await p.waitForTimeout(900);
  s = await st(); ok(s.q && s.reveal && s.award === 0, 'board: OK on a cell opens its question');
  // الأسهم توصل لـ «×2 دبل» وOK يفعّله بدون كشف
  let hops = 0; while (hops++ < 8 && (await st()).focus !== 'life:dbl') { await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(120); }
  ok((await st()).focus === 'life:dbl', 'question: arrows reach «×2 دبل النقاط»');
  await p.keyboard.press('Enter'); await p.waitForTimeout(500);
  s = await st(); ok(/dbl-used/.test(s.lives) && s.reveal && s.award === 0, 'question: OK on «×2 دبل» uses it WITHOUT revealing ' + JSON.stringify(s));
  // «② جاوب جوابين» كذلك
  hops = 0; while (hops++ < 8 && (await st()).focus !== 'life:two') { await p.keyboard.press(hops < 5 ? 'ArrowLeft' : 'ArrowRight'); await p.waitForTimeout(120); }
  if ((await st()).focus === 'life:two') { await p.keyboard.press('Enter'); await p.waitForTimeout(500); s = await st(); ok(/two-used/.test(s.lives) && s.reveal && s.award === 0, 'question: OK on «② جوابين» uses it WITHOUT revealing ' + JSON.stringify(s)); }
  else ok(false, 'question: arrows reach «② جاوب جوابين» ' + JSON.stringify(await st()));
  // OK والتركيز مو على زر = كشف الإجابة (الاختصار القديم باقي)
  await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.keyboard.press('Enter'); await p.waitForTimeout(600);
  s = await st(); ok(!s.reveal && s.award >= 3, 'question: OK with no button focused still reveals the answer');
  await p.keyboard.press('1'); await p.waitForTimeout(800);
  ok(await p.evaluate(() => !!document.querySelector('[data-a="pick"]')), 'key «1» awards team 1 and returns to the board');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await b.close();
  console.log(f ? 'FAILS ' + f : 'ALL OK'); process.exitCode = f ? 1 : 0;
})();
