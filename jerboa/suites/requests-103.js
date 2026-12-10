// طلب نسخة 1.03: «ضبط الانتقال من اللعبه الى نتائج اللعبه الى نتائج البطولة بعد الجولة… حماس وتصفيق في اعلان الفائز والثاني والثالث انميشن وتفاعل
//                 و ايضا خيار اخفاء النتيجه و اخفاء النتيجه اخر جولة»
// ① بعد «اعتماد»: شاشة نتيجة اللعبة (منصة تنكشف ٣ ← ٢ ← ١ مع طبل وتصفيق وقصاصات) ← «📊 ترتيب البطولة» (الصفوف تتحرك والنقاط تعدّ) ← اللعبة الجاية
// ② إخفاء الترتيب: «🙈 مخفي لين التتويج» (لا ترتيب ولا نقاط ولا سباق لين الحفل) و«🤫 آخر جولة مخفية» (آخر لعبة تنكشف بالتتويج)
// ③ 🔊/🔇 للصوت، «👏 صفّقوا» بضغطة، وشريط «خلصت اللعبة» داخل اللعبة
// الطريق الحقيقي: الرئيسية ← شاشة البداية ← «🏆 بطولة المجلس» (بدون majlis_started)
const R = process.env.JROOT || '/home/user/-.';
const S = process.env.S || '/tmp';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const fresh = async (w, h, o) => {
    o = o || {};
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: o.reduce ? 'reduce' : 'no-preference' });
    if (o.dark) await c.addInitScript(() => { try { localStorage.setItem('majlis_dark', '1'); } catch (e) {} });
    // نعدّ الأصوات المركّبة (WebAudio) بدون ما نسمعها
    await c.addInitScript(() => { window.__snd = 0; const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ['createOscillator', 'createBufferSource'].forEach(k => { const o = A.prototype[k]; A.prototype[k] = function () { window.__snd++; return o.apply(this, arguments); }; }); });
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(700);
    return [c, p];
  };
  const T = p => p.textContent('#fambox');
  const F = p => p.evaluate(() => JSON.parse(localStorage.getItem('majlis_fam')));
  const snd = p => p.evaluate(() => window.__snd);
  const playBack = async p => { await p.click('[data-f=play]'); await p.waitForTimeout(800); await p.goBack(); await p.waitForTimeout(700); };
  const rank = async (p, order) => { for (const i of order) { await p.click('[data-fw="' + i + '"]'); await p.waitForTimeout(60); } };
  const next = async p => { await p.click('#fambox [data-f=next]'); await p.waitForTimeout(250); };
  const setup = async (p, hide, games) => {
    // التركيز على «🏆 بطولة المجلس» وبطاقته تنبض — نفتحها بـ Enter مثل الريموت
    ok(await p.evaluate(() => document.activeElement && document.activeElement.id === 'spfam'), 'splash: focus starts on «🏆 بطولة المجلس»');
    await p.keyboard.press('Enter'); await p.waitForTimeout(500);
    ok(await p.locator('#famdlg').isVisible(), 'Enter on the tournament door opens the setup');
    await p.click('[data-f-kind=players]'); await p.fill('[data-ft="0"]', 'سعود'); await p.fill('[data-ft="1"]', 'فهد'); await p.click('[data-f=addteam]'); await p.fill('[data-ft="2"]', 'نورة');
    await p.uncheck('[data-f-ev]');
    if (games) { await p.click('#fambox [data-fn="' + games + '"]'); await p.waitForTimeout(100); }
    if (hide) { await p.click('[data-f-hide="' + hide + '"]'); await p.waitForTimeout(120); }
  };
  // التخطيط: ما فيه تمرير عرضي، الأزرار ما تتداخل، أزرار تحت داخل الشاشة، والمنصة داخل لوحتها
  const layout = p => p.evaluate(() => {
    const W = innerWidth, H = innerHeight;
    const clip = el => { let r = el.getBoundingClientRect(), o = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
      for (let a = el.parentElement; a; a = a.parentElement) { const cs = getComputedStyle(a); if (cs.overflowY !== 'visible' || cs.overflowX !== 'visible') { const q = a.getBoundingClientRect(); o = { left: Math.max(o.left, q.left), top: Math.max(o.top, q.top), right: Math.min(o.right, q.right), bottom: Math.min(o.bottom, q.bottom) }; } }
      return o; };
    const vis = el => { const r = clip(el); return r.right - r.left > 0 && r.bottom - r.top > 0 && getComputedStyle(el).visibility !== 'hidden'; };
    const els = [...document.querySelectorAll('#fambox button')].filter(vis), clash = [];
    for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
      const a = clip(els[i]), c = clip(els[j]);
      const x = Math.min(a.right, c.right) - Math.max(a.left, c.left), y = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top);
      if (x > 3 && y > 3) clash.push((els[i].textContent || '').trim().slice(0, 14) + ' × ' + (els[j].textContent || '').trim().slice(0, 14));
    }
    const foot = [...document.querySelectorAll('#fambox .f-foot button')].filter(vis).map(el => el.getBoundingClientRect());
    const main = document.querySelector('#fambox .f-main'), pod = document.querySelector('#fambox .f-main .f-podium');
    let podOut = false;
    if (main && pod) { const m = main.getBoundingClientRect(); podOut = [...pod.children].some(d => { const r = d.getBoundingClientRect(); return r.left < m.left - 1 || r.right > m.right + 1; }); }
    return { hscroll: document.documentElement.scrollWidth > W + 1, clash, footIn: foot.length > 0 && foot.every(r => r.top >= 0 && r.bottom <= H + 1 && r.left >= -1 && r.right <= W + 1), podOut };
  });
  const checkLayout = async (p, tag) => { const L = await layout(p); ok(!L.hscroll && !L.clash.length && L.footIn && !L.podOut, tag + ' layout ok ' + JSON.stringify(L)); };

  // ===== 1) الوضع العادي (ظاهر) بالتلفزيون: نتيجة اللعبة ← ترتيب البطولة ← اللعبة الجاية ← … ← حفل التتويج =====
  {
    const [c, p] = await fresh(1920, 1080);
    await setup(p, '');
    ok(await p.getAttribute('[data-f-hide=""]', 'aria-pressed') === 'true', 'default: standings are shown («👀 ظاهر»)');
    await p.click('[data-f=start]'); await p.waitForTimeout(300);
    ok((await F(p)).hide === '', 'tournament stores hide=""');
    await playBack(p); await rank(p, [2, 0]);
    const s0 = await snd(p);
    await p.click('[data-f=famok]'); await p.waitForTimeout(250);
    // شاشة نتيجة اللعبة
    ok(await p.locator('#fambox .f-main .f-podium.f-rv > div').count() === 3, 'game result: 3-step podium reveal');
    const cols = await p.$$eval('#fambox .f-main .f-podium > div', d => d.map(x => x.className + ':' + x.querySelector('span').textContent));
    ok(cols.join() === 'p2:سعود,p1:نورة,p3:فهد', 'podium order: 2nd · 1st (middle) · 3rd ' + cols);
    const at = await p.$$eval('#fambox .f-main .f-podium > div', d => d.map(x => parseInt(x.style.getPropertyValue('--at'))));
    ok(at[2] < at[0] && at[0] < at[1], 'reveal order is 3rd → 2nd → 1st ' + at);
    ok((await T(p)).includes('نتيجة اللعبة 1 من 3') && (await T(p)).includes('نورة فاز'), 'headline: game 1 of 3, «نورة فاز!»');
    ok(await p.locator('#fambox .f-side .f-board').count() === 0, 'game result does not show the standings yet (no spoiler)');
    ok((await p.textContent('#fambox [data-f=next]')).includes('ترتيب البطولة'), 'next button: «📊 ترتيب البطولة ▶»');
    ok(await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-f') === 'next'), 'remote: focus on the next button');
    ok(await p.locator('#fambox .f-podium em').count() === 3, 'each podium step gets its 👏');
    await p.waitForTimeout(900); ok(await snd(p) > s0, 'drum/claps play during the reveal (' + (await snd(p) - s0) + ' sounds)');
    const cOp = await p.$eval('#fambox .f-champ', e => +getComputedStyle(e).opacity); ok(cOp < 0.5, 'winner line is hidden before its turn (opacity ' + cOp + ')');
    await p.waitForTimeout(2600);
    ok(await p.locator('.f-confetti').count() >= 1, 'confetti when the winner is revealed');
    ok(+(await p.$eval('#fambox .f-champ', e => getComputedStyle(e).opacity)) > 0.9, 'winner line is visible after the reveal');
    await p.screenshot({ path: S + '/r103_round_1920.png' });
    await checkLayout(p, 'round 1920');
    // 👏 صفّقوا
    const s1 = await snd(p), k1 = await p.locator('.f-confetti').count();
    await p.click('#fambox [data-f=clap]'); await p.waitForTimeout(150);
    ok(await snd(p) > s1 && await p.locator('.f-confetti').count() > k1, '«👏 صفّقوا للفايز» plays applause + confetti');
    // ترتيب البطولة
    await next(p);
    ok(await p.locator('#fambox .f-main .f-board').count() === 1 && (await T(p)).includes('ترتيب البطولة'), 'next → tournament standings in the main panel');
    ok((await T(p)).includes('نورة'), 'standings headline names the leader');
    ok((await p.textContent('#fambox [data-f=next]')).includes('اللعبة الجاية'), 'next button: «▶ اللعبة الجاية: …»');
    await p.screenshot({ path: S + '/r103_table_1920.png' });
    await checkLayout(p, 'table 1920');
    await next(p);
    ok(await p.locator('#fambox [data-f=play]').count() === 1 && await p.locator('#fambox .f-side .f-board').count() === 1, 'next → stage of game 2 with the standings on the side');
    // الحركة: اللعبة الثانية تقلب الصدارة → الصفوف تبدأ بمكانها القديم والنقاط تعدّ
    await playBack(p); await rank(p, [0, 1]); await p.click('[data-f=famok]'); await p.waitForTimeout(250); await next(p);
    const tr0 = await p.$$eval('#fambox .f-main .f-board > div', d => d.map(x => x.style.transform || ''));
    ok(tr0.some(t => t.includes('translateY')), 'standings rows start from their old places (FLIP) ' + tr0);
    ok((await T(p)).includes('خطف الصدارة'), 'lead change is announced «🔄 … خطف الصدارة!»');
    await p.waitForTimeout(2600);
    const pts = await p.$$eval('#fambox .f-main .f-board .f-n', d => d.map(x => x.textContent)), want = (await F(p)).teams.map(t => t.pts).sort((a, b) => b - a).map(String);
    ok(JSON.stringify(pts) === JSON.stringify(want), 'points count up to the real totals ' + pts + ' vs ' + want);
    ok((await p.$$eval('#fambox .f-main .f-board > div', d => d.map(x => x.style.transform || ''))).every(t => !t.includes('translateY(') || /translateY\(0/.test(t)), 'rows settle in their new places');
    // 🔇 الصوت
    await p.click('#fambox [data-f=snd]'); await p.waitForTimeout(100);
    ok(await p.evaluate(() => localStorage.getItem('majlis_fam_snd')) === '0' && await p.getAttribute('#fambox [data-f=snd]', 'aria-pressed') === 'false' && (await p.textContent('#fambox [data-f=snd]')).includes('🔇'), '🔇 mutes and is remembered');
    await next(p);
    await playBack(p); await rank(p, [1, 2]);
    const s2 = await snd(p); await p.click('[data-f=famok]'); await p.waitForTimeout(1500);
    ok(await snd(p) === s2, 'muted: no sounds on the next reveal');
    ok((await p.textContent('#fambox [data-f=next]')).includes('لحظة التتويج'), 'after the last game: «🏆 لحظة التتويج ▶»');
    await p.click('#fambox [data-f=snd]'); await p.waitForTimeout(100);
    ok(await p.evaluate(() => localStorage.getItem('majlis_fam_snd')) === '1', '🔊 turns sound back on');
    // حفل التتويج
    await next(p);
    ok((await T(p)).includes('بطل بطولة المجلس') && await p.locator('#fambox .f-podium.f-rv').count() === 1, 'ceremony: podium reveal');
    ok(+(await p.$eval('#fambox .f-champ', e => getComputedStyle(e).opacity)) < 0.5, 'ceremony: champion name waits for the drum roll');
    await p.waitForTimeout(8600); // 1.05: البطل ينكشف عند 7.2 ث (بعد الثالث والثاني وانطفاء الأضواء)
    ok(+(await p.$eval('#fambox .f-champ', e => getComputedStyle(e).opacity)) > 0.9, 'ceremony: champion revealed');
    ok((await T(p)).includes('صفّقوا للبطل'), 'ceremony: «👏 صفّقوا للبطل»');
    await p.screenshot({ path: S + '/r103_final_1920.png' });
    await checkLayout(p, 'final 1920');
    ok(await p.evaluate(() => JSON.parse(localStorage.getItem('majlis_honor') || '[]').length) === 1, 'champion saved once');
    // تراجع من شاشة النتيجة يرجع للترتيب
    await c.close();
  }

  // ===== 2) «🙈 مخفي لين التتويج» (١٣٦٦، حركة مخففة) =====
  {
    const [c, p] = await fresh(1366, 768, { reduce: true });
    await setup(p, 'all');
    ok(await p.getAttribute('[data-f-hide="all"]', 'aria-pressed') === 'true', 'hide-all selected');
    ok(await p.locator('[data-f-pick]').isDisabled(), '«last place picks» is disabled with hidden standings');
    await p.screenshot({ path: S + '/r103_setup_all.png' });
    await p.click('[data-f=start]'); await p.waitForTimeout(300);
    ok((await F(p)).hide === 'all' && !(await F(p)).pick, 'stored hide=all, pick off');
    ok(await p.locator('#fambox .f-side .f-board').count() === 0 && await p.locator('#fambox .f-secret').count() >= 1, 'stage: standings replaced by «🙈 الترتيب مخفي»');
    ok(!(await T(p)).includes('يقدرون يفوزون'), 'stage: no race line');
    await playBack(p);
    await rank(p, [2, 0]);
    ok(!/\+\d/.test(await p.$$eval('[data-fw]', d => d.map(x => x.textContent).join('|'))), 'ranking screen shows no points');
    ok(await p.locator('#fambox .f-side .f-board').count() === 0, 'ranking screen: standings hidden');
    await p.click('[data-f=famok]'); await p.waitForTimeout(250);
    ok(await p.locator('#fambox .f-main .f-podium').count() === 1 && !/\+\d/.test(await p.textContent('#fambox .f-main .f-podium')), 'game result: podium without points');
    ok(await p.locator('#fambox .f-main .f-secret').count() === 1, 'game result: «ترتيب البطولة مخفي لين التتويج»');
    ok(await p.locator('.f-confetti').count() === 0, 'reduced motion: no confetti');
    ok(+(await p.$eval('#fambox .f-champ', e => getComputedStyle(e).opacity)) > 0.9, 'reduced motion: winner shown at once');
    ok((await p.textContent('#fambox [data-f=next]')).includes('اللعبة الجاية'), 'next goes straight to the next game');
    await p.screenshot({ path: S + '/r103_round_all.png' });
    await checkLayout(p, 'round hide-all 1366');
    await next(p);
    ok(await p.locator('#fambox [data-f=play]').count() === 1 && await p.locator('#fambox .f-main .f-board').count() === 0, 'no standings table in between');
    const bar = await p.textContent('#fambar'); ok(bar.includes('مخفي') && !/\d+ ن/.test(bar), 'main-page bar hides points: ' + bar);
    await playBack(p); await rank(p, [0, 1]); await p.click('[data-f=famok]'); await p.waitForTimeout(250); await next(p);
    await playBack(p); await rank(p, [1, 2]); await p.click('[data-f=famok]'); await p.waitForTimeout(300);
    ok(await p.locator('#fambox [data-f=next]').count() === 0 && (await T(p)).includes('بطل بطولة المجلس'), 'last game → straight to the ceremony (no spoiler screen)');
    ok(+(await p.$eval('#fambox .f-podium', e => e.textContent.replace(/\D/g, '').length)) > 0 && await p.locator('#fambox .f-secret').count() === 0, 'ceremony reveals the points on the podium');
    await p.click('#fambox [data-f=results]'); await p.waitForTimeout(250);
    ok(await p.locator('#fambox .f-main .f-board').count() === 1 && await p.locator('#fambox .f-secret').count() === 0, '«📜 استعراض النتائج» shows the full standings');
    await c.close();
  }

  // ===== 3) «🤫 آخر جولة مخفية» بالجوال (٣٩٠×٨٤٤) بالليلي =====
  {
    const [c, p] = await fresh(390, 844, { dark: true });
    await setup(p, 'last', 2);
    await p.click('[data-f=start]'); await p.waitForTimeout(300);
    ok((await F(p)).hide === 'last' && (await F(p)).nReg === 2, 'stored hide=last, 2 games');
    await playBack(p); await rank(p, [2, 0]);
    ok(/\+\d/.test(await p.$$eval('[data-fw]', d => d.map(x => x.textContent).join('|'))), 'game 1 ranking still shows points');
    await p.click('[data-f=famok]'); await p.waitForTimeout(3600);
    await p.screenshot({ path: S + '/r103_round_390_dark.png' });
    await checkLayout(p, 'round 390 dark');
    await next(p);
    ok(await p.locator('#fambox .f-main .f-board').count() === 1, 'game 1 → standings shown (only the last round is hidden)');
    await next(p);
    await playBack(p); await rank(p, [0, 1]);
    ok(!/\+\d/.test(await p.$$eval('[data-fw]', d => d.map(x => x.textContent).join('|'))), 'last game ranking: no points');
    ok((await T(p)).includes('تنكشف بالتتويج'), 'last game: «🤫 نتيجة آخر لعبة تنكشف بالتتويج»');
    await p.screenshot({ path: S + '/r103_last_390_dark.png' });
    await p.click('[data-f=famok]'); await p.waitForTimeout(300);
    ok(await p.locator('#fambox [data-f=next]').count() === 0 && (await T(p)).includes('بطل بطولة المجلس'), 'last game → straight to the ceremony');
    await p.waitForTimeout(7000);
    await p.screenshot({ path: S + '/r103_final_390_dark.png' });
    await checkLayout(p, 'final 390 dark');
    const bg = await p.$eval('#fambox .f-main', e => getComputedStyle(e).backgroundColor); ok(!/255, 255, 255|250, 2[34]\d/.test(bg), 'dark: main panel is not light ' + bg);
    await c.close();
  }

  // ===== 4) تراجع من شاشة نتيجة اللعبة =====
  {
    const [c, p] = await fresh(960, 540);
    await setup(p, '');
    await p.click('[data-f=start]'); await p.waitForTimeout(300);
    await playBack(p); await rank(p, [1, 0]); await p.click('[data-f=famok]'); await p.waitForTimeout(250);
    await checkLayout(p, 'round 960x540');
    await p.click('#fambox [data-f=undo]'); await p.waitForTimeout(200);
    const s = await F(p);
    ok(s.idx === 0 && s.waiting && s.teams.every(t => !t.pts) && await p.locator('[data-f=famok]').count() === 1, 'undo on the game result goes back to the ranking');
    await rank(p, [2, 1]); await p.click('[data-f=famok]'); await p.waitForTimeout(250);
    ok((await T(p)).includes('نورة فاز'), 're-confirm shows the new winner');
    await c.close();
  }

  // ===== 5) شريط «خلصت اللعبة» داخل اللعبة ← «📊 النتيجة الحين» =====
  {
    const [c, p] = await fresh(1920, 1080, { reduce: true });
    await p.evaluate(() => { localStorage.setItem('majlis_fam', JSON.stringify({ kind: 'teams', teams: [{ name: 'أ', pts: 0 }, { name: 'ب', pts: 0 }, { name: 'ج', pts: 0 }], games: ['bara.html', 'khammen.html'], nReg: 2, idx: 0, started: 31, results: [] })); });
    await p.reload(); await p.waitForTimeout(700);
    ok((await p.textContent('#spfamsub')).includes('اللعبة 1 من 2'), 'splash door says the tournament is running');
    await p.keyboard.press('Enter'); await p.waitForTimeout(400); // الطريق الحقيقي: شاشة البداية ← «🏆 بطولة المجلس» ← «ابدأ»
    await p.click('[data-f=play]'); await p.waitForTimeout(2300);
    const g = p.frames().find(x => x !== p.mainFrame());
    await g.evaluate(() => localStorage.setItem('br_game_v1', JSON.stringify({ players: [{ name: 'أ', score: 1 }, { name: 'ب', score: 5 }, { name: 'ج', score: 3 }], phase: 'over', round: 3, total: 3, history: [] })));
    await p.waitForTimeout(1700);
    ok(await g.locator('.mj-famback').count() === 1, 'game end shows «خلصت اللعبة!» banner');
    const bt = await g.textContent('.mj-famback'); ok(bt.includes('خلصت اللعبة') && bt.includes('النتيجة الحين'), 'banner text: ' + bt.replace(/\s+/g, ' ').slice(0, 90));
    await g.click('[data-mj-famback]'); await p.waitForTimeout(600);
    ok(await p.locator('#famdlg').isVisible() && (await T(p)).includes('رتّبناها لكم'), '«📊 النتيجة الحين» → ranking prefilled from the game');
    await p.click('[data-f=famok]'); await p.waitForTimeout(250);
    ok((await T(p)).includes('ب فاز'), 'then the game result podium: «ب فاز!»');
    await c.close();
  }

  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await b.close();
  console.log(f ? 'FAILS ' + f : 'all passed'); process.exit(f ? 1 : 0);
})();
