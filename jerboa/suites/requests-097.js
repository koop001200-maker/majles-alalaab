// طلب نسخة 0.97: خمّن وش هو — زر «✅ تخمين صح» سريع (ضغطة وحدة بدل «خمّن» ← «قلتها بصوت» ← «صح»)
// 1) الزر ظاهر بكل المقاسات بنفس صف «خمّن» و«❌ تخمين غلط» وبدون نزول
// 2) ضغطة وحدة = تخمين صحيح بالنقاط المعتادة (15 من أول محاولة، 10 بعد غلط) وتطلع شاشة النتيجة
// 3) مقفل وقت الإيقاف، و4) بالمواجهة يعدّ الشيء ويكمّل للي بعده بدون ما يخلص الدور
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
const sub = () => { try { sessionStorage.setItem('majlis_started', '1'); if (sessionStorage.getItem('__jinit')) return; sessionStorage.setItem('__jinit', '1'); localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1', JSON.stringify({ plan: 'month', at: Date.now(), until: Date.now() + 9e9 })); } catch (e) {} };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const open = async (w, h, init) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); await c.addInitScript(sub); if (init) await c.addInitScript(init);
    const p = await c.newPage(); p.on('pageerror', e => errs.push('khammen ' + w + 'x' + h + ': ' + e.message));
    await p.goto('file://' + R + '/khammen.html'); await p.waitForTimeout(500);
    await p.click('[data-ui=setup]'); await p.waitForTimeout(200); await p.click('.setup-foot [data-ui=start]'); await p.waitForTimeout(300);
    for (const a of ['peek', 'memdone', 'start']) { await p.click('[data-act=' + a + ']'); await p.waitForTimeout(150); }
    return [c, p];
  };
  // ===== 1) مكان الزر بكل المقاسات =====
  for (const [w, h] of [[1920, 1080], [1280, 720], [960, 540], [390, 664], [360, 640], [844, 390]]) {
    const [c, p] = await open(w, h);
    const r = await p.evaluate(() => {
      const box = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: b.bottom, l: b.left, r: b.right, txt: e.textContent.trim() }; };
      return { right: box('[data-act=quick-right]'), wrong: box('[data-act=quick-wrong]'), guess: box('[data-act=guess]'), H: innerHeight, W: innerWidth, scroll: document.scrollingElement.scrollHeight > innerHeight + 2, green: /\byes\b/.test((document.querySelector('[data-act=quick-right]') || {}).className || '') };
    });
    const tag = 'khammen ' + w + 'x' + h + ': ';
    ok(r.right && r.right.t >= 0 && r.right.b <= r.H + 1 && r.right.l >= -1 && r.right.r <= r.W + 1 && !r.scroll, tag + '«✅ تخمين صح» on screen without scrolling');
    ok(r.right && r.wrong && r.guess && Math.abs(r.right.t - r.wrong.t) <= 4 && Math.abs(r.right.t - r.guess.t) <= 14, tag + 'same row as «خمّن» and «❌ غلط» (' + [r.guess && r.guess.t, r.right && r.right.t, r.wrong && r.wrong.t].join('/') + ')');
    ok(r.green && /✅/.test(r.right.txt) && /صح/.test(r.right.txt), tag + 'green «✅ … صح» (' + (r.right && r.right.txt) + ')');
    await c.close();
  }
  // ===== 2) ضغطة وحدة = تخمين صح =====
  {
    const [c, p] = await open(1920, 1080);
    const score0 = await p.evaluate(() => JSON.parse(localStorage.getItem('kh_game_v1')).players[0].score);
    await p.click('[data-act=quick-right]'); await p.waitForTimeout(250);
    const g = await p.evaluate(() => JSON.parse(localStorage.getItem('kh_game_v1')));
    const txt = await p.textContent('.stage');
    ok(g.phase === 'result' && g.cur.result.reason === 'correct' && !!(await p.$('[data-act=next]')), 'one tap: turn ends as a correct guess (result screen)');
    ok(g.players[0].score - score0 >= 15 && /من أول محاولة 15/.test(txt), 'first attempt: the usual 15 points (+ speed bonus) — got +' + (g.players[0].score - score0));
    await c.close();
  }
  {
    const [c, p] = await open(1920, 1080);
    await p.click('[data-act=quick-wrong]'); await p.waitForTimeout(150); await p.click('[data-act=quick-right]'); await p.waitForTimeout(250);
    ok(/تخمين صحيح 10/.test(await p.textContent('.stage')), 'after one wrong: 10 points like a judged correct guess');
    await c.close();
  }
  // ===== 3) الإيقاف =====
  {
    const [c, p] = await open(1920, 1080);
    await p.click('[data-act=pause]'); await p.waitForTimeout(120);
    ok(await p.$eval('[data-act=quick-right]', x => x.disabled), 'disabled while paused');
    await p.evaluate(() => { const x = document.querySelector('[data-act=quick-right]'); x.disabled = false; x.click(); }); await p.waitForTimeout(150);
    ok(await p.evaluate(() => JSON.parse(localStorage.getItem('kh_game_v1')).phase === 'guess'), 'a forced tap while paused does nothing');
    await c.close();
  }
  // ===== 4) المواجهة: يعدّ ويكمّل =====
  {
    const [c, p] = await open(1920, 1080, () => { try { if (!localStorage.getItem('__d')) { localStorage.setItem('__d', '1'); localStorage.setItem('kh_settings_v1', JSON.stringify({ mode: 'duel', players: ['فهد', 'نورة'], teamOf: [0, 1] })); } } catch (e) {} });
    const it0 = await p.evaluate(() => JSON.parse(localStorage.getItem('kh_game_v1')).cur.itemId);
    await p.click('[data-act=quick-right]'); await p.waitForTimeout(300);
    const g = await p.evaluate(() => JSON.parse(localStorage.getItem('kh_game_v1')));
    ok(g.settings.mode === 'duel' && g.cur.duelCount === 1 && g.cur.itemId !== it0 && g.phase !== 'result', 'duel: counts 1 and moves to the next thing without ending the turn (' + g.phase + ')');
    await c.close();
  }
  // ===== 5) «طريقة اللعب» تذكر الزر =====
  {
    const c = await b.newContext({ viewport: { width: 1920, height: 1080 } }); await c.addInitScript(sub);
    const p = await c.newPage(); p.on('pageerror', e => errs.push('khammen howto: ' + e.message));
    await p.goto('file://' + R + '/khammen.html'); await p.waitForTimeout(400);
    const all = await p.evaluate(async () => { MAJLIS_HOWTO.open('kh'); let s = ''; const n = document.querySelectorAll('.mjh-dots button').length; for (let i = 0; i < n; i++) { MAJLIS_HOWTO.open('kh', i); await new Promise(r => setTimeout(r, 30)); s += document.querySelector('.mjh-body').innerText + '\n'; } return s; });
    ok(/✅ تخمين صح/.test(all) && /❌ تخمين غلط/.test(all), 'howto explains «✅ تخمين صح» and «❌ تخمين غلط»');
    await c.close();
  }
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(f ? f + ' FAILED' : 'all passed');
  process.exit(f ? 1 : 0);
})();
