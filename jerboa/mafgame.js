/* لعبة مافيا كاملة بمتصفحات منفصلة، من مسح الباركود إلى إعلان الفائز + فحص الشبكة والسرية والتحديث */
const { hub, join, until, V, NAMES, tap } = require('./mafnet.js'), { webcrypto: { subtle } } = require('crypto'), fs = require('fs');
const FAST = { nightMin: 2, dawn: 3, word: 3, role: 3, none: 3, reveal: 20 }, u8 = s => new Uint8Array(Buffer.from(s, 'base64')), EC = { name: 'ECDH', namedCurve: 'P-256' };
const SHOT = process.env.MAF_SHOT; // مجلد لقطات (اختياري)
async function play({ n, mode = 'tv', extras = [], win = 'town', again = false, dark = false }) {
  let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); }, H = await hub({ T: FAST });
  try {
    const shot = async (p, k) => { if (SHOT) await p.screenshot({ path: SHOT + '/' + n + (dark ? 'd' : '') + '-' + k + '.png' }); };
    const main = mode === 'tv' ? await H.dev(1366, 768, H.url, { name: 'tv', dark }) : await H.dev(360, 640, H.url, { name: 'host', mobile: true });
    const ph = []; let S, act;
    await main.click('[data-a=' + mode + ']');
    if (mode === 'tv') { await main.waitForSelector('.qr svg'); S = () => main.evaluate(() => MAFIA_TV.room && JSON.parse(JSON.stringify(MAFIA_TV.room.state()))); act = s => tap(main, s); }
    else { await join(main, NAMES[0]); ph.push(main); S = () => ph[0].evaluate(() => MAFIA_PHONE.room && JSON.parse(JSON.stringify(MAFIA_PHONE.room.state()))); act = s => tap(ph[0], s); await main.waitForSelector('.mf-qr svg'); }
    const url = mode === 'tv' ? await main.evaluate(() => MAFIA_UI.joinUrl(MAFIA_TV.room.code(), MAFIA_TV.room.print())) : await main.evaluate(() => MAFIA_UI.joinUrl(MAFIA_PHONE.view().code, MAFIA_PHONE.view().k));
    ok(/room=[ACDEFHJKMNPQRTUVWXY3479]{4}&k=\w{12}/.test(url), 'رابط الباركود: رمز ٤ خانات وبصمة');
    const rest = NAMES.slice(ph.length, n), t0 = Date.now();
    for (let i = 0; i < rest.length; i += 4) ph.push(...await Promise.all(rest.slice(i, i + 4).map(async nm => join(await H.dev(360, 640, url, { name: nm, mobile: true, dev: false }), nm)))); // dev:false = الضيف يدخل بدون رمز المطوّر
    await until(async () => (await S()).players.length === n, 'دخول الكل'); console.log('   دخلوا', n, 'خلال', Date.now() - t0, 'ms');
    ok((await Promise.all(ph.map(V))).every(v => v.players.length === n), 'قائمة المنضمين عند الجميع');
    const dup = await H.dev(360, 640, url, { name: 'dup', mobile: true, dev: false }); await dup.waitForSelector('#jn'); await dup.fill('#jn', NAMES[0]); await dup.click('#jf button[type=submit]'); await until(() => dup.evaluate(() => /مستخدم/.test(document.body.textContent)), 'رفض الاسم المكرر'); ok(true, 'الاسم المكرر ينرفض'); H.pages.delete(dup); await dup.__c.close();
    { const a = await V(ph[2]); await ph[2].reload(); const v = await until(() => V(ph[2]), 'رجوع بغرفة الانتظار', 12000); ok(v.me.id === a.me.id && v.phase === 'LOBBY' && v.players.length === n, 'تحديث الصفحة بغرفة الانتظار يرجّع نفس اللاعب بدون تكرار'); }
    for (const x of extras) await main.evaluate(x => (window.MAFIA_TV && MAFIA_TV.room || MAFIA_PHONE.room).act({ a: 'set', k: 'extra', v: x }), x);
    await shot(main, 'lobby'); await act('[data-a=start]'); await until(async () => (await S()).phase === 'ROLE_REVEAL', 'البدء');
    const roleOf = async () => Object.fromEntries((await S()).players.map(p => [p.id, p.role])); let R0 = await roleOf(); console.log('   ', Object.values(R0).join(' '));
    const E = require('./../js/mafia-engine.js'), maf = r => E.ROLES[r].team === 'mafia';
    // السر ما يدخل الصفحة إلا والإصبع ضاغط
    const names = Object.values(E.ROLES).map(r => r.name), q = ph[2], inDom = () => q.evaluate(ns => ns.some(x => document.getElementById('mfcard').textContent.includes(x)), names);
    ok(!(await inDom()), 'قبل الضغط: الدور مو بالصفحة'); const bx = await q.locator('#mfhold').boundingBox();
    await q.mouse.move(bx.x + 40, bx.y + 20); await q.mouse.down(); await q.waitForTimeout(100); ok(!(await inDom()), 'ضغطة قصيرة ما تكشف'); await q.waitForTimeout(400);
    ok(await q.evaluate(r => document.getElementById('mfcard').textContent.includes(r), E.ROLES[R0[(await V(q)).me.id]].name), 'الضغط المطوّل يكشف الدور'); await q.mouse.up(); ok(!(await inDom()), 'رفع الإصبع يمسحه');
    let who = await Promise.all(ph.map(async p => (await V(p)).me.id));
    const reload = async (i, tag) => { const a = await V(ph[i]); await ph[i].reload(); const v = await until(() => V(ph[i]), 'رجوع بعد التحديث ' + tag, 12000); ok(v.me.id === a.me.id && v.me.role === a.me.role && v.phase !== 'LOBBY' && !v.me.wait, 'تحديث الصفحة بـ' + tag + ' يرجّع اللاعب لدوره'); };
    await reload(1, 'كشف الدور'); await Promise.all(ph.map(p => tap(p, '[data-a=knew]'))); await until(async () => (await S()).phase === 'NIGHT', 'الليل');
    const seen = {}, done = {}; let guard = 0, same = false, R = R0;
    const step = async () => {
      const s = await S(); if (!s) return; const al = s.players.filter(p => p.alive), key = s.phase + s.pn;
      if (done[key]) { await new Promise(r => setTimeout(r, 120)); return; }
      const vs = await Promise.all(ph.map(V)); if (vs.some(v => !v || v.pn !== s.pn)) { await new Promise(r => setTimeout(r, 60)); return; }
      done[key] = 1; const m1 = al.filter(p => maf(p.role)), t1 = al.filter(p => !maf(p.role) && p.role !== 'jester');
      if (s.phase === 'NIGHT') {
        if (s.night === 2 && !same) { same = true; await Promise.all(ph.map(p => p.waitForTimeout(150))); await identical(s); }
        const sheikhSees = t1.find(p => p.role !== 'sheikh') || t1[0];
        for (let i = 0; i < n; i++) { const me = s.players.find(p => p.id === who[i]), tk = vs[i].me.task; let to = 'none'; if (tk === 'kill') to = (t1.find(p => p.role === 'citizen') || t1[0]).id; else if (tk === 'protect') to = s.lastProtect === me.id ? 'none' : me.id; else if (tk === 'ask') to = m1[0].id; else if (tk === 'suspect') to = (al.find(p => p.id !== me.id && maf(p.role)) || { id: 'none' }).id; else if (tk === 'ghost') to = m1[0].id; await tap(ph[i], '[data-pick="' + to + '"]'); }
        if (!seen.NIGHT) await shot(ph[0], 'night'), await shot(main, 'tnight');
        if (s.night === 1) { const mi = who.findIndex(id => maf(R[id])); if (n >= 9) ok(vs[mi].me.partners.length === m1.length - 1, 'المافيا يعرفون بعض'); }
      } else if (s.phase === 'DISCUSSION') { if (extras.includes('mayor')) { const i = who.findIndex(id => R[id] === 'mayor' && al.some(p => p.id === id)); if (i >= 0 && !seen.may) { seen.may = 1; await tap(ph[i], '[data-a=mayor]'); await tap(ph[i], '[data-a=mayor]'); await until(async () => (await V(ph[0])).players.some(p => p.mayor), 'العمدة'); ok(true, 'العمدة انكشف للجميع'); } } await shot(main, 'talk'); if (!seen.DISCUSSION) { await reload(3 % n, 'النقاش'); if (mode === 'tv') { const pn = s.pn; await main.reload(); await until(async () => (await S()) && (await S()).pn === pn, 'رجوع الشاشة'); ok(true, 'تحديث شاشة العرض يرجّع نفس الغرفة والمرحلة'); } else { await ph[0].reload(); await until(async () => (await S()) && (await S()).pn === s.pn, 'رجوع جوال المضيف'); ok(true, 'تحديث جوال المضيف يرجّع نفس الغرفة والمرحلة'); } } await act('[data-a=endtalk]'); }
      else if (s.phase === 'VOTING' || s.phase === 'RUNOFF') {
        if (s.phase === 'RUNOFF' && !seen.RUNOFF) await reload(2, 'جولة الإعادة');
        const tgt = win === 'mafia' ? t1[0] : win === 'jester' ? al.find(p => p.role === 'jester') : m1[0], tie = !seen.tie && s.phase === 'VOTING' && al.length > 4;
        const two = tie ? al.filter(p => p.role !== 'mayor').slice(0, 2) : null; // العمدة صوته باثنين: ما يصير تعادل معه
        if (tie) seen.tie = 1;
        for (let i = 0; i < n; i++) { const me = al.find(p => p.id === who[i]); if (!me) continue; const x = al.indexOf(me); let to; if (tie) to = me === two[0] ? two[1].id : me === two[1] ? two[0].id : 'none2'; else if (s.phase === 'RUNOFF') to = 'none'; else to = me === tgt ? al.find(p => p !== tgt).id : tgt.id; if (to === 'none2') continue; await tap(ph[i], '[data-vote="' + to + '"]'); }
        if (!seen.VOTING) await reload(4, 'التصويت');
      } else if (s.phase === 'VOTE_RESULT') { await shot(main, 'result'); if (!seen.VOTE_RESULT) await reload(2, 'نتيجة التصويت'); }
      else if (s.phase === 'DAWN' && !seen.DAWN) { await reload(1, 'الفجر'); }
      if (s.phase === 'NIGHT' && !seen.NIGHT) await reload(0 + (mode === 'phone' ? 1 : 0), 'الليل');
      seen[s.phase] = 1;
    };
    /* لقطات الليل: نفس البكسل لكل الأدوار ما عدا سطر السؤال (وعدا اسم صاحب الجوال والعداد) */
    const identical = async s => {
      const css = '.mf-q,.mf-me,.ptimer{visibility:hidden!important}', pics = {}, dom = {}, qs = {};
      for (let i = 0; i < n; i++) { const p = s.players.find(x => x.id === who[i]); if (!p.alive || pics[p.role]) continue; await ph[i].addStyleTag({ content: css }); const cdp = await ph[i].context().newCDPSession(ph[i]); pics[p.role] = (await cdp.send('Page.captureScreenshot', { format: 'png' })).data; await cdp.detach(); /* CDP مباشرة: noshot.js يعطّل page.screenshot */ const d = await ph[i].evaluate(() => { const c = document.getElementById('app').cloneNode(true), a = c.querySelector('.mf-q'), q = a.textContent; a.textContent = ''; c.querySelector('.mf-me').remove(); c.querySelector('.ptimer').remove(); const r = document.querySelector('.mf-q').getBoundingClientRect(); return [c.innerHTML.replace(/<p class="pnet".*/, ''), q, r.height, document.querySelector('.mf-q').scrollWidth <= Math.ceil(r.width)]; }); dom[p.role] = d[0]; qs[p.role] = d[1]; ok(d[2] === 24 && d[3], 'سطر السؤال (' + p.role + ') ارتفاعه ثابت وما ينقص'); await ph[i].evaluate(() => document.head.lastElementChild.remove()); if (SHOT) await shot(ph[i], 'n2-' + p.role); }
      const ks = Object.keys(pics); if (process.env.MAF_SHOT) ks.forEach(k => fs.writeFileSync(process.env.MAF_SHOT + '/x-' + k + '.png', Buffer.from(pics[k], 'base64'))); console.log('   ', JSON.stringify(qs)); ok(ks.length >= 4 && pics[ks[0]].length > 5000 && ks.every(k => pics[k] === pics[ks[0]]), 'شاشة الليل بكسل ببكسل متطابقة لـ' + ks.length + ' أدوار'); ok(ks.every(k => dom[k] === dom[ks[0]]), 'وHTML متطابق'); ok(new Set(Object.values(qs)).size === 1, 'سطر الليل نفسه لكل الأدوار');
    };
    while ((await S().catch(() => null) || {}).phase !== 'GAME_OVER' && guard++ < 900) await step();
    const end = await S(); ok(end.phase === 'GAME_OVER' && end.win.team === win, 'الفائز: ' + (end.win || {}).team + ' (الليالي ' + end.night + ')');
    const vo = await until(async () => { const v = await V(ph[1]); return v.phase === 'GAME_OVER' && v; }, 'النهاية عند الجوالات'); ok(vo.players.every(p => p.role) && vo.nights.length === end.night, 'كل الأدوار والأحداث مكشوفة بالنهاية'); ok(!!seen.RUNOFF, 'مرّت جولة إعادة');
    await main.waitForTimeout(300); await shot(main, 'over'); await shot(ph[1], 'pover'); await tap(ph[1], '[data-tab=story]'); await shot(ph[1], 'pstory'); await tap(ph[1], '[data-tab=titles]'); await shot(ph[1], 'ptitles');
    await reload(2, 'النهاية');
    /* الشبكة: كل رسالة مشفّرة، وكل لاعب يفك رسائله بس، وما فيها دور غيره */
    const cut = H.log.length, plain = H.log.filter(m => { const x = JSON.parse(m.p).msg || {}; return !m.t.endsWith('/probe') && !x.e && !['hi', 'key', 'rekey'].includes(x.t); }); ok(!plain.length, 'كل رسائل اللعب مشفّرة (' + cut + ' رسالة)' + JSON.stringify(plain.slice(0, 1)));
    ok(!H.log.some(m => /mafia|doctor|sheikh|forger|sniper|jester/.test(m.p.replace(/"c":"[^"]*"/g, ''))), 'ما فيه اسم دور مكشوف بالشبكة');
    const sizes = {}, hostPub = JSON.parse(H.log.map(m => m.p).find(p => p.includes('"t":"key"'))).msg.pub; let leaks = 0, dec = 0, foreign = 0, part = 0;
    const hp = await subtle.importKey('raw', u8(hostPub), EC, false, []), ids = [];
    for (let i = mode === 'phone' ? 1 : 0; i < n; i++) { const r = await ph[i].evaluate(() => { const m = JSON.parse(localStorage.getItem('maf_me_v1')); return Object.values(m.rooms)[0]; }); const pk = await subtle.importKey('jwk', r.priv, EC, false, ['deriveKey']); ids.push({ i, pid: r.pid, k: await subtle.deriveKey({ name: 'ECDH', public: hp }, pk, { name: 'AES-GCM', length: 256 }, false, ['decrypt']) }); }
    const open = (k, e) => subtle.decrypt({ name: 'AES-GCM', iv: u8(e.iv), additionalData: new TextEncoder().encode('h') }, k, u8(e.c)).then(b => JSON.parse(new TextDecoder().decode(b)), () => null), shown = {};
    for (const a of ids) { const mine = H.log.filter(m => m.t.endsWith('/p/' + a.pid) && m.p.includes('"e":')); const my = who[a.i];
      for (const m of mine) { const o = await open(a.k, JSON.parse(m.p).msg.e); if (!o || o.t !== 'state') { if (o && (o.t === 'part' || o.t === 'bak')) part++; continue; } dec++; if (o.phase === 'NIGHT') sizes[JSON.parse(m.p).msg.e.c.length] = 1;
        if (o.me.role && o.me.role !== R0[my]) leaks++; if (o.phase === 'GAME_OVER') continue;
        o.players.forEach(p => { if (p.role && p.alive) leaks++; }); if (o.nights || o.win || o.ballots) leaks++;
        if (!maf(R0[my]) && JSON.stringify(o.me.partners || []) !== '[]') leaks++; if ((o.me.partners || []).some(x => !maf(R0[x.id]) || x.role)) leaks++; if (o.me.res && o.me.res.length && R0[my] !== 'sheikh') leaks++; }
      const other = H.log.filter(m => !m.t.endsWith('/p/' + a.pid) && m.p.includes('"e":')).filter((_, j) => j % 37 === 0); for (const m of other) if (await open(a.k, JSON.parse(m.p).msg.e)) foreign++; }
    ok(dec > n * 5 && !leaks, 'فك ' + dec + ' نسخة بمفتاح صاحبها: ولا دور لغيره (' + leaks + ')'); ok(!foreign, 'وما أحد يقدر يفك رسائل غيره'); ok(Object.keys(sizes).length === 1, 'رسائل الليل كلها نفس الطول ' + Object.keys(sizes)); if (mode === 'phone') ok(part > 0, 'النسخة الاحتياطية انرسلت مشفّرة (' + part + ')');
    if (again) { await act('[data-a=again]'); await until(async () => (await S()).phase === 'ROLE_REVEAL' && (await V(ph[3])).phase === 'ROLE_REVEAL', 'جولة ثانية'); const s = await S(); ok(s.players.length === n && s.players.every(p => p.alive), 'جولة ثانية بنفس اللاعبين بدون باركود'); }
  } catch (e) { ok(false, 'توقف: ' + e.message.split('\n')[0]); }
  ok(!H.errs.length, 'بدون أخطاء صفحة ' + H.errs.slice(0, 3)); await H.close(); console.log(f ? 'FAILS ' + f : 'ALL OK'); process.exit(f ? 1 : 0);
}
module.exports = play;
