// طلب 1.21: «نفذ الافكار + الرسم بحد اقصى 3 لكل جوله + وش سنة الصوره الافتراضي 3 صور + ظبط اوزان النقاط + الدبوس ما كان ينحط زين»
// الطريق الحقيقي: الرئيسية ← «🎮 لعب حر» ← «لمّة» (الإطار) + جوالات ?room=…&local=1
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const errs = [];
  const open = async (pre) => {
    const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce', hasTouch: true });
    c.setDefaultTimeout(8000);
    await c.addInitScript(() => { try { localStorage.setItem('majlis_fam_snd', '0'); } catch (e) {} });
    if (pre) await c.addInitScript(pre);
    const tv = await c.newPage(); tv.on('pageerror', e => errs.push('tv: ' + e.message));
    await tv.goto('file://' + R + '/index.html'); await tv.waitForTimeout(700);
    await tv.click('#go'); await tv.waitForTimeout(400);
    await tv.locator('a.game[href="jawlat.html"]').click(); await tv.waitForTimeout(1400);
    return { c, tv, fr: tv.frame({ name: 'majlis-play' }) };
  };
  const join = async (c, code, name, k, vp) => {
    const p = await c.newPage(); await p.setViewportSize(vp || { width: 390, height: 844 });
    p.on('pageerror', e => errs.push('ph' + k + ': ' + e.message));
    await p.goto('file://' + R + '/jawlat.html?room=' + code + '&local=1&p=' + k); await p.waitForTimeout(300);
    await p.fill('#jn', name); await p.click('#jf button[type=submit]'); await p.waitForTimeout(400);
    return p;
  };
  const only = async (fr, keep, rounds) => {
    await fr.click('[data-a=settings]'); await fr.waitForTimeout(250);
    for (const k of await fr.$$eval('[data-a=gon]', l => l.map(x => x.dataset.v + ':' + x.getAttribute('aria-pressed')))) {
      const [g, on] = k.split(':'); if ((on === 'true') !== keep.includes(g)) { await fr.click(`[data-a=gon][data-v="${g}"]`); await fr.waitForTimeout(60); }
    }
    await fr.click('[data-mjtab="jw:play"]'); await fr.click(`[data-a=rounds][data-v="${rounds || 1}"]`);
    await fr.click('[data-a=close]'); await fr.waitForTimeout(200);
  };
  const st = fr => fr.evaluate(() => { const s = JW_HOST.state(), c = JW_HOST.core; return JSON.parse(JSON.stringify({ ph: s.phase, g: c.cur(), gi: s.gi, ri: s.ri, rN: c.roundsOf(c.cur()), item: s.item, res: s.res, drawers: s.drawers, teams: s.teams.map(t => t.score), pl: s.players.map(p => ({ id: p.id, n: p.name, t: p.team })), set: s.settings, rev: s.rev, plan: s.plan })); });
  const skipTo = async (fr, ph, g) => { for (let i = 0; i < 30; i++) { const s = await st(fr); if (s.ph === ph && (!g || s.g === g)) return s; if (s.ph === 'final') return s; await fr.click('[data-a=skip]').catch(() => {}); await fr.waitForTimeout(350); } return st(fr); };

  // ===== ١) الدبوس: مكانه تحت الإصبع بالضبط بالجوال (ما فيه zoom على الخريطة) =====
  {
    const { c, fr, tv } = await open();
    await fr.click('[data-a=solo][data-v="1"]'); await only(fr, ['pin'], 1);
    const code = await fr.evaluate(() => JW_HOST.state().code);
    const ph = [];
    for (const [k, vp] of [[1, { width: 390, height: 844 }], [2, { width: 360, height: 640 }], [3, { width: 412, height: 915 }]]) ph.push(await join(c, code, ['فهد', 'نورة', 'سعود'][k - 1], k, vp));
    await fr.click('[data-a=start]'); await skipTo(fr, 'play');
    for (const [j, p] of ph.entries()) {
      await p.waitForTimeout(500);
      const z = await p.evaluate(() => { const s = document.querySelector('#pmap svg'); const zs = []; for (let e = s; e; e = e.parentElement) { const v = getComputedStyle(e).zoom; if (v && v !== '1' && v !== 'normal') zs.push(e.className + ':' + v); } return zs; });
      ok(!z.length, 'phone ' + (j + 1) + ': nothing above the map is CSS-zoomed (' + z.join(',') + ')');
      const r = await p.evaluate(() => { const x = document.querySelector('#pmap svg').getBoundingClientRect(); return { x: x.x, y: x.y, w: x.width, h: x.height }; });
      let worst = 0;
      for (const [fx, fy] of [[.15, .5], [.5, .5], [.85, .3], [.7, .8]]) {
        const X = r.x + r.w * fx, Y = r.y + r.h * fy;
        const inWorld = await p.evaluate(([x, y]) => { const s = document.querySelector('#pmap svg'), q = s.createSVGPoint(); q.x = x; q.y = y; const m = q.matrixTransform(s.getScreenCTM().inverse()); return m.x > 0 && m.x < 1000 && m.y > 0 && m.y < 500; }, [X, Y]);
        if (!inWorld) continue; // برا حدود الخريطة (البحر ورا خط ١٨٠°) الدبوس يوقف على الطرف — مقصود
        await p.touchscreen.tap(X, Y); await p.waitForTimeout(250);
        const tip = await p.evaluate(() => { const s = document.querySelector('#pmap svg'), ps = [...s.querySelectorAll('.jw-pins path')], d = ps[ps.length - 1].getAttribute('d').match(/M([-\d.]+) ([-\d.]+)/), q = s.createSVGPoint(); q.x = +d[1]; q.y = +d[2]; const m = q.matrixTransform(s.getScreenCTM()); return { x: m.x, y: m.y }; });
        worst = Math.max(worst, Math.hypot(tip.x - X, tip.y - Y));
      }
      ok(worst < 2, 'phone ' + (j + 1) + ': the pin tip lands under the finger (worst ' + worst.toFixed(1) + 'px)');
    }
    // بعد التكبير بالأزرار: نفس الشي
    await ph[0].click('[data-p=zin]'); await ph[0].waitForTimeout(200); await ph[0].click('[data-p=zin]'); await ph[0].waitForTimeout(200);
    const r0 = await ph[0].evaluate(() => { const x = document.querySelector('#pmap svg').getBoundingClientRect(); return { x: x.x, y: x.y, w: x.width, h: x.height }; });
    await ph[0].touchscreen.tap(r0.x + r0.w * .3, r0.y + r0.h * .6); await ph[0].waitForTimeout(250);
    const t2 = await ph[0].evaluate(() => { const s = document.querySelector('#pmap svg'), ps = [...s.querySelectorAll('.jw-pins path')], d = ps[ps.length - 1].getAttribute('d').match(/M([-\d.]+) ([-\d.]+)/), q = s.createSVGPoint(); q.x = +d[1]; q.y = +d[2]; const m = q.matrixTransform(s.getScreenCTM()); return { x: m.x, y: m.y }; });
    ok(Math.hypot(t2.x - (r0.x + r0.w * .3), t2.y - (r0.y + r0.h * .6)) < 2, 'zoomed in ×2.5: still exactly under the finger');
    // الرسم: لوحة الجوال بعد مو مصغّرة
    await c.close();
  }

  // ===== ٢) الرسم: لاعبين اثنين لحالهم بجولة وحدة ← كل واحد يرسم مرة =====
  {
    const { c, fr } = await open();
    await fr.click('[data-a=solo][data-v="1"]'); await only(fr, ['draw'], 1);
    const code = await fr.evaluate(() => JW_HOST.state().code);
    const ph = [await join(c, code, 'فهد', 1), await join(c, code, 'نورة', 2)];
    await fr.click('[data-a=start]');
    let s = await skipTo(fr, 'play');
    ok(s.rN === 2, 'solo 2 players, rounds=1 → «تحدّي الرسم» has 2 turns (' + s.rN + ')');
    const d1 = Object.values(s.drawers);
    ok(await ph[0].locator('.pcanvas[data-mj-nozoom]').count() + await ph[1].locator('.pcanvas[data-mj-nozoom]').count() === 1, 'the drawer\'s canvas is protected from zoom too');
    await fr.click('[data-a=skip]'); s = await skipTo(fr, 'play');
    const d2 = Object.values(s.drawers);
    ok(s.ri === 1 && d1.length === 1 && d2.length === 1 && d1[0] !== d2[0], 'turn 2: the other player draws (' + d1 + ' → ' + d2 + ')');
    s = await skipTo(fr, 'final');
    ok(s.ph === 'final', 'then the session ends (no third turn)');
    await c.close();
  }

  // ===== ٣) الرسم بالفرق: ٥ فرق ← ٣ رسّامين بس بالجولة، والباقين يرتاحون ويخمّنون =====
  {
    const { c, fr } = await open();
    await only(fr, ['draw'], 1);
    await fr.evaluate(() => JW_HOST.act('teamsN', '5'));
    const code = await fr.evaluate(() => JW_HOST.state().code);
    const names = ['فهد', 'نورة', 'سارة', 'سعود', 'ريم', 'خالد', 'منى', 'عمر', 'هند', 'ماجد'], ph = [];
    for (let i = 0; i < 10; i++) ph.push(await join(c, code, names[i], i + 1));
    let s = await st(fr);
    const teamsOf = {}; s.pl.forEach(p => { teamsOf[p.t] = (teamsOf[p.t] || 0) + 1; });
    ok(Object.keys(teamsOf).length === 5, '10 players in 5 teams (' + JSON.stringify(teamsOf) + ')');
    await fr.click('[data-a=start]');
    s = await skipTo(fr, 'intro');
    ok(s.rN === 2, '5 teams, rounds=1 → 2 draw rounds so every team draws (' + s.rN + ')');
    const dr1 = Object.keys(s.drawers).map(Number);
    ok(dr1.length === 3, 'round 1: only 3 drawers (' + dr1 + ')');
    const rest = s.pl.find(p => !dr1.includes(p.t)), rp = ph[s.pl.indexOf(rest)];
    await rp.waitForTimeout(300);
    ok(/يرتاح/.test(await rp.evaluate(() => document.body.innerText)), 'a resting team\'s phone says «فريقكم يرتاح… خمّنوا رسمات الفرق الثانية»');
    s = await skipTo(fr, 'play');
    // الفريق المرتاح يخمّن رسمة فريق ثاني صح ← +15 له
    const tgt = dr1[0], w = s.item.boards[tgt].w;
    await rp.waitForTimeout(300);
    const hasG = await rp.locator('#pg').count();
    ok(hasG === 1, 'the resting team gets a guess box');
    const bi = await fr.evaluate(p => JW_HOST.core.boardFor(JW_HOST.state().players.find(x => x.id === p)), rest.id);
    const word = s.item.boards[bi].w;
    await rp.fill('#pg', word); await rp.click('[data-p=guess]'); await rp.waitForTimeout(400);
    s = await skipTo(fr, 'reveal');
    ok(s.res.t[rest.t] && s.res.t[rest.t].pts === 15, 'resting team that guessed another team\'s drawing first: +15 (' + JSON.stringify(s.res.t[rest.t]) + ')');
    ok(Object.values(s.res.t).every(x => x.pts <= 100), 'no team gets more than 100 in a draw round');
    await fr.click('[data-a=skip]'); s = await skipTo(fr, 'play');
    const dr2 = Object.keys(s.drawers).map(Number);
    ok(s.ri === 1 && dr2.length <= 3 && [0, 1, 2, 3, 4].every(t => dr1.includes(t) || dr2.includes(t)), 'round 2: the 2 teams that rested draw now (' + dr1 + ' / ' + dr2 + ')');
    await c.close();
  }

  // ===== ٤) «وش سنة الصورة؟» الافتراضي ٣ صور + ترقية الإعداد القديم (٥) + الوزن بالجلسة المختلطة =====
  {
    const { c, fr } = await open();
    const s0 = await st(fr);
    ok(s0.set.yrN === 3, 'fresh: «وش سنة الصورة؟» = 3 photos by default (' + s0.set.yrN + ')');
    await c.close();
    const o2 = await open(() => { try { if (!localStorage.getItem('t121')) { localStorage.setItem('t121', '1'); localStorage.setItem('jw_host_v1', JSON.stringify({ code: '12345', phase: 'lobby', players: [], teams: [], settings: { yrN: 5, rounds: 1 } })); } } catch (e) {} });
    const s1 = await st(o2.fr);
    ok(s1.set.yrN === 3 && s1.set.sv === 21, 'saved old default (5) is upgraded to 3 once (' + s1.set.yrN + ')');
    const F = await o2.fr.evaluate(() => { const S = JW_HOST.state(); S.plan = ['quiz', 'year']; S.settings.rounds = 1; S.yr = { n: 3 }; const a = JW_HOST.core.yrF(); S.settings.rounds = 3; const b2 = JW_HOST.core.yrF(); S.plan = ['year']; const c2 = JW_HOST.core.yrF(); S.plan = null; S.yr = null; S.settings.rounds = 1; return [a, b2, c2]; });
    ok(Math.abs(F[0] * 1000 * 3 - 100) < 0.5 && Math.abs(F[1] - 0.1) < 1e-9 && F[2] === 1, 'mixed session: 3 photos together = one round of another game (100), 3 rounds = 3×100; photos-only keeps full points (' + F.map(x => x.toFixed(4)) + ')');
    await o2.c.close();
  }

  // ===== ٥) أوزان النقاط: كل لعبة أقصاها ١٠٠ بالجولة (السعر/الرقم/الدبوس كانت ١٢٠) =====
  {
    const { c, fr } = await open();
    await fr.click('[data-a=solo][data-v="1"]'); await only(fr, ['num'], 1);
    const code = await fr.evaluate(() => JW_HOST.state().code);
    const ph = [await join(c, code, 'فهد', 1), await join(c, code, 'نورة', 2)];
    await fr.click('[data-a=start]');
    let s = await skipTo(fr, 'play');
    const a = s.item.a;
    await ph[0].fill('#pv', String(a)); await ph[0].click('[data-p=send]'); await ph[0].waitForTimeout(200);
    await ph[1].fill('#pv', String(a * 3)); await ph[1].click('[data-p=send]'); await ph[1].waitForTimeout(300);
    s = await skipTo(fr, 'reveal');
    const pts = s.pl.map(p => s.res.t[p.t].pts);
    ok(pts[0] === 100, '«قرّب من الرقم» exact + closest = 100 max (' + pts[0] + ')');
    ok(pts[1] < pts[0] && pts[1] >= 0, 'far answer gets less (' + pts[1] + ')');
    await c.close();
  }

  // ===== ٦) «⚔️ مواجهة»: كل لعبة نقطة للأحسن — يفوز اللي فاز بألعاب أكثر حتى لو نقاطه أقل =====
  {
    const { c, fr, tv } = await open();
    await fr.click('[data-a=solo][data-v="1"]'); await only(fr, ['quiz', 'order', 'num'], 1);
    await fr.click('[data-a=settings]'); await fr.waitForTimeout(200); await fr.click('[data-mjtab="jw:play"]').catch(() => {});
    const dc = await fr.locator('[data-a=duel][data-v="1"]').count();
    if (!dc) { for (const t of await fr.$$eval('[data-mjtab]', l => l.map(x => x.getAttribute('data-mjtab')))) { await fr.click(`[data-mjtab="${t}"]`); if (await fr.locator('[data-a=duel][data-v="1"]').count()) break; } }
    ok(await fr.locator('[data-a=duel][data-v="1"]').isVisible(), '⚙️ has «⚔️ مواجهة: كل لعبة نقطة»');
    await fr.click('[data-a=duel][data-v="1"]'); await fr.click('[data-a=close]'); await fr.waitForTimeout(150);
    const code = await fr.evaluate(() => JW_HOST.state().code);
    const ph = [await join(c, code, 'فهد', 1), await join(c, code, 'نورة', 2)];
    await fr.click('[data-a=start]');
    // سؤال: فهد صح ونورة غلط
    let s = await skipTo(fr, 'play', 'quiz');
    await ph[0].click(`[data-p=opt][data-i="${s.item.ok}"]`); await ph[1].click(`[data-p=opt][data-i="${(s.item.ok + 1) % 4}"]`); await ph[1].waitForTimeout(300);
    s = await skipTo(fr, 'board');
    ok(/المواجهة/.test(await fr.textContent('.stage')), 'board after a game shows «⚔️ المواجهة» tally');
    // الرقم: نورة بالضبط
    s = await skipTo(fr, 'play', 'num');
    await ph[1].waitForSelector('#pv'); await ph[1].fill('#pv', String(s.item.a)); await ph[1].click('[data-p=send]'); await ph[1].waitForTimeout(200);
    // رتّبها: نورة كامل، فهد يرسل ترتيب عكسي (−١٠)
    s = await skipTo(fr, 'play', 'order');
    const good = s.item.sh.map((ci, d) => [ci, d]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
    for (let k = 0; k < good.length - 1; k++) await ph[1].click(`[data-p=ord][data-i="${good[k]}"]`);
    await ph[1].click('[data-p=ordsend]');
    const bad = good.slice().reverse(); for (let k = 0; k < bad.length - 1; k++) await ph[0].click(`[data-p=ord][data-i="${bad[k]}"]`);
    await ph[0].click('[data-p=ordsend]'); await ph[0].waitForTimeout(300);
    s = await skipTo(fr, 'final');
    const W = await fr.evaluate(() => JW_HOST.core.ranked().map(t => ({ n: t.name, gw: t.gw, sc: t.score })));
    ok(W[0].n === 'نورة' && W[0].gw === 2 && W[1].gw === 1, 'duel: نورة 2 games – فهد 1 (' + JSON.stringify(W) + ')');
    const T = await fr.textContent('.stage');
    ok(/نورة فازت/.test(T) && /ألعاب فازها/.test(T) && /🏆/.test(T), 'final: «نورة فازت!», podium in games 🏆 + «🏆 ألعاب فازها» row');
    const R0 = await fr.evaluate(() => JW_HOST.state().result);
    ok(R0[0].name === 'نورة' && R0[0].score === 2 && R0[1].score === 1, 'result for the tournament/honor = games won (' + JSON.stringify(R0) + ')');
    await ph[0].waitForTimeout(300);
    ok(/مواجهة/.test(await ph[0].evaluate(() => document.body.innerText)) && /1 🏆/.test(await ph[0].evaluate(() => document.body.innerText)), 'phone final shows games won');
    await c.close();
  }

  // ===== ٧) «⚔️ جولة الثأر»: الأخير ياخذ جولة من اللعبة اللي خسر فيها أكثر — مرة وحدة، والسجل يتحدّث =====
  {
    const { c, fr, tv } = await open();
    await fr.click('[data-a=solo][data-v="1"]'); await only(fr, ['quiz', 'num'], 1);
    const code = await fr.evaluate(() => JW_HOST.state().code);
    const ph = [await join(c, code, 'فهد', 1), await join(c, code, 'نورة', 2)];
    await fr.click('[data-a=start]');
    let s = await skipTo(fr, 'play', 'quiz');
    await ph[0].click(`[data-p=opt][data-i="${s.item.ok}"]`); await ph[1].click(`[data-p=opt][data-i="${(s.item.ok + 1) % 4}"]`); await ph[1].waitForTimeout(300);
    s = await skipTo(fr, 'play', 'num');
    await ph[0].fill('#pv', String(s.item.a)); await ph[0].click('[data-p=send]');
    await ph[1].fill('#pv', String(s.item.a * 2)); await ph[1].click('[data-p=send]'); await ph[1].waitForTimeout(300);
    s = await skipTo(fr, 'final');
    const rb = fr.locator('[data-a=revenge]');
    const tx = await rb.count() ? await rb.textContent() : '';
    ok(/ثأر لـنورة/.test(tx) && /أسئلة السرعة/.test(tx), 'final has «⚔️ جولة ثأر لـنورة: ❓ أسئلة السرعة» (the game she lost by most) — ' + tx);
    const h0 = await tv.evaluate(() => JSON.parse(localStorage.getItem('majlis_honor') || '[]').filter(x => x.game === 'jw').length);
    await rb.click(); await fr.waitForTimeout(300);
    s = await st(fr);
    ok(s.ph === 'intro' && s.g === 'quiz' && s.rev && s.rN === 1, 'revenge = one round of «أسئلة السرعة»');
    await fr.click('[data-a=skip]'); // المقدمة ← الاستعداد، والاستعداد يبدأ لحاله (لا نضغط تخطي عليه ونطوف السؤال)
    await fr.waitForFunction(() => JW_HOST.state().phase === 'play', null, { timeout: 15000 }).catch(() => {});
    s = await st(fr);
    await ph[1].waitForTimeout(500);
    if (!(await ph[1].locator('[data-p=opt]').count())) console.log('   (diag) phone:', s.ph, s.g, (await ph[1].evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(0, 200));
    await ph[1].click(`[data-p=opt][data-i="${s.item.ok}"]`); await ph[0].click(`[data-p=opt][data-i="${(s.item.ok + 1) % 4}"]`); await ph[0].waitForTimeout(300);
    s = await skipTo(fr, 'final');
    const T = await fr.textContent('.stage');
    ok(s.ph === 'final' && /ثأر: أسئلة السرعة/.test(T), 'back to the final; the table has a «⚔️ ثأر» row');
    ok(!(await fr.locator('[data-a=revenge]').count()), 'only one revenge per session');
    const h1 = await tv.evaluate(() => JSON.parse(localStorage.getItem('majlis_honor') || '[]').filter(x => x.game === 'jw'));
    ok(h1.length === h0 && h0 === 1, 'شيخ المجلس: same game updated, not recorded twice (' + h0 + '→' + h1.length + ')');
    await c.close();
  }

  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 5).join(' | '));
  await b.close();
  console.log(f ? 'FAILS ' + f : 'all passed'); process.exit(f ? 1 : 0);
})();
