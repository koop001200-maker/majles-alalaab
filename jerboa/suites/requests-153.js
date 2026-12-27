// طلب 1.53: لمّة — شريط المقدّم تحت (إيقاف + التالي بس) وزر ⚙️ فوق يسار فيه الباركود وتعديل النقاط وإعادة الجولة وإنهاء وتعديل الفرق؛ نقاط الجولة ما تركب الشريط؛ «وين هذا الطبق؟»
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const errs = [];
  for (const [W, H] of [[1920, 1080], [1366, 768], [1024, 600]]) {
    const c = await b.newContext({ viewport: { width: W, height: H }, reducedMotion: 'reduce' }); c.setDefaultTimeout(8000);
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(600); await p.click('#go').then(() => p.click('#whoskip')); await p.waitForTimeout(300);
    await p.locator('a.game[href="jawlat.html"]').click(); await p.waitForTimeout(1400); await require('../jwopen.js')(p); const fr = p.frame({ name: 'majlis-play' });
    for (const n of ['فهد', 'نورة', 'جدي', 'ريم']) { await fr.fill('#jw-tvname', n); await fr.click('[data-a=tvadd]'); await fr.waitForTimeout(100); }
    const st = () => fr.evaluate(() => { const s = JW_HOST.state(); return { ph: s.phase, n: s.players.length, t: s.players.map(x => x.name + ':' + x.team).join(',') }; });
    await fr.evaluate(() => { const S = JW_HOST.state(); S.settings.games = ['quiz', 'order'].concat(S.settings.games.filter(k => k !== 'quiz' && k !== 'order')); S.settings.off = {}; S.settings.games.forEach(k => { if (k !== 'quiz' && k !== 'order') S.settings.off[k] = true; }); S.settings.rounds = 1; JW_HOST.core.save(); JW_HOST.render(); });
    await fr.click('[data-a=start]'); await fr.waitForSelector('.hostbar'); await fr.waitForTimeout(200);
    const tag = W + '×' + H + ': ';
    const hb = await fr.evaluate(() => ({ acts: [].map.call(document.querySelectorAll('.hostbar [data-a]'), e => e.dataset.a), gear: (() => { const g = document.querySelector('.jw-gear'); if (!g) return null; const r = g.getBoundingClientRect(); return { l: r.left, t: r.top, b: r.bottom, r: r.right }; })() }));
    ok(hb.acts.join() === 'pause,skip', tag + 'تحت إيقاف + التالي بس (' + hb.acts.join() + ')');
    ok(hb.gear && hb.gear.t < 120 && hb.gear.r < W / 2, tag + 'زر ⚙️ فوق يسار ' + JSON.stringify(hb.gear));
    for (let i = 0; i < 6 && (await st()).ph !== 'play'; i++) { await fr.evaluate(() => JW_HOST.act('skip')); await fr.waitForTimeout(200); }
    await fr.click('.jw-gear'); await fr.waitForSelector('.jw-gm');
    const m = await fr.evaluate(() => { const q = document.querySelector('.jw-gm .qr svg'), mo = document.querySelector('.modal').getBoundingClientRect(), qq = q && q.getBoundingClientRect(); return { qr: !!q && qq.width > 80, code: (document.querySelector('.jw-gm .codebig') || {}).textContent, has: ['scores', 'redo', 'end'].map(a => !!document.querySelector('.jw-gm [data-a=' + a + ']')), mem: document.querySelectorAll('.jw-gm .jw-m').length, inView: mo.top >= -1 && mo.bottom <= innerHeight + 1 && mo.left >= -1 && mo.right <= innerWidth + 1, code0: JW_HOST.state().code }; });
    ok(m.qr && m.code === m.code0, tag + 'الباركود ورمز الغرفة بالإعدادات');
    ok(m.has.every(Boolean) && m.mem === 4, tag + 'تعديل النقاط/إعادة/إنهاء + ٤ لاعبين بالقائمة (' + m.has + ',' + m.mem + ')');
    ok(m.inView, tag + 'النافذة كلها بالشاشة');
    // أطلع واحد وأدخل واحد
    const before = await st();
    await fr.fill('#jw-tvname', 'سعد'); await fr.selectOption('#jw-tvteam', '1'); await fr.click('[data-a=tvadd]'); await fr.waitForTimeout(200);
    let a = await st(); ok(a.n === before.n + 1 && /سعد:1/.test(a.t), tag + 'إدخال لاعب جديد بالفريق ٢ وسط اللعب (' + a.t + ')');
    ok(await fr.evaluate(() => document.querySelectorAll('.jw-gm .jw-m').length) === 5, tag + 'القائمة تتحدث');
    const kid = await fr.evaluate(() => { const s = JW_HOST.state(), p = s.players.find(x => x.name === 'جدي'); return p && p.id; });
    await fr.click('.jw-gm [data-a=kick][data-id="' + kid + '"]'); await fr.waitForTimeout(200);
    a = await st(); ok(!/جدي/.test(a.t), tag + 'إخراج لاعب وسط اللعب (' + a.t + ')');
    // آخر لاعب بفريقه ما ينشال
    const t0 = await fr.evaluate(() => { const s = JW_HOST.state(); const o = {}; s.players.forEach(p => { (o[p.team] = o[p.team] || []).push(p); }); const k = Object.keys(o).find(k => o[k].length === 1); return k != null ? o[k][0].id : null; });
    if (t0) { const n0 = (await st()).n; await fr.click('.jw-gm [data-a=kick][data-id="' + t0 + '"]'); await fr.waitForTimeout(150); ok((await st()).n === n0, tag + 'آخر لاعب بالفريق ما ينشال'); }
    await fr.click('.jw-gm [data-a=scores]'); await fr.waitForSelector('.jw-adj'); ok(true, tag + 'تعديل النقاط يفتح');
    await fr.click('.modal [data-a=close]'); await fr.waitForTimeout(100);
    await fr.click('.jw-gear'); await fr.click('.jw-gm [data-a=redo]'); ok(await fr.locator('[data-a=redo-yes]').count() === 1, tag + 'إعادة الجولة تسأل'); await fr.click('.modal [data-a=close]');
    await fr.click('.jw-gear'); await fr.click('.jw-gm [data-a=end]'); ok(await fr.locator('[data-a=end-yes]').count() === 1, tag + 'إنهاء يسأل'); await fr.click('.modal [data-a=close]');
    // ما فيه ازدحام: نقاط الجولة تحت ما تركب شريط الأزرار (رتّبها فيها ٦ بطاقات)
    let rev = null;
    for (let g = 0; g < 2; g++) {
      for (let i = 0; i < 8 && (await st()).ph !== 'reveal'; i++) { await fr.evaluate(() => JW_HOST.act('skip')); await fr.waitForTimeout(150); }
      if ((await st()).ph !== 'reveal') break;
      await fr.waitForTimeout(700);
      rev = await fr.evaluate(() => { const hbT = document.querySelector('.hostbar').getBoundingClientRect().top, bad = []; document.querySelectorAll('.stage *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width > 4 && r.height > 4 && r.bottom > hbT + 2 && getComputedStyle(e).position !== 'fixed') bad.push(e.className.toString().slice(0, 24)); }); return { g: JW_HOST.core.cur(), bad: bad.slice(0, 4), cp: document.querySelectorAll('.jw-colp').length }; });
      ok(rev.bad.length === 0, tag + 'كشف ' + rev.g + ': ولا شي يركب شريط الأزرار ' + rev.bad.join('|'));
      await fr.evaluate(() => JW_HOST.act('skip')); await fr.waitForTimeout(200);
    }
    await c.close();
  }
  // الاسم
  const c2 = await b.newContext({ viewport: { width: 1366, height: 768 } }); const p2 = await c2.newPage(); await p2.goto('file://' + R + '/jawlat.html'); await p2.waitForTimeout(500);
  const nm = await p2.evaluate(() => (window.JW_GAMES || []).filter(g => g.k === 'fd1').map(g => g.name)[0]); ok(nm === 'وين هذا الطبق؟', 'اسم اللعبة: ' + nm);
  await c2.close();
  ok(errs.length === 0, 'بدون أخطاء ' + errs.join('|'));
  await b.close(); console.log(f ? 'FAILED ' + f : 'ALL OK'); process.exit(f ? 1 : 0);
})();
