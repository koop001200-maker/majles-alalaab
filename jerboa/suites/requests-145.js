// طلب 1.45: لمّة — «وش سنة الصورة؟» الكل مع بعض من الجوالات، لاعبين التلفزيون يلعبون كل الألعاب بجوال افتراضي، وزر الشاشة الكاملة ما يكبس
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const errs = [];
  const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce', hasTouch: true }); c.setDefaultTimeout(8000);
  await c.addInitScript(() => { try { localStorage.setItem('majlis_fam_snd', '0'); } catch (e) {} });
  const tv = await c.newPage(); tv.on('pageerror', e => errs.push('tv ' + e.message));
  await tv.goto('file://' + R + '/index.html'); await tv.waitForTimeout(700); await tv.click('#go').then(() => tv.click('#whoskip')); await tv.waitForTimeout(400);
  await tv.locator('a.game[href="jawlat.html"]').click(); await tv.waitForTimeout(1400); await require('../jwopen.js')(tv); const fr = tv.frame({ name: 'majlis-play' });
  const code = await fr.evaluate(() => JW_HOST.state().code);
  const join = async (k, nm) => { const p = await c.newPage(); await p.setViewportSize({ width: 390, height: 844 }); p.on('pageerror', e => errs.push('ph ' + e.message)); await p.goto('file://' + R + '/jawlat.html?room=' + code + '&local=1&p=' + k); await p.waitForTimeout(300); await p.fill('#jn', nm); await p.click('#jf button[type=submit]'); await p.waitForTimeout(400); return p; };
  const st = () => fr.evaluate(() => { const s = JW_HOST.state(); return { ph: s.phase, g: JW_HOST.core.cur(), ans: s.ans, tk: JW_HOST.core.yrTurnKey(), teams: s.players.map(p => [p.name, p.team, !!p.tv]) }; });
  const only = async games => { await fr.evaluate(g => { const S = JW_HOST.state(); S.settings.games = g.concat(S.settings.games.filter(k => g.indexOf(k) < 0)); S.settings.off = {}; S.settings.games.forEach(k => { if (g.indexOf(k) < 0) S.settings.off[k] = true; }); S.settings.rounds = 1; S.settings.yrN = 1; S.settings.yrTimer = 'none'; S.settings.duel = false; JW_HOST.core.save(); JW_HOST.render(); }, games); };
  const to = async (g, ph) => { for (let i = 0; i < 80; i++) { const s = await st(); if (s.g === g && s.ph === ph) return s; await fr.evaluate(([g, ph]) => { const S = JW_HOST.state(); if (['intro', 'ready', 'board', 'reveal'].includes(S.phase) && !(JW_HOST.core.cur() === g && S.phase === ph)) JW_HOST.act('skip'); }, [g, ph]); await fr.waitForTimeout(200); } return st(); };
  const lobby = async () => { await fr.evaluate(() => JW_HOST.act('end-yes')); await fr.waitForTimeout(400); await fr.click('[data-a=lobby]').catch(() => {}); await fr.waitForTimeout(400); };

  // 1) الجوالين يختارون السنة بنفس الوقت
  const p1 = await join(1, 'فهد'), p2 = await join(2, 'نورة');
  let s = await st(); ok(s.teams.length === 2 && s.teams[0][1] !== s.teams[1][1], 'لاعبين بفريقين');
  await only(['year']); await fr.click('[data-a=start]'); await fr.waitForTimeout(300);
  s = await to('year', 'play');
  await p1.waitForSelector('#pyr'); await p2.waitForSelector('#pyr');
  ok(true, 'الجوالين فيهم منزلق السنة بنفس الوقت (بدون دور)');
  ok(s.tk === undefined && /كل واحد يختار السنة من جواله/.test(await fr.textContent('main')), 'التلفزيون: «كل واحد يختار من جواله» وما فيه دور تلفزيون');
  await p2.evaluate(() => { const r = document.querySelector('#pyr'); r.value = 1990; r.dispatchEvent(new Event('input', { bubbles: true })); }); await p2.click('[data-p=yrok]'); await fr.waitForTimeout(400);
  s = await st(); ok(s.ph === 'play' && Object.keys(s.ans).filter(k => /^y/.test(k)).length === 1, 'الثاني أكّد أول — ننتظر الأول');
  await p2.waitForTimeout(200); ok(/وصلت إجابتكم/.test(await p2.textContent('body')) && await p2.locator('#pyr').count() === 0, 'اللي أكّد: «✅ وصلت إجابتكم»');
  await p1.evaluate(() => { const r = document.querySelector('#pyr'); r.value = 1960; r.dispatchEvent(new Event('input', { bubbles: true })); }); await p1.click('[data-p=yrok]');
  s = await to('year', 'reveal'); ok(s.ph === 'reveal', 'الاثنين أكّدوا ← الكشف');
  await lobby();

  // 2) فريق بجوال + فريق تلفزيون: الجوال يختار والتلفزيون بالدور بنفس الوقت
  await p2.close(); await fr.evaluate(() => { const S = JW_HOST.state(); S.players = S.players.filter(p => p.name === 'فهد'); JW_HOST.core.ensureTeams(); JW_HOST.core.save(); JW_HOST.render(); });
  await fr.fill('#jw-tvname', 'جدي'); await fr.click('[data-a=tvadd]'); await fr.waitForTimeout(300);
  s = await st(); const tvT = s.teams.find(t => t[0] === 'جدي'); ok(tvT && tvT[2] && tvT[1] !== s.teams.find(t => t[0] === 'فهد')[1], 'لاعب التلفزيون «جدي» بفريق ثاني');
  ok(/بدون جوال/.test(await fr.getAttribute('#jw-tvname', 'placeholder')), 'خانة الردهة: لاعب بدون جوال (يضاف من التلفزيون)');
  await fr.click('[data-a=start]'); s = await to('year', 'play');
  ok(String(s.tk) === String(tvT[1]), 'الدور على التلفزيون لفريق جدي');
  await p1.bringToFront(); await p1.waitForSelector('#pyr'); ok(true, 'فهد يختار من جواله بنفس الوقت');
  await fr.evaluate(() => JW_HOST.core.yrOk(1975)); await fr.waitForTimeout(300);
  s = await st(); ok(s.ph === 'play', 'التلفزيون أكّد وننتظر الجوال');
  await p1.click('[data-p=yrok]'); s = await to('year', 'reveal'); ok(s.ph === 'reveal', 'الجوال أكّد ← الكشف');
  await lobby();

  // 3) لاعبين التلفزيون بدون أي جوال يلعبون سؤال وجواب بجوال افتراضي
  await p1.close(); await fr.evaluate(() => { const S = JW_HOST.state(); S.players = S.players.filter(p => p.tv); JW_HOST.core.ensureTeams(); JW_HOST.core.save(); JW_HOST.render(); });
  await fr.fill('#jw-tvname', 'سارة'); await fr.click('[data-a=tvadd]'); await fr.waitForTimeout(300);
  await only(['quiz']); ok(await fr.locator('[data-a=start]:not([disabled])').count() === 1, 'البدء متاح بلاعبين تلفزيون بس');
  await fr.click('[data-a=start]'); s = await to('quiz', 'play'); ok(s.g === 'quiz' && s.ph === 'play', 'الخطة ما انقصّت على «وش سنة الصورة؟» — سؤال وجواب شغّال');
  const dock = await fr.$$eval('.jw-vpd [data-a=vp]', x => x.map(e => e.textContent.trim()));
  ok(dock.length === 2 && dock.some(t => /جدي/.test(t)) && dock.some(t => /سارة/.test(t)), 'أزرار «🎮» للاعبين التلفزيون: ' + dock.join(' · '));
  await fr.click('.jw-vpd [data-a=vp]:has-text("جدي")');
  await fr.waitForSelector('#jw-vp iframe'); const vf = fr.childFrames().find(x => /tvp=/.test(x.url()));
  ok(!!vf, 'الجوال الافتراضي انفتح فوق التلفزيون');
  await vf.waitForSelector('[data-p=opt]', { timeout: 6000 }).catch(() => {});
  const nOpt = await vf.locator('[data-p=opt]').count(); ok(nOpt >= 2, 'الجوال الافتراضي فيه خيارات السؤال (' + nOpt + ')');
  ok(await vf.locator('[data-p=fs]').count() === 0, 'ما فيه زر شاشة كاملة داخل الجوال الافتراضي');
  const box = await fr.$eval('#jw-vp .vp-in', e => { const r = e.getBoundingClientRect(); return [r.width, r.height]; });
  ok(box[0] > 300 && box[1] > 500, 'مقاس الجوال الافتراضي ' + box.map(Math.round).join('×'));
  await tv.screenshot({ path: '/tmp/r145-vp.png' });
  await vf.click('[data-p=opt] >> nth=0'); await fr.waitForTimeout(500);
  s = await st(); const jid = await fr.evaluate(() => JW_HOST.state().players.find(p => p.name === 'جدي').id);
  ok(!!s.ans[jid], 'إجابة جدي وصلت المحرك من الجوال الافتراضي');
  await fr.click('#jw-vp [data-vpx]'); await fr.waitForTimeout(200);
  ok(await fr.locator('#jw-vp').count() === 0 && /✅/.test(await fr.textContent('.jw-vpd [data-a=vp]:has-text("جدي")')), 'رجوع للتلفزيون + ✅ على جدي');
  ok((await st()).ph === 'play', 'ننتظر سارة قبل الكشف');
  await fr.click('.jw-vpd [data-a=vp]:has-text("سارة")'); await fr.waitForSelector('#jw-vp iframe');
  const vf2 = fr.childFrames().find(x => /tvp=/.test(x.url()) && /%D8%B3%D8%A7%D8%B1%D8%A9|سارة/.test(x.url()));
  await vf2.waitForSelector('[data-p=opt]', { timeout: 6000 }); await vf2.click('[data-p=opt] >> nth=1');
  s = await to('quiz', 'reveal'); ok(s.ph === 'reveal', 'الاثنين جاوبوا ← الكشف');
  await fr.waitForTimeout(400); ok(await fr.locator('.jw-vpd').count() === 0, 'أزرار الجوال الافتراضي تختفي بالكشف');
  await tv.keyboard.press('Escape'); await fr.waitForTimeout(150);
  if (await fr.locator('#jw-vp').count()) { await fr.click('#jw-vp [data-vpx]'); }
  await lobby();

  // 4) الشاشة الكاملة: زر الخروج قصير وما ينقص نصه
  await fr.evaluate(() => document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}));
  const fsInfo = async () => fr.evaluate(() => [...document.querySelectorAll('[data-a=fs]')].map(e => ({ t: e.textContent.trim(), clip: e.scrollWidth > e.clientWidth + 1, aria: e.getAttribute('aria-label') })));
  await fr.evaluate(() => document.dispatchEvent(new Event('fullscreenchange'))); await fr.waitForTimeout(200);
  const fi = await fsInfo(); ok(fi.length >= 1 && fi.every(x => !x.clip), 'أزرار الشاشة الكاملة ما ينقص نصها: ' + fi.map(x => x.t).join(' | '));

  ok(errs.length === 0, 'ما فيه أخطاء صفحات ' + errs.join(' | '));
  await b.close(); console.log(f ? 'FAILS ' + f : 'all passed'); process.exit(f ? 1 : 0);
})();
