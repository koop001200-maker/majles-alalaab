// طلب 1.17: «عين الصقر ما تشتغل بالجوال… وخلني اقدر اغير اسماء الفرق آو اخليها اشخاص بدون فرق»
// الطريق الحقيقي: الرئيسية ← «🎮 لعب حر» ← بطاقة «جولات» (الإطار) + جوالات ?room=…&local=1
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const errs = [];
  const open = async (w, h) => {
    const c = await b.newContext({ viewport: { width: w || 1920, height: h || 1080 }, reducedMotion: 'reduce' });
    c.setDefaultTimeout(8000);
    await c.addInitScript(() => { try { localStorage.setItem('majlis_fam_snd', '0'); } catch (e) {} });
    const tv = await c.newPage(); tv.on('pageerror', e => errs.push('tv: ' + e.message));
    await tv.goto('file://' + R + '/index.html'); await tv.waitForTimeout(700);
    await tv.click('#go').then(() => tv.click('#whoskip')); await tv.waitForTimeout(400);
    await tv.locator('a.game[href="jawlat.html"]').click(); await tv.waitForTimeout(1400); await require('../jwopen.js')(tv);
    const fr = tv.frame({ name: 'majlis-play' });
    return { c, tv, fr };
  };
  const join = async (c, code, name, k) => {
    const p = await c.newPage(); await p.setViewportSize({ width: 390, height: 844 });
    p.on('pageerror', e => errs.push('ph' + k + ': ' + e.message));
    await p.goto('file://' + R + '/jawlat.html?room=' + code + '&local=1&p=' + k); await p.waitForTimeout(300);
    await p.fill('#jn', name); await p.click('#jf button[type=submit]'); await p.waitForTimeout(400);
    return p;
  };
  const only = async (fr, keep) => {
    await fr.click('[data-a=settings]'); await fr.waitForTimeout(250);
    for (const k of await fr.$$eval('[data-a=gon]', l => l.map(x => x.dataset.v + ':' + x.getAttribute('aria-pressed')))) {
      const [g, on] = k.split(':'); if ((on === 'true') !== keep.includes(g)) { await fr.click(`[data-a=gon][data-v="${g}"]`); await fr.waitForTimeout(60); }
    }
    await fr.click('[data-mjtab="jw:play"]'); await fr.click('[data-a=rounds][data-v="1"]');
    await fr.click('[data-a=close]'); await fr.waitForTimeout(200);
  };
  const st = fr => fr.evaluate(() => { const s = JW_HOST.state(); return { ph: s.phase, look: s.look, stage: s.stage, flash: !!s.flash, solo: !!s.settings.solo, teams: s.teams.length, item: s.item, pl: s.players.map(p => ({ n: p.name, t: p.team })) }; });
  const txt = p => p.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
  const skipTo = async (fr, ph) => { for (let i = 0; i < 12; i++) { const s = await st(fr); if (s.ph === ph) return; if (s.ph === 'intro' || s.ph === 'ready') await fr.click('[data-a=skip]').catch(() => {}); await fr.waitForTimeout(400); } };

  // ===== ١) أسماء الفرق من الردهة =====
  {
    const { c, tv, fr } = await open();
    ok(await fr.locator('.jw-mode [data-a=solo]').count() === 2, 'lobby shows «👥 فرق» / «🙋 كل واحد لحاله»');
    await fr.click('.jw-mode [data-a=tnames]'); await fr.waitForTimeout(250);
    ok(await fr.locator('#jw-tn0').count() && await fr.locator('#jw-tn1').count(), '«✏️ أسماء الفرق» opens a box per team');
    await fr.fill('#jw-tn0', 'العيال'); await fr.fill('#jw-tn1', 'الحريم');
    await fr.click('.modal [data-a=close]'); await fr.waitForTimeout(250);
    const lob = await txt(fr);
    ok(/العيال/.test(lob) && /الحريم/.test(lob), 'lobby shows the new team names');
    const code = await fr.evaluate(() => JW_HOST.state().code);
    const p1 = await join(c, code, 'فهد', 1), p2 = await join(c, code, 'نورة', 2);
    const t1 = await txt(p1), t2 = await txt(p2);
    ok(/العيال|الحريم/.test(t1) && /العيال|الحريم/.test(t2), 'phones show the new team names (' + t1.slice(0, 50) + ')');
    await fr.click('.jw-team [data-a=tnames]'); await fr.waitForTimeout(200);
    await fr.fill('#jw-tn0', ''); await fr.click('.modal [data-a=close]'); await fr.waitForTimeout(200);
    ok(/الصقور/.test(await txt(fr)) && /الحريم/.test(await txt(fr)), 'empty name → back to the original name; ✏️ beside each team works too');
    await tv.reload(); await tv.waitForTimeout(1500);
    const fr2 = tv.frame({ name: 'majlis-play' });
    ok(/الحريم/.test(await txt(fr2)), 'names survive a refresh');
    // اللعب بالأسماء الجديدة
    await only(fr2, ['quiz']);
    await fr2.click('[data-a=start]'); await skipTo(fr2, 'play');
    for (let i = 0; i < 8 && (await st(fr2)).ph === 'play'; i++) { await fr2.click('[data-a=skip]').catch(() => {}); await fr2.waitForTimeout(500); }
    await fr2.waitForTimeout(1500);
    const gs = await st(fr2), gt = await txt(fr2);
    ok(/reveal|board|final/.test(gs.ph) && /الحريم/.test(gt), 'the results screen uses the new name (' + gs.ph + ')');
    await c.close();
  }

  // ===== ٢) كل واحد لحاله + «عين الصقر» على الجوالات =====
  for (const solo of [true, false]) {
    const tag = solo ? '[🙋 لحاله] ' : '[👥 فرق] ';
    const { c, tv, fr } = await open();
    await only(fr, ['desc']);
    if (solo) { await fr.click('.jw-mode [data-a=solo][data-v="1"]'); await fr.waitForTimeout(250); }
    const code = await fr.evaluate(() => JW_HOST.state().code);
    const names = ['فهد', 'نورة', 'سارة', 'سعود'], ph = [];
    for (let i = 0; i < 4; i++) ph.push(await join(c, code, names[i], i + 1));
    let s = await st(fr);
    if (solo) {
      ok(s.solo && s.teams === 4 && new Set(s.pl.map(x => x.t)).size === 4, tag + '4 players = 4 separate slots ' + JSON.stringify(s.pl));
      ok(/لحالك/.test(await txt(ph[0])) && !(await fr.locator('[data-a=shuffle]').count()), tag + 'phone says «🙋 لحالك», no team shuffle on TV');
    } else ok(!s.solo && s.teams === 2, tag + 'two teams');
    await fr.click('[data-a=start]'); await skipTo(fr, 'play');
    s = await st(fr);
    ok(s.look && /احفظوا كل تفصيلة/.test(await txt(ph[0])), tag + 'look phase: phones say «احفظوا كل تفصيلة» while the picture is on the TV');
    for (let i = 0; i < 40 && (await st(fr)).look; i++) await fr.waitForTimeout(500);
    for (let q = 0; q < 3; q++) {
      for (let i = 0; i < 20; i++) { s = await st(fr); if (s.ph !== 'play' || (!s.look && !s.flash && s.stage === q)) break; await fr.waitForTimeout(300); }
      if (s.ph !== 'play') break;
      const eq = s.item.st[q];
      await ph[0].waitForTimeout(400);
      const opts = await ph[0].$$eval('[data-p=opt]', l => l.map(x => x.textContent.trim()));
      ok(opts.length === 4 && opts.every(Boolean), tag + 'question ' + (q + 1) + ' (' + eq.ty + ') on the phone with 4 options: ' + opts.join(' | '));
      if (eq.ty === 'count') {
        const badges = await ph[0].$$eval('[data-p=opt] .pn', l => l.map(x => x.textContent));
        const tvb = await fr.$$eval('.jw-eyeq .opt .num', l => l.map(x => x.textContent));
        ok(badges.join('') === 'أبجد' && tvb.join('') === 'أبجد', tag + '«كم…؟» options are labelled أ ب ج د (not 1 2 3 4 beside the numbers)');
      }
      for (const [j, p] of ph.entries()) await p.locator('[data-p=opt]').nth(j % 2 ? eq.ok : (eq.ok + 1) % 4).click().catch(() => {});
      for (let i = 0; i < 20 && !(await st(fr)).flash && (await st(fr)).ph === 'play'; i++) await fr.waitForTimeout(250);
      await ph[1].waitForTimeout(400);
      ok(/صح/.test(await txt(ph[1])) && /غلط/.test(await txt(ph[0])), tag + 'q' + (q + 1) + ': phones show ✅ / ❌ after the answer');
    }
    await skipTo(fr, 'reveal'); await ph[1].waitForTimeout(500);
    const rv = await txt(ph[1]);
    ok(/جاوبت صح 3 من 3/.test(rv) && (solo ? / لك /.test(rv) : /لفريقك/.test(rv)), tag + 'reveal on the phone: ' + rv.match(/[+-]?\d+ (لك|لفريقك)[^ ]*/)?.[0]);
    await c.close();
  }

  // ===== ٣) الرجوع من «لحاله» لفرق يوزّع اللاعبين =====
  {
    const { c, fr } = await open();
    await fr.click('.jw-mode [data-a=solo][data-v="1"]'); await fr.waitForTimeout(200);
    const code = await fr.evaluate(() => JW_HOST.state().code);
    for (let i = 0; i < 5; i++) await join(c, code, 'لاعب' + (i + 1), i + 1);
    ok((await st(fr)).teams === 5, '5 players solo = 5 slots');
    await fr.evaluate(() => { JW_HOST.core.setSolo(false); JW_VIEW.render(); JW_HOST.core.broadcast(); }); await fr.waitForTimeout(250);
    const s = await st(fr), cnt = [0, 0]; s.pl.forEach(p => cnt[p.t]++);
    ok(!s.solo && s.teams === 2 && cnt[0] === 3 && cnt[1] === 2, 'back to teams: spread 3–2 ' + JSON.stringify(cnt));
    await fr.click('[data-a=settings]'); await fr.waitForTimeout(200); await fr.click('[data-mjtab="jw:room"]'); await fr.waitForTimeout(150);
    ok(await fr.locator('.modal .jw-mode [data-a=solo]').count() === 2 && await fr.locator('.modal [data-a=teamsN]').count() === 5, 'settings «الفرق والغرفة» has the mode too');
    await fr.click('.modal .jw-mode [data-a=solo][data-v="1"]'); await fr.waitForTimeout(200);
    ok(!(await fr.locator('.modal [data-a=teamsN]').count()), 'solo → «عدد الفرق» hidden');
    const fit = await fr.evaluate(() => { const m = document.querySelector('.modal'); return m.scrollHeight <= m.clientHeight + 2; });
    ok(fit, 'settings tab still fits without scrolling');
    await c.close();
  }

  // ===== ٤) نسخة قديمة: الجوال يحدّث نفسه مرة، والتلفزيون ينبّه =====
  {
    const { c, fr } = await open();
    const code = await fr.evaluate(() => JW_HOST.state().code);
    const p = await join(c, code, 'فهد', 1);
    const V = await p.evaluate(() => JW_PHONE.state());
    await p.evaluate(V => JW_PHONE._msg(Object.assign({}, V, { ver: 999 })), V); await p.waitForTimeout(1200);
    ok(/[?&]r=999-/.test(p.url()), 'TV newer than the phone → the phone reloads itself once (' + p.url().split('?')[1] + ')');
    await p.waitForTimeout(800);
    const V2 = await p.evaluate(() => JW_PHONE.state());
    await p.evaluate(V => JW_PHONE._msg(Object.assign({}, V, { ver: 999 })), V2 || V); await p.waitForTimeout(500);
    ok(/فيه تحديث جديد/.test(await txt(p)) && /[?&]r=999-/.test(p.url()), 'still old after the reload → asks to refresh (no reload loop)');
    const V3 = await p.evaluate(() => JW_PHONE.state());
    await p.evaluate(V => { const m = Object.assign({}, V); delete m.ver; m.key = 'x'; JW_PHONE._msg(m); }, V3 || V); await p.waitForTimeout(400);
    ok(/التلفزيون على نسخة قديمة/.test(await txt(p)), 'TV older (no version) → the phone says «حدّثوا التلفزيون»');
    await p.evaluate(() => JW_PHONE._send({ t: 'hello', name: 'فهد', av: '🦊', ver: 999 })); await fr.waitForTimeout(500);
    ok(await fr.locator('.jw-upd [data-a=reload]').count() === 1, 'phone newer than the TV → TV banner «🔄 حدّث»');
    await c.close();
  }

  // ===== ٥) المقاسات: الردهة بالأزرار الجديدة =====
  for (const [w, h] of [[1920, 1080], [1366, 768], [1280, 720]]) {
    const { c, fr } = await open(w, h);
    const code = await fr.evaluate(() => JW_HOST.state().code);
    for (let i = 0; i < 4; i++) await join(c, code, 'ل' + (i + 1), i + 1);
    const L = await fr.evaluate(() => { const st = document.querySelector('[data-a=start]').getBoundingClientRect(), m = document.querySelector('.jw-mode').getBoundingClientRect(); return { st: st.bottom <= innerHeight + 1 && st.top >= 0, m: m.bottom <= innerHeight && m.top >= 0, hs: document.documentElement.scrollWidth > innerWidth + 1 }; });
    ok(L.st && L.m && !L.hs, w + 'x' + h + ': lobby with mode row — «ابدأ» and the mode on screen ' + JSON.stringify(L));
    await c.close();
  }

  ok(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 4)));
  await b.close();
  console.log(f ? f + ' failed' : 'all passed'); process.exit(f ? 1 : 0);
})();
