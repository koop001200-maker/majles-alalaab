// طلب نسخة 1.14: «إضافة لعبة «وش سنة الصورة؟» إلى لعبة جولات» — تلفزيون بس، بالدور، بالريموت/الكيبورد
// السيناريوهات من الطلب: لاعبين · ٦ لاعبين · فرق · الكل فريق واحد · انتهاء الوقت (صورة/مباراة) · الكل جاوب · تعديل بعد التأكيد ·
// صورة ما فتحت · نهاية المباراة · تعادل وحسم · إعادة بصور مختلفة · تحديث الصفحة وسط المباراة · النقاط · بدون تكرار · السنة ما تنكشف بدري
// الطريق الحقيقي: الرئيسية ← البداية ← «🎮 لعب حر» ← بطاقة «جولات» ← إضافة أسماء على التلفزيون
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
const URL = 'file://' + R + '/jawlat.html';
const CURVE = [[0, 1000], [1, 963], [2, 927], [3, 891], [5, 818], [10, 640], [15, 400], [20, 200], [25, 80], [30, 40], [45, 15], [70, 0]];
const pts = d => { d = Math.abs(d); for (let i = 1; i < CURVE.length; i++) { const a = CURVE[i - 1], b = CURVE[i]; if (d <= b[0]) return Math.round(a[1] + (b[1] - a[1]) * (d - a[0]) / (b[0] - a[0])); } return 0; };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const errs = [];
  const st = p => p.evaluate(() => JSON.parse(JSON.stringify(JW_HOST.state())));
  const act = (p, a, v) => p.evaluate(([a, v]) => JW_HOST.act(a, v), [a, v]);
  const yr = p => p.evaluate(() => { const s = JW_HOST.state(), c = JW_HOST.core, r = c.yrItem(); return { phase: s.phase, g: c.cur(), ri: s.ri, id: r && r.id, y: r && r.y, t: r && r.t, fact: r && r.fact, turn: c.yrTurnKey(), turns: s.yr && s.yr.turns, lo: s.yr && s.yr.lo, hi: s.yr && s.yr.hi, n: s.yr && s.yr.n, order: s.yr && s.yr.order, ans: s.ans, res: s.res, timer: !!s.timer }; });
  const toPhase = async (p, ph, max) => { for (let i = 0; i < (max || 8); i++) { const s = await yr(p); if (s.phase === ph) return true; await act(p, 'skip'); await p.waitForTimeout(150); } return (await yr(p)).phase === ph; };
  const fresh = async (o) => {
    o = o || {};
    const c = await b.newContext({ reducedMotion: 'reduce', viewport: { width: o.w || 1366, height: o.h || 768 } }); c.setDefaultTimeout(6000);
    await c.addInitScript(() => { try { localStorage.setItem('majlis_fam_snd', '0'); } catch (e) {} });
    const p = await c.newPage(); p.on('pageerror', e => errs.push((o.tag || 'tv') + ': ' + e.message));
    await p.goto(URL + '?local=1'); await p.waitForTimeout(500);
    await p.evaluate(o2 => { const s = JW_HOST.state(); Object.assign(s.settings, { games: o2.games || ['year'], off: {}, sound: false, solo: !!o2.solo, teamsN: o2.teamsN || 2, yrN: o2.yrN || 5, yrTimer: o2.yrTimer || 'img', yrSec: 60, yrMin: 5, yrGroup: !!o2.grp, rounds: 1 }); JW_HOST.core.ensureTeams(); JW_HOST.core.save(); JW_HOST.render(); }, o);
    for (const n of (o.names || [])) { await p.fill('#jw-tvname', n); await p.press('#jw-tvname', 'Enter'); await p.waitForTimeout(80); }
    return { c, p };
  };
  // يأكد سنة للدور الحالي بالكيبورد (الرقم ثم Enter)
  const near = (y, d) => (y.y + d >= y.lo && y.y + d <= y.hi ? y.y + d : y.y - d); // فرق d داخل المدى
  const answer = async (p, v) => { await p.fill('#jw-ynum', String(v)); await p.press('#jw-ynum', 'Enter'); await p.waitForTimeout(150); };
  const noLeak = async (p, tag) => {
    const s = await yr(p), raw = await p.evaluate(() => JSON.stringify(JW_HOST.state().item || {}));
    const txt = await p.evaluate(() => document.body.innerText);
    ok(!/"y"/.test(raw) && s.t && !txt.includes(s.t) && !(s.fact && txt.includes(s.fact.slice(0, 20))), tag + ': the year/title/fact are not on screen nor in the round state');
    const yrInText = await p.evaluate(y => [...document.querySelectorAll('main *')].filter(e => !e.closest('.jw-ylim') && e.children.length === 0 && e.textContent.trim() === String(y)).length, s.y);
    ok(yrInText === 0, tag + ': the true year (' + s.y + ') shows nowhere (outside the range labels)');
  };

  // ===== 0) الطريق الحقيقي + لاعبين + كيبورد + النقاط + تعديل بعد التأكيد =====
  {
    const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' });
    const p = await c.newPage(); p.on('pageerror', e => errs.push('index: ' + e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(700);
    await p.click('#go'); await p.waitForTimeout(500);
    await p.locator('a.game[href="jawlat.html"]').click(); await p.waitForTimeout(1300);
    const fr = p.frame({ name: 'majlis-play' });
    ok(!!fr, 'home → «جولات» opens in the play frame');
    const games = await fr.evaluate(() => JW_HOST.core.plan());
    ok(games.indexOf('year') >= 0, 'the year game is in the same games list (' + games.join(',') + ')');
    ok(await fr.locator('#jw-tvname').count() === 1, 'lobby: a box to add players who play on the TV (no phone)');
    await fr.evaluate(() => { const s = JW_HOST.state(); s.settings.sound = false; s.settings.off = {}; JW_HOST.core.ORDER.forEach(k => { if (k !== 'year') s.settings.off[k] = true; }); s.settings.yrN = 5; s.settings.yrTimer = 'img'; JW_HOST.core.save(); JW_HOST.render(); });
    ok(await fr.locator('[data-a=start]').isDisabled() === false, 'start is allowed with the year game even with no phones');
    for (const n of ['فهد', 'نورة']) { await fr.fill('#jw-tvname', n); await fr.press('#jw-tvname', 'Enter'); await fr.waitForTimeout(100); }
    let s = await st(fr);
    ok(s.players.length === 2 && s.players.every(x => x.tv && x.online) && s.players[0].team !== s.players[1].team, 'two TV names land in two teams, marked TV & present');
    await fr.click('[data-a=start]'); await fr.waitForTimeout(300);
    s = await st(fr);
    ok(s.phase === 'intro' && s.plan.join() === 'year' && !s.grp, 'start → intro of «وش سنة الصورة؟» (teams mode, not group)');
    ok(/على التلفزيون/.test(await fr.evaluate(() => document.body.innerText)), 'intro says it is played on the TV');
    await act(fr, 'skip'); await fr.waitForTimeout(200);
    ok(/استعدوا للصورة القادمة/.test(await fr.evaluate(() => document.body.innerText)), 'ready screen: «استعدوا للصورة القادمة»');
    await noLeak(fr, 'ready');
    await act(fr, 'skip'); await fr.waitForTimeout(400);
    let y = await yr(fr);
    ok(y.phase === 'play' && await fr.locator('.jw-yph img').count() === 1, 'play: the big photo is on screen');
    const imgOk = await fr.evaluate(() => { const i = document.querySelector('.jw-yph img'); return i.complete && i.naturalWidth > 0; });
    ok(imgOk, 'the bundled photo loads from img/yr');
    const t = await fr.evaluate(() => document.body.innerText);
    ok(/في أي سنة التُقطت هذه الصورة؟/.test(t) && /الدور على|على التلفزيون:/.test(t) && /تأكيد الإجابة/.test(t), 'question + whose turn + «تأكيد الإجابة»');
    await noLeak(fr, 'play');
    ok(y.lo === 1850 && y.hi === Math.max(2021, new Date().getFullYear()), 'year range is padded past the library (oldest photo 1862, newest 2021) so an edge photo is not given away (' + y.lo + '–' + y.hi + ')');
    const v0 = await fr.evaluate(() => +document.querySelector('#jw-yrng').value);
    ok(v0 === Math.round((y.lo + y.hi) / 2), 'neutral default = middle of the range (' + v0 + ')');
    ok(await fr.evaluate(() => document.activeElement && document.activeElement.id === 'jw-yrng'), 'the slider has focus (remote-ready)');
    // الريموت: ➡️ ×3 و PgDn
    for (let i = 0; i < 3; i++) await p.keyboard.press('ArrowRight');
    await p.keyboard.press('PageDown');
    const v1 = await fr.evaluate(() => +document.querySelector('#jw-ynum').value);
    ok(v1 === v0 + 3 - 10, 'arrows ±1 and PgDn −10 move the year (' + v1 + ')');
    await p.keyboard.press('ArrowDown');
    ok(await fr.evaluate(() => document.activeElement.id === 'jw-yok'), '⬇️ moves to the confirm button');
    const first = y.turn;
    await p.keyboard.press('Enter'); await fr.waitForTimeout(200);
    y = await yr(fr);
    ok(y.ans['y' + first] && y.ans['y' + first].v === v1 && y.turn !== first && y.phase === 'play', 'confirm records the first turn and moves to the next');
    const t2 = await fr.evaluate(() => document.body.innerText);
    ok(!t2.includes(String(v1)) || String(v1) === String(Math.round((y.lo + y.hi) / 2)), 'the previous guess is hidden during the next turn');
    ok(await fr.evaluate(() => +document.querySelector('#jw-ynum').value) === Math.round((y.lo + y.hi) / 2), 'next turn starts again from the neutral year');
    // إدخال غلط
    await answer(fr, 1500);
    y = await yr(fr);
    ok(!y.ans['y' + y.turn] && /بين/.test(await fr.textContent('#jw-yerr')), 'a year outside the range is refused with a message');
    // تعديل بعد التأكيد: ما يتغيّر
    const okAgain = await fr.evaluate(f0 => JW_HOST.core.yrOk(1990, f0), first); // (1.45) الكيان صريح — مو بالدور
    y = await yr(fr);
    ok(okAgain === false && y.ans['y' + first].v === v1, 'a confirmed answer cannot be changed afterwards');
    const realY = y.y, g2 = realY + 5 <= y.hi ? realY + 5 : realY - 5;
    await answer(fr, g2);
    y = await yr(fr);
    ok(y.phase === 'reveal', 'everyone answered → reveal straight away');
    const d1 = Math.abs(v1 - realY), d2 = 5;
    ok(y.res.t[first].pts === pts(d1) && y.res.t[y.turns.find(k => k !== first)].pts === 818, 'points follow the table (diff ' + d1 + ' → ' + pts(d1) + ', diff 5 → 818)');
    const rv = await fr.evaluate(() => document.body.innerText);
    ok(rv.includes(String(realY)) && /📍/.test(rv) && /💡|🔎/.test(rv) && /فرق|بالضبط|أقدم بـ|أحدث بـ/.test(rv), 'reveal: the year, each guess with its difference, info card');
    ok(await fr.locator('.jw-nc .nc.win').count() >= 1, 'reveal highlights the closest');
    const sc = await st(fr);
    ok(sc.teams[+first].score === pts(d1), 'the standings got the round points');
    await c.close();
  }

  // ===== 1) جدول النقاط بالضبط (مثال الطلب) =====
  {
    const { c, p } = await fresh({ names: ['أ', 'ب'] });
    const r = await p.evaluate(() => [0, 1, 2, 3, 5, 10, 15, 20, 25, 30, 45, 4, 12].map(d => JW_HOST.core.yrPts(d)));
    ok(r.join() === '1000,963,927,891,818,640,400,200,80,40,15,' + pts(4) + ',' + pts(12), 'curve matches the spec + linear in between (' + r.join(',') + ')');
    ok(await p.evaluate(() => JW_HOST.core.yrPts(1998 - 1997) === 963 && JW_HOST.core.yrPts(2003 - 1998) === 818 && JW_HOST.core.yrPts(1998 - 1988) === 640), 'spec example 1998: 1997=963 · 2003=818 · 1988=640');
    await c.close();
  }

  // ===== 2) ٦ لاعبين (كل واحد لحاله) + الدور يدور + مباراة كاملة + بدون تكرار =====
  {
    const { c, p } = await fresh({ solo: true, names: ['فهد', 'نورة', 'سارة', 'سعود', 'ريم', 'خالد'], yrN: 5 });
    let s = await st(p);
    ok(s.players.length === 6 && s.teams.length === 6, '6 players each in own slot');
    await p.click('[data-a=start]'); await toPhase(p, 'play');
    const seenIds = [], starts = [];
    for (let r = 0; r < 5; r++) {
      await toPhase(p, 'play');
      let y = await yr(p); seenIds.push(y.id); starts.push(y.turns[0]);
      ok(y.turns.length === 6, 'round ' + (r + 1) + ': 6 turns');
      for (let k = 0; k < 6; k++) { y = await yr(p); await answer(p, near(y, k)); }
      y = await yr(p);
      ok(y.phase === 'reveal' && Object.keys(y.res.t).length === 6, 'round ' + (r + 1) + ': all 6 answered → reveal');
      await act(p, 'skip'); await p.waitForTimeout(150); // → board
      if (r < 4) await act(p, 'skip');
      await p.waitForTimeout(150);
    }
    ok(new Set(seenIds).size === 5, 'no repeated photo in the match');
    ok(new Set(starts).size > 1, 'the first turn rotates between rounds (' + starts.join(',') + ')');
    await act(p, 'skip'); await p.waitForTimeout(300);
    s = await st(p);
    ok(s.phase === 'final' && s.result && s.result.length === 6, 'match end → final with 6 standings');
    const sumTxt = await p.evaluate(() => document.body.innerText); if (await p.locator('[data-a=findet]').count()) await p.click('[data-a=findet]'); await p.waitForTimeout(300);
    ok(await p.locator('.jw-ybt').count() === 1 && /عين الزمن/.test(sumTxt + await p.evaluate(() => document.body.innerText)), 'final: per-photo stats + «عين الزمن» award');
    // إعادة بصور مختلفة
    const first = seenIds.slice();
    await p.click('[data-a=again]'); await p.waitForTimeout(200);
    const o2 = (await yr(p)).order;
    ok(o2.every(id => first.indexOf(id) < 0), 'replay picks different photos (' + o2.join(',') + ')');
    await c.close();
  }

  // ===== 3) فرق: ٣ فرق بـ٥ أسماء — ممثّل لكل فريق =====
  {
    const { c, p } = await fresh({ teamsN: 3, names: ['فهد', 'نورة', 'سارة', 'سعود', 'ريم'] });
    await p.click('[data-a=start]'); await toPhase(p, 'play');
    const y = await yr(p);
    ok(y.turns.length === 3, 'teams: one confirmed guess per team (3 turns, not 5)');
    ok(/الصقور|النخيل|فريق|🦅|🌴/.test(await p.textContent('.jw-yturn')) || (await p.textContent('.jw-yturn')).length > 5, 'turn shows the team');
    await c.close();
  }

  // ===== 4) الكل فريق واحد (بدون أسماء) =====
  {
    const { c, p } = await fresh({ names: [] });
    await p.click('[data-a=start]'); await p.waitForTimeout(200);
    let s = await st(p);
    ok(s.grp && s.plan.join() === 'year', 'nobody added → group mode «الكل فريق واحد»');
    for (let r = 0; r < 5; r++) { await toPhase(p, 'play'); const y = await yr(p); ok(y.turns.join() === 'g', 'group: one shared guess (round ' + (r + 1) + ')'); await answer(p, near(y, -r)); await act(p, 'skip'); await p.waitForTimeout(100); if (r < 4) { await act(p, 'skip'); await p.waitForTimeout(100); } }
    await act(p, 'skip'); await p.waitForTimeout(200);
    s = await st(p);
    const exp = [0, 1, 2, 3, 4].map(pts).reduce((a, b2) => a + b2, 0);
    ok(s.phase === 'final' && s.grp.score === exp, 'group total adds up (' + s.grp.score + ' = ' + exp + ')');
    ok(/نتيجة المجلس/.test(await p.evaluate(() => document.body.innerText)) && await p.locator('.jw-bt tbody tr').count() === 5, 'group final: score out of max + per-photo table');
    await c.close();
  }

  // ===== 5) انتهاء وقت الصورة + الأدوار اللي ما أكدت = صفر =====
  {
    const { c, p } = await fresh({ names: ['فهد', 'نورة'] });
    await p.click('[data-a=start]'); await toPhase(p, 'play');
    let y = await yr(p);
    ok(y.timer, 'per-photo timer runs');
    await answer(p, y.y);
    await p.evaluate(() => { JW_HOST.state().timer.endsAt = Date.now() - 1; }); await p.waitForTimeout(500);
    y = await yr(p);
    const miss = y.turns[1];
    ok(y.phase === 'reveal' && y.res.t[miss].pts === 0 && y.res.t[miss].miss && y.res.t[y.turns[0]].pts === 1000, 'time up → reveal; the one who did not confirm gets 0, exact gets 1000');
    await c.close();
  }

  // ===== 6) وقت المباراة كلها: يخلص ← المباراة تنتهي =====
  {
    const { c, p } = await fresh({ names: ['فهد', 'نورة'], yrTimer: 'match', yrN: 10 });
    await p.click('[data-a=start]'); await toPhase(p, 'play');
    let y = await yr(p);
    const tot = await p.evaluate(() => JW_HOST.state().timer.total);
    ok(tot === 5 * 60000, 'match timer = 5 minutes');
    await answer(p, y.y); await answer(p, near(y, 1));
    await act(p, 'skip'); await p.waitForTimeout(100); await act(p, 'skip'); await p.waitForTimeout(150); await toPhase(p, 'play');
    const left = await p.evaluate(() => JW_HOST.state().timer.total);
    ok(left <= tot && left > tot - 20000, 'next photo continues the same match clock (' + Math.round(left / 1000) + 's)');
    await answer(p, (await yr(p)).y);
    await p.evaluate(() => { JW_HOST.state().timer.endsAt = Date.now() - 1; }); await p.waitForTimeout(500);
    y = await yr(p);
    ok(y.phase === 'reveal' && Object.keys(y.ans).length === 1, 'match time up → only confirmed answers count');
    await act(p, 'skip'); await p.waitForTimeout(150); await act(p, 'skip'); await p.waitForTimeout(250);
    ok((await st(p)).phase === 'final', 'after the match clock ends → final (not photo 3 of 10)');
    await c.close();
  }

  // ===== 7) بدون وقت =====
  {
    const { c, p } = await fresh({ names: ['فهد', 'نورة'], yrTimer: 'none' });
    await p.click('[data-a=start]'); await toPhase(p, 'play');
    const y = await yr(p);
    ok(!y.timer && await p.locator('#ring').count() === 0, 'no-timer mode: no clock, waits for answers');
    await c.close();
  }

  // ===== 8) صورة ما فتحت: تتبدّل والجولة ما تنحسب =====
  {
    const { c, p } = await fresh({ names: ['فهد', 'نورة'] });
    await p.click('[data-a=start]'); await p.waitForTimeout(150);
    const bad = await p.evaluate(() => { const s = JW_HOST.state(), id = s.yr.order[0]; JW_YEARS.forEach(r => { if (r.id === id) r.img = 'img/yr/__missing__.jpg'; }); return id; });
    await act(p, 'skip'); await p.waitForTimeout(800);
    const y = await yr(p), s = await st(p);
    ok(y.id !== bad && s.yr.bad.indexOf(bad) >= 0 && s.yr.order.length === 5 && s.ri === 0, 'broken photo → replaced by a spare, same round number, not counted');
    ok(/ما فتحت/.test(await p.textContent('#toast')), 'a toast tells the host');
    await toPhase(p, 'play');
    ok(await p.evaluate(() => { const i = document.querySelector('.jw-yph img'); return i && i.complete && i.naturalWidth > 0; }), 'the replacement photo shows');
    await c.close();
  }

  // ===== 9) تعادل ← صورة حسم ← الأقرب يفوز =====
  {
    const { c, p } = await fresh({ names: ['فهد', 'نورة'], yrN: 5 });
    await p.click('[data-a=start]');
    for (let r = 0; r < 5; r++) { await toPhase(p, 'play'); const y = await yr(p); await answer(p, near(y, 2)); await answer(p, near(y, -2)); await act(p, 'skip'); await p.waitForTimeout(100); if (r < 4) { await act(p, 'skip'); await p.waitForTimeout(100); } }
    await act(p, 'skip'); await p.waitForTimeout(300);
    let s = await st(p);
    ok(s.phase === 'final' && s.teams[0].score === s.teams[1].score, 'equal guesses → tied');
    const tieTxt = await p.evaluate(() => document.body.innerText);
    ok(/تعادل/.test(tieTxt) && /صورة حسم/.test(tieTxt), 'tie panel offers «صورة حسم»');
    await p.click('[data-a=tie-round]'); await p.waitForTimeout(200);
    await toPhase(p, 'play');
    let y = await yr(p);
    ok(y.g === 'year' && y.turns.length === 2 && s.yr.order.indexOf(y.id) < 0, 'tie-break: an extra unseen photo, both leaders answer');
    const a0 = y.turns[0];
    await answer(p, y.y); await answer(p, near(y, 7));
    await act(p, 'skip'); await p.waitForTimeout(150); await act(p, 'skip'); await p.waitForTimeout(300);
    s = await st(p);
    ok(s.phase === 'final' && s.result[0].name === (await p.evaluate(i => JW_HOST.core.tInfo(+i).name, a0)) && !/⚔️ تعادل/.test(await p.evaluate(() => document.querySelector('.stitle').textContent)), 'the closest in the tie-break wins');
    await c.close();
  }

  // ===== 10) تحديث الصفحة وسط المباراة =====
  {
    const { c, p } = await fresh({ names: ['فهد', 'نورة'] });
    await p.click('[data-a=start]'); await toPhase(p, 'play');
    let y = await yr(p); await answer(p, near(y, -3));
    const before = await yr(p);
    await p.reload(); await p.waitForTimeout(700);
    const after = await yr(p);
    ok(after.phase === 'play' && after.id === before.id && after.turn === before.turn && JSON.stringify(after.ans) === JSON.stringify(before.ans) && after.order.join() === before.order.join(), 'refresh: same photo, same turn, same answers, same order');
    ok((await st(p)).players.every(x => x.online), 'TV players stay present after refresh');
    await answer(p, after.y);
    ok((await yr(p)).phase === 'reveal', 'the match continues after refresh');
    await c.close();
  }

  // ===== 11) جلسة مختلطة بجوالات: النقاط ÷١٠ والجوال يقول «شوفوا التلفزيون» =====
  {
    const c = await b.newContext({ reducedMotion: 'reduce' }); c.setDefaultTimeout(6000);
    await c.addInitScript(() => { try { localStorage.setItem('majlis_fam_snd', '0'); } catch (e) {} });
    const tv = await c.newPage(); await tv.setViewportSize({ width: 1366, height: 768 }); tv.on('pageerror', e => errs.push('mix tv: ' + e.message));
    await tv.goto(URL + '?local=1'); await tv.waitForTimeout(500);
    await tv.evaluate(() => { const s = JW_HOST.state(); Object.assign(s.settings, { games: ['quiz', 'year'], off: {}, sound: false, rounds: 5, yrN: 5, solo: false }); JW_HOST.core.save(); });
    const code = await tv.evaluate(() => JW_HOST.state().code), phs = [];
    for (const [i, n] of [['1', 'فهد'], ['2', 'نورة']]) { const ph = await c.newPage(); await ph.setViewportSize({ width: 390, height: 844 }); ph.on('pageerror', e => errs.push('mix ph: ' + e.message)); await ph.goto(URL + '?room=' + code + '&local=1&p=' + i); await ph.waitForTimeout(250); await ph.fill('#jn', n); await ph.click('#jf button[type=submit]'); await ph.waitForTimeout(350); phs.push(ph); }
    await tv.click('[data-a=start]'); await tv.waitForTimeout(200);
    ok((await st(tv)).plan.join() === 'quiz,year', 'phones present → quiz then year in one session');
    await tv.evaluate(() => { const s = JW_HOST.state(); s.gi = 1; s.ri = 0; JW_HOST.core.go('intro'); });
    await tv.evaluate(() => { JW_HOST.state().yr || 0; });
    await tv.evaluate(() => { const s = JW_HOST.state(); if (!s.yr) { s.gi = 0; } });
    await tv.evaluate(() => { const s = JW_HOST.state(); s.gi = 0; s.ri = 4; JW_HOST.core.next(); }); await tv.waitForTimeout(200); // من آخر جولة سؤال ← intro للسنة
    await toPhase(tv, 'play'); await tv.waitForTimeout(500);
    ok(/شوفوا التلفزيون|الدور على/.test(await phs[0].textContent('body')) || await phs[0].locator('#pyr').count() === 1, 'phone: either picks the year (its turn) or says «الدور على…/شوفوا التلفزيون»');
    const y = await yr(tv); await tv.evaluate(([a, b, t]) => { JW_HOST.core.yrOk(a, t[0]); JW_HOST.core.yrOk(b, t[1]); }, [near(y, 1), near(y, 5), y.turns]); await tv.waitForTimeout(300); // (1.45) الجوالين مع بعض
    const r = (await yr(tv)).res;
    ok(r.t[y.turns[0]].pts === 96 && r.t[y.turns[1]].pts === 82, 'mixed session: photo points ÷10 (rounds 5 = photos 5 → one game worth, 1.21) (963→96, 818→82)');
    await c.close();
  }

  // ===== 12) المقاسات: اللوحة والصورة والزر يكفون الشاشة =====
  for (const [w, h] of [[1920, 1080], [1366, 768], [1280, 720], [1024, 768], [768, 1024]]) {
    const { c, p } = await fresh({ names: ['عبدالرحمن', 'نورة', 'سارة'], solo: true, w, h });
    await p.click('[data-a=start]'); await toPhase(p, 'play'); await p.waitForTimeout(300);
    const m = await p.evaluate(() => { const vw = innerWidth, vh = innerHeight, r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { t: b.top, b: b.bottom, l: b.left, r: b.right, h: b.height }; }; return { vw, vh, ok: r('#jw-yok'), img: r('.jw-yph img'), rng: r('#jw-yrng'), sx: document.documentElement.scrollWidth > vw + 1 }; });
    const inView = e => e && e.t >= 0 && e.b <= m.vh + 1 && e.l >= -1 && e.r <= m.vw + 1;
    ok(inView(m.ok) && inView(m.rng) && m.img && m.img.h > Math.min(200, m.vh * 0.25) && !m.sx, w + '×' + h + ': photo big (' + Math.round(m.img && m.img.h) + 'px), slider + confirm visible, no side scroll');
    await answer(p, (await yr(p)).y); await answer(p, near(await yr(p), 3)); await answer(p, near(await yr(p), -12));
    await p.waitForTimeout(300);
    const rv = await p.evaluate(() => { const vh = innerHeight, rows = [...document.querySelectorAll('.jw-nc .nc')].map(e => e.getBoundingClientRect().bottom), main = document.querySelector('main'); return { rows: rows.every(b => b <= vh + 1) || main.scrollHeight > main.clientHeight, n: rows.length }; });
    ok(rv.n === 3 && rv.rows, w + '×' + h + ': reveal rows fit (or scroll inside on portrait)');
    if (w === 1920) await p.screenshot({ path: (process.env.SHOTS || '/tmp') + '/yr-reveal-1920.png' });
    await c.close();
  }

  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 5).join(' | ') : ''));
  await b.close();
  console.log(f ? f + ' FAILED' : 'ALL OK'); process.exit(f ? 1 : 0);
})();
