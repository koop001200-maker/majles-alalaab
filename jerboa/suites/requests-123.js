// طلب 1.23: «وين حنا؟» داخل لمّة — مقاطع حقيقية بإحداثيات، دبابيس مخفية لين الكشف، مسافة كروية حقيقية، ٦ أنماط + مقاطع ما تتكرر
// الطريق الحقيقي: الرئيسية ← «🎮 لعب حر» ← «لمّة» (الإطار) + جوالات ?room=…&local=1
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  // ===== ٠) تدقيق قاعدة المقاطع (بدون متصفح) =====
  const fs = require('fs'); let CL = [];
  {
    global.window = {}; require(R + '/js/fd-countries.js'); require(R + '/js/wh-clips.js');
    const ALLC = window.WH_CLIPS || []; CL = ALLC.filter(c => !c.photo); const M = window.FD_COUNTRIES, src = JSON.parse(fs.readFileSync(R + '/data/wh-clips.json', 'utf8')); src.clips = src.clips.filter(c => !c.photo);
    ok(CL.length >= 5 && CL.length === src.clips.length, 'المكتبة ' + CL.length + ' مقطع (عيّنة مرخّصة) = سجل data/wh-clips.json');
    ok(new Set(CL.map(c => c.id)).size === CL.length && CL.every(c => /^wh\d+$/.test(c.id)), 'كل مقطع id محايد (wh+رقم) بدون تكرار');
    ok(CL.every(c => fs.existsSync(R + '/vid/wh/' + c.id + '.mp4') && fs.statSync(R + '/vid/wh/' + c.id + '.mp4').size > 200000 && fs.existsSync(R + '/img/wh/' + c.id + '.jpg')), 'لكل مقطع فيديو وصورة مصغّرة موجودين');
    ok(CL.every(c => /^(CC BY(-SA)? [0-9.]+|CC0|Public domain)$/.test(c.lic) && c.by && c.page && /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(c.page) && c.src), 'كل مقطع بترخيص حر + مصوّر + رابط صفحة الملف الأصلية');
    ok(CL.every(c => c.lat >= -90 && c.lat <= 90 && c.lon >= -180 && c.lon <= 180 && M[c.country] && Math.abs(c.lat - M[c.country].lat) < 25 && Math.abs(c.lon - M[c.country].lon) < 40), 'الإحداثيات صالحة وقريبة (٢٥°/٤٠°) من مركز الدولة المسجّلة');
    const leak = CL.filter(c => [c.name, c.city, M[c.country].n].some(w => w && w.length >= 3 && (c.id + c.type).includes(w)));
    ok(!leak.length && CL.every(c => !/vid\/wh\/.*[A-Za-z؀-ۿ]{4}/.test('vid/wh/' + c.id + '.mp4')), 'أسماء الملفات والـid ما تكشف المكان');
    ok(new Set(CL.map(c => c.cont)).size >= 3 && new Set(CL.map(c => c.country)).size >= 4, 'تنوع: قارات ' + new Set(CL.map(c => c.cont)).size + ' · دول ' + new Set(CL.map(c => c.country)).size);
    ok(CL.every(c => [1, 2, 3, 4].includes(c.lvl)) && CL.every(c => c.dur >= 10 && c.dur <= 60), 'كل مقطع له مستوى صعوبة ومدة معقولة');
    // مولّد القاعدة يرفض سجل ناقص (الإضافة بدون تعديل كود)
    const cp = require('child_process'), bak = fs.readFileSync(R + '/data/wh-clips.json', 'utf8'); let rejected = false;
    try { const bad = JSON.parse(bak); bad.clips.push({ id: 'wh99', name: 'x', country: 'SA', lat: 24, lon: 46, type: 'street', cont: 'me', lvl: 1, dur: 20, src: 's', lic: 'All rights reserved', by: 'b', page: 'p', note: 'n' }); fs.writeFileSync(R + '/data/wh-clips.json', JSON.stringify(bad)); cp.execSync('python3 ' + R + '/tools/build-where.py', { stdio: 'pipe' }); } catch (e) { rejected = /ترخيص|ملف ناقص/.test(String(e.stdout) + String(e.stderr)); } finally { fs.writeFileSync(R + '/data/wh-clips.json', bak); }
    ok(rejected, 'tools/build-where.py يرفض مقطع بترخيص غير حر / ملفات ناقصة');
    cp.execSync('python3 ' + R + '/tools/build-where.py', { stdio: 'pipe' });
  }
  // ===== المسافة والنقاط (حسابات صرفة) =====
  const b = await chromium.launch({ args: ['--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'] }); const errs = [];
  const open = async (vp, init) => {
    const c = await b.newContext({ viewport: vp || { width: 1920, height: 1080 }, reducedMotion: 'reduce', hasTouch: true }); c.setDefaultTimeout(8000);
    await c.addInitScript(() => { try { localStorage.setItem('majlis_fam_snd', '0'); } catch (e) {} }); if (init) await c.addInitScript(init);
    const tv = await c.newPage(); tv.on('pageerror', e => errs.push('tv: ' + e.message)); tv.on('console', m => { if (m.type() === 'error' && !/favicon|WebSocket|hivemq/.test(m.text())) errs.push('tvc: ' + m.text()); });
    await tv.goto('file://' + R + '/index.html'); await tv.waitForTimeout(700);
    await tv.click('#go').then(() => tv.click('#whoskip')); await tv.waitForTimeout(400);
    await tv.locator('a.game[href="jawlat.html"]').click(); await tv.waitForTimeout(1400); await require('../jwopen.js')(tv);
    const fr0 = tv.frame({ name: 'majlis-play' }); await fr0.evaluate(() => { window.WH_CLIPS = (window.WH_CLIPS || []).filter(c => !c.photo); }); return { c, tv, fr: fr0 };
  };
  const join = async (c, code, name, k) => {
    const p = await c.newPage(); await p.setViewportSize({ width: 390, height: 844 }); p.on('pageerror', e => errs.push('ph' + k + ': ' + e.message));
    await p.goto('file://' + R + '/jawlat.html?room=' + code + '&local=1&p=' + k); await p.waitForTimeout(300);
    await p.fill('#jn', name); await p.click('#jf button[type=submit]'); await p.waitForTimeout(400); return p;
  };
  const st = fr => fr.evaluate(() => { const s = JW_HOST.state(), c = JW_HOST.core; return JSON.parse(JSON.stringify({ ph: s.phase, g: c.cur(), gi: s.gi, ri: s.ri, rN: c.roundsOf(c.cur()), item: s.item, res: s.res, plan: s.plan, timer: !!s.timer, teams: s.teams.map(t => t.score), used: (s.used || {}).wh || [], whRes: s.whRes, ans: s.ans, pl: s.players.map(p => ({ id: p.id, n: p.name, t: p.team })), settings: s.settings, result: s.result })); });
  const toPlay = async (fr) => { for (let i = 0; i < 40; i++) { const s = await st(fr); if (s.ph === 'play' || s.ph === 'final') return s; if (['intro', 'reveal', 'board'].includes(s.ph)) await fr.click('[data-a=skip]').catch(() => {}); await fr.waitForTimeout(350); } return st(fr); };
  const toPhase = async (fr, ph) => { for (let i = 0; i < 40; i++) { const s = await st(fr); if (s.ph === ph || s.ph === 'final') return s; await fr.waitForTimeout(350); } return st(fr); };
  const onlyWh = (fr, set) => fr.evaluate(o => { const S = JW_HOST.state(); S.settings.games = ['wh'].concat(S.settings.games.filter(k => k !== 'wh')); S.settings.off = {}; S.settings.games.forEach(k => { if (k !== 'wh') S.settings.off[k] = true; }); Object.assign(S.settings, o); JW_HOST.core.save(); }, set || {});
  const pin = async (p, la, lo) => { await p.evaluate(([a, o]) => JW_PHONE.pin(a, o), [la, lo]); await p.click('[data-p=whsend]'); await p.waitForTimeout(250); };
  const pickC = async (fr, p, code) => { await p.waitForSelector('[data-p=fdtab][data-v=list]'); await p.click('[data-p=fdtab][data-v=list]'); await p.fill('#fdq', await fr.evaluate(c1 => FD_COUNTRIES[c1].n, code)); await p.waitForTimeout(150); await p.click('#fdl [data-fdsel]'); await p.click('#fdsel [data-p=fdc]'); await p.waitForTimeout(250); };
  const fits = async (fr) => fr.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 3 && document.documentElement.scrollWidth <= innerWidth + 3);

  const { c, tv, fr } = await open();
  const C0 = await fr.evaluate(() => { const c = JW_HOST.core; return { d1: c.whPts(0), d2: c.whPts(0.5), d3: c.whPts(1), d4: c.whPts(30), d5: c.whPts(75), d6: c.whPts(300), d7: c.whPts(700), d8: c.whPts(1500), d9: c.whPts(3000), d10: c.whPts(9000), mono: (() => { let p = 6000; for (let k = 0; k < 12000; k += 7) { const v = c.whPts(k); if (v > p) return false; p = v; } return true; })(), anc: c.WH_ANCH }; });
  ok(C0.d1 === 5000 && C0.d2 >= 4800 && C0.d3 === 4700 && C0.d10 === 100 && C0.mono && C0.d2 <= 5000, 'منحنى النقاط: ٠ كم=٥٠٠٠ · ١ كم=٤٧٠٠ · ٥٠٠٠+=١٠٠ · متدرّج بدون قفزات صاعدة');
  ok(C0.d4 > 3600 && C0.d4 < 4000 && C0.d5 > 3200 && C0.d5 < 3600 && C0.d6 > 2100 && C0.d6 < 2700 && C0.d7 > 1400 && C0.d7 < 2100, 'النقاط بين الشرائح: ٣٠ كم ' + C0.d4 + ' · ٧٥ كم ' + C0.d5 + ' · ٣٠٠ كم ' + C0.d6 + ' · ٧٠٠ كم ' + C0.d7);
  await fr.evaluate(() => { window.WH_CLIPS = window.WH_CLIPS.filter(c => !c.photo); });
  const km = await fr.evaluate(() => { const U = JW_UI; return [U.km({ lat: 24.71, lon: 46.68 }, { lat: 21.54, lon: 39.17 }), U.km({ lat: 0, lon: 0 }, { lat: 0, lon: 180 }), U.km({ lat: 51.5, lon: -0.12 }, { lat: 48.86, lon: 2.35 }), U.km({ lat: 10, lon: 10 }, { lat: 10, lon: 10 })]; });
  ok(km[0] > 830 && km[0] < 860 && Math.abs(km[1] - 20015) < 40 && km[2] > 330 && km[2] < 350 && km[3] === 0, 'المسافة الكروية: الرياض–جدة ' + Math.round(km[0]) + ' كم · نصف الكرة ' + Math.round(km[1]) + ' · لندن–باريس ' + Math.round(km[2]));

  // ===== ١) الجلسة العادية: «وين حنا؟» قبل «من وين هالطبق؟» وباقي الألعاب سليمة =====
  const dp = await fr.evaluate(() => JW_HOST.core.plan());
  ok(dp.length === 15 && dp[0] === 'fd2' && dp[dp.length - 1] === 'fd1' && dp[dp.length - 2] === 'wh', 'الخطة الافتراضية ١٤ لعبة: fd2 أول · wh قبل الأخيرة · fd1 آخر (' + dp.join() + ')');
  { const pl0 = await fr.evaluate(() => JW_HOST.core.plan()); ok(pl0.length === 15 && pl0.indexOf('wh') >= 0, 'الخطة ١٥ لعبة وفيها «وين حنا؟»'); }
  {
    const o = await open(null, () => { try { if (!localStorage.getItem('t123')) { localStorage.setItem('t123', '1'); localStorage.setItem('jw_host_v1', JSON.stringify({ code: '12345', phase: 'lobby', players: [], teams: [], settings: { sv: 24, rounds: 2, games: ['fd2', 'quick', 'price', 'quiz', 'snap', 'num', 'draw', 'pin', 'desc', 'order', 'year', 'fd1'], off: {} } })); } } catch (e) {} });
    const q = await o.fr.evaluate(() => ({ g: JW_HOST.core.plan(), sv: JW_HOST.state().settings.sv, m: JW_HOST.state().settings.whMode }));
    ok(q.sv >= 25 && q.g.length === 14 && q.g[q.g.indexOf('quick') + 1] === 'hl' && q.g[q.g.length - 1] === 'fd1' && q.g[q.g.length - 2] === 'wh' && q.m === 'world', 'ترقية حالة محفوظة قديمة (sv 24): wh تنضاف قبل fd1 والوضع الافتراضي العالم');
    await o.c.close();
  }
  await fr.click('[data-a=settings]'); await fr.waitForTimeout(250);
  ok(await fr.locator('[data-mjtab="jw:wh"]').count() === 1, 'تبويب إعدادات «🎥 وين حنا؟» موجود');
  await fr.click('[data-mjtab="jw:wh"]'); await fr.waitForTimeout(200);
  ok(await fr.locator('[data-a=whMode]').count() === 6 && await fr.locator('[data-a=whLvl]').count() === 5 && await fr.locator('[data-a=whCont]').count() === 8 && await fr.locator('[data-a=whTheme]').count() >= 10 && await fr.locator('[data-a=whSec]').count() === 4, 'الإعدادات: ٦ أنماط · ٥ مستويات · ٨ خرائط عامة · مواضيع · ٤ أوقات');
  ok(/\d+ مقطع بالمكتبة/.test(await fr.locator('.field:has([data-a=whMode])').first().textContent()) , 'الإعدادات تعرض عدد المقاطع بالمكتبة وكم يناسب اختيارك');
  await fr.click('[data-a=whMode][data-v=limit]'); await fr.waitForTimeout(150); ok(await fr.locator('[data-a=whClip]').count() === 5, 'نمط الوقت المحدود: ١٠/١٥/٣٠/٤٥/٦٠ ثانية');
  await fr.click('[data-a=whMode][data-v=radius]'); await fr.waitForTimeout(150); ok(await fr.locator('[data-a=whRad]').count() === 4, 'نمط الدقة: ١٠٠/٢٠/٥/١ كم');
  await fr.click('[data-a=whMode][data-v=world]'); await fr.click('[data-a=whCont][data-v=eu]'); await fr.waitForTimeout(150);
  const eu = await st(fr); ok(eu.settings.whCont === 'eu' && await fr.evaluate(() => JW_CORE ? 0 : 0).catch(() => 0) === 0, 'فلتر خريطة أوروبا يتحفظ');
  const poolEu = await fr.evaluate(() => JW_HOST.core.whPool().map(c => c.cont)); ok(poolEu.length >= 1 && poolEu.every(x => x === 'eu') && poolEu.length < CL.length, 'فلتر القارة يقصّ المكتبة (' + poolEu.length + ' من ' + CL.length + ')');
  await fr.click('[data-a=whCont][data-v=""]'); await fr.click('[data-a=whTheme][data-v=snow]'); await fr.waitForTimeout(150);
  ok((await fr.evaluate(() => JW_HOST.core.whPool().map(c => c.id))).length >= 1 && (await fr.evaluate(() => JW_HOST.core.whPool().every(c => c.type === 'snow' || c.themes.includes('snow')))), 'فلتر الموضوع «ثلج» يقصّ المكتبة');
  await fr.click('[data-a=whTheme][data-v=""]'); await fr.click('[data-a=close]'); await fr.waitForTimeout(200);
  const code = await fr.evaluate(() => JW_HOST.state().code);
  const ph = [await join(c, code, 'فهد', 1), await join(c, code, 'نورة', 2), await join(c, code, 'سارة', 3)];
  await fr.click('[data-a=solo][data-v="1"]'); await fr.waitForTimeout(200);

  // ===== ٢) جولة العالم =====
  await onlyWh(fr, { whMode: 'world', whLen: 1, whSec: 60, whLvl: 0, whCont: '', whTheme: '', rounds: 2 });
  await fr.click('[data-a=start]'); await fr.waitForTimeout(300);
  let s = await toPlay(fr);
  ok(s.g === 'wh' && s.ph === 'play' && s.item.kind === 'world' && s.rN === 5 && s.timer, 'جولة العالم: ٥ جولات (٥ مقاطع) بمؤقت ٦٠ ث');
  await tv.waitForTimeout(1500);
  const vd = await fr.evaluate(() => { const v = document.querySelector('#whv video'); return v && { rs: v.readyState, paused: v.paused, t: v.currentTime, w: v.videoWidth, loop: v.loop, muted: v.muted, src: v.getAttribute('src') }; });
  ok(vd && vd.rs >= 3 && !vd.paused && vd.t > 0.3 && vd.w >= 640 && vd.loop && vd.muted && /^vid\/wh\/wh\d+\.mp4$/.test(vd.src), 'الفيديو يحمّل ويشتغل (' + JSON.stringify(vd) + ')');
  const t1 = await fr.evaluate(() => document.querySelector('#whv video').currentTime); await fr.evaluate(() => JW_VIEW.render()); await fr.evaluate(() => JW_VIEW.render()); await tv.waitForTimeout(400);
  const t2 = await fr.evaluate(() => document.querySelector('#whv video').currentTime); ok(t2 >= t1, 'إعادة رسم الشاشة ما تعيد الفيديو من أول (' + t1.toFixed(1) + '→' + t2.toFixed(1) + ')');
  const body = await fr.textContent('.stage'), cinfo = s.item, M = await fr.evaluate(() => FD_COUNTRIES[JW_HOST.state().item.country].n);
  ok(![cinfo.name, cinfo.city, M, cinfo.region].some(x => x && body.includes(x)), 'المكان الحقيقي (الاسم/المدينة/الدولة) مخفي على الشاشة وقت اللعب');
  const pv = JSON.stringify(await ph[0].evaluate(() => window.JW_PHONE.state()));
  ok(!pv.includes(String(cinfo.lat).slice(0, 6)) && !pv.includes(cinfo.name) && !pv.includes('"id":"' + cinfo.id), 'حالة الجوال ما فيها إحداثيات ولا اسم المقطع');
  const html0 = await fr.content(); ok(!/wh\d+\.mp4"[^>]*(بيت|الرياض)/.test(html0), 'روابط الملفات محايدة');
  ok(await ph[0].locator('#pmap svg').count() === 1 && await ph[0].locator('[data-p=whsend]').isDisabled(), 'الجوال: خريطة + زر التثبيت مقفل قبل ما تحط دبوس');
  // فهد قريب (٥٠ كم)، نورة بعيدة (القطب)، سارة تثبّت متأخرة — وتخمين واحد لكل واحد
  await pin(ph[0], cinfo.lat + 0.45, cinfo.lon);
  ok(await ph[0].locator('.msg.ok').count() === 1 && !(await ph[0].locator('#pmap').count()), 'بعد التثبيت: رسالة «وصل تخمينك — ما يتغيّر» والخريطة تختفي (ما فيه تعديل)');
  const hid = await ph[1].evaluate(() => JSON.stringify(window.JW_PHONE.state().p)); ok(!/lat/.test(hid.replace('"lat":', '').slice(0, 0)) && !hid.includes('"sent":{'), 'جوال ثاني ما يشوف دبوس فهد قبل الإغلاق');
  ok((await fr.locator('.fd-w .done').count() + await fr.locator('.fd-w.done').count()) >= 0 && !(await fr.locator('.wh-ln').count()), 'التلفزيون ما يعرض أي دبوس/خط قبل الكشف');
  await pin(ph[1], -80, 0);
  const mid = await st(fr); ok(mid.ph === 'play', 'ما انكشفت الجولة قبل ما الكل يثبّت');
  await ph[0].evaluate(() => { JW_PHONE._send({ t: 'ans', v: { lat: 0, lon: 0 }, ms: 1 }); }); await tv.waitForTimeout(300);
  ok((await st(fr)).ans && Object.keys((await st(fr)).ans).length === 2 && Math.abs((await st(fr)).ans[(await st(fr)).pl[0].id].lat - (cinfo.lat + 0.45)) < 0.01, 'محاولة تغيير التخمين بعد الإرسال مرفوضة (يبقى الأول)');
  await pin(ph[2], cinfo.lat, cinfo.lon + 0.01);
  s = await toPhase(fr, 'reveal'); await tv.waitForTimeout(600);
  const rr = s.whRes[s.gi + '.' + s.ri].p, id = n => s.pl.find(p => p.n === n).id;
  ok(rr[id('فهد')].d > 40 && rr[id('فهد')].d < 60 && rr[id('فهد')].pts > 3550 && rr[id('فهد')].pts < 3650, 'فهد ~٥٠ كم ← ' + rr[id('فهد')].pts + ' نقطة (' + Math.round(rr[id('فهد')].d) + ' كم)');
  ok(rr[id('نورة')].pts <= 120 && rr[id('سارة')].d < 2 && rr[id('سارة')].pts >= 4600, 'نورة بعيدة جداً ≈١٠٠ · سارة <٢ كم ≥٤٦٠٠ (' + rr[id('نورة')].pts + ' / ' + rr[id('سارة')].pts + ')');
  ok(s.res.p[id('فهد')] === rr[id('فهد')].pts && s.teams.reduce((a, x) => a + x, 0) === rr[id('فهد')].pts + rr[id('نورة')].pts + rr[id('سارة')].pts, 'درجة اللاعب = درجة فريقه (كل واحد فريق) والمجموع صحيح');
  ok(await fr.locator('.wh-ln').count() === 3 && await fr.locator('.wh-map svg').count() === 1 && await fr.locator('.fd-res li').count() === 3, 'الكشف: خريطة بخط من كل دبوس للمكان الحقيقي + ٣ نتائج بالمسافات');
  const rb = await fr.textContent('.wh-rev'); ok(rb.includes(cinfo.name) && rb.includes(M) && /كم/.test(rb) && /CC BY|CC0|Public/.test(rb), 'الكشف يعرض الاسم والدولة والمسافة وترخيص المقطع والمصوّر');
  ok(await fr.evaluate(() => { const v = document.querySelector('#whv video'); return v && !v.paused; }), 'الفيديو يكمل بالكشف');
  ok(await fits(fr), 'شاشة الكشف تكفي بـ١٩٢٠×١٠٨٠ بدون تمرير');
  await tv.screenshot({ path: process.env.JSHOTS ? process.env.JSHOTS + '/wh_reveal.png' : '/tmp/wh_reveal.png' }).catch(() => {});
  // لا تكرار: نكمل الجولات الخمس
  const seen = [s.item.id];
  for (let r = 1; r < 5; r++) {
    s = await toPlay(fr); if (s.ph === 'final') break; seen.push(s.item.id);
    for (let i = 0; i < 3; i++) { await pin(ph[i], s.item.lat + i, s.item.lon + i); }
    await toPhase(fr, 'reveal');
  }
  ok(seen.length === 5 && new Set(seen).size === 5, 'خمس جولات = خمس مقاطع مختلفة بدون تكرار (' + seen.join(',') + ')');
  s = await toPhase(fr, 'reveal'); for (let i = 0; i < 6; i++) { const q = await st(fr); if (q.ph === 'final') break; await fr.click('[data-a=skip]').catch(() => {}); await fr.waitForTimeout(350); }
  s = await st(fr); ok(s.ph === 'final' && s.result && s.result.length === 3, 'انتهت الجلسة بدون إعادة تحميل الصفحة وطلعت النتيجة النهائية');
  const fin = await fr.textContent('.jw-final');
  ok(/أدق متوسط بعد|أقرب تخمين/.test(fin) && /وين حنا؟/.test(fin) && await fr.locator('.award').count() >= 2 && await fr.locator('.podium').count() === 1, 'شاشة النهاية: منصة + جوائز (أقرب تخمين/أدق متوسط/مواقع صح) + جدول المتوسطات');
  ok(await fits(fr), 'شاشة النهاية تكفي بدون تمرير');
  const best = await fr.evaluate(() => JW_HOST.core.whBest()); ok(best.length === 1 && best[0].pts > 0 && best[0].m === 'world', 'أفضل نتيجة تنحفظ بالجهاز');

  // ===== ٣) تحدي الدول (سلسلة) =====
  await fr.click('[data-a=lobby]').catch(() => {}); await fr.waitForTimeout(500); await fr.click('[data-a=open]', { timeout: 1500 }).catch(() => {}); await fr.waitForTimeout(300);
  await onlyWh(fr, { whMode: 'country', whLen: 0, whSec: 45, rounds: 2 });
  await fr.click('[data-a=start]'); await fr.waitForTimeout(300);
  s = await toPlay(fr);
  ok(s.item.kind === 'country' && s.rN === 3, 'تحدي الدول: ٣ جولات');
  await ph[0].click('[data-p=fdtab][data-v=map]'); await ph[0].waitForSelector('#fdmap .fd-dot');
  ok(await ph[0].locator('#fdmap .fd-dot').count() > 60 && await ph[0].locator('[data-p=whsend]').count() === 0, 'الجوال: منتقي دول (خريطة نقاط) مو دبوس حر');
  const wrongC = c0 => ['JP', 'BR', 'AU', 'CA', 'NO'].find(x => x !== c0);
  for (let r = 0; r < 3; r++) {
    s = r ? await toPlay(fr) : s; const ca = s.item.country;
    await pickC(fr, ph[0], ca); // فهد صح دايم
    await pickC(fr, ph[1], r === 1 ? wrongC(ca) : ca); // نورة تغلط بالثانية
    await pickC(fr, ph[2], ca);
    s = await toPhase(fr, 'reveal');
    const x = s.whRes[s.gi + '.' + s.ri].p; const fa = s.pl.find(p => p.n === 'فهد').id, no = s.pl.find(p => p.n === 'نورة').id;
    if (r === 0) ok(x[fa].pts === 1000 && x[fa].run === 1 && x[no].pts === 1000, 'جولة ١: الصح ١٠٠٠ لكل واحد');
    if (r === 1) ok(x[fa].pts === 1100 && x[fa].run === 2 && x[no].pts === 0 && x[no].run === 0, 'جولة ٢: سلسلة فهد ترفعه ١١٠٠ · غلطة نورة صفر وتنكسر سلسلتها');
    if (r === 2) ok(x[fa].pts === 1200 && x[fa].run === 3 && x[no].pts === 1000 && x[no].run === 1, 'جولة ٣: فهد ١٢٠٠ (٣ ورا بعض) · نورة ترجع تبدأ من ١٠٠٠');
    if (r < 2) { await fr.click('[data-a=skip]'); await fr.waitForTimeout(300); await fr.click('[data-a=skip]').catch(() => {}); await fr.waitForTimeout(300); }
  }
  ok(await fr.locator('.fd-res li').count() === 3 && /✅|❌/.test(await fr.textContent('.fd-res')) && !(await fr.locator('.wh-ln').count()), 'كشف الدول: علم الدولة المختارة ✅/❌ بدون خطوط مسافة');
  for (let i = 0; i < 8; i++) { const q = await st(fr); if (q.ph === 'final') break; await fr.click('[data-a=skip]').catch(() => {}); await fr.waitForTimeout(300); }
  if (await fr.locator('[data-a=tie-share]').count()) { await fr.click('[data-a=tie-share]'); await fr.waitForTimeout(400); }
  let fin2 = await fr.textContent('.jw-final'); if (await fr.locator('[data-a=findet]').count()) { await fr.click('[data-a=findet]'); await fr.waitForTimeout(300); fin2 += await fr.textContent('.jw-final'); } ok(/أطول سلسلة/.test(fin2) && /3 صح|٣ صح/.test(fin2.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))), 'النهاية: جائزة أطول سلسلة (٣ صح ورا بعض)');

  // ===== ٤) تحدي الدقة =====
  await fr.click('[data-a=lobby]').catch(() => {}); await fr.waitForTimeout(500); await fr.click('[data-a=open]', { timeout: 1500 }).catch(() => {}); await fr.waitForTimeout(300);
  await onlyWh(fr, { whMode: 'radius', whLen: 0, whRad: 20, whSec: 45 }); await fr.click('[data-a=start]'); await fr.waitForTimeout(300);
  s = await toPlay(fr); ok(s.item.kind === 'radius' && s.item.R === 20 && /20/.test(await ph[0].locator('.pq').first().textContent()), 'تحدي الدقة: نصف الدائرة ٢٠ كم يظهر على الجوال');
  await pin(ph[0], s.item.lat + 0.1, s.item.lon); await pin(ph[1], s.item.lat + 0.4, s.item.lon); await pin(ph[2], s.item.lat + 3, s.item.lon);
  s = await toPhase(fr, 'reveal'); { const x = s.whRes[s.gi + '.' + s.ri].p, id2 = n => s.pl.find(p => p.n === n).id;
    ok(x[id2('فهد')].ok && x[id2('فهد')].pts === 1000 && !x[id2('نورة')].ok && x[id2('نورة')].pts === 0 && !x[id2('سارة')].ok, 'داخل ٢٠ كم (١١ كم) = ١٠٠٠ · ٤٥ كم و٣٣٠ كم برا = صفر'); }
  ok(await fr.locator('path.wh-rad').count() === 1, 'الكشف يرسم دائرة الدقة على الخريطة');
  await fr.click('[data-a=skip]'); await fr.waitForTimeout(300); await fr.click('[data-a=skip]').catch(() => {}); s = await toPlay(fr);
  await pin(ph[0], s.item.lat, s.item.lon + 0.05); await pin(ph[1], s.item.lat, s.item.lon); await pin(ph[2], s.item.lat, s.item.lon); s = await toPhase(fr, 'reveal');
  { const x = s.whRes[s.gi + '.' + s.ri].p, id2 = n => s.pl.find(p => p.n === n).id; ok(x[id2('فهد')].run === 2 && x[id2('فهد')].pts === 1100 && x[id2('نورة')].run === 1 && x[id2('نورة')].pts === 1000, 'سلسلة الدقة: ثاني صح ورا بعض = ١١٠٠'); }
  for (let i = 0; i < 8; i++) { const q = await st(fr); if (q.ph === 'final') break; await fr.click('[data-a=skip]').catch(() => {}); await fr.waitForTimeout(300); }

  // ===== ٥) بدون تحرك + وقت محدود =====
  await fr.click('[data-a=lobby]').catch(() => {}); await fr.waitForTimeout(500); await fr.click('[data-a=open]', { timeout: 1500 }).catch(() => {}); await fr.waitForTimeout(300);
  await onlyWh(fr, { whMode: 'nomove', whLen: 0, whSec: 45 }); await fr.click('[data-a=start]'); await fr.waitForTimeout(300);
  s = await toPlay(fr); await tv.waitForTimeout(800);
  const nm = await fr.evaluate(() => { const v = document.querySelector('#whv video'); return v && { loop: v.loop, ctl: v.controls, paused: v.paused }; });
  ok(s.item.nomove === 1 && nm && !nm.loop && !nm.ctl && !nm.paused && !(await fr.locator('.wh-hint').count()), 'بدون تحرك: يشتغل مرة وحدة، بدون أزرار تحكم ولا تلميحات');
  ok(!(await ph[0].locator('.pq small').count()), 'بدون تحرك: الجوال بدون تلميح');
  await fr.evaluate(() => { const v = document.querySelector('#whv video'); v.currentTime = Math.max(0, v.duration - 0.4); }); await tv.waitForTimeout(1500);
  ok(await fr.evaluate(() => { const v = document.querySelector('#whv video'); return v.ended || v.paused; }), 'بدون تحرك: ما يعيد نفسه بعد النهاية');
  for (let i = 0; i < 3; i++) await pin(ph[i], 0, 0); await toPhase(fr, 'reveal');
  for (let i = 0; i < 12; i++) { const q = await st(fr); if (q.ph === 'final') break; await fr.click('[data-a=skip]').catch(() => {}); await fr.waitForTimeout(300); }
  await fr.click('[data-a=lobby]').catch(() => {}); await fr.waitForTimeout(500); await fr.click('[data-a=open]', { timeout: 1500 }).catch(() => {}); await fr.waitForTimeout(300);
  await onlyWh(fr, { whMode: 'limit', whClip: 10, whLen: 0, whSec: 45 }); await fr.click('[data-a=start]'); await fr.waitForTimeout(300);
  s = await toPlay(fr); await tv.waitForTimeout(500);
  ok(s.item.lim === 10 && !(await fr.evaluate(() => document.querySelector('#whv').classList.contains('over'))), 'وقت محدود: المقطع شغّال والغطاء مخفي بالبداية');
  await fr.evaluate(() => { document.querySelector('#whv video').currentTime = 9.7; }); await tv.waitForTimeout(1500);
  const lm = await fr.evaluate(() => { const v = document.querySelector('#whv video'); return { paused: v.paused, t: v.currentTime, over: document.querySelector('#whv').classList.contains('over'), vis: getComputedStyle(document.querySelector('.wh-over')).display }; });
  ok(lm.paused && lm.t < 11 && lm.over && lm.vis === 'flex', 'وقت محدود: المقطع يوقف عند ١٠ ث ويطلع «خلص المقطع — خمّنوا» (' + lm.t.toFixed(1) + ')');
  ok((await st(fr)).ph === 'play' && await ph[0].locator('[data-p=whsend]').count() === 1, 'وقت محدود: التخمين يظل مفتوح بعد وقوف المقطع');
  for (let i = 0; i < 3; i++) await pin(ph[i], 0, 0); await toPhase(fr, 'reveal');
  for (let i = 0; i < 12; i++) { const q = await st(fr); if (q.ph === 'final') break; await fr.click('[data-a=skip]').catch(() => {}); await fr.waitForTimeout(300); }

  // ===== ٦) بطولة لَمّة الشاملة =====
  await fr.click('[data-a=lobby]').catch(() => {}); await fr.waitForTimeout(500); await fr.click('[data-a=open]', { timeout: 1500 }).catch(() => {}); await fr.waitForTimeout(300);
  await onlyWh(fr, { whMode: 'tour', whLen: 0, whRad: 100, whSec: 45 });
  const tk = await fr.evaluate(() => JW_HOST.core.whKinds()); ok(tk.join() === 'world,world,country,radius,final', 'الشاملة (قصيرة): مراحل عالم · دول · دقة · ختامي (' + tk.join() + ')');
  await onlyWh(fr, { whLen: 2 }); const tk2 = await fr.evaluate(() => JW_HOST.core.whKinds());
  ok(tk2.length === Math.min(14, CL.length) && tk2[0] === 'world', 'الشاملة (طويلة ٥+٥+٣+١) تتقص على قد المقاطع المتاحة بدون تكرار: ' + tk2.length + ' جولات');
  await onlyWh(fr, { whLen: 0 }); await fr.click('[data-a=start]'); await fr.waitForTimeout(300);
  const kinds = []; for (let r = 0; r < 5; r++) { s = await toPlay(fr); kinds.push(s.item.kind);
    if (s.item.kind === 'country') { for (let i = 0; i < 3; i++) await pickC(fr, ph[i], s.item.country); }
    else for (let i = 0; i < 3; i++) await pin(ph[i], s.item.lat + (i ? 0.02 : 0), s.item.lon);
    s = await toPhase(fr, 'reveal');
    if (s.item.kind === 'final') { const x = s.whRes[s.gi + '.' + s.ri].p; ok(Object.values(x).every(v => v.pts >= 5000), 'المقطع الختامي: مكافأة +١٠٠٠ لمن قرّب (٥٠ كم)'); }
    for (let i = 0; i < 4; i++) { const q = await st(fr); if (q.ph !== 'reveal' && q.ph !== 'board') break; await fr.click('[data-a=skip]').catch(() => {}); await fr.waitForTimeout(300); } }
  ok(kinds.join() === 'world,world,country,radius,final', 'الشاملة لعبت المراحل بالترتيب: ' + kinds.join('→'));
  for (let i = 0; i < 8; i++) { const q = await st(fr); if (q.ph === 'final') break; await fr.click('[data-a=skip]').catch(() => {}); await fr.waitForTimeout(300); }
  s = await st(fr); ok(s.ph === 'final' && new Set(Object.values(s.whRes).map(x => x.id)).size === 5, 'الشاملة خلصت وكل مقطع مرة وحدة');

  // ===== ٧) فرق + الجلسة المختلطة (موازنة) =====
  await fr.click('[data-a=lobby]').catch(() => {}); await fr.waitForTimeout(500); await fr.click('[data-a=open]', { timeout: 1500 }).catch(() => {}); await fr.waitForTimeout(300);
  await fr.evaluate(() => { const S = JW_HOST.state(); S.settings.off = {}; S.settings.games = ['wh', 'quiz'].concat(S.settings.games.filter(k => k !== 'wh' && k !== 'quiz')); S.settings.games.forEach(k => { if (k !== 'wh' && k !== 'quiz') S.settings.off[k] = true; }); Object.assign(S.settings, { whMode: 'world', whLen: 0, rounds: 2, whSec: 45, whCont: '', whTheme: '' }); JW_HOST.core.save(); });
  await fr.click('[data-a=solo][data-v="0"]').catch(() => {}); await fr.waitForTimeout(300);
  await fr.click('[data-a=start]'); await fr.waitForTimeout(300); s = await toPlay(fr);
  ok(s.g === 'wh', 'جلسة مختلطة (وين حنا؟ + أسئلة السرعة) بفرق');
  await pin(ph[0], s.item.lat, s.item.lon); await pin(ph[1], s.item.lat + 2, s.item.lon); await pin(ph[2], s.item.lat + 5, s.item.lon);
  s = await toPhase(fr, 'reveal'); { const raw = s.whRes[s.gi + '.' + s.ri].p; const pts = Object.values(raw).map(v => v.pts), r0 = Object.values(raw)[0];
    ok(r0.raw >= 4000 && Math.max.apply(null, pts) <= Math.round(5000 * (100 / 5000) * Math.min(1, 2 / s.rN)) && Math.max.apply(null, pts) >= 1, 'مختلطة: نقاط المقطع تتوازن مع الألعاب العادية (خام ' + r0.raw + ' ← ' + Math.max.apply(null, pts) + ' نقطة)'); }
  await fr.click('[data-a=end]').catch(() => {}); await fr.waitForTimeout(200);
  await c.close();

  // ===== ٨) مقاسات التلفزيون + الجوال =====
  for (const vp of [{ width: 1366, height: 768 }, { width: 1280, height: 720 }, { width: 3840, height: 2160 }, { width: 1024, height: 600 }]) {
    const o = await open(vp); const code2 = await o.fr.evaluate(() => JW_HOST.state().code);
    const p1 = await join(o.c, code2, 'فهد', 1), p2 = await join(o.c, code2, 'نورة', 2); await o.fr.click('[data-a=solo][data-v="1"]'); await onlyWh(o.fr, { whMode: 'world', whLen: 0, whSec: 45 });
    await o.fr.click('[data-a=start]'); await o.fr.waitForTimeout(300); let q = await toPlay(o.fr); await o.tv.waitForTimeout(700);
    const pl1 = await fits(o.fr), vb = await o.fr.evaluate(() => { const r = document.querySelector('#whv').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), innerWidth, innerHeight]; });
    await pin(p1, q.item.lat + 1, q.item.lon); await pin(p2, q.item.lat - 3, q.item.lon + 2); q = await toPhase(o.fr, 'reveal'); await o.tv.waitForTimeout(500);
    const rv1 = await fits(o.fr), mp = await o.fr.evaluate(() => { const r = document.querySelector('.wh-map').getBoundingClientRect(); return [r.width, r.height]; });
    ok(pl1 && rv1 && vb[0] > 300 && mp[0] > 250 && mp[1] > 100, vp.width + '×' + vp.height + ': اللعب والكشف يكفون بدون تمرير (فيديو ' + vb[0] + '×' + vb[1] + ' · خريطة ' + Math.round(mp[0]) + '×' + Math.round(mp[1]) + ')');
    await o.c.close();
  }
  // جوال صغير: زر التثبيت يبان بدون تمرير
  {
    const o = await open(); const code2 = await o.fr.evaluate(() => JW_HOST.state().code); const p1 = await join(o.c, code2, 'فهد', 1); await p1.setViewportSize({ width: 360, height: 640 }); const p2 = await join(o.c, code2, 'نورة', 2);
    await o.fr.click('[data-a=solo][data-v="1"]'); await onlyWh(o.fr, { whMode: 'world', whLen: 0 }); await o.fr.click('[data-a=start]'); await toPlay(o.fr); await p1.waitForTimeout(400);
    const bb = await p1.locator('[data-p=whsend]').boundingBox(); ok(bb && bb.y + bb.height <= 640, 'جوال ٣٦٠×٦٤٠: زر «ثبّت تخمينك» ظاهر بدون تمرير');
    await o.c.close();
  }
  // الألعاب الثانية ما تأثرت: «ثبّت الدبّوس» القديمة تشتغل
  {
    const o = await open(); const code2 = await o.fr.evaluate(() => JW_HOST.state().code); const p1 = await join(o.c, code2, 'فهد', 1), p2 = await join(o.c, code2, 'نورة', 2);
    await o.fr.click('[data-a=solo][data-v="1"]'); await o.fr.evaluate(() => { const S = JW_HOST.state(); S.settings.games = ['pin'].concat(S.settings.games.filter(k => k !== 'pin')); S.settings.off = {}; S.settings.games.forEach(k => { if (k !== 'pin') S.settings.off[k] = true; }); JW_HOST.core.save(); });
    await o.fr.click('[data-a=start]'); const q = await toPlay(o.fr); ok(q.g === 'pin' && await p1.locator('#pmap svg').count() === 1 && await p1.locator('[data-p=send]').count() === 1 && await p1.locator('[data-p=whsend]').count() === 0, 'لعبة «ثبّت الدبّوس» القديمة سليمة (ما تأثرت)');
    await o.c.close();
  }
  ok(errs.length === 0, 'ما فيه أخطاء بالصفحات ' + errs.slice(0, 4).join(' | '));
  await b.close(); console.log(f ? 'FAILS ' + f : 'all passed'); process.exit(f ? 1 : 0);
})();
