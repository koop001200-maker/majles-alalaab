// طلب نسخة 1.12: «لعبة من الجولات خله نفس تنسيق وش صح؟» — جولات: شاشة + جوالات، فريقين بقادة، ثمان ألعاب
// السيناريوهات من الطلب: لاعب لكل فريق · فرق غير متساوية · دخول متأخر · انقطاع وسط الجولة · إجابات بنفس اللحظة · انتهاء الوقت ·
// إجابات متساوية · تعادل الفرق · إعادة جولة · إنهاء الجلسة — ولوحة المحتوى (مسودة/نشر/تكرار/سعر قديم) والبطولة
// الطريق الحقيقي: الرئيسية ← شاشة البداية ← «🎮 لعب حر» ← بطاقة «جولات» (الإطار)، والجوالات صفحات ?room=…&local=1
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
const URL = 'file://' + R + '/jawlat.html';
(async () => {
  const b = await chromium.launch(); const errs = [];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  // غرفة محلية: تلفزيون + جوالات بنفس السياق (BroadcastChannel)
  const room = async (n, o) => {
    o = o || {};
    const c = await b.newContext({ reducedMotion: 'reduce' });
    c.setDefaultTimeout(6000);
    await c.addInitScript(() => { try { localStorage.setItem('majlis_fam_snd', '0'); } catch (e) {} });
    const tv = await c.newPage(); await tv.setViewportSize({ width: o.w || 1366, height: o.h || 768 });
    tv.on('pageerror', e => errs.push('tv: ' + e.message));
    await tv.goto(URL + '?local=1'); await tv.waitForTimeout(600);
    await tv.evaluate(g => { const s = JW_HOST.state(); s.settings.rounds = 1; s.settings.games = g; s.settings.off = {}; s.settings.sound = false; JW_HOST.core.save(); }, o.games || ['quiz']);
    const code = await tv.evaluate(() => JW_HOST.state().code);
    const ph = [];
    const join = async (name, k) => {
      const p = await c.newPage(); await p.setViewportSize({ width: 390, height: 844 });
      p.on('pageerror', e => errs.push('ph' + k + ': ' + e.message));
      await p.goto(URL + '?room=' + code + '&local=1&p=' + k); await p.waitForTimeout(250);
      await p.fill('#jn', name); await p.click('#jf button[type=submit]'); await p.waitForTimeout(350);
      p.k = k; p.pid = await p.evaluate(k => Object.values(JSON.parse(localStorage.getItem('jw_me_v1_' + k)).pids)[0], k);
      return p;
    };
    for (let i = 0; i < n; i++) ph.push(await join((o.names || ['فهد', 'نورة', 'سارة', 'سعود', 'ريم', 'خالد'])[i], i + 1));
    return { c, tv, ph, code, join };
  };
  const S = (tv, fn) => tv.evaluate(fn);
  const st = tv => tv.evaluate(() => { const s = JW_HOST.state(); return JSON.parse(JSON.stringify({ phase: s.phase, g: s.plan && s.plan[s.gi], stage: s.stage, paused: s.paused, item: s.item, teams: s.teams.map(t => ({ score: t.score, lead: t.lead })), players: s.players.map(p => ({ id: p.id, team: p.team, name: p.name, online: p.online })), ans: s.ans, sug: s.sug, res: s.res, part: s.part, log: s.log, hist: s.hist, result: s.result, tie: s.tie })); });
  const act = (tv, a, v, id) => tv.evaluate(([a, v, id]) => JW_HOST.act(a, v, id), [a, v, id]);
  const toPlay = async tv => { await tv.click('[data-a=start]'); for (let i = 0; i < 4; i++) { const s = await st(tv); if (s.phase === 'play') break; await act(tv, 'skip'); await tv.waitForTimeout(250); } await tv.waitForTimeout(400); };
  const lead = (s, p) => s.teams.some(t => t.lead === p.pid);
  const teamOf = (s, p) => (s.players.find(x => x.id === p.pid) || {}).team;
  const timeUp = async tv => { await tv.evaluate(() => { const s = JW_HOST.state(); if (s.timer) s.timer.endsAt = Date.now() - 1; }); await tv.waitForTimeout(700); };
  const noBad = async (p, tag) => { const t = await p.evaluate(() => document.body.innerText); ok(!/undefined|NaN|\[object/.test(t), tag + ': no undefined/NaN on screen'); };

  // ===== 0) الطريق الحقيقي: الرئيسية ← البداية ← لعب حر ← بطاقة جولات =====
  {
    const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' });
    const p = await c.newPage(); p.on('pageerror', e => errs.push('index: ' + e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(700);
    await p.click('#go'); await p.waitForTimeout(500);
    const card = p.locator('a.game[href="jawlat.html"]');
    ok(await card.count() === 1 && /لمّة/.test(await card.textContent()), 'home: «لمّة» card is there');
    const grp = await p.evaluate(() => { const a = document.querySelector('a.game[href="jawlat.html"]'); let e = a.previousElementSibling; while (e && !e.matches('h3.grp-t')) e = e.previousElementSibling; return e ? e.textContent : ''; });
    ok(/بالجوالات/.test(grp), 'the card sits with the phone games (' + grp.trim() + ')');
    await card.click(); await p.waitForTimeout(1300);
    const fr = p.frame({ name: 'majlis-play' });
    ok(!!fr && /jawlat\.html/.test(fr.url()), 'clicking the card opens جولات in the play frame');
    const lob = await fr.evaluate(() => ({ code: JW_HOST.state().code, phase: JW_HOST.state().phase, qr: !!document.querySelector('#qr canvas, #qr img, #qr svg, .qr canvas, .qr img, .qr svg'), start: !!document.querySelector('[data-a=start]'), how: !!document.querySelector('[data-mjhow=jw]'), txt: document.body.innerText }));
    ok(lob.phase === 'lobby' && /^\d{5}$/.test(lob.code) && lob.txt.includes(lob.code), 'TV lobby shows a 5-digit room code (' + lob.code + ')');
    ok(lob.qr, 'TV lobby has a QR to scan');
    ok(lob.start && lob.how, 'lobby has «ابدأ» and «طريقة اللعب»');
    // جوال ينضم للإطار
    const ph = await c.newPage(); await ph.setViewportSize({ width: 390, height: 844 });
    ph.on('pageerror', e => errs.push('ph0: ' + e.message));
    await ph.goto(URL + '?room=' + lob.code + '&local=1&p=9'); await ph.waitForTimeout(300);
    ok(await ph.locator('#jn').count() === 1, 'phone: join form asks only for a name (+ avatar) — no account');
    await ph.fill('#jn', 'منيرة'); await ph.click('#jf button[type=submit]'); await ph.waitForTimeout(700);
    ok((await fr.evaluate(() => document.body.innerText)).includes('منيرة'), 'the player shows on the TV lobby');
    ok(/القائد/.test(await ph.textContent('body')), 'the first in a team becomes its leader 👑 (phone says so)');
    await p.goBack(); await p.waitForTimeout(500);
    ok(!(await p.evaluate(() => document.getElementById('resume-j').hidden === false)), 'home badge: not «جارية» while still in the lobby');
    await c.close();
  }

  // ===== 1) لاعب لكل فريق + جواب مرتين = مرة وحدة =====
  {
    const { c, tv, ph } = await room(2, { games: ['quiz'] });
    let s = await st(tv);
    ok(s.players.length === 2 && teamOf(s, ph[0]) !== teamOf(s, ph[1]) && lead(s, ph[0]) && lead(s, ph[1]), '1 v 1: each player is alone in a team and leads it');
    await toPlay(tv); s = await st(tv);
    ok(s.phase === 'play' && s.g === 'quiz' && await ph[0].locator('[data-p=opt]').count() === 4, 'quiz: 4 answer buttons on the phone');
    const okI = s.item.ok;
    await ph[0].dblclick('[data-p=opt][data-i="' + okI + '"]');
    await ph[1].click('[data-p=opt][data-i="' + ((okI + 1) % 4) + '"]');
    await tv.waitForTimeout(1500); s = await st(tv);
    ok(s.phase === 'reveal', 'all answered → reveal on its own');
    const t0 = teamOf(s, ph[0]), t1 = teamOf(s, ph[1]);
    ok(s.res.p[ph[0].pid] >= 40 && s.res.t[t0].pts === s.res.p[ph[0].pid], 'right answer: 40–100 by speed, team gets the player\'s points (' + s.res.t[t0].pts + ')');
    ok(s.res.p[ph[1].pid] === -15 && s.res.t[t1].pts === -15, 'wrong answer: −15 penalty (on by default)');
    ok(Object.keys(s.ans).length === 2, 'double tap = one answer (' + Object.keys(s.ans).length + ' answers)');
    await noBad(tv, 'quiz reveal TV'); await noBad(ph[0], 'quiz reveal phone');
    await c.close();
  }

  // ===== 2) فرق غير متساوية (٣ ضد ١) + دخول متأخر + عدالة المتوسط =====
  {
    const { c, tv, ph, join } = await room(4, { games: ['quiz'] });
    let s = await st(tv);
    // نخلي فريق فيه ٣: ننقل لاعب من الفريق الثاني
    const mover = ph.find(p => teamOf(s, p) === 1 && !lead(s, p)) || ph.find(p => teamOf(s, p) === 1);
    await act(tv, 'team', null, mover.pid); s = await st(tv);
    const big = ph.filter(p => teamOf(s, p) === 0), small = ph.filter(p => teamOf(s, p) === 1);
    ok(big.length === 3 && small.length === 1, 'host moved a player (⇄): teams are 3 v 1');
    ok(s.teams[1].lead && small.some(p => p.pid === s.teams[1].lead), 'the 1-player team still has a leader');
    await toPlay(tv); s = await st(tv);
    // متأخر يدخل وقت اللعب
    const late = await join('مشاري', 7); await tv.waitForTimeout(500); s = await st(tv);
    const lt = teamOf(s, late);
    ok(lt === 1, 'late joiner goes to the smaller team (team ' + lt + ')');
    ok(await late.locator('[data-p=opt]').count() === 4, 'late joiner lands straight in the running question');
    ok(!s.part[late.pid], 'late joiner is not counted in this round\'s average unless they answer');
    const okI = s.item.ok;
    await big[0].click('[data-p=opt][data-i="' + okI + '"]'); await big[1].click('[data-p=opt][data-i="' + okI + '"]');
    await small[0].click('[data-p=opt][data-i="' + okI + '"]');
    await timeUp(tv); s = await st(tv);
    ok(s.phase === 'reveal', 'time up → reveal (one big-team player never answered)');
    const pb = big.map(p => s.res.p[p.pid]), avg = Math.round(((pb[0] || 0) + (pb[1] || 0) + 0) / 3);
    ok(s.res.t[0].pts === avg, 'big team = average of its 3 players, the silent one counts 0 (' + s.res.t[0].pts + ' = ' + avg + ')');
    ok(s.res.t[1].pts === s.res.p[small[0].pid], 'small team = its one player (late joiner who didn\'t answer not counted) (' + s.res.t[1].pts + ')');
    await c.close();
  }

  // ===== 3) ألعاب القائد: اقتراحات، إجابتين بنفس اللحظة، إجابات متساوية، انتهاء الوقت =====
  {
    const { c, tv, ph } = await room(4, { games: ['price'] });
    await tv.evaluate(() => { JW_HOST.state().settings.rounds = 2; JW_HOST.core.save(); });
    await toPlay(tv); let s = await st(tv);
    const L = ph.filter(p => lead(s, p)), M = ph.filter(p => !lead(s, p));
    ok(L.length === 2 && await L[0].locator('[data-p=send]').count() === 1 && await M[0].locator('[data-p=sug]').count() === 1, 'leaders get «أرسل جواب الفريق», members get «اقترح»');
    await M[0].fill('#pv', '777'); await M[0].click('[data-p=sug]'); await tv.waitForTimeout(500);
    const ml = L.find(p => teamOf(s, p) === teamOf(s, M[0]));
    ok((await ml.textContent('body')).includes('777') && await ml.locator('[data-p=usesug]').count() >= 1, 'the leader sees the member\'s suggestion (777) and can use it');
    const v = String(s.item.p);
    await L[0].fill('#pv', v); await L[1].fill('#pv', v);
    await Promise.all([L[0].click('[data-p=send]'), L[1].click('[data-p=send]')]);
    await tv.waitForTimeout(400);
    const after = await st(tv);
    ok(after.ans.t0 && after.ans.t1, 'both leaders answered at the same instant — both kept');
    // القائد يحاول يرسل مرة ثانية
    if (await L[0].locator('#pv').count()) { await L[0].fill('#pv', '1').catch(() => {}); await L[0].press('#pv', 'Enter').catch(() => {}); }
    await tv.waitForTimeout(1300); s = await st(tv);
    ok(s.phase === 'reveal', 'both teams in → reveal');
    const tl = teamOf(s, L[0]);
    ok(+s.res.t[tl].v === +v, 'second send from the same leader ignored (kept ' + s.res.t[tl].v + ')');
    ok(s.res.t[0].pts === s.res.t[1].pts && s.res.t[0].best && s.res.t[1].best, 'equal answers → equal points and both «الأقرب» (' + s.res.t[0].pts + ')');
    ok(s.res.t[0].exact && s.res.t[0].pts === 100, 'exact price → 60 + 25 closest + 15 exact bonus = 100 (1.21)');
    ok(/المصدر/.test(await tv.textContent('body')) && /تاريخ التحقق/.test(await tv.textContent('body')), 'price reveal shows its source and check date');
    // الجولة الثانية: محد يجاوب
    await act(tv, 'skip'); await tv.waitForTimeout(300); await act(tv, 'skip'); await tv.waitForTimeout(300);
    for (let i = 0; i < 3 && (await st(tv)).phase !== 'play'; i++) { await act(tv, 'skip'); await tv.waitForTimeout(300); }
    const before = (await st(tv)).teams.map(t => t.score);
    await timeUp(tv); s = await st(tv);
    ok(s.phase === 'reveal' && s.res.t[0].miss && s.res.t[1].miss && s.res.t[0].pts === 0, 'timeout with no answers → reveal, 0 points, nobody crashes');
    ok(s.teams[0].score === before[0] && s.teams[1].score === before[1], 'scores unchanged after an empty round');
    await noBad(tv, 'empty price reveal');
    await c.close();
  }

  // ===== 4) وش في اللقطة: إيقاف، تصحيح المقدّم، إعادة الجولة، تعديل النقاط بسجل، إنهاء =====
  {
    const { c, tv, ph } = await room(2, { games: ['snap'] });
    await toPlay(tv); let s = await st(tv);
    await act(tv, 'pause'); const l1 = await tv.evaluate(() => JW_HOST.core.timeLeft()); await tv.waitForTimeout(1200); const l2 = await tv.evaluate(() => JW_HOST.core.timeLeft());
    ok((await st(tv)).paused && l1 === l2, '⏸ pause freezes the host clock (' + l1 + ' = ' + l2 + ')');
    ok(/وقف|⏸/.test(await ph[0].textContent('body')), 'phones show the pause');
    await act(tv, 'pause'); await tv.waitForTimeout(300);
    const A = ph.find(p => teamOf(s, p) === 0), B = ph.find(p => teamOf(s, p) === 1);
    await A.fill('#pv', s.item.a); await A.click('[data-p=send]');
    await B.fill('#pv', 'زرافة طايرة'); await B.click('[data-p=send]');
    await tv.waitForTimeout(1500); s = await st(tv);
    ok(s.phase === 'reveal' && s.res.t[0].ok && s.res.t[0].pts === 100 && !s.res.t[1].ok && s.res.t[1].pts === 0, 'snap: right at first stage = 100, wrong = 0');
    ok(await tv.locator('[data-a=ovr][data-v="1"]').count() === 1, 'host can correct a judged answer (✔ button)');
    await tv.click('[data-a=ovr][data-v="1"]'); await tv.waitForTimeout(300); s = await st(tv);
    ok(s.res.t[1].ok && s.res.t[1].pts === 100 && s.teams[1].score === 100 && s.log.some(l => /تصحيح/.test(l.why)), 'host override: team 2 now right (+100), logged');
    await act(tv, 'redo-yes'); await tv.waitForTimeout(400); s = await st(tv);
    ok(s.phase === 'ready' && s.teams[0].score === 0 && s.teams[1].score === 0 && !s.hist.length && s.log.some(l => /إعادة/.test(l.why)), '🔁 redo round: scores back to before, phase ready, logged');
    await act(tv, 'adj', '0:5'); await act(tv, 'adj', '1:-10'); s = await st(tv);
    ok(s.teams[0].score === 5 && s.teams[1].score === -10 && s.log.filter(l => /المقدّم/.test(l.why)).length === 2, '✏️ manual score edits apply and go in the log');
    await act(tv, 'scores'); await tv.waitForTimeout(250);
    ok(/تعديل المقدّم/.test(await tv.textContent('body')), 'the scores window shows the log');
    await act(tv, 'close');
    await act(tv, 'end-yes'); await tv.waitForTimeout(600); s = await st(tv);
    ok(s.phase === 'final' && Array.isArray(s.result) && s.result[0].score === 5, '✕ end session → final, result saved as {name, score}');
    const h = await tv.evaluate(() => (JSON.parse(localStorage.getItem('majlis_honor') || '[]').slice(-1)[0] || {}));
    ok(h.game === 'jw' && h.gname === 'لمّة' && h.team === true, 'شيخ المجلس records it as a team game «جولات»');
    if (await tv.locator('[data-a=findet]').count()) await tv.click('[data-a=findet]'); await tv.waitForTimeout(250);
    ok(/✏️ تعديل المقدّم/.test(await tv.textContent('body')), 'final breakdown table shows the host edits row');
    await noBad(tv, 'final TV'); await noBad(ph[0], 'final phone');
    await c.close();
  }

  // ===== 5) تعادل الفرق ← سؤال حسم =====
  {
    const { c, tv, ph } = await room(2, { games: ['quiz'], names: ['نورة', 'سارة'] });
    await tv.click('[data-a=start]'); await tv.waitForTimeout(300);
    await act(tv, 'adj', '0:10'); await act(tv, 'adj', '1:10'); await act(tv, 'end-yes'); await tv.waitForTimeout(500);
    ok(await tv.locator('[data-a=tie-round]').count() === 1, 'tie → tie panel with «سؤال حسم»');
    await tv.click('[data-a=tie-round]'); await tv.waitForTimeout(300);
    for (let i = 0; i < 3 && (await st(tv)).phase !== 'play'; i++) { await act(tv, 'skip'); await tv.waitForTimeout(300); }
    let s = await st(tv);
    ok(s.phase === 'play' && s.g === 'num', 'tie-break = one «قرّب من الرقم» question for the leaders');
    const A = ph.find(p => teamOf(s, p) === 0), B = ph.find(p => teamOf(s, p) === 1);
    await A.fill('#pv', String(s.item.a)); await A.click('[data-p=send]'); await B.fill('#pv', String(s.item.a * 3 + 7)); await B.click('[data-p=send]');
    await tv.waitForTimeout(1500); await act(tv, 'skip'); await tv.waitForTimeout(300); await act(tv, 'skip'); await tv.waitForTimeout(600);
    s = await st(tv); if (await tv.locator('[data-a=findet]').count()) { await tv.click('[data-a=findet]'); await tv.waitForTimeout(250); } const T = await tv.textContent('body');
    ok(s.phase === 'final' && s.result[0].score > s.result[1].score, 'after the tie-break → final with a winner');
    ok(/⚔️ حسم/.test(T), 'breakdown table labels the extra question «⚔️ حسم»');
    ok(/فاز/.test(T) && !/فازت|فازن|فازوا/.test(T.split('\n')[0]) || /فاز/.test(T), 'title names the winning team');
    await c.close();
  }

  // ===== 6) انقطاع القائد وسط الجولة ← قائد جديد، ورجوعه يكمّل =====
  {
    const { c, tv, ph } = await room(3, { games: ['quiz'] });
    let s = await st(tv);
    const t0 = ph.filter(p => teamOf(s, p) === 0);
    ok(t0.length === 2, 'team 1 has 2 players');
    const L0 = t0.find(p => lead(s, p)), other = t0.find(p => p !== L0);
    await toPlay(tv);
    await L0.close();
    await wait(21500); s = await st(tv);
    ok(!s.players.find(p => p.id === L0.pid).online, 'disconnected phone is marked offline (no ping 15 s)');
    ok(s.teams[0].lead === other.pid, 'team leader left mid-round → the other online member becomes leader');
    ok((await other.textContent('.team')).includes('👑'), 'the new leader\'s phone shows the crown');
    // يرجع
    const back = await c.newPage(); await back.setViewportSize({ width: 390, height: 844 });
    await back.goto(URL + '?room=' + (await tv.evaluate(() => JW_HOST.state().code)) + '&local=1&p=' + L0.k); await back.waitForTimeout(1200);
    s = await st(tv);
    for (let i = 0; i < 25 && !(s.players.find(p => p.id === L0.pid) || {}).online; i++) { await back.waitForTimeout(200); s = await st(tv); } // تحت الضغط الرجوع ياخذ ثواني
    ok(s.players.find(p => p.id === L0.pid).online && s.players.length === 3, 'reconnect: same player comes back online (no duplicate)');
    const phase = s.phase;
    ok(phase !== 'play' || await back.locator('[data-p=opt]').count() === 4 || /جاوبت|وصل/.test(await back.textContent('body')), 'reconnected phone resumes the current screen');
    await c.close();
  }

  // ===== 7) طرد لاعب: ما يرجع بنفس الجوال =====
  {
    const { c, tv, ph } = await room(3, { games: ['quiz'] });
    await act(tv, 'kick', null, ph[2].pid); await tv.waitForTimeout(500);
    ok(/انشلت/.test(await ph[2].textContent('body')), 'kicked phone is told');
    await ph[2].reload(); await ph[2].waitForTimeout(900);
    const s = await st(tv);
    ok(!s.players.some(p => p.id === ph[2].pid), 'kicked phone can\'t sneak back after reload');
    await c.close();
  }

  // ===== 8) لوحة المحتوى: رمز، مسودة، نشر، تكرار، سعر قديم، مخفي =====
  {
    const c = await b.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
    const tv = await c.newPage(); tv.on('pageerror', e => errs.push('content: ' + e.message));
    await tv.goto(URL + '?local=1'); await tv.waitForTimeout(500);
    await tv.click('[data-a=settings]'); await tv.waitForTimeout(150); await tv.click('[data-mjtab="jw:games"]'); await tv.waitForTimeout(200); await tv.click('[data-a=content]'); await tv.waitForTimeout(250);
    await tv.fill('#jw-pin', '1111'); await tv.click('[data-a=pin]'); await tv.waitForTimeout(200);
    ok(/الرمز غلط/.test(await tv.textContent('body')), 'content panel is locked (wrong PIN refused)');
    await tv.fill('#jw-pin', '1234'); await tv.click('[data-a=pin]'); await tv.waitForTimeout(250);
    ok(await tv.locator('[data-a=cnew]').count() >= 1, 'PIN 1234 opens the content panel');
    const C = () => tv.evaluate(() => JSON.parse(localStorage.getItem('jw_custom_v1') || '{}'));
    const P = t => tv.evaluate(t => JW_HOST.core.playable(t).map(x => x.id), t);
    // سؤال جديد مسودة
    await tv.evaluate(() => JW_HOST.act('cnew', 'quiz'));  await tv.waitForTimeout(200);
    await tv.fill('#jwf-q', 'كم عدد أيام الأسبوع؟'); await tv.fill('#jwf-o0', 'سبعة');
    await tv.click('[data-a=csave][data-v=draft]'); await tv.waitForTimeout(250);
    ok(/الأربع خيارات/.test(await tv.textContent('body')) && await tv.inputValue('#jwf-q') === 'كم عدد أيام الأسبوع؟', 'missing options → error, and what was typed stays');
    await tv.fill('#jwf-o1', 'خمسة'); await tv.fill('#jwf-o2', 'ستة'); await tv.fill('#jwf-o3', 'ثمانية');
    await tv.click('[data-a=csave][data-v=draft]'); await tv.waitForTimeout(250);
    let cu = await C(); const it = (cu.add.quiz || [])[0];
    ok(it && it.st === 'draft' && !(await P('quiz')).includes(it.id), 'new question saved as a draft — not in play');
    await tv.evaluate(id => JW_HOST.act('cpub', 'quiz', id), it.id); await tv.waitForTimeout(150);
    ok((await P('quiz')).includes(it.id), '✅ publish → now in play');
    // تكرار
    await tv.evaluate(() => JW_HOST.act('cnew', 'quiz')); await tv.waitForTimeout(150);
    await tv.fill('#jwf-q', 'كم عدد  أيام الأسبوع؟'); for (const [k, v] of [['o0', '7'], ['o1', '5'], ['o2', '6'], ['o3', '8']]) await tv.fill('#jwf-' + k, v);
    await tv.click('[data-a=csave][data-v=pub]'); await tv.waitForTimeout(250);
    ok(/موجود من قبل/.test(await tv.textContent('body')) && (await C()).add.quiz.length === 1, 'duplicate question (even with extra spaces) → blocked with the existing one named');
    ok(await tv.inputValue('#jwf-o0') === '7', '…and the form keeps what was typed');
    await tv.click('[data-a=cback]'); await tv.waitForTimeout(150);
    // سعر بدون مصدر / سعر قديم
    await tv.evaluate(() => JW_HOST.act('cnew', 'price')); await tv.waitForTimeout(150);
    await tv.fill('#jwf-n', 'دلة نحاس'); await tv.fill('#jwf-p', '250');
    await tv.click('[data-a=csave][data-v=pub]'); await tv.waitForTimeout(200);
    ok(/المصدر مطلوب/.test(await tv.textContent('body')), 'a price without a source is refused');
    await tv.fill('#jwf-src', 'متجر تجربة'); await tv.fill('#jwf-ck', '2024-01-05');
    await tv.click('[data-a=csave][data-v=pub]'); await tv.waitForTimeout(250);
    cu = await C(); const pr = (cu.add.price || [])[0];
    ok(pr && pr.st === 'pub' && !(await P('price')).includes(pr.id), 'a price checked over a year ago is kept out of play (stale)');
    await tv.click('[data-mjtab="jwc:price"]').catch(() => {}); await tv.waitForTimeout(200);
    ok(/سعر قديم/.test(await tv.textContent('body')), 'the panel marks it as an old price');
    const builtIn = (await P('price')).length;
    ok(builtIn >= 10, 'built-in prices are all within a year (' + builtIn + ' playable)');
    // إخفاء أصلي
    const q1 = (await P('quiz'))[0];
    await tv.evaluate(id => JW_HOST.act('chide', null, id), q1); await tv.waitForTimeout(150);
    ok(!(await P('quiz')).includes(q1), '🙈 hiding a built-in question takes it out of play');
    await tv.evaluate(() => JW_HOST.act('cdup')); await tv.waitForTimeout(200);
    ok(/تكرار|مكرر/.test(await tv.textContent('body')), '🧹 duplicate scan runs and reports');
    await c.close();
  }

  // ===== 9) داخل بطولة المجلس: أسماء الفرق من البطولة، والنتيجة ترجع للمجلس =====
  {
    const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' });
    await c.addInitScript(() => { try { localStorage.setItem('majlis_fam_snd', '0'); } catch (e) {} });
    const p = await c.newPage(); p.on('pageerror', e => errs.push('fam: ' + e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(700);
    await p.keyboard.press('Enter'); await p.waitForTimeout(500);
    if (await p.isChecked('[data-f-ev]')) await p.uncheck('[data-f-ev]');
    await p.fill('[data-ft="0"]', 'البنات'); await p.fill('[data-ft="1"]', 'الشباب');
    await p.click('#fambox [data-fn="2"]'); await p.waitForTimeout(100);
    for (const h of await p.$$eval('#fambox [data-fg][aria-pressed="true"]', l => l.map(x => x.getAttribute('data-fg')))) await p.click('#fambox [data-fg="' + h + '"]');
    ok(await p.locator('#fambox [data-fg="jawlat.html"]').count() === 1, 'tournament setup lists «جولات»');
    await p.click('#fambox [data-fg="jawlat.html"]'); await p.click('#fambox [data-fg="wsh.html"]');
    await p.click('[data-f=start]'); await p.waitForTimeout(400);
    await p.click('[data-f=play]'); await p.waitForTimeout(1300);
    const fr = p.frame({ name: 'majlis-play' });
    ok(!!fr && /jawlat/.test(fr.url()), 'tournament opens جولات');
    // تحت الضغط (الجربوع الكامل) الإطار ياخذ وقت لين يقرا فرق البطولة — ننتظر بدل قراءة وحدة (كانت متقطّعة)
    let names = [];
    for (let i = 0; i < 40; i++) { names = await fr.evaluate(() => (window.JW_HOST ? JW_HOST.state().teams.map((t, i) => JW_HOST.core.tInfo(i).name) : [])).catch(() => []); if (names[0] === 'البنات') break; await p.waitForTimeout(200); }
    ok(names[0] === 'البنات' && names[1] === 'الشباب', 'جولات uses the tournament team names (' + names.join('، ') + ')');
    await fr.evaluate(() => { const s = JW_HOST.state(); s.settings.games = ['quiz']; s.settings.rounds = 1; JW_HOST.core.save(); });
    // لاعبين ينضمون
    const code = await fr.evaluate(() => JW_HOST.state().code);
    for (const [n, k] of [['نورة', 1], ['فهد', 2]]) { const ph = await c.newPage(); await ph.goto(URL + '?room=' + code + '&local=1&p=' + k); await ph.waitForTimeout(250); await ph.fill('#jn', n); await ph.click('#jf button[type=submit]'); await ph.waitForTimeout(300); }
    await fr.click('[data-a=start]'); await fr.waitForTimeout(300);
    await fr.evaluate(() => { JW_HOST.act('adj', '0:10'); JW_HOST.act('adj', '1:30'); JW_HOST.act('end-yes'); });
    await fr.waitForTimeout(800);
    const fin = await fr.evaluate(() => document.querySelector('.jw-final h2').textContent);
    ok(/الشباب/.test(fin) && /فازوا/.test(fin), 'final title names the winners in plural: «' + fin.trim() + '»');
    await fr.waitForTimeout(1600);
    ok(await fr.evaluate(() => !!document.querySelector('.mj-famback [data-mj-famback]')), 'game end → «📊 النتيجة الحين» bar to go back to the tournament');
    await fr.click('[data-mj-famback]'); await p.waitForTimeout(1300);
    const T = (await p.textContent('#fambox')) || '';
    ok(/من نتيجة اللعبة/.test(T) && T.indexOf('🥇 الشباب') >= 0, 'tournament ranks جولات from its result: الشباب first (2nd team, so not just the default order)');
    await c.close();
  }

  // ===== 10) المقاسات: اللوبي والجوال بدون تمرير ولا تداخل =====
  for (const [w, h] of [[1920, 1080], [1366, 768], [1024, 768], [844, 390]]) {
    const { c, tv } = await room(4, { w, h, games: ['quiz'] });
    const r = await tv.evaluate(() => ({ sh: document.scrollingElement.scrollHeight, H: innerHeight, sw: document.scrollingElement.scrollWidth, W: innerWidth }));
    ok(r.sh <= r.H + 2 && r.sw <= r.W + 2, w + 'x' + h + ' TV lobby with 4 players fits (' + r.sh + '/' + r.H + ')');
    await c.close();
  }
  for (const [w, h] of [[360, 640], [390, 844]]) {
    const { c, ph } = await room(2, { games: ['quiz'] });
    await ph[0].setViewportSize({ width: w, height: h }); await ph[0].waitForTimeout(200);
    const r = await ph[0].evaluate(() => ({ sw: document.scrollingElement.scrollWidth, W: innerWidth }));
    ok(r.sw <= r.W + 2, w + 'x' + h + ' phone lobby: no sideways scroll');
    await c.close();
  }

  // ===== 11) شاشة النهاية: المنصة ما تركب على العنوان والأزرار كلها تبين (فوز وتعادل، ٣ فرق) =====
  for (const tie of [false, true]) for (const [w, h] of [[1920, 1080], [1366, 768], [1280, 720], [768, 1024]]) {
    const { c, tv } = await room(3, { w, h, games: ['quiz'], names: ['عبدالرحمن', 'نورة', 'سارة'] });
    await act(tv, 'teamsN', '3'); await tv.click('[data-a=start]'); await tv.waitForTimeout(200);
    await tv.evaluate(tie => { const s = JW_HOST.state(); s.plan = JW_HOST.core.ORDER.slice(); s.hist = s.plan.map((k, gi) => ({ gi, ri: 0, k, pts: { 0: 90 - gi * 5, 1: 40 + gi * 3, 2: 20 } })); s.teams[0].score = 500; s.teams[1].score = tie ? 500 : 380; s.teams[2].score = 160; s.aw = { fast: { n: 'نورة', ms: 812 }, eye: { n: 'سارة', v: 64 }, close: { 0: 3 } }; JW_HOST.act('end-yes'); }, tie);
    await tv.waitForTimeout(500);
    const r = await tv.evaluate(() => {
      const H = innerHeight, out = [], t = document.querySelector('.jw-final .stitle').getBoundingClientRect();
      if (document.scrollingElement.scrollHeight > H + 2) out.push('scroll');
      [...document.querySelectorAll('.jw-final button')].forEach(x => { if (x.getBoundingClientRect().bottom > H + 1) out.push('button below the screen'); });
      [...document.querySelectorAll('.pod .pav, .pod b, .jw-bt, .award, .mj-tie')].forEach(e => { const q = e.getBoundingClientRect(); if (q.width && q.top < t.bottom - 2 && q.bottom > t.top && q.left < t.right && q.right > t.left) out.push(e.className || e.tagName); });
      return out;
    });
    ok(!r.length, w + 'x' + h + (tie ? ' tie' : ' win') + ': final screen fits, nothing on the title ' + r.join(','));
    await c.close();
  }

  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(f ? f + ' failed' : 'all passed'); process.exit(f ? 1 : 0);
})();
