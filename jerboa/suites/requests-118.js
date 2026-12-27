// طلب 1.18: «زر شاشة كاملة للجولات + دخّل رتّب وفوز ضمن جولات بنفس التنسيق وأسلوب اللعب»
// الطريق الحقيقي: الرئيسية ← «🎮 لعب حر» ← «جولات» (الإطار) + جوالات ?room=…&local=1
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
  const st = fr => fr.evaluate(() => { const s = JW_HOST.state(); return JSON.parse(JSON.stringify({ ph: s.phase, ri: s.ri, hide: !!s.hide, item: s.item, res: s.res, ans: s.ans, teams: s.teams.map(t => t.score), pl: s.players.map(p => ({ id: p.id, n: p.name, t: p.team })) })); });
  const txt = p => p.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
  const skipTo = async (fr, ph) => { for (let i = 0; i < 14; i++) { const s = await st(fr); if (s.ph === ph) return s; if (s.ph !== 'lobby' && s.ph !== 'final') await fr.click('[data-a=skip]').catch(() => {}); await fr.waitForTimeout(450); } return st(fr); };
  // يرتّب بالضغط: want = ترتيب البطاقات المعروضة (أرقامها بالجوال)
  const arrange = async (p, want) => { for (let k = 0; k < want.length - 1; k++) { await p.click(`[data-p=ord][data-i="${want[k]}"]`); await p.waitForTimeout(60); } };
  const correctDisplay = sh => sh.map((ci, d) => [ci, d]).sort((a, b) => a[0] - b[0]).map(x => x[1]); // البطاقة المعروضة رقم d مكانها الصح ci

  // ===== ١) زر الشاشة الكاملة =====
  {
    const { tv, fr, c } = await open(1366, 768);
    // (1.93) الموقع يدخل الشاشة الكاملة مع أول ضغطة: الزر داخل لمّة يبدأ «خروج»
    ok(await tv.evaluate(() => !!document.fullscreenElement) && await fr.$$eval('[data-a=fs]', l => l.every(x => /خروج/.test(x.textContent))), 'opens already fullscreen, button says «✕ خروج»');
    await fr.click('[data-a=fs]'); await tv.waitForTimeout(800);
    const lb = await fr.$$eval('[data-a=fs]', l => l.map(x => x.textContent.trim()));
    ok(lb.length === 1 && lb.every(t => /شاشة كاملة/.test(t)), 'lobby + top bar: «⛶ شاشة كاملة» with text (' + lb.join(' | ') + ')');
    await fr.click('[data-a=fs]'); await tv.waitForTimeout(800);
    const on = await tv.evaluate(() => !!document.fullscreenElement);
    const lb2 = await fr.$$eval('[data-a=fs]', l => l.map(x => x.textContent.trim()));
    ok(on && lb2.every(t => /خروج/.test(t)), 'click → the whole majlis page goes fullscreen, buttons say «✕ خروج» (' + on + ')');
    await fr.click('.jw-top [data-a=fs], header [data-a=fs]'); await tv.waitForTimeout(800);
    ok(!(await tv.evaluate(() => !!document.fullscreenElement)) && (await fr.$$eval('[data-a=fs]', l => l.every(x => /شاشة كاملة/.test(x.textContent)))), 'click again → leaves fullscreen');
    const code = await fr.evaluate(() => JW_HOST.state().code);
    const p = await join(c, code, 'فهد', 1);
    ok(await p.locator('[data-p=fs]').count() === 1, 'phone header has ⛶ (Android Chrome supports it; hidden where unsupported)');
    await c.close();
  }

  // ===== ٢) «رتّبها» بفريقين: جولة عادية + «جولة المجهول» =====
  {
    const { c, fr, tv } = await open();
    await fr.click('[data-a=settings]'); await fr.waitForTimeout(250);
    ok(/رتّبها/.test(await fr.textContent('[data-a=gon][data-v=order]')), '«🔢 رتّبها» is in ⚙️ games list');
    await fr.click('[data-a=close]'); await fr.waitForTimeout(150);
    await only(fr, ['order'], 2);
    const code = await fr.evaluate(() => JW_HOST.state().code);
    const names = ['فهد', 'نورة', 'سارة', 'سعود'], ph = [];
    for (let i = 0; i < 4; i++) ph.push(await join(c, code, names[i], i + 1));
    await fr.click('[data-a=start]');
    let s = await skipTo(fr, 'play');
    const n = s.item.it.length, sh = s.item.sh, good = correctDisplay(sh);
    ok(n >= 4 && n <= 6 && !s.item.unk && !s.hide, 'round 1: ' + n + ' cards from «رتّب وفوز» (' + s.item.t + '), normal round');
    const tvCards = await fr.$$eval('.jw-card', l => l.map(x => x.textContent));
    ok(tvCards.length === n && tvCards.join('|') === sh.map(ci => s.item.it[ci][0]).join('|') && /⬆️/.test(await txt(fr)), 'TV shows the shuffled cards + the rule (first/last)');
    const phTxt = await txt(ph[0]);
    ok(await ph[0].locator('[data-p=ord]').count() === n && (await ph[0].$eval('[data-p=ordsend]', x => x.disabled)), 'phone: all cards to tap, «أرسل» disabled until complete');
    // فهد: كامل بسرعة
    await arrange(ph[0], good);
    ok(await ph[0].locator('.pslot.on').count() === n && !(await ph[0].$eval('[data-p=ordsend]', x => x.disabled)), 'tapping n−1 cards places the last one by itself → «أرسل» enabled');
    await ph[0].click('[data-p=ordsend]'); await ph[0].waitForTimeout(400);
    ok(/وصل ترتيبك/.test(await txt(ph[0])), 'sent → «✅ وصل ترتيبك»');
    // نورة: غلطة وحدة — تبديل آخر بطاقتين، مع تجربة الشيل والتراجع
    const one = good.slice(); [one[n - 2], one[n - 1]] = [one[n - 1], one[n - 2]];
    await ph[1].click(`[data-p=ord][data-i="${one[1]}"]`); await ph[1].click('[data-p=unord][data-i="0"]'); await ph[1].waitForTimeout(80);
    ok(await ph[1].locator('.pslot.on').count() === 0, 'tap a placed card → it goes back');
    await ph[1].click(`[data-p=ord][data-i="${one[0]}"]`); await ph[1].click(`[data-p=ord][data-i="${one[2]}"]`); await ph[1].click('[data-p=ordundo]'); await ph[1].waitForTimeout(80);
    ok(await ph[1].locator('.pslot.on').count() === 1, '↩️ تراجع removes the last one');
    for (let k = 1; k < n - 1; k++) await ph[1].click(`[data-p=ord][data-i="${one[k]}"]`);
    await ph[1].click('[data-p=ordsend]');
    // سارة: بالعكس (أسوأ من العشوائي) — سعود ما يرسل
    const rev = good.slice().reverse(); await arrange(ph[2], rev); await ph[2].click('[data-p=ordsend]');
    await fr.waitForTimeout(300);
    ok(await fr.locator('.who .done').count() === 3, 'TV: 3 avatars marked as done (no orders shown on TV)');
    // تلاعب: جواب ثاني، وجواب ناقص
    await ph[0].evaluate(() => JW_PHONE._send({ t: 'ans', v: [0, 0, 1, 2], ms: 1 })); await ph[3].evaluate(() => JW_PHONE._send({ t: 'ans', v: [0, 1], ms: 1 }));
    await fr.waitForTimeout(300); s = await st(fr);
    ok(Object.keys(s.ans).length === 3, 'a second answer and a broken order are ignored');
    s = await skipTo(fr, 'reveal'); await fr.waitForTimeout(600);
    const id = nm => s.pl.find(x => x.n === nm).id, R0 = s.res;
    ok(R0.inv[id('فهد')] === 0 && R0.p[id('فهد')] >= 50 && R0.p[id('فهد')] <= 100, 'perfect order: 50–100 by speed (' + R0.p[id('فهد')] + ')');
    ok(R0.inv[id('نورة')] === 1 && R0.p[id('نورة')] === 35, 'one swap = 35');
    ok(R0.inv[id('سارة')] === n * (n - 1) / 2 && R0.p[id('سارة')] === -10, 'reversed (worse than random) = −10 with penalty on');
    ok(R0.p[id('سعود')] == null, 'no answer → not counted in his team average');
    const tvR = await txt(fr);
    ok(await fr.locator('.jw-ordrv li').count() === n && s.item.it.every(x => tvR.includes(x[0])) && /🎯/.test(tvR), 'TV reveal: the correct order with details + 🎯 next to the perfect player');
    ok(/أصعب بطاقة/.test(tvR) === (R0.hard != null), '«🧠 أصعب بطاقة» marked when one card was missed most');
    await ph[1].waitForTimeout(300);
    ok(/غلطة وحدة/.test(await txt(ph[1])) && /ترتيب كامل/.test(await txt(ph[0])), 'phones: «🎯 ترتيب كامل!» / «غلطة وحدة — بطاقتين متبادلة»');
    // الجولة الثانية = المجهول
    s = await skipTo(fr, 'play');
    ok(s.ri === 1 && s.item.unk && s.hide, 'last round = «❓ جولة المجهول»: rule hidden first');
    ok(/وش طريقة الترتيب/.test(await txt(fr)) && !(await txt(fr)).includes(s.item.r) && await fr.locator('.jw-card').count() === s.item.it.length, 'TV: cards shown, the rule is not');
    await ph[0].waitForTimeout(300);
    ok(/جولة المجهول/.test(await txt(ph[0])) && !(await ph[0].locator('[data-p=ord]').count()), 'phone: cards visible but nothing to tap yet');
    await ph[0].evaluate(n => JW_PHONE._send({ t: 'ans', v: Array.from({ length: n }, (_, i) => i), ms: 1 }), s.item.it.length); await fr.waitForTimeout(300);
    ok(!Object.keys((await st(fr)).ans).length, 'an answer during the hidden part is refused');
    for (let i = 0; i < 30 && (await st(fr)).hide; i++) await fr.waitForTimeout(400);
    s = await st(fr); await ph[0].waitForTimeout(400);
    ok(!s.hide && (await txt(fr)).includes(s.item.r) && await ph[0].locator('[data-p=ord]').count() === s.item.it.length, 'after ~7 s the rule shows on the TV and the phones can arrange');
    const g2 = correctDisplay(s.item.sh);
    for (const p of ph) { await arrange(p, g2); await p.click('[data-p=ordsend]'); }
    s = await skipTo(fr, 'reveal');
    ok(Object.values(s.res.inv).every(e => e === 0), 'all four perfect → round ends by itself (everyone answered)');
    // النهاية والجائزة
    s = await skipTo(fr, 'final'); await fr.waitForTimeout(800);
    ok(/العقل المرتّب/.test(await txt(fr)) && /فهد/.test(await txt(fr)), 'final screen award «🧠 العقل المرتّب» (most perfect orders)');
    await c.close();
  }

  // ===== ٣) كل واحد لحاله + تحديث التلفزيون وسط الجولة =====
  {
    const { c, fr, tv } = await open(1366, 768);
    await only(fr, ['order'], 1);
    await fr.click('.jw-mode [data-a=solo][data-v="1"]'); await fr.waitForTimeout(200);
    const code = await fr.evaluate(() => JW_HOST.state().code);
    const a = await join(c, code, 'ريم', 1), b2 = await join(c, code, 'خالد', 2);
    await fr.click('[data-a=start]'); let s = await skipTo(fr, 'play');
    const id0 = s.item.id;
    await tv.reload(); await tv.waitForTimeout(1600);
    const fr2 = tv.frame({ name: 'majlis-play' }); s = await st(fr2);
    ok(s.ph === 'play' && s.item.id === id0, 'TV refresh mid-round: same cards');
    await a.waitForTimeout(600);
    await arrange(a, correctDisplay(s.item.sh)); await a.click('[data-p=ordsend]');
    s = await skipTo(fr2, 'reveal'); await a.waitForTimeout(400);
    ok(/لك/.test(await txt(a)) && s.res.t[s.pl.find(x => x.n === 'ريم').t].pts >= 50, 'solo: «+N لك» and the slot gets her points');
    await c.close();
  }

  // ===== ٤) المقاسات: التلفزيون بست بطاقات والجوال =====
  for (const [w, h] of [[1920, 1080], [1366, 768], [1280, 720]]) {
    const { c, fr } = await open(w, h);
    await only(fr, ['order'], 1);
    await fr.evaluate(() => { const B = JW_BANK.order; const six = B.filter(x => x.it.length === 6).map(x => x.id); JW_HOST.state().used.order = B.filter(x => x.it.length !== 6).map(x => x.id); JW_HOST.core.save(); });
    const code = await fr.evaluate(() => JW_HOST.state().code);
    const ps = [await join(c, code, 'أ', 1, { width: 360, height: 640 }), await join(c, code, 'ب', 2, { width: 390, height: 844 })];
    await fr.click('[data-a=start]'); const s = await skipTo(fr, 'play'); await fr.waitForTimeout(500);
    const L = await fr.evaluate(() => { const bad = [...document.querySelectorAll('.jw-card, .jw-ordr, .question, .who')].filter(e => { const r = e.getBoundingClientRect(); return r.bottom > innerHeight + 1 || r.top < 0 || r.right > innerWidth + 1 || r.left < -1; }).map(e => e.className); return { bad, hs: document.documentElement.scrollWidth > innerWidth + 1 }; });
    ok(s.item.it.length === 6 && !L.bad.length && !L.hs, w + 'x' + h + ': 6 cards + rule + avatars on screen ' + JSON.stringify(L));
    for (const p of ps) {
      await p.waitForTimeout(400); await arrange(p, correctDisplay(s.item.sh));
      const vp = p.viewportSize();
      const r = await p.evaluate(() => { const b = document.querySelector('[data-p=ordsend]'); b.scrollIntoView({ block: 'nearest' }); const q = b.getBoundingClientRect(); return { vis: q.bottom <= innerHeight + 1 && q.top >= 0, hs: document.documentElement.scrollWidth > innerWidth + 1, fit: document.scrollingElement.scrollHeight <= innerHeight + 2 }; });
      ok(r.vis && !r.hs, `phone ${vp.width}x${vp.height}: 6 cards arranged, «أرسل» reachable, no sideways scroll (fits without scrolling: ${r.fit})`);
    }
    await c.close();
  }

  ok(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 4)));
  await b.close();
  console.log(f ? f + ' failed' : 'all passed'); process.exit(f ? 1 : 0);
})();
