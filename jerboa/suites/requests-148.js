// طلب 1.48: لمّة — صورة السنة بجوال اللاعب، السرعة بكل الألعاب، ٨ ثواني بين الألعاب وتبدأ لوحدها، سفرة آخر لعبة دقيقة، وترتيب/نهاية واضحة بعدد كبير
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const errs = [];
  const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce', hasTouch: true }); c.setDefaultTimeout(8000);
  const tv = await c.newPage(); tv.on('pageerror', e => errs.push('tv ' + e.message));
  await tv.goto('file://' + R + '/jawlat.html?local=1'); await tv.waitForTimeout(700);
  const ev = (fn, a) => tv.evaluate(fn, a);
  const reset = async (games, extra) => { await ev(([g, x]) => { const S = JW_HOST.state(); S.players = []; S.phase = 'lobby'; S.settings.games = g; S.settings.off = {}; S.settings.rounds = 1; S.settings.yrN = 1; S.settings.yrTimer = 'img'; S.settings.yrSec = 60; S.settings.duel = false; S.settings.solo = false; Object.assign(S.settings, x || {}); JW_HOST.core.save(); JW_HOST.render(); }, [games, extra]); };
  const addTv = n => ev(n => { n.forEach((x, i) => JW_HOST.core.addTv(x, i)); JW_HOST.core.ensureTeams(); JW_HOST.core.save(); JW_HOST.render(); }, n);
  const toPlay = async () => { for (let i = 0; i < 40; i++) { const s = await ev(() => JW_HOST.state().phase); if (s === 'play') return; await ev(() => JW_HOST.act('skip')); await tv.waitForTimeout(80); } };

  // 1) صورة السنة بجوال اللاعب
  await reset(['year']);
  const code = await ev(() => JW_HOST.state().code);
  const ph = await c.newPage(); await ph.setViewportSize({ width: 390, height: 844 }); ph.on('pageerror', e => errs.push('ph ' + e.message));
  await ph.goto('file://' + R + '/jawlat.html?room=' + code + '&local=1&p=1'); await ph.waitForTimeout(300); await ph.fill('#jn', 'فهد'); await ph.click('#jf button[type=submit]'); await ph.waitForTimeout(500);
  await tv.bringToFront(); await ev(() => { JW_HOST.core.addTv('ب', 1); JW_HOST.core.ensureTeams(); JW_HOST.core.save(); JW_HOST.render(); }); await tv.click('[data-a=start]'); await toPlay(); await ph.waitForTimeout(600);
  await ph.waitForSelector('.pyph img');
  const im = await ph.evaluate(() => { const i = document.querySelector('.pyph img'), r = i.getBoundingClientRect(); return { ok: i.complete && i.naturalWidth > 0, w: Math.round(r.width), h: Math.round(r.height), src: i.getAttribute('src') }; });
  const tvSrc = await tv.getAttribute('.jw-yph img', 'src');
  ok(im.ok && im.h >= 120 && im.w > 200, 'صورة السنة تظهر بجوال اللاعب وتنفتح (' + im.w + '×' + im.h + ')');
  ok(im.src === tvSrc, 'نفس صورة التلفزيون (' + tvSrc + ')');
  ok(await tv.locator('.jw-yph img').evaluate(i => i.complete && i.naturalWidth > 0), 'والصورة ظاهرة بشاشة العرض');
  const vis = await ph.evaluate(() => { const q = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return r.bottom <= innerHeight + 1 && r.top >= 0; }; return { img: q('.pyph'), ok: q('[data-p=yrok]'), sl: q('#pyr') }; });
  ok(vis.img && vis.ok && vis.sl, 'الصورة + المنزلق + التأكيد كلها بشاشة الجوال بدون تمرير');
  await ph.screenshot({ path: '/tmp/r148-phone.png' });
  await ph.click('[data-p=yrok]'); await ph.waitForTimeout(500);
  if (!(await ph.locator('.pyph img').count())) console.log('DBG', await ph.evaluate(() => JSON.stringify(JW_PHONE.state().p) + document.body.innerText.slice(0,150)), await ev(() => JW_HOST.state().phase));
  ok(await ph.locator('.pyph img').count() === 1, 'الصورة تبقى بعد التأكيد (✅ وصلت إجابتكم)');
  await ph.close();

  // 2) السرعة: نفس الجواب أسرع = نقاط أكثر (سعر/سنة/سفرة/وين حنا/سناب)
  const speed = async (k, mk) => {
    const out = []; for (const ms of [500, 50000]) { await reset([k], { fdSec: 0, whSec: 0, yrTimer: 'img' }); await addTv(['أ', 'ب']); await tv.click('[data-a=start]'); await toPlay(); await ev(([k, ms, mk]) => { const S = JW_HOST.state(), C = JW_HOST.core; (new Function('S', 'C', 'ms', mk))(S, C, ms); C.go('reveal'); }, [k, ms, mk]); await tv.waitForTimeout(250); out.push(await ev(() => { const r = JW_HOST.state().res; return Object.keys(r.t).map(i => r.t[i].pts).sort((a, b) => b - a)[0]; })); await ev(() => JW_HOST.act('end-yes')); await tv.waitForTimeout(150); }
    return out;
  };
  const sp = {};
  sp.price = await speed('price', 'var it=S.item; C.liveTeams().forEach(function(i){ S.ans["t"+i]={v:it.p,ms:ms,stage:0}; });');
  sp.num = await speed('num', 'var it=S.item; C.liveTeams().forEach(function(i){ S.ans["t"+i]={v:it.a,ms:ms,stage:0}; });');
  sp.snap = await speed('snap', 'var it=S.item; C.liveTeams().forEach(function(i){ S.ans["t"+i]={v:it.a,ms:ms,stage:0}; });');
  sp.year = await speed('year', 'var y=C.yrItem(); S.t0=Date.now()-ms; S.yr.turns.forEach(function(e){ C.yrOk(y.y,e); }); ');
  sp.fd2 = await speed('fd2', 'S.players.forEach(function(p){ S.ans[p.id]={i:S.item.ok,ms:ms}; });');
  for (const k of Object.keys(sp)) ok(sp[k][0] > sp[k][1] && sp[k][1] >= sp[k][0] * 0.6, 'السرعة تأثر على «' + k + '»: سريع ' + sp[k][0] + ' > بطيء ' + sp[k][1] + ' (مو أقل من ٦٠٪)');

  // 3) سفرة آخر لعبة (من وين هالطبق؟) = ٦٠ ث على الأقل
  await reset(['fd1'], { fdSec: 30 }); await addTv(['أ', 'ب']); await tv.click('[data-a=start]'); await toPlay();
  ok(await ev(() => JW_HOST.state().timer.total) === 60000, '«من وين هالطبق؟» دقيقة كاملة (حتى لو الإعداد ٣٠)');
  await ev(() => JW_HOST.act('end-yes')); await tv.waitForTimeout(150);
  await reset(['fd2'], { fdSec: 30 }); await addTv(['أ', 'ب']); await tv.click('[data-a=start]'); await toPlay();
  ok(await ev(() => JW_HOST.state().timer.total) === 30000, '«أكلة هذا البلد» تبقى بالإعداد (٣٠ ث)');
  await ev(() => JW_HOST.act('end-yes')); await tv.waitForTimeout(150);

  // 4) ٨ ثواني بين الألعاب وتبدأ تلقائي (بدون أي ضغطة)
  await reset(['quiz', 'num']); await addTv(['أ', 'ب']); await tv.click('[data-a=start]');
  const t0 = await ev(() => JW_HOST.state().timer.total); ok(t0 === 3000 || t0 === 6000, '(1.65) بدون مقدمة: أول لعبة تبدأ بـ«استعدوا» (' + t0 + ')');
  await ev(() => JW_HOST.act('skip')); // ready
  await ev(() => { const S = JW_HOST.state(); S.gi = 0; JW_HOST.core.go('board'); });
  ok(await ev(() => JW_HOST.state().timer.total) === 8000, 'شاشة الترتيب ٨ ثواني');
  await ev(() => { const S = JW_HOST.state(); S.gi = 1; JW_HOST.core.go('intro'); });
  ok(await ev(() => JW_HOST.state().timer.total) === 8000, 'مقدمة اللعبة الثانية ٨ ثواني');
  const tt = Date.now(); let ph2 = ''; for (let i = 0; i < 40; i++) { ph2 = await ev(() => JW_HOST.state().phase); if (ph2 === 'play') break; await tv.waitForTimeout(500); }
  ok(ph2 === 'play' && Date.now() - tt > 8000 && Date.now() - tt < 16000, 'من المقدمة لين تبدأ اللعبة لوحدها بدون ضغط (' + Math.round((Date.now() - tt) / 100) / 10 + ' ث)');
  await ev(() => JW_HOST.act('end-yes')); await tv.waitForTimeout(150);

  // 5) ترتيب ونهاية واضحة بعدد كبير (٨ لاعبين) بدون ما يطلع شي برا الشاشة
  for (const [w, h] of [[1920, 1080], [1366, 768], [1280, 720]]) {
    await tv.setViewportSize({ width: w, height: h });
    await reset(['quiz'], { solo: true }); await ev(() => { ['فهد', 'نورة', 'سارة', 'خالد', 'ريم', 'عبدالله', 'منيرة', 'يوسف'].forEach(n => JW_HOST.core.addTv(n, -1)); JW_HOST.core.ensureTeams(); JW_HOST.core.save(); JW_HOST.render(); });
    await tv.click('[data-a=start]'); await toPlay(); await ev(() => { const S = JW_HOST.state(); S.players.forEach((p, j) => S.ans[p.id] = { i: S.item.ok, ms: 2000 + j * 1500 }); JW_HOST.core.go('reveal'); });
    await ev(() => JW_HOST.act('skip')); await tv.waitForTimeout(900);
    const bd = await ev(() => { const S = JW_HOST.state(); const rows = [...document.querySelectorAll('.srow')].map(e => e.getBoundingClientRect()); const h = document.querySelector('.hostbar').getBoundingClientRect(); return { ph: S.phase, n: rows.length, top: Math.min(...rows.map(r => r.top)), bot: Math.max(...rows.map(r => r.bottom)), host: h.top, ih: innerHeight }; });
    ok(bd.ph === 'board' && bd.n === 8 && bd.top > 60 && bd.bot <= bd.host + 2, w + '×' + h + ' ترتيب ٨ لاعبين كله ظاهر فوق الأزرار (' + Math.round(bd.top) + '–' + Math.round(bd.bot) + ' / ' + Math.round(bd.host) + ')');
    if (w === 1920) await tv.screenshot({ path: '/tmp/r148-board.png' });
    await ev(() => JW_HOST.core.go('final')); await tv.waitForTimeout(700);
    const fn = await ev(() => { const rows = [...document.querySelectorAll('.jw-rkr')].map(e => e.getBoundingClientRect()); const bt = [...document.querySelectorAll('.jw-final .row .btn')].map(e => e.getBoundingClientRect()); return { n: rows.length, bot: Math.max(...rows.map(r => r.bottom)), btnTop: Math.min(...bt.map(r => r.top)), btnBot: Math.max(...bt.map(r => r.bottom)), ih: innerHeight, sc: document.documentElement.scrollHeight }; });
    ok(fn.n === 8 && fn.bot <= fn.btnTop + 2 && fn.btnBot <= fn.ih + 1 && fn.sc <= fn.ih + 2, w + '×' + h + ' النهاية: قائمة ترتيب ٨ + الأزرار بدون تمرير');
    if (w === 1920) await tv.screenshot({ path: '/tmp/r148-final.png' });
    await ev(() => JW_HOST.act('findet')); await tv.waitForTimeout(300);
    ok(await tv.locator('.jw-bt tr.jw-tot').count() === 1, 'جدول كل الألعاب بـ«تفاصيل أكثر»');
    await ev(() => JW_HOST.act('findet'));
    await ev(() => JW_HOST.act('end-yes')).catch(() => {});
  }
  ok(errs.length === 0, 'ما فيه أخطاء صفحات ' + errs.join(' | '));
  await b.close(); console.log(f ? 'FAILS ' + f : 'all passed'); process.exit(f ? 1 : 0);
})();
