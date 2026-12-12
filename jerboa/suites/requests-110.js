// طلب نسخة 1.10 (بعد تجربة حية للمجلس كامل): «لما ينحسم اللقب اسألهم: نتوّج الحين ولا نكمل؟ + ٢ و٣ و٤ + ٥»
// ① اللقب انحسم قبل آخر لعبة ← سؤال «🏆 نتوّج الحين / ▶ نكمل للمتعة» (والتراجع يرجّع كل اللي ما انلعب، ومع الإخفاء الكامل ما نسأل)
// ② نتيجة أي لعبة داخل البطولة تنحفظ فرق/لاعبين حسب البطولة (خمّن كانت تحفظ الفرق كأنهم لاعبين ← «شيخ اللاعبين: البنات»)
// ③ «رتّب وفوز» ما تلعب نفسها: لو اختارت رقم لحالها ومحد لمس شي، ما تكمل — توقف وتنتظرهم (والوقت يرجع كامل)
// ④ شريط «خلصت اللعبة» ما يغطي أزرار نتيجة اللعبة: شريط تحت، والصفحة تصغر فوقه
// الطريق الحقيقي: الرئيسية ← شاشة البداية ← «🏆 بطولة المجلس» (بدون majlis_started)
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const fresh = async (w, h, o) => {
    o = o || {};
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: o.reduce === false ? 'no-preference' : 'reduce' });
    await c.addInitScript(() => { try { localStorage.setItem('majlis_fam_snd', '0'); } catch (e) {} });
    if (o.dark) await c.addInitScript(() => { try { localStorage.setItem('majlis_dark', '1'); } catch (e) {} });
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(700);
    return [c, p];
  };
  const T = p => p.textContent('#fambox');
  const F = p => p.evaluate(() => JSON.parse(localStorage.getItem('majlis_fam')));
  const playBack = async p => { await p.click('[data-f=play]'); await p.waitForTimeout(900); await p.goBack(); await p.waitForTimeout(700); };
  const rank = async (p, order) => { for (const i of order) { await p.click('[data-fw="' + i + '"]'); await p.waitForTimeout(60); } };
  const nextAll = async p => { for (let i = 0; i < 4 && await p.locator('#fambox [data-f=next]').count(); i++) { await p.click('#fambox [data-f=next]'); await p.waitForTimeout(250); } };
  const game = async (p, order) => { await playBack(p); await rank(p, order); await p.click('[data-f=famok]'); await p.waitForTimeout(250); await nextAll(p); };
  const setup = async (p, o) => {
    o = o || {};
    await p.keyboard.press('Enter'); await p.waitForTimeout(500); // التركيز على «🏆 بطولة المجلس»
    if (o.players) await p.click('[data-f-kind=players]');
    await p.fill('[data-ft="0"]', o.n0 || 'الشباب'); await p.fill('[data-ft="1"]', o.n1 || 'البنات');
    if (await p.isChecked('[data-f-ev]')) await p.uncheck('[data-f-ev]');
    if (o.hide) await p.click('[data-f-hide="' + o.hide + '"]');
    if (o.games) {
      for (const h of await p.$$eval('#fambox [data-fg][aria-pressed="true"]', l => l.map(x => x.getAttribute('data-fg')))) await p.click('#fambox [data-fg="' + h + '"]');
      for (const h of o.games) await p.click('#fambox [data-fg="' + h + '"]');
    }
    await p.click('[data-f=start]'); await p.waitForTimeout(300);
  };
  // يفتح لعبة من البطولة؛ لو كروميوم عطى الإطار تخزين منفصل عن الأم (file:// — معروف ~٢٥٪، ما يصير على https) نعيد بسياق جديد
  const openGame = async (w, h, o, so, re, pre) => {
    for (let t = 0; ; t++) {
      const [c, p] = await fresh(w, h, o);
      await setup(p, so); if (pre) await pre(p);
      await p.click('[data-f=play]'); await p.waitForTimeout(1800);
      const g = p.frames().find(x => x !== p.mainFrame() && re.test(x.url()));
      const shared = g && await g.evaluate(() => !!localStorage.getItem('majlis_fam')).catch(() => false);
      if (shared || t >= 4) { if (t) console.log('   (file:// storage split — retried ' + t + 'x)'); return [c, p, g]; }
      await c.close();
    }
  };

  // ===== 1) انحسم اللقب بعد لعبتين من ٣ ← السؤال، ونتوّج الحين، والتراجع، ونكمل =====
  {
    const [c, p] = await fresh(1920, 1080);
    await setup(p);
    const s0 = await F(p); ok(s0.nReg === 3 && s0.teams.length === 2, 'tournament: 2 teams, 3 games');
    await game(p, [1, 0]);
    ok(await p.locator('#fambox [data-f=crownnow]').count() === 0 && await p.locator('#fambox [data-f=play]').count() === 1, 'after game 1 (2–0): not decided yet → normal stage');
    await game(p, [1, 0]);
    let t = await T(p);
    ok(t.includes('ضمن') && t.includes('نتوّج الحين ولا نكمل') && t.includes('باقي لعبة وحدة'), 'after game 2 (4–0, max left 2): the clinch question ' + t.replace(/\s+/g, ' ').slice(0, 160));
    ok(await p.locator('#fambox [data-f=play]').count() === 0, 'no «ابدأ» until they choose');
    ok(await p.locator('#fambox .f-foot [data-f=crownnow]').isVisible() && await p.locator('#fambox .f-foot [data-f=goon]').isVisible(), 'both choices sit in the always-visible footer');
    await p.click('#fambox [data-f=crownnow]'); await p.waitForTimeout(400);
    let s = await F(p);
    ok(s.idx === 3 && s.results[2] && s.results[2].skipped && s.results[2].early, 'crown now: the last game is marked «not played» (early)');
    ok(await p.locator('#famdlg.f-stage').count() === 1 && (await T(p)).includes('البنات'), '→ straight to the crowning stage with البنات');
    await p.click('#fambox [data-f=results]'); await p.waitForTimeout(300);
    ok((await T(p)).includes('توّجنا قبلها'), 'results: the unplayed game says «⏭ توّجنا قبلها»');
    await p.click('#fambox [data-f=undo]'); await p.waitForTimeout(300);
    s = await F(p);
    ok(s.idx === 2 && s.results.length === 2 && (await T(p)).includes('نتوّج الحين ولا نكمل'), 'undo from the crowning → back to the question (unplayed game restored)');
    await p.click('#fambox [data-f=goon]'); await p.waitForTimeout(300);
    t = await T(p);
    ok(await p.locator('#fambox [data-f=play]').count() === 1 && t.includes('يلعبون على الشرف') && !t.includes('الوصافة'), '«▶ نكمل للمتعة» → normal stage; 2 teams: «والباقي يلعبون على الشرف» (no «الوصافة»)');
    ok((await F(p)).goOn === 2, 'the choice is remembered');
    await p.reload(); await p.waitForLoadState('load'); await p.waitForTimeout(1200);
    if (!(await p.locator('#famdlg').isVisible())) await p.click('#fambtn');
    await p.locator('#fambox [data-f=play], #fambox [data-f=crownnow]').first().waitFor({ timeout: 4000 }).catch(() => {});
    if (!(await p.locator('#fambox [data-f=play]').count())) console.log('   (diag) dlg=' + await p.locator('#famdlg').isVisible() + ' url=' + p.url() + ' text=' + (await T(p)).replace(/\s+/g, ' ').slice(0, 200)); // بعد الرجوع للصفحة: من زر «🏆 بطولة المجلس» بالرئيسية
    ok(await p.locator('#fambox [data-f=play]').count() === 1 && await p.locator('#fambox [data-f=crownnow]').count() === 0, 'reopening the tournament does not ask again');
    await game(p, [0, 1]);
    ok(await p.locator('#famdlg.f-stage').count() === 1, 'the last game played → crowning as usual');
    await c.close();
  }

  // ===== 2) الإخفاء الكامل: ما نسأل (السؤال يكشف البطل) — ومع ٣ فرق السطر يقول «الوصافة» =====
  {
    const [c, p] = await fresh(1366, 768);
    await setup(p, { hide: 'all' });
    await game(p, [1, 0]); await game(p, [1, 0]);
    ok(await p.locator('#fambox [data-f=crownnow]').count() === 0 && await p.locator('#fambox [data-f=play]').count() === 1, 'hidden standings: no clinch question (would spoil the crowning)');
    await c.close();
  }

  // ===== 3) الشاشات الصغيرة: السؤال كله داخل الشاشة =====
  for (const [w, h] of [[390, 844], [844, 390]]) {
    const [c, p] = await fresh(w, h, { dark: w < 400 });
    await setup(p);
    await game(p, [1, 0]); await game(p, [1, 0]);
    const L = await p.evaluate(() => {
      const r = s => { const e = document.querySelector(s); if (!e) return null; const q = e.getBoundingClientRect(); return { t: q.top, b: q.bottom, l: q.left, r: q.right }; };
      return { a: r('#fambox [data-f=crownnow]'), g: r('#fambox [data-f=goon]'), q: r('#fambox .f-clinch'), W: innerWidth, H: innerHeight, hs: document.documentElement.scrollWidth > innerWidth + 1 };
    });
    const inside = x => x && x.t >= 0 && x.b <= L.H + 1 && x.l >= -1 && x.r <= L.W + 1;
    ok(inside(L.a) && inside(L.g) && inside(L.q) && !L.hs, w + 'x' + h + ': question + both buttons on screen ' + JSON.stringify(L));
    await c.close();
  }

  // ===== 4) نتيجة اللعبة داخل البطولة تنحفظ حسب نوع البطولة =====
  {
    let [c, p, g] = await openGame(1366, 768, null, { games: ['khammen.html', 'min-akoon.html', 'jawlat.html'] }, /khammen/);
    ok(!!g, 'khammen opened inside the tournament');
    await g.evaluate(() => MAJLIS_HONOR.record({ game: 'kh', uid: 'kh-t110', team: false, winner: 'البنات', standings: [{ name: 'البنات', score: 65 }, { name: 'الشباب', score: 45 }] }));
    let h = await p.evaluate(() => JSON.parse(localStorage.getItem('majlis_honor')).filter(x => x.uid === 'kh-t110')[0]);
    ok(h && h.team === true, 'teams tournament: khammen (sends team:false) is saved as a TEAM result');
    await g.evaluate(() => MAJLIS_HONOR.record({ game: 'kh', uid: 'kh-t110b', team: false, standings: [{ name: 'سعود', score: 5 }, { name: 'نورة', score: 3 }] }));
    h = await p.evaluate(() => JSON.parse(localStorage.getItem('majlis_honor')).filter(x => x.uid === 'kh-t110b')[0]);
    ok(h && h.team === false, 'names that are not the tournament teams keep the game\'s own flag');
    await c.close();
    const [c2, p2, g2] = await openGame(1366, 768, null, { players: true, n0: 'سعود', n1: 'نورة', games: ['min-akoon.html', 'khammen.html', 'jawlat.html'] }, /min-akoon/); g = g2;
    await g.evaluate(() => MAJLIS_HONOR.record({ game: 'mak', uid: 'mak-t110', team: true, standings: [{ name: 'سعود', score: 9 }, { name: 'نورة', score: 4 }] }));
    h = await p2.evaluate(() => JSON.parse(localStorage.getItem('majlis_honor')).filter(x => x.uid === 'mak-t110')[0]);
    ok(h && h.team === false, 'players tournament: من أنا؟ (sends team:true) is saved as a PLAYER result');
    await c2.close();
  }

  // ===== 5) «رتّب وفوز» ما تلعب نفسها + ⑤ شريط النهاية ما يغطي شي =====
  for (const [w, h] of [[1920, 1080], [1366, 768], [844, 390], [390, 844]]) {
    // (1.19) «رتّب وفوز» انشالت من قائمة الألعاب (صارت «رتّبها» داخل لمّة) — صفحتها باقية للبطولات المحفوظة، فنفحصها مباشرة
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    await c.addInitScript(() => { try { localStorage.setItem('majlis_fam_snd', '0'); } catch (e) {} });
    if (w === 1366) await c.addInitScript(() => { try { localStorage.setItem('rt_settings_v1', JSON.stringify({ timer: 30 })); } catch (e) {} }); // دور أقصر للاختبار
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/rattebha.html'); await p.waitForTimeout(700);
    const g = p.mainFrame();
    ok(!!g, w + 'x' + h + ': rattebha page still opens (for saved tournaments)');
    // نبدأ المباراة (الإعدادات ← ابدأ)
    for (let i = 0; i < 4 && !(await g.locator('.tile').count()); i++) {
      const st = g.locator('button:visible', { hasText: /ابدأ|يلا|العب/ }).first();
      if (await st.count()) await st.click(); await p.waitForTimeout(700);
    }
    ok(await g.locator('.tile').count() > 0, 'the number board is up');
    if (w === 1920) {
      // نسرّع الساعة: أول دور محد يختار ← الرقم ينفتح لحاله (تصرف تلقائي واحد مسموح)، ومحد يلمس ← خلص الوقت = توقف بدل ما يعتمد
      await p.waitForTimeout(26500);
      let ph = await g.evaluate(() => JSON.parse(localStorage.getItem('rt_game_v1')).phase);
      ok(ph === 'intro' || ph === 'play', 'nobody picked for 25 s → a number opens by itself (one auto step) — phase ' + ph);
      const lim = await g.evaluate(() => JSON.parse(localStorage.getItem('rt_game_v1')).cur.limit);
      await p.waitForTimeout((lim + 4) * 1000);
      const st = await g.evaluate(() => { const s = JSON.parse(localStorage.getItem('rt_game_v1')); return { ph: s.phase, paused: s.cur && s.cur.paused, idle: s.cur && s.cur.idle, left: s.cur && s.cur.timeLeft, lim: s.cur && s.cur.limit, res: s.cur && s.cur.results.length }; });
      ok(st.ph === 'play' && st.paused && st.idle && st.left === st.lim && st.res === 0, 'nobody touched the auto-opened question → no auto-submit: paused, timer back to full ' + JSON.stringify(st));
      ok(await g.locator('.idle-note').isVisible() && (await g.textContent('.idle-note')).includes('محد لعب'), 'the screen says the game stopped because nobody played');
      await p.waitForTimeout(3000);
      ok((await g.evaluate(() => JSON.parse(localStorage.getItem('rt_game_v1')).cur.timeLeft)) === st.lim, 'while stopped the clock does not run');
      await g.click('[data-ui=pause]'); await p.waitForTimeout(1300);
      const s2 = await g.evaluate(() => { const s = JSON.parse(localStorage.getItem('rt_game_v1')); return { paused: s.cur.paused, idle: s.cur.idle, left: s.cur.timeLeft }; });
      ok(!s2.paused && !s2.idle && s2.left < st.lim && !(await g.locator('.idle-note').count()), '«▶ كمّلوا» → the question runs again ' + JSON.stringify(s2));
      // دور يدوي: يعتمدون ← بعدها اللوحة؛ محد يختار ← رقم لحاله (مسموح لأن فيه ضغطة قبل)، … ثم المرة الثانية بدون لمس: الاختيار يوقف
      await g.click('#submit-btn'); await p.waitForTimeout(400);
      for (let i = 0; i < 20 && (await g.evaluate(() => JSON.parse(localStorage.getItem('rt_game_v1')).phase)) !== 'pick'; i++) await p.waitForTimeout(1000);
      ok((await g.evaluate(() => JSON.parse(localStorage.getItem('rt_game_v1')).phase)) === 'pick', 'after the reveal and scores the board comes back for the next team');
      await p.waitForTimeout(26500); // تصرف تلقائي ١: الرقم ينفتح لحاله (آخر ضغطة كانت «اعتماد»… والعد التلقائي للنتايج ما يحسب)
      ph = await g.evaluate(() => JSON.parse(localStorage.getItem('rt_game_v1')).phase);
      ok(ph === 'intro' || ph === 'play', 'second team: one auto-pick still allowed (someone pressed «اعتماد» before) — ' + ph);
    }
    if (w === 1366) {
      // فريق يختار رقم بيده ثم يسكت لين يخلص الوقت ← يعتمد تلقائي (مسموح، فيه ضغطة قبله)، والفريق الجاي محد يختار ← ما ينفتح رقم لحاله
      await g.click('.tile:not([disabled])'); await p.waitForTimeout(500);
      const lim = await g.evaluate(() => JSON.parse(localStorage.getItem('rt_game_v1')).cur.limit);
      for (let i = 0; i < lim + 40 && (await g.evaluate(() => JSON.parse(localStorage.getItem('rt_game_v1')).phase)) !== 'pick'; i++) await p.waitForTimeout(1000);
      const r1 = await g.evaluate(() => { const s = JSON.parse(localStorage.getItem('rt_game_v1')); return { ph: s.phase, log: s.log.length }; });
      ok(r1.ph === 'pick' && r1.log === 1, 'picked by hand, then silence: the time-out submits once and the board comes back ' + JSON.stringify(r1));
      await p.waitForTimeout(27000);
      const r2 = await g.evaluate(() => ({ ph: JSON.parse(localStorage.getItem('rt_game_v1')).phase, t: (document.querySelector('.pickcd') || {}).textContent || '' }));
      ok(r2.ph === 'pick' && r2.t.includes('واقفة'), 'second thing in a row with nobody there: no number opens by itself, it waits ' + JSON.stringify(r2));
      await g.click('.spot'); await p.waitForTimeout(1600);
      const r3 = await g.evaluate(() => (document.querySelector('.pickcd') || {}).textContent || '');
      ok(r3.includes('يُفتح رقم عشوائي بعد'), 'any touch → the countdown starts again ' + r3);
    }
    await c.close();
  }

  // ===== 5ب) شريط النهاية ما يغطي شي — «من أنا؟» داخل البطولة =====
  for (const [w, h] of [[1920, 1080], [1366, 768], [844, 390], [390, 844]]) {
    const [c, p, g] = await openGame(w, h, null, { games: ['min-akoon.html', 'khammen.html', 'jawlat.html'] }, /min-akoon/);
    for (let i = 0; i < 3 && !(await g.locator('[data-act=end-confirm]').count()); i++) { const st = g.locator('[data-act=homestart]:visible, [data-act=start]:visible').first(); if (await st.count()) await st.click(); await p.waitForTimeout(800); }
    // ⑤ ننهي المباراة من «✕ إنهاء» ← النتيجة النهائية ← شريط «خلصت اللعبة»
    await g.click('[data-act=end-confirm]'); await p.waitForTimeout(300);
    await g.click('[data-act=end]');
    await g.locator('.winner').waitFor({ timeout: 4000 }).catch(() => {});
    await g.locator('.mj-famback').waitFor({ timeout: 8000 }).catch(() => {});
    if (!(await g.locator('.mj-famback').count())) console.log('   (diag) final=' + await g.locator('.final').count() + ' modal=' + await g.locator('.modal').count() + ' phase=' + await g.evaluate(() => (JSON.parse(localStorage.getItem('mak_game_v1') || '{}')).status) + ' fam=' + await g.evaluate(() => !!(window.MAJLIS_FAM_TEAMS && MAJLIS_FAM_TEAMS())));
    await p.waitForTimeout(500);
    const L = await g.evaluate(() => {
      const bar = document.querySelector('.mj-famback'); if (!bar) return null;
      const top = bar.getBoundingClientRect().top;
      const vis = [...document.body.querySelectorAll('button, a, .winner h1, .winner h2, .winner-name')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden' && r.bottom > 0; });
      const under = vis.filter(e => e.getBoundingClientRect().bottom > top + 1).map(e => e.textContent.trim().slice(0, 20));
      const out = vis.filter(e => { const r = e.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1 || r.top < -1; }).map(e => e.textContent.trim().slice(0, 20));
      return { final: !!document.querySelector('.winner'), n: vis.length, under, out, k: getComputedStyle(document.documentElement).getPropertyValue('--mj-k'), inHtml: bar.parentElement === document.documentElement, barIn: bar.getBoundingClientRect().bottom <= innerHeight + 1 };
    });
    ok(L && L.final && L.n > 2 && !L.under.length && !L.out.length && L.inHtml && L.barIn, w + 'x' + h + ': end bar covers nothing (page scaled ' + (L && L.k) + ') ' + JSON.stringify(L));
    if (w === 1366) {
      await g.click('.mj-famback button:not([data-mj-famback])'); await p.waitForTimeout(500);
      const P = await g.evaluate(() => { const e = document.querySelector('.mj-fampill'); if (!e) return null; const t = e.getBoundingClientRect().top; const under = [...document.body.querySelectorAll('button, a')].filter(x => { const r = x.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.bottom > t + 1; }).map(x => x.textContent.trim().slice(0, 20)); return { under, k: getComputedStyle(document.documentElement).getPropertyValue('--mj-k') }; });
      ok(P && !P.under.length, '«خلّونا هنا» → the small «🏆 رجوع للبطولة» covers nothing either ' + JSON.stringify(P));
      await g.click('.mj-fampill'); await p.waitForTimeout(700);
    } else { await g.click('.mj-famback [data-mj-famback]'); await p.waitForTimeout(700); }
    ok(await p.locator('#fambox [data-f=famok]').count() === 1, 'back in the tournament to confirm the game');
    await c.close();
  }

  // ===== 6) «من أنا؟»: ما فيه ✓ ✗ وقت اللعب — «اكشف الحل» ثم «مين جابها؟» =====
  for (const [w, h] of [[1920, 1080], [390, 844]]) {
    const [c, p, g] = await openGame(w, h, { dark: w < 400 }, { games: ['min-akoon.html', 'khammen.html', 'jawlat.html'] }, /min-akoon/);
    for (let i = 0; i < 3 && !(await g.locator('[data-act=reveal]').count()); i++) { const st = g.locator('[data-act=homestart]:visible, [data-act=start]:visible').first(); if (await st.count()) await st.click(); await p.waitForTimeout(800); }
    if (!(await g.locator('.clue.revealed').count())) { await g.click('[data-act=reveal]'); await p.waitForTimeout(500); }
    ok(await g.locator('.mark, [data-correct], [data-wrong]').count() === 0, w + 'x' + h + ': no ✓/✗ on the team cards while playing');
    await p.waitForTimeout(1600);
    ok(await g.locator('[data-act=answer]').isEnabled(), '«اكشف الحل» is available once a clue is out');
    await g.click('[data-act=answer]'); await p.waitForTimeout(600);
    const J = await g.evaluate(() => ({ ans: !!document.querySelector('.reveal-box .answer'), judge: (document.querySelector('.award.judge') || {}).textContent || '', btns: [...document.querySelectorAll('[data-award]')].map(b => b.textContent.trim()), next: !!document.querySelector('[data-act=next]'), focus: document.activeElement && document.activeElement.getAttribute('data-award') }));
    ok(J.ans && J.judge.includes('مين جابها') && J.btns.length === 3 && J.btns[2].includes('محد جابها') && !J.next, 'answer shown first, then «مين جابها؟» (one button per team + «محد جابها»), no «الجولة التالية» yet ' + JSON.stringify(J));
    ok(J.focus === '0', 'remote: focus lands on the first team button');
    const lay = await g.evaluate(() => { const r = [...document.querySelectorAll('[data-award]')].map(b => b.getBoundingClientRect()); return { in: r.every(q => q.top >= 0 && q.bottom <= innerHeight + 1 && q.left >= -1 && q.right <= innerWidth + 1), hs: document.documentElement.scrollWidth > innerWidth + 1 }; });
    ok(lay.in && !lay.hs, 'the decision buttons fit on screen ' + JSON.stringify(lay));
    const pts = +(/\+(\d+)/.exec(J.btns[1]) || [])[1];
    await g.click('[data-award="1"]'); await p.waitForTimeout(500);
    const A = await g.evaluate(() => ({ award: (document.querySelector('.award') || {}).textContent || '', next: !!document.querySelector('[data-act=next]'), btns: document.querySelectorAll('[data-award]').length }));
    ok(A.award.includes('البنات') && A.award.includes('+ ' + pts) && A.next && !A.btns, 'pick البنات → «البنات + ' + pts + '» and «الجولة التالية» ' + JSON.stringify(A));
    const sc = await g.evaluate(() => [...document.querySelectorAll('.team-card .score')].map(e => +e.textContent));
    ok(sc[1] === pts && sc[0] === 0, 'score went to البنات only ' + sc);
    await g.click('[data-act=next]'); await p.waitForTimeout(700);
    if (!(await g.locator('.clue.revealed').count())) { await g.click('[data-act=reveal]'); await p.waitForTimeout(400); }
    await p.waitForTimeout(1600);
    await p.keyboard.press('Enter'); await p.waitForTimeout(500); // Enter = «اكشف الحل» (اختصار المقدّم)
    ok(await g.locator('[data-award]').count() === 3, 'Enter reveals the answer and asks who got it');
    await g.click('[data-award="-1"]'); await p.waitForTimeout(500);
    const N = await g.evaluate(() => ({ award: (document.querySelector('.award') || {}).textContent || '', sc: [...document.querySelectorAll('.team-card .score')].map(e => +e.textContent) }));
    ok(N.award.includes('محد جابها') && N.sc[0] === 0 && N.sc[1] === pts, '«❌ محد جابها» → no points for anyone ' + JSON.stringify(N));
    await c.close();
  }

  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await b.close();
  console.log(f ? 'FAILS ' + f : 'all passed'); process.exit(f ? 1 : 0);
})();
