// طلب 1.49: لمّة — كشف ألعاب الخريطة (ثبّت الدبّوس / وين حنا؟ / من وين هالطبق؟): دبوس مرقّم + قائمة مرتّبة بنفس الأرقام، والإطار يشمل كل التخمينات، وما فيه 👑 لمن ما أخذ نقاط
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const errs = [];
  const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce', hasTouch: true }); c.setDefaultTimeout(8000);
  await c.addInitScript(() => { try { localStorage.setItem('majlis_fam_snd', '0'); } catch (e) {} });
  const tv = await c.newPage(); tv.on('pageerror', e => errs.push(e.message));
  await tv.goto('file://' + R + '/index.html'); await tv.waitForTimeout(700); await tv.click('#go').then(() => tv.click('#whoskip')); await tv.waitForTimeout(400);
  await tv.locator('a.game[href="jawlat.html"]').click(); await tv.waitForTimeout(1400); await require('../jwopen.js')(tv); const fr = tv.frame({ name: 'majlis-play' });
  await fr.evaluate(() => { const S = JW_HOST.state(); S.settings.teamsN = 3; JW_HOST.core.save(); });
  for (const n of ['فهد', 'نورة', 'جدي']) { await fr.fill('#jw-tvname', n); await fr.click('[data-a=tvadd]'); await fr.waitForTimeout(200); }
  const only = async g => { await fr.evaluate(g => { const S = JW_HOST.state(); S.settings.games = [g].concat(S.settings.games.filter(k => k !== g)); S.settings.off = {}; S.settings.games.forEach(k => { if (k !== g) S.settings.off[k] = true; }); S.settings.rounds = 1; S.settings.whLen = 0; S.settings.fdLen = 0; S.settings.duel = false; JW_HOST.core.save(); JW_HOST.render(); }, g); };
  const toPlay = async g => { await only(g); await fr.click('[data-a=start]'); for (let i = 0; i < 60; i++) { const s = await fr.evaluate(() => ({ ph: JW_HOST.state().phase, g: JW_HOST.core.cur() })); if (s.g === g && s.ph === 'play') return; await fr.evaluate(() => { const S = JW_HOST.state(); if (['intro', 'ready', 'board'].includes(S.phase)) JW_HOST.act('skip'); }); await fr.waitForTimeout(200); } };
  const lobby = async () => { await fr.evaluate(() => JW_HOST.act('end-yes')); await fr.waitForTimeout(400); await fr.click('[data-a=lobby]').catch(() => {}); await fr.waitForTimeout(400); };
  const players = () => fr.evaluate(() => JW_HOST.state().players.map(p => p.id));

  // 1) ثبّت الدبّوس: تخمين بعيد برا إطار السؤال (برج إيفل/باريس + دبابيس بأمريكا) لازم يبين ومرقّم
  await toPlay('pin');
  await fr.evaluate(() => { const S = JW_HOST.state(), it = S.item; const ts = [0, 1, 2]; const spots = [[it.lat + 1, it.lon + 1], [40, -100], [-30, 150]]; ts.forEach((t, i) => { S.ans['t' + i] = { v: { lat: spots[i][0], lon: spots[i][1] }, ms: 1000 * (i + 1), stage: 0 }; }); JW_HOST.core.go('reveal'); JW_HOST.render(); });
  await fr.waitForTimeout(500);
  let n = await fr.locator('.jw-pinrev .jw-pins path + circle + text.jw-pn').count(); ok(n === 3, 'الدبابيس الثلاثة مرقّمة على الخريطة (' + n + ')');
  const rows = await fr.$$eval('.jw-pl li', l => l.map(e => ({ n: e.querySelector('.jw-rn').textContent, t: e.textContent, win: e.classList.contains('win') })));
  ok(rows.length === 3 && rows.map(r => r.n).join('') === '123' && rows[0].win, 'القائمة مرتّبة ١٢٣ والأول مميّز: ' + rows.map(r => r.n).join(','));
  ok(rows.every(r => /كم/.test(r.t) && /\+\d/.test(r.t)), 'كل صف فيه مسافة ونقاط');
  ok(await fr.locator('.jw-pinrev .jw-pins text.jw-mt').count() <= 1, 'ما فيه أسماء فوق الخريطة (الأسماء بالقائمة)');
  const inside = await fr.evaluate(() => { const svg = document.querySelector('.jw-pinrev svg.jw-map'), vb = svg.viewBox.baseVal, r = svg.getBoundingClientRect(); return [...svg.querySelectorAll('.jw-pins text.jw-pn')].every(t => { const x = t.getBBox().x + t.getBBox().width / 2, y = t.getBBox().y; return x > vb.x && x < vb.x + vb.width && y > vb.y && y < vb.y + vb.height; }); });
  ok(inside, 'كل رقم دبوس داخل إطار الخريطة');
  await tv.screenshot({ path: '/tmp/r149-pin.png' });
  // دبابيس بنفس المكان ما تتغطى
  await fr.evaluate(() => { const S = JW_HOST.state(), it = S.item; [0, 1, 2].forEach(i => { S.ans['t' + i] = { v: { lat: it.lat + 3, lon: it.lon + 3 }, ms: 1000, stage: 0 }; }); JW_HOST.core.go('play'); JW_HOST.core.go('reveal'); JW_HOST.render(); });
  await fr.waitForTimeout(400);
  const xs = await fr.$$eval('.jw-pinrev .jw-pins text.jw-pn', l => l.map(t => Math.round(t.getBBox().x)));
  ok(xs.length === 3 && new Set(xs).size === 3, 'ثلاث دبابيس بنفس المكان تتفرّق (' + xs.join(',') + ')');
  await lobby();

  // 2) وين حنا؟ و من وين هالطبق؟: أرقام الدبوس = أرقام القائمة
  await toPlay('wh'); const ids = await players();
  await fr.evaluate(ids => { const S = JW_HOST.state(), it = S.item; S.ans[ids[0]] = { lat: it.lat || 30, lon: it.lon || 10, c: it.country, ms: 1000 }; S.ans[ids[1]] = { lat: 10, lon: -40, c: 'BR', ms: 2000 }; S.ans[ids[2]] = { lat: 50, lon: 100, c: 'RU', ms: 3000 }; JW_HOST.core.go('reveal'); JW_HOST.render(); }, ids);
  await fr.waitForTimeout(500);
  const wl = await fr.$$eval('.wh-rev .fd-res li .jw-rn', l => l.map(e => e.textContent)); ok(wl.length >= 2 && wl[0] === '1', 'وين حنا؟ القائمة مرقّمة: ' + wl.join(','));
  await lobby();
  await toPlay('fd1'); const ids2 = await players();
  await fr.evaluate(ids => { const S = JW_HOST.state(), it = S.item; S.ans[ids[0]] = { tries: [{ c: it.c, n: '', km: 0, ok: true }], done: true, ms: 1000 }; S.ans[ids[1]] = { tries: [{ c: 'BR', n: '', km: 9000, ok: false }, { c: 'AR', n: '', km: 9500, ok: false }, { c: 'CL', n: '', km: 9900, ok: false }], done: true, ms: 2000 }; JW_HOST.core.go('reveal'); JW_HOST.render(); }, ids2);
  await fr.waitForTimeout(500);
  const fl = await fr.$$eval('.fd1r .fd-res li .jw-rn', l => l.map(e => e.textContent + (e.classList.contains('ok') ? 'ok' : '')));
  ok(fl[0] === '✓ok' && fl[1] === '2', 'من وين هالطبق؟ الصح ✓ والغلط مرقّم: ' + fl.join(','));
  ok(await fr.locator('.fd1r .jw-pins text.jw-pn').count() === 1, 'دبوس مرقّم واحد (الغلط) والصح على النجمة');
  await lobby();

  // 3) ما فيه تاج لمن ما أخذ نقاط («وش سنة الصورة؟»)
  await toPlay('year');
  await fr.evaluate(() => { const S = JW_HOST.state(); JW_HOST.core.yrOk(1900); JW_HOST.core.go('reveal'); JW_HOST.render(); });
  await fr.waitForTimeout(500);
  const crowns = await fr.$$eval('.jw-nc .nc', l => l.map(e => [e.classList.contains('win'), /\+0\b/.test(e.querySelector('.nc-pts') ? e.querySelector('.nc-pts').textContent : '')]));
  ok(!crowns.some(x => x[0] && x[1]), 'ما فيه 👑 على بطاقة نقاطها ٠');
  ok(errs.length === 0, 'بدون أخطاء صفحة ' + errs.join('|'));
  await b.close(); console.log(f ? f + ' FAIL' : 'ALL OK'); process.exit(f ? 1 : 0);
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
