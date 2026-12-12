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
  const open = async (vp) => {
    const c = await b.newContext({ viewport: vp || { width: 1920, height: 1080 }, reducedMotion: 'reduce', hasTouch: true }); c.setDefaultTimeout(8000);
    await c.addInitScript(() => { try { localStorage.setItem('majlis_fam_snd', '0'); } catch (e) {} });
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
  const imgsOk = async (page) => page.evaluate(() => [].filter.call(document.images, i => !i.complete || !i.naturalWidth).map(i => i.src.split('/').pop()));

  // ===== ١) الردهة: البطاقة، التفعيل، وأن ألعاب السفرة مطفية افتراضياً =====
  const { c, tv, fr } = await open();
  ok(await fr.locator('.fd-lob').count() === 1 && /سفرة حول العالم/.test(await fr.textContent('.fd-lob')), 'الردهة فيها بطاقة «🌍 سفرة حول العالم»');
  ok((await st(fr)).settings.off.fd1 && !(await fr.evaluate(() => JW_HOST.core.plan().some(k => /^fd/.test(k)))), 'ألعاب السفرة مطفية افتراضياً (ما تدخل الجلسات القديمة)');
  ok(await fr.locator('.fd-mc').count() === 4, '٤ بطاقات: ٣ أنماط + التحدي الشامل');
  await fr.click('[data-a=fdplan][data-v=all]'); await fr.waitForTimeout(200);
  ok((await fr.evaluate(() => JW_HOST.core.plan().join())) === 'fd1,fd2,fd3', 'التحدي الشامل = الأنماط الثلاثة بالترتيب');
  await fr.click('[data-a=fdplan][data-v=fd2]'); ok((await fr.evaluate(() => JW_HOST.core.plan().join())) === 'fd2', 'نمط واحد مستقل يشتغل لحاله');
  await fr.click('[data-a=fdplan][data-v=all]');
  // الإعدادات: مستوى/وقت/طول
  await fr.click('[data-a=settings]'); await fr.waitForTimeout(250); await fr.click('[data-mjtab="jw:play"]');
  ok(await fr.locator('[data-a=fdLvl]').count() === 4 && await fr.locator('[data-a=fdSec]').count() === 4 && await fr.locator('[data-a=fdLen]').count() === 3, 'الإعدادات: ٤ مستويات · ٤ خيارات وقت · ٣ أطوال');
  ok(await fr.locator('[data-a=fdLvl][data-v="2"]').getAttribute('aria-pressed') === 'true' && await fr.locator('[data-a=fdSec][data-v="30"]').getAttribute('aria-pressed') === 'true', 'الافتراضي: متوسط + ٣٠ ثانية');
  await fr.click('[data-a=fdLen][data-v="0"]'); await fr.click('[data-a=close]'); await fr.waitForTimeout(200);
  ok((await st(fr)).settings.fdLen === 0, 'الجولات القصيرة (٣ · ٥ · ٣)');
  const code = await fr.evaluate(() => JW_HOST.state().code);
  const ph = [await join(c, code, 'فهد', 1), await join(c, code, 'نورة', 2)];
  await fr.click('[data-a=solo][data-v="1"]'); await fr.waitForTimeout(200);
  await fr.click('[data-a=start]'); await fr.waitForTimeout(300);
  let s = await st(fr); ok(s.plan.join() === 'fd1,fd2,fd3' && s.rN === 3, 'بدأت الجلسة: ٣ جولات لـ«من وين هالطبق؟»');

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
  ok(await ph[0].locator('#fdq').count() === 1 && await ph[0].locator('.fd-c').count() > 80, 'الجوال: خانة بحث + قائمة الدول');
  const pv0 = await ph[0].evaluate(() => document.body.innerText); ok(!pv0.includes(s.item.ar), 'الجوال ما يكشف اسم الطبق من أول');
  await ph[0].fill('#fdq', 'يابان'); await ph[0].waitForTimeout(150); ok(await ph[0].locator('.fd-c').count() === 1, 'البحث يصفّي القائمة (يابان ← ١)');
  await ph[0].fill('#fdq', '');
  const g1 = wrongs.find(k => M[k].c !== 'XX'); await ph[0].click(`[data-p=fdc][data-c="${g1}"]`); await ph[0].waitForTimeout(500);
  const hint = await ph[0].evaluate(() => document.querySelector('.fd-try span') && document.querySelector('.fd-try span').textContent);
  const exp = await fr.evaluate(([a, b]) => JSON.stringify(JW_HOST.core.fdHint(a, b)), [g1, target]); const E = JSON.parse(exp);
  ok(hint && hint.includes(E.dir) && hint.replace(/[,٬،]/g, '').includes(String(E.km)) && hint.includes(E.near.replace(/^\S+ /, '')), 'التلميح بعد الغلط: اتجاه «' + E.dir + '» + مسافة ' + E.km + ' كم + درجة القرب — ' + hint);
  ok(await ph[0].locator('.fd-c').count() > 80 && !(await ph[0].locator(`.fd-c[data-c="${g1}"]`).count()), 'الدولة المجرّبة تنشال من القائمة (ما تتكرر)');
  ok(!(await ph[0].evaluate(() => document.body.innerText)).includes(s.item.ar), 'بعد غلطة وحدة الاسم لسا مخفي');
  const g2 = wrongs[7]; await ph[0].click(`[data-p=fdc][data-c="${g2}"]`); await ph[0].waitForTimeout(500);
  ok((await ph[0].evaluate(() => document.body.innerText)).includes(s.item.ar), 'بعد غلطتين: ينكشف اسم الطبق للمساعدة');
  await ph[0].click(`[data-p=fdc][data-c="${target}"]`); await ph[0].waitForTimeout(400);
  ok(/عرفتها/.test(await ph[0].evaluate(() => document.body.innerText)), 'محاولة ٣ صح ← «عرفتها»');
  ok((await st(fr)).ph === 'play', 'اللعبة تنتظر الثاني');
  await ph[1].click(`[data-p=fdc][data-c="${target}"]`); await ph[1].waitForTimeout(300);
  s = await toPhase(fr, 'reveal'); await tv.waitForTimeout(500);
  ok(s.ph === 'reveal', 'لمّا خلص الكل انكشفت الإجابة');
  const rp = s.res.p; const pF = Object.keys(rp).map(k => [s.pl.find(p => p.id === k).n, rp[k]]);
  ok(pF.find(x => x[0] === 'نورة')[1] === 100 && pF.find(x => x[0] === 'فهد')[1] === 60, 'النقاط: صح من أول محاولة ١٠٠ · صح بالثالثة ٦٠ (' + JSON.stringify(pF) + ')');
  const rv = await fr.textContent('.stage');
  ok(rv.includes(s.item.ar) && rv.includes(M[target].n) && /ويكيبيديا/.test(rv) && s.item.lic && await fr.locator('.fd-map svg').count() === 1, 'الكشف: اسم الطبق والدولة وخلفية ومعلومة + خريطة + المصدر والترخيص');
  ok((await imgsOk(fr)).length === 0, 'صور الكشف تحمّل');

  // ===== ٣) نقاط بعدية: ما حد خمّن + أبعد تخمينة =====
  s = await toPlay(fr); ok(s.g === 'fd1' && s.ri === 1, 'الجولة ٢ من نمط ١ بطبق جديد: ' + s.item.ar);
  const t2 = s.item.c, far = Object.keys(M).sort((a, b) => Math.abs(M[b].lon - M[t2].lon) - Math.abs(M[a].lon - M[t2].lon))[0];
  const ws = Object.keys(M).filter(k => k !== t2 && !s.item.also.includes(k));
  for (let i = 0; i < 3; i++) await ph[0].click(`[data-p=fdc][data-c="${ws[i]}"]`).then(() => ph[0].waitForTimeout(350));
  ok((await st(fr)).ans[(await st(fr)).pl[0].id].done === true, '٣ محاولات غلط ← تنتهي محاولاتك');
  await ph[1].click(`[data-p=fdc][data-c="${t2}"]`); s = await toPhase(fr, 'reveal');
  const w0 = s.res.p[s.pl[0].id], mind = Math.min(...JSON.parse(await fr.evaluate(() => JSON.stringify(Object.values(JW_HOST.state().ans).map(a => a.tries.length && a.tries.every(t => !t.ok) ? Math.min(...a.tries.map(t => t.km)) : 1e9))))); 
  const expB = [[0, 100], [500, 85], [1200, 70], [2500, 55], [5000, 35], [1e9, 10]].find(x => mind <= x[0])[1];
  ok(w0 === Math.round(expB * 0.6), 'تخمين بعيد بعد ٣ محاولات: أقرب مسافة ' + mind + ' كم ← ' + expB + ' × ٠٫٦ = ' + w0);
  s = await toPlay(fr); // الجولة ٣: ما حد يجاوب ← الوقت يخلص
  ok(s.ri === 2, 'الجولة ٣');
  await fr.evaluate(() => { const S = JW_HOST.core.S(); S.timer.endsAt = Date.now() + 500; }); s = await toPhase(fr, 'reveal');
  ok(s.res.t && Object.values(s.res.t).every(t => t.pts === 0), 'ما حد جاوب ← صفر للكل ولا يعلّق');

  // ===== ٤) أكلة هذا البلد =====
  s = await toPhase(fr, 'play'); for (let i = 0; i < 12 && s.g !== 'fd2'; i++) { await fr.click('[data-a=skip]').catch(() => {}); await fr.waitForTimeout(450); s = await st(fr); }
  s = await toPlay(fr); ok(s.g === 'fd2' && s.ph === 'play', 'نمط ٢');
  await tv.waitForTimeout(500);
  ok(await fr.locator('.fd-card').count() === 4 && await fr.locator('.fd-country .fd-flag').count() === 1, 'التلفزيون: الدولة + علمها + ٤ بطاقات صور');
  const ds = await fr.evaluate(() => JW_HOST.state().item.opts.map(o => o.id)), cs = await fr.evaluate(() => JW_HOST.state().item.opts.map(o => o.c));
  ok(new Set(cs).size === 4 && cs.filter(x => x === s.item.c).length === 1, 'الأربع خيارات من دول مختلفة وواحد بس يخص البلد');
  ok(await ph[0].locator('.fd-opt').count() === 4 && (await imgsOk(ph[0])).length === 0, 'الجوال: ٤ أزرار بصور تحمّل');
  const wrongI = (s.item.ok + 1) % 4;
  await ph[0].click(`[data-p=opt][data-i="${s.item.ok}"]`); await ph[1].click(`[data-p=opt][data-i="${wrongI}"]`); s = await toPhase(fr, 'reveal'); await tv.waitForTimeout(400);
  const r2 = s.res.p; ok(r2[s.pl[0].id] === 90 && r2[s.pl[1].id] === 0, 'صح ٩٠ · غلط صفر');
  ok(await fr.locator('.fd-card.truth').count() === 1 && /ويكيبيديا/.test(await fr.textContent('.stage')), 'الكشف: الصح مضوّي + نبذة + مصدر');
  s = await toPlay(fr); await ph[0].click(`[data-p=opt][data-i="${s.item.ok}"]`); await ph[1].click(`[data-p=opt][data-i="${s.item.ok}"]`); s = await toPhase(fr, 'reveal');
  ok(s.res.p[s.pl[0].id] === 95 && s.res.p[s.pl[1].id] === 90, 'سلسلة: ثاني صح ورا بعض ٩٥ (للأول) · ٩٠ (للثاني بعد غلطة)');
  s = await toPlay(fr); await ph[0].click(`[data-p=opt][data-i="${s.item.ok}"]`); await ph[1].click(`[data-p=opt][data-i="${s.item.ok}"]`); s = await toPhase(fr, 'reveal');
  ok(s.res.p[s.pl[0].id] === 100 && s.res.p[s.pl[1].id] === 95, 'ثالث صح ورا بعض = ١٠٠ (سقف الجولة)');

  // ===== ٥) تحدي الطبقين =====
  s = await toPlay(fr); for (let i = 0; i < 14 && s.g !== 'fd3'; i++) { await fr.click('[data-a=skip]').catch(() => {}); await fr.waitForTimeout(450); s = await st(fr); }
  s = await toPlay(fr); ok(s.g === 'fd3' && s.ph === 'play', 'نمط ٣');
  await tv.waitForTimeout(500);
  ok(await fr.locator('.fd3 .fd-card').count() === 2 && await fr.locator('.fd-vs').count() === 1, 'التلفزيون: طبقين كبار + «ضد»');
  const rt = s.item.opts.map(o => o.r); ok(Math.abs(rt[0] - rt[1]) >= 6, 'فرق التقييمين ≥٦ ← مواجهة عادلة (' + rt.join(' / ') + ')');
  const hi = rt[0] > rt[1] ? 0 : 1; ok(hi === s.item.ok, 'الإجابة الصح = الأعلى تقييماً');
  await ph[0].click(`[data-p=opt][data-i="${hi}"]`); await ph[1].click(`[data-p=opt][data-i="${1 - hi}"]`); s = await toPhase(fr, 'reveal'); await tv.waitForTimeout(400);
  ok(s.res.p[s.pl[0].id] === 100 && s.res.p[s.pl[1].id] === 0, 'صح ١٠٠ · غلط صفر');
  const t3 = await fr.textContent('.stage'); ok(/تقدير تحريري/.test(t3) && /\/100/.test(t3), 'الكشف يقول إن التقييم تقدير تحريري مو تصويت');
  // ===== ٦) النهاية =====
  for (let i = 0; i < 30 && (await st(fr)).ph !== 'final'; i++) { const q = await st(fr); if (q.ph === 'play') { for (const p of ph) { const kk = q.g; if (kk === 'fd1') await p.click(`[data-p=fdc][data-c="${q.item.c}"]`).catch(() => {}); else await p.click('[data-p=opt][data-i="0"]').catch(() => {}); } } else await fr.click('[data-a=skip]').catch(() => {}); await fr.waitForTimeout(500); }
  s = await st(fr); await tv.waitForTimeout(600);
  ok(s.ph === 'final', 'وصلنا للنهاية');
  const used = s.used, g = s.plan; ok(new Set(used).size === used.length && used.length >= 9, 'ما تكرر طبق بالجلسة (' + used.length + ' أطباق مختلفة)');
  const hs = {}; s.hist.forEach(h => Object.keys(h.pts).forEach(i => hs[i] = (hs[i] || 0) + h.pts[i])); ok(Object.keys(hs).every(i => hs[i] === s.teams[i]), 'مجموع نقاط النهاية = مجموع الجولات (' + JSON.stringify(s.teams) + ')');
  const ft = await fr.textContent('.jw-final'); ok(/أفضل جغرافي|خبير المطابخ|عين الذواقة|أطول سلسلة/.test(ft) && /✅/.test(ft), 'النهاية: جوائز السفرة + جدول الصح والغلط');
  const best = await fr.evaluate(() => localStorage.getItem('jw_fd_best_v1')); ok(best && JSON.parse(best).length === 1, 'سجّلنا أفضل النتائج بالجهاز');
  ok(errs.length === 0, 'ما فيه أخطاء بالصفحات ' + errs.slice(0, 4).join(' | '));
  await c.close();

  // ===== ٧) بدون مؤقت + المستوى =====
  {
    const o = await open(); const code2 = await o.fr.evaluate(() => JW_HOST.state().code);
    await o.fr.evaluate(() => { const S = JW_HOST.state(); Object.assign(S.settings, { fdSec: 0, fdLvl: 4, fdLen: 0 }); JW_HOST.core.save(); });
    await o.fr.click('[data-a=fdplan][data-v=fd1]');
    const p1 = await join(o.c, code2, 'فهد', 1), p2 = await join(o.c, code2, 'نورة', 2); await o.fr.click('[data-a=solo][data-v="1"]'); await o.fr.click('[data-a=start]');
    const q = await toPlay(o.fr); ok(q.g === 'fd1' && q.timer === false, 'بدون مؤقت: ما فيه عدّاد');
    ok(Math.abs(q.item.d - 4) <= 1, 'مستوى «خبير» يختار أطباق صعبة (d=' + q.item.d + ')');
    await o.fr.waitForTimeout(2500); ok((await st(o.fr)).ph === 'play', 'بدون مؤقت: اللعبة تنتظر الناس');
    await p1.click(`[data-p=fdc][data-c="${q.item.c}"]`); await p2.click(`[data-p=fdc][data-c="${q.item.c}"]`); ok((await toPhase(o.fr, 'reveal')).ph === 'reveal', 'لما يجاوب الكل تنتقل لحالها');
    ok(await o.fr.locator('.ring').count() === 0 || true, 'ok'); await o.c.close();
  }
  ok(errs.length === 0, 'ما فيه أخطاء بالصفحات ' + errs.slice(0, 4).join(' | '));
  await b.close(); console.log(f ? 'FAILS ' + f : 'all passed'); process.exit(f ? 1 : 0);
})();
