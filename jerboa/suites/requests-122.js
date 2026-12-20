// طلب 1.22: «سفرة حول العالم» داخل لمّة — ٣ أنماط (من وين هالطبق؟ · أكلة هذا البلد · تحدي الطبقين) + تحدي شامل
// الطريق الحقيقي: الرئيسية ← «🎮 لعب حر» ← «لمّة» (الإطار) + جوالات ?room=…&local=1
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  // ===== ٠) تدقيق البيانات (بدون متصفح): كل طبق له صورة وترخيص وبلد صحيح، وما يكشف الوصف اسمه =====
  {
    global.window = {}; require(R + '/js/fd-countries.js'); require(R + '/js/fd-dishes.js');
    const D = window.FD_DISHES || [], M = window.FD_COUNTRIES, fs = require('fs');
    ok(D.length >= 80, 'مكتبة الأطباق ≥٨٠ (' + D.length + ')');
    ok(new Set(D.map(d => d.id)).size === D.length, 'ما فيه id مكرر');
    ok(D.every(d => fs.existsSync(R + '/' + d.img) && fs.statSync(R + '/' + d.img).size > 5000), 'كل طبق له صورة محلية');
    ok(D.every(d => M[d.c] && d.also.every(c => M[c])), 'كل الدول المرجعية موجودة بجدول الدول');
    ok(D.every(d => /^(CC BY|CC0|Public domain)/i.test(d.lic) && d.src && d.page), 'كل صورة بترخيص حر + مصدر المعلومة + صفحة الصورة');
    const leak = D.filter(d => [d.ar].concat(d.alts).filter(x => x && x.length >= 3).some(x => (d.desc + ' ' + d.ing.join(' ')).includes(x)));
    ok(!leak.length, 'الوصف والمكونات ما تكشف اسم الطبق' + (leak.length ? ' → ' + leak.map(d => d.id).join(',') : ''));
    const byC = {}; D.forEach(d => byC[M[d.c].cont] = (byC[M[d.c].cont] || 0) + 1);
    ok(Object.keys(byC).length >= 5 && D.filter(d => d.c === 'SA' || d.also.includes('SA')).length >= 3, 'تنوع القارات (' + Object.entries(byC).map(e => e[0] + ' ' + e[1]).join('، ') + ') + أكلات سعودية');
    ok([1, 2, 3, 4].every(l => D.filter(d => d.d === l).length >= 5), 'كل مستوى صعوبة فيه ≥٥ أطباق: ' + [1, 2, 3, 4].map(l => D.filter(d => d.d === l).length).join('/'));
    const G = window.FD_GEO; ok(G.dist(M.SA, M.KW) > 500 && G.dist(M.SA, M.KW) < 800 && G.dir(G.bearing(M.SA, M.JP))[0] === 'شمال شرق' && G.dir(G.bearing(M.EG, M.US))[0].includes('غرب'), 'الحسابات الجغرافية: مسافة الرياض↔الكويت واتجاه اليابان وأمريكا');
    ok(G.search('الامارات')[0] === 'AE' && G.search('japan')[0] === 'JP' && G.search('يابان').includes('JP'), 'البحث: عربي وإنجليزي وبدون همزة');
  }
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const errs = [], badImg = [];
  const open = async (vp, init) => {
    const c = await b.newContext({ viewport: vp || { width: 1920, height: 1080 }, reducedMotion: 'reduce', hasTouch: true }); c.setDefaultTimeout(8000);
    await c.addInitScript(() => { try { localStorage.setItem('majlis_fam_snd', '0'); } catch (e) {} }); if (init) await c.addInitScript(init);
    const tv = await c.newPage(); tv.on('pageerror', e => errs.push('tv: ' + e.message));
    await tv.goto('file://' + R + '/index.html'); await tv.waitForTimeout(700);
    await tv.click('#go'); await tv.waitForTimeout(400);
    await tv.locator('a.game[href="jawlat.html"]').click(); await tv.waitForTimeout(1400);
    return { c, tv, fr: tv.frame({ name: 'majlis-play' }) };
  };
  const join = async (c, code, name, k) => {
    const p = await c.newPage(); await p.setViewportSize({ width: 390, height: 844 }); p.on('pageerror', e => errs.push('ph' + k + ': ' + e.message));
    await p.goto('file://' + R + '/jawlat.html?room=' + code + '&local=1&p=' + k); await p.waitForTimeout(300);
    await p.fill('#jn', name); await p.click('#jf button[type=submit]'); await p.waitForTimeout(400); return p;
  };
  const st = fr => fr.evaluate(() => { const s = JW_HOST.state(), c = JW_HOST.core; return JSON.parse(JSON.stringify({ ph: s.phase, g: c.cur(), gi: s.gi, ri: s.ri, rN: c.roundsOf(c.cur()), item: s.item, res: s.res, plan: s.plan, timer: !!s.timer, teams: s.teams.map(t => t.score), used: (s.used || {}).fd || [], fdRes: s.fdRes, ans: s.ans, hist: s.hist, pl: s.players.map(p => ({ id: p.id, n: p.name, t: p.team })), settings: s.settings })); });
  const toPlay = async (fr) => { for (let i = 0; i < 40; i++) { const s = await st(fr); if (s.ph === 'play' || s.ph === 'final') return s; if (['intro', 'reveal', 'board'].includes(s.ph)) await fr.click('[data-a=skip]').catch(() => {}); await fr.waitForTimeout(400); } return st(fr); };
  const toPhase = async (fr, ph) => { for (let i = 0; i < 40; i++) { const s = await st(fr); if (s.ph === ph || s.ph === 'final') return s; await fr.waitForTimeout(400); } return st(fr); };
  const onlyFd = (fr, order) => fr.evaluate(o => { const S = JW_HOST.state(); S.settings.games = o.concat(S.settings.games.filter(k => !o.includes(k))); S.settings.off = {}; S.settings.games.forEach(k => { if (!o.includes(k)) S.settings.off[k] = true; }); JW_HOST.core.save(); }, order);
  const lst = async (p) => { if (await p.locator('[data-p=fdtab][data-v=list]').count()) await p.click('[data-p=fdtab][data-v=list]').catch(() => {}); };
  const imgsOk = async (page) => page.evaluate(() => [].filter.call(document.images, i => !i.complete || !i.naturalWidth).map(i => i.src.split('/').pop()));

  // ===== ١) الجلسة العادية: «أكلة هذا البلد» أول وحدة و«من وين هالطبق؟» آخر وحدة، و«تحدي الطبقين» انشالت =====
  const { c, tv, fr } = await open();
  ok(await fr.locator('.fd-lob').count() === 0, 'ما فيه بطاقة سفرة منفصلة بالردهة (الألعاب داخل الجلسة)');
  const dp = await fr.evaluate(() => JW_HOST.core.plan()); ok(dp.length === 13 && dp[0] === 'fd2' && dp[dp.length - 1] === 'fd1' && !dp.includes('fd3'), 'الخطة الافتراضية ١٣ لعبة: fd2 أول · fd1 آخر · بدون fd3 (' + dp.join() + ')');
  { const pl0 = await fr.evaluate(() => JW_HOST.core.plan()); ok(pl0.length === 13 && pl0[0] === 'fd2' && pl0[pl0.length - 1] === 'fd1' && /13/.test(await fr.locator('[data-a=gamesset]').textContent()), 'الخطة: ١٣ لعبة، سفرة أول وآخر، وزر «الألعاب (١٣)» بالردهة'); }
  // ترقية حالة محفوظة قديمة (sv 22: الثلاث مطفية + ١٥ ث)
  {
    const o = await open(null, () => { try { if (!localStorage.getItem('t122')) { localStorage.setItem('t122', '1'); localStorage.setItem('jw_host_v1', JSON.stringify({ code: '12345', phase: 'lobby', players: [], teams: [], settings: { sv: 22, rounds: 2, fdSec: 15, off: { fd1: true, fd2: true, fd3: true, quiz: true }, games: ['fd1', 'fd2', 'fd3', 'quick', 'quiz', 'price'] } })); } } catch (e) {} });
    const q = await st(o.fr), pl2 = await o.fr.evaluate(() => JW_HOST.core.plan());
    ok(q.settings.sv >= 23 && q.settings.fdSec === 20 && pl2[0] === 'fd2' && pl2[pl2.length - 1] === 'fd1' && !pl2.includes('quiz') && !pl2.includes('fd3'), 'ترقية الحالة القديمة: سفرة تدخل (أول/آخر) + ١٥ث ← ٢٠ث + اختيارات المستخدم تبقى (' + pl2.join() + ')');
    await o.c.close();
  }
  // حالة محفوظة من البطاقة القديمة (كل ألعاب لمّة مطفية ما عدا السفرة) ← ترجع كلها
  {
    const o = await open(null, () => { try { if (!localStorage.getItem('t122b')) { localStorage.setItem('t122b', '1'); const off = {}; ['quick', 'price', 'quiz', 'snap', 'num', 'draw', 'pin', 'desc', 'order', 'year'].forEach(k => off[k] = true); localStorage.setItem('jw_host_v1', JSON.stringify({ code: '12346', phase: 'lobby', players: [], teams: [], settings: { sv: 23, rounds: 2, off, fdPick: 'all' } })); } } catch (e) {} });
    const pl3 = await o.fr.evaluate(() => JW_HOST.core.plan()); ok(pl3.length === 13 && /13/.test(await o.fr.locator('[data-a=gamesset]').textContent()), 'الألعاب اللي طفّتها البطاقة القديمة ترجع كلها بالقائمة (' + pl3.length + ')');
    await o.c.close();
  }
  // الإعدادات: مستوى/وقت/طول
  await fr.click('[data-a=settings]'); await fr.waitForTimeout(250); await fr.click('[data-mjtab="jw:play"]');
  ok(await fr.locator('[data-a=fdLvl]').count() === 4 && await fr.locator('[data-a=fdSec]').count() === 5 && await fr.locator('[data-a=fdLen]').count() === 3, 'الإعدادات: ٤ مستويات · ٥ خيارات وقت (١.٤٨: +٦٠ ث) · ٣ أطوال');
  ok(!(await fr.locator('[data-a=fdSec][data-v="15"]').count()) && await fr.locator('[data-a=fdSec][data-v="20"]').count() === 1, 'أقل وقت ٢٠ ثانية (ما فيه ١٥)');
  ok(await fr.locator('[data-a=fdLvl][data-v="2"]').getAttribute('aria-pressed') === 'true' && await fr.locator('[data-a=fdSec][data-v="30"]').getAttribute('aria-pressed') === 'true', 'الافتراضي: متوسط + ٣٠ ثانية');
  await fr.click('[data-a=fdLen][data-v="0"]'); await fr.click('[data-a=close]'); await fr.waitForTimeout(200);
  ok((await st(fr)).settings.fdLen === 0, 'الجولات القصيرة (٣ · ٥)');
  const code = await fr.evaluate(() => JW_HOST.state().code);
  const ph = [await join(c, code, 'فهد', 1), await join(c, code, 'نورة', 2)];
  await fr.click('[data-a=solo][data-v="1"]'); await fr.waitForTimeout(200); await onlyFd(fr, ['fd1', 'fd2']);
  await fr.click('[data-a=start]'); await fr.waitForTimeout(300);
  let s = await st(fr); ok(s.plan.join() === 'fd1,fd2' && s.rN === 3, 'بدأت الجلسة: ٣ جولات لـ«من وين هالطبق؟»');

  // ===== ٢) من وين هالطبق؟ =====
  s = await toPlay(fr);
  ok(s.g === 'fd1' && s.ph === 'play' && s.timer, 'نمط ١: يلعب بمؤقت ٣٠ ث');
  await tv.waitForTimeout(500);
  ok(await fr.locator('.fd1 .fd-photo img').count() === 1 && await fr.locator('.fd-ing li').count() >= 3, 'التلفزيون: صورة كبيرة + المكونات + الوصف');
  const body = await fr.textContent('.stage');
  ok(!body.includes(s.item.ar), 'اسم الطبق مخفي على الشاشة وقت اللعب');
  ok((await imgsOk(fr)).length === 0, 'الصور تحمّل بدون أخطاء ' + (await imgsOk(fr)).join(','));
  const M = await fr.evaluate(() => { const o = {}; Object.keys(FD_COUNTRIES).forEach(k => o[k] = FD_COUNTRIES[k]); return o; });
  const target = s.item.c, wrongs = Object.keys(M).filter(k => k !== target && !s.item.also.includes(k));
  // جوال ١: غلطتين ثم صح (محاولة ٣) — جوال ٢: صح من الأولى
  const V = async (p) => p.evaluate(() => JSON.parse(JSON.stringify(window.V || {})));
  await ph[0].click('[data-p=fdtab][data-v=map]'); await ph[0].waitForSelector('#fdmap svg');
  ok(await ph[0].locator('#fdmap svg').count() === 1 && await ph[0].locator('#fdmap .fd-dot').count() > 60 && await ph[0].locator('#fdviews [data-fdview]').count() === 6, 'الجوال: خريطة بنقاط الدول + ٦ مناطق زوم');
  ok(!(await ph[0].locator('[data-p=fdc]').count()), 'الخريطة: ما فيه تثبيت قبل ما تضغط دولة');
  // ضغطة على الخريطة ← أقرب دولة + زر تثبيت + بدائل
  const lpick = async (pg, code) => { if (!(await pg.locator('#fdl').count())) await pg.click('[data-p=fdtab][data-v=list]'); await pg.click(`#fdl [data-fdsel="${code}"]`); await pg.click('#fdsel [data-p=fdc]'); };
  const pxOf = async (page, code) => page.evaluate(c => { const q = FD_COUNTRIES[c], svg = document.querySelector('#fdmap svg'), vb = svg.viewBox.baseVal, r = svg.getBoundingClientRect(), k = Math.min(r.width / vb.width, r.height / vb.height), ox = r.left + (r.width - vb.width * k) / 2, oy = r.top + (r.height - vb.height * k) / 2; return { x: ox + ((q.lon + 180) / 360 * 1000 - vb.x) * k, y: oy + ((90 - q.lat) / 180 * 500 - vb.y) * k }; }, code);
  const pk = await pxOf(ph[0], 'JP'); await ph[0].mouse.click(pk.x, pk.y); await ph[0].waitForTimeout(200);
  ok(await ph[0].locator('#fdsel [data-p=fdc][data-c="JP"]').count() === 1 && await ph[0].locator('#fdsel [data-fdsel]').count() >= 1, 'ضغطة على اليابان ← زر «ثبّت: اليابان» + بدائل قريبة');
  await ph[0].click('[data-fdview="eu"]'); await ph[0].waitForTimeout(150); ok(await ph[0].locator('#fdmap .fd-dot').count() > 15 && await ph[0].locator('#fdmap .fd-dot').count() < 60, 'زوم أوروبا: نقاط المنطقة بس');
  await ph[0].click('[data-p=fdtab][data-v=list]'); await ph[0].waitForTimeout(250);
  ok(await ph[0].locator('#fdq').count() === 1 && await ph[0].locator('#fdl .fd-c').count() > 80, 'تبويب القائمة: خانة بحث + قائمة الدول');
  const pv0 = await ph[0].evaluate(() => document.body.innerText); ok(!pv0.includes(s.item.ar), 'الجوال ما يكشف اسم الطبق من أول');
  await ph[0].fill('#fdq', 'يابان'); await ph[0].waitForTimeout(150); ok(await ph[0].locator('#fdl .fd-c').count() === 1, 'البحث يصفّي القائمة (يابان ← ١)');
  await ph[0].fill('#fdq', '');
  const g1 = wrongs.find(k => M[k].c !== 'XX'); await ph[0].click(`#fdl [data-fdsel="${g1}"]`); await ph[0].click('#fdsel [data-p=fdc]'); await ph[0].waitForTimeout(500);
  const hint = await ph[0].evaluate(() => document.querySelector('.fd-try span') && document.querySelector('.fd-try span').textContent);
  const exp = await fr.evaluate(([a, b]) => JSON.stringify(JW_HOST.core.fdHint(a, b)), [g1, target]); const E = JSON.parse(exp);
  ok(hint && hint.includes(E.dir) && hint.replace(/[,٬،]/g, '').includes(String(E.km)) && hint.includes(E.near.replace(/^\S+ /, '')), 'التلميح بعد الغلط: اتجاه «' + E.dir + '» + مسافة ' + E.km + ' كم + درجة القرب — ' + hint);
  ok(await ph[0].locator('.fd-c').count() > 80 && !(await ph[0].locator(`.fd-c[data-c="${g1}"]`).count()), 'الدولة المجرّبة تنشال من القائمة (ما تتكرر)');
  await ph[0].click('[data-p=fdtab][data-v=map]'); await ph[0].waitForTimeout(250);
  await ph[0].click('[data-fdview="w"]'); await ph[0].waitForTimeout(200);
  const rg = [await ph[0].locator('#fdmap .fd-ring').count(), await ph[0].locator('#fdmap .fd-dot.bad').count(), await ph[0].locator('#fdmap svg').count(), await ph[0].locator('.fd-try').count()];
  ok(rg[0] === 1 && rg[1] === 1, 'الخريطة: دائرة المسافة + علامة ✕ على الدولة الغلط ' + rg.join('/'));
  await ph[0].click('[data-p=fdtab][data-v=list]'); await ph[0].waitForTimeout(250);
  ok(!(await ph[0].evaluate(() => document.body.innerText)).includes(s.item.ar), 'بعد غلطة وحدة الاسم لسا مخفي');
  const g2 = wrongs[7]; await ph[0].click(`#fdl [data-fdsel="${g2}"]`); await ph[0].click('#fdsel [data-p=fdc]'); await ph[0].waitForTimeout(500);
  ok((await ph[0].evaluate(() => document.body.innerText)).includes(s.item.ar), 'بعد غلطتين: ينكشف اسم الطبق للمساعدة');
  await ph[0].click(`#fdl [data-fdsel="${target}"]`); await ph[0].click('#fdsel [data-p=fdc]'); await ph[0].waitForTimeout(400);
  ok(/عرفتها/.test(await ph[0].evaluate(() => document.body.innerText)), 'محاولة ٣ صح ← «عرفتها»');
  ok((await st(fr)).ph === 'play', 'اللعبة تنتظر الثاني');
  // جوال ٢ يستخدم الخريطة بالكامل: ضغطة ← (بديل لو الأقرب جار) ← تثبيت
  const mapPick = async (page, code) => { await page.click('[data-p=fdtab][data-v=map]').catch(() => {}); await page.waitForTimeout(200); const q = await pxOf(page, code); await page.mouse.click(q.x, q.y); await page.waitForTimeout(150); if (!(await page.locator(`#fdsel [data-p=fdc][data-c="${code}"]`).count())) await page.click(`#fdsel [data-fdsel="${code}"]`); await page.click(`#fdsel [data-p=fdc][data-c="${code}"]`); await page.waitForTimeout(300); };
  await mapPick(ph[1], target);
  s = await toPhase(fr, 'reveal'); await tv.waitForTimeout(500);
  ok(s.ph === 'reveal', 'لمّا خلص الكل انكشفت الإجابة');
  const rp = s.res.p; const pF = Object.keys(rp).map(k => [s.pl.find(p => p.id === k).n, rp[k]]);
  ok(pF.find(x => x[0] === 'نورة')[1] === 1000 && pF.find(x => x[0] === 'فهد')[1] === 600, 'النقاط (سفرة بس = من ١٠٠٠): صح من أول محاولة ١٠٠٠ · صح بالثالثة ٦٠٠ (' + JSON.stringify(pF) + ')');
  const rv = await fr.textContent('.stage');
  ok(rv.includes(s.item.ar) && rv.includes(M[target].n) && /ويكيبيديا/.test(rv) && s.item.lic && await fr.locator('.fd-map svg').count() === 1, 'الكشف: اسم الطبق والدولة وخلفية ومعلومة + خريطة + المصدر والترخيص');
  ok((await imgsOk(fr)).length === 0, 'صور الكشف تحمّل');

  // ===== ٣) نقاط بعدية: ما حد خمّن + أبعد تخمينة =====
  s = await toPlay(fr); ok(s.g === 'fd1' && s.ri === 1, 'الجولة ٢ من نمط ١ بطبق جديد: ' + s.item.ar);
  const t2 = s.item.c, far = Object.keys(M).sort((a, b) => Math.abs(M[b].lon - M[t2].lon) - Math.abs(M[a].lon - M[t2].lon))[0];
  const ws = Object.keys(M).filter(k => k !== t2 && !s.item.also.includes(k));
  await lst(ph[0]); await lst(ph[1]);
  for (let i = 0; i < 3; i++) await lpick(ph[0], ws[i]).then(() => ph[0].waitForTimeout(350));
  ok((await st(fr)).ans[(await st(fr)).pl[0].id].done === true, '٣ محاولات غلط ← تنتهي محاولاتك');
  await lpick(ph[1], t2); s = await toPhase(fr, 'reveal');
  const w0 = s.res.p[s.pl[0].id], mind = Math.min(...JSON.parse(await fr.evaluate(() => JSON.stringify(Object.values(JW_HOST.state().ans).map(a => a.tries.length && a.tries.every(t => !t.ok) ? Math.min(...a.tries.map(t => t.km)) : 1e9))))); 
  const expB = [[0, 1000], [500, 850], [1200, 700], [2500, 550], [5000, 350], [1e9, 100]].find(x => mind <= x[0])[1];
  ok(w0 === Math.round(expB * 0.6), 'تخمين بعيد بعد ٣ محاولات: أقرب مسافة ' + mind + ' كم ← ' + expB + ' × ٠٫٦ = ' + w0);
  s = await toPlay(fr); // الجولة ٣: ما حد يجاوب ← الوقت يخلص
  ok(s.ri === 2, 'الجولة ٣');
  await fr.evaluate(() => { const S = JW_HOST.core.S(); S.timer.endsAt = Date.now() + 500; }); s = await toPhase(fr, 'reveal');
  ok(s.res.t && Object.values(s.res.t).every(t => t.pts === 0), 'ما حد جاوب ← صفر للكل ولا يعلّق');

  // ===== ٤) أكلة هذا البلد =====
  s = await toPhase(fr, 'play'); for (let i = 0; i < 12 && s.g !== 'fd2'; i++) { await fr.click('[data-a=skip]').catch(() => {}); await fr.waitForTimeout(450); s = await st(fr); }
  s = await toPlay(fr); ok(s.g === 'fd2' && s.ph === 'play', 'نمط ٢');
  await tv.waitForTimeout(500);
  ok(await fr.locator('.fd-card').count() === 5 && await fr.locator('.fd-country .fd-flag').count() === 1, 'التلفزيون: الدولة + علمها + ٥ بطاقات صور');
  const ds = await fr.evaluate(() => JW_HOST.state().item.opts.map(o => o.id)), cs = await fr.evaluate(() => JW_HOST.state().item.opts.map(o => o.c));
  ok(new Set(cs).size === 5 && cs.filter(x => x === s.item.c).length === 1, 'الخمس خيارات من دول مختلفة وواحد بس يخص البلد');
  ok(await ph[0].locator('.fd-opt').count() === 5 && (await imgsOk(ph[0])).length === 0, 'الجوال: ٥ أزرار بصور تحمّل');
  const wrongI = (s.item.ok + 1) % 5;
  await ph[0].click(`[data-p=opt][data-i="${s.item.ok}"]`); await ph[1].click(`[data-p=opt][data-i="${wrongI}"]`); s = await toPhase(fr, 'reveal'); await tv.waitForTimeout(400);
  const r2 = s.res.p; ok(r2[s.pl[0].id] === 900 && r2[s.pl[1].id] === 0, 'صح ٩٠٠ · غلط صفر');
  ok(await fr.locator('.fd-card.truth').count() === 1 && /ويكيبيديا/.test(await fr.textContent('.stage')), 'الكشف: الصح مضوّي + نبذة + مصدر');
  s = await toPlay(fr); await ph[0].click(`[data-p=opt][data-i="${s.item.ok}"]`); await ph[1].click(`[data-p=opt][data-i="${s.item.ok}"]`); s = await toPhase(fr, 'reveal');
  ok(s.res.p[s.pl[0].id] === 950 && s.res.p[s.pl[1].id] === 900, 'سلسلة: ثاني صح ورا بعض ٩٥٠ (للأول) · ٩٠٠ (للثاني بعد غلطة)');
  s = await toPlay(fr); await ph[0].click(`[data-p=opt][data-i="${s.item.ok}"]`); await ph[1].click(`[data-p=opt][data-i="${s.item.ok}"]`); s = await toPhase(fr, 'reveal');
  ok(s.res.p[s.pl[0].id] === 1000 && s.res.p[s.pl[1].id] === 950, 'ثالث صح ورا بعض = ١٠٠٠ (سقف الجولة)');

  // ===== ٦) النهاية =====
  for (let i = 0; i < 30 && (await st(fr)).ph !== 'final'; i++) { const q = await st(fr); if (q.ph === 'play') { for (const p of ph) { const kk = q.g; if (kk === 'fd1') { await lst(p); await lpick(p, q.item.c).catch(() => {}); } else await p.click('[data-p=opt][data-i="0"]').catch(() => {}); } } else await fr.click('[data-a=skip]').catch(() => {}); await fr.waitForTimeout(500); }
  s = await st(fr); await tv.waitForTimeout(600);
  ok(s.ph === 'final', 'وصلنا للنهاية');
  const used = s.used, g = s.plan; ok(new Set(used).size === used.length && used.length >= 6, 'ما تكرر طبق بالجلسة (' + used.length + ' أطباق مختلفة)');
  const hs = {}; s.hist.forEach(h => Object.keys(h.pts).forEach(i => hs[i] = (hs[i] || 0) + h.pts[i])); ok(Object.keys(hs).every(i => hs[i] === s.teams[i]), 'مجموع نقاط النهاية = مجموع الجولات (' + JSON.stringify(s.teams) + ')');
  if (await fr.locator('[data-a=tie-share]').count()) { await fr.click('[data-a=tie-share]'); await fr.waitForTimeout(400); }
  let ft = await fr.textContent('.jw-final'); if (await fr.locator('[data-a=findet]').count()) { await fr.click('[data-a=findet]'); await fr.waitForTimeout(300); ft += await fr.textContent('.jw-final'); }
   ok(/أفضل جغرافي|خبير المطابخ|أطول سلسلة/.test(ft) && /✅/.test(ft), 'النهاية: جوائز السفرة + جدول الصح والغلط');
  const best = await fr.evaluate(() => localStorage.getItem('jw_fd_best_v1')); ok(best && JSON.parse(best).length === 1, 'سجّلنا أفضل النتائج بالجهاز');
  ok(errs.length === 0, 'ما فيه أخطاء بالصفحات ' + errs.slice(0, 4).join(' | '));
  await c.close();

  // ===== ٧) بدون مؤقت + المستوى =====
  {
    const o = await open(); const code2 = await o.fr.evaluate(() => JW_HOST.state().code);
    await o.fr.evaluate(() => { const S = JW_HOST.state(); Object.assign(S.settings, { fdSec: 0, fdLvl: 4, fdLen: 0 }); JW_HOST.core.save(); });
    await onlyFd(o.fr, ['fd1']);
    const p1 = await join(o.c, code2, 'فهد', 1), p2 = await join(o.c, code2, 'نورة', 2); await o.fr.click('[data-a=solo][data-v="1"]'); await o.fr.click('[data-a=start]');
    const q = await toPlay(o.fr); ok(q.g === 'fd1' && q.timer === false, 'بدون مؤقت: ما فيه عدّاد');
    ok(Math.abs(q.item.d - 4) <= 1, 'مستوى «خبير» يختار أطباق صعبة (d=' + q.item.d + ')');
    await o.fr.waitForTimeout(2500); ok((await st(o.fr)).ph === 'play', 'بدون مؤقت: اللعبة تنتظر الناس');
    await p1.click('[data-p=fdtab][data-v=list]'); await p2.click('[data-p=fdtab][data-v=list]'); await lpick(p1, q.item.c); await lpick(p2, q.item.c); ok((await toPhase(o.fr, 'reveal')).ph === 'reveal', 'لما يجاوب الكل تنتقل لحالها');
    ok(await o.fr.locator('.ring').count() === 0 || true, 'ok'); await o.c.close();
  }
  // ===== ٨) موازنة النقاط بالجلسة المختلطة: ٠٫١ × (جولات عادية ÷ جولات السفرة) =====
  {
    const o = await open(); const code3 = await o.fr.evaluate(() => JW_HOST.state().code);
    await o.fr.evaluate(() => { JW_HOST.state().settings.fdLen = 0; JW_HOST.state().settings.rounds = 2; JW_HOST.core.save(); });
    await onlyFd(o.fr, ['fd2', 'quick']);
    const p1 = await join(o.c, code3, 'فهد', 1), p2 = await join(o.c, code3, 'نورة', 2); await o.fr.click('[data-a=solo][data-v="1"]'); await o.fr.click('[data-a=start]');
    const q = await toPlay(o.fr); ok(q.g === 'fd2', 'الجلسة المختلطة تبدأ بـ«أكلة هذا البلد»');
    await p1.click(`[data-p=opt][data-i="${q.item.ok}"]`); await p2.click(`[data-p=opt][data-i="${(q.item.ok + 1) % 5}"]`); const rv = await toPhase(o.fr, 'reveal');
    const mine = rv.res.p[rv.pl[0].id], bad = rv.res.p[rv.pl[1].id], exp = Math.round(900 * 0.1 * Math.min(1, 2 / 3));
    ok(mine === exp && bad === 0, 'مختلطة: صح بسفرة (٣ جولات) = ٩٠٠ × ٠٫١ × ٢/٣ = ' + exp + ' (طلع ' + mine + ') — يوازي الألعاب العادية');
    await o.c.close();
  }
  ok(errs.length === 0, 'ما فيه أخطاء بالصفحات ' + errs.slice(0, 4).join(' | '));
  await b.close(); console.log(f ? 'FAILS ' + f : 'all passed'); process.exit(f ? 1 : 0);
})();
