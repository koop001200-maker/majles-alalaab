// طلب نسخة 1.01: «1 و 3 خله ضمن بطولة المجلس + 4 بس خلها افضل + 6 … متسق مع المسابقة»
// ① التتويج + إحصائيات طريفة + «🔁 الثأر»  ③ دوري المجلس (مواسم ٥ بطولات) + مين غلب مين + حامل اللقب
// ④ 🎴 بطاقات المفاجأة داخل البطولة  ⑥ الألقاب لكل اسم.
// الطريق الحقيقي: الرئيسية ← شاشة البداية ← «🏆 بطولة المجلس». حسابات البطاقات نتأكد منها بحالة محضّرة (مثل family-joker).
const R = process.env.JROOT || '/home/user/-.';
const S = process.env.S || '/tmp';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const fresh = async (w, h, dark) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    if (dark) await c.addInitScript(() => { try { localStorage.setItem('majlis_dark', '1'); } catch (e) {} });
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(700);
    await p.click('#go', { force: true }); await p.waitForTimeout(600);
    return [c, p];
  };
  const T = p => p.textContent('#fambox');
  const F = p => p.evaluate(() => JSON.parse(localStorage.getItem('majlis_fam')));
  const L = p => p.evaluate(() => JSON.parse(localStorage.getItem('majlis_league') || '[]'));
  const reopen = async p => { await p.evaluate(() => { document.getElementById('famdlg').hidden = true; document.getElementById('fambtn').click(); }); await p.waitForTimeout(200); };
  const setF = (p, o) => p.evaluate(o => { const g = [...document.querySelectorAll('a.game:not(.locked)')].map(a => a.getAttribute('href')); o.games = g.slice(0, o.n); delete o.n; localStorage.setItem('majlis_fam', JSON.stringify(o)); }, o);
  const nx = async p => { for (let i = 0; i < 3; i++) { const n = p.locator('#fambox [data-f=next]'); if (!(await n.count())) break; await n.click(); await p.waitForTimeout(80); } }; // 1.03: نتيجة اللعبة ← ترتيب البطولة ← المرحلة
  const playBack = async p => { await p.click('[data-f=play]'); await p.waitForTimeout(800); await p.goBack(); await p.waitForTimeout(700); };
  const rank = async (p, order) => { for (const i of order) { await p.click('[data-fw="' + i + '"]'); await p.waitForTimeout(60); } };

  // ===== 1) بطولة كاملة من طريق المستخدم: البطاقات، التتويج، الدوري، التراجع، الثأر =====
  for (const [w, h] of [[1920, 1080], [390, 844]]) {
    const tag = w + 'x' + h + ': ';
    const [c, p] = await fresh(w, h);
    await p.click('#fambtn'); await p.waitForTimeout(300);
    ok(await p.locator('#famdlg').isVisible(), tag + 'tournament opens from the main page');
    ok(await p.locator('[data-f-ev]').isChecked(), tag + '🎴 surprise cards are on by default');
    ok((await T(p)).includes('الموسم 1 · البطولة 1 من 5'), tag + 'setup says which league season/slot this tournament counts for');
    await p.click('[data-f-kind=players]'); await p.fill('[data-ft="0"]', 'سعود'); await p.fill('[data-ft="1"]', 'فهد'); await p.click('[data-f=addteam]'); await p.fill('[data-ft="2"]', 'نورة');
    await p.check('[data-f-pick]'); await p.check('[data-f-jk]');
    await p.click('[data-f=start]'); await p.waitForTimeout(250);
    ok(await p.locator('.f-draw').count() === 0 && await p.locator('[data-f=play]').count() === 1, tag + 'game 1 has no card (cards start from game 2)');
    ok((await T(p)).includes('الموسم 1 · البطولة 1 من 5'), tag + 'stage 1 shows the season line');
    await playBack(p); await rank(p, [2, 0]); await p.click('[data-f=famok]'); await p.waitForTimeout(300); await nx(p);
    ok(await p.locator('.f-draw').count() === 1 && await p.locator('[data-f=play]').count() === 0 && await p.locator('[data-fjk]').count() === 0, tag + 'game 2: draw the card first (no play, no joker yet)');
    ok(await p.evaluate(() => document.activeElement && document.activeElement.classList.contains('f-draw')), tag + 'remote: focus lands on «اسحب البطاقة»');
    await p.screenshot({ path: S + '/r101_draw_' + w + '.png' });
    await p.click('.f-draw'); await p.waitForTimeout(300);
    let s = await F(p);
    ok(s.ev && s.ev['1'] && ['wta', 'hunt', 'last'].includes(s.ev['1'].c), tag + 'card drawn and stored, never «دبل» while jokers are unused: ' + JSON.stringify(s.ev));
    ok(await p.locator('.f-card').count() === 1 && await p.locator('[data-f=play]').count() === 1 && await p.locator('[data-fjk]').count() === 3, tag + 'card shown, then joker choice and play appear');
    ok(await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-f') === 'play'), tag + 'remote: focus moves to «ابدأ» after drawing');
    await p.screenshot({ path: S + '/r101_card_' + w + '.png' });
    await p.evaluate(() => { document.getElementById('famdlg').hidden = true; }); await reopen(p);
    ok(await p.locator('.f-draw').count() === 0 && JSON.stringify((await F(p)).ev) === JSON.stringify(s.ev), tag + 'reopening does not redraw the card');
    await playBack(p); await rank(p, [0, 1]);
    ok(await p.locator('#fambox .f-card').count() === 1, tag + 'result screen explains the card');
    await p.click('[data-f=famok]'); await p.waitForTimeout(300); await nx(p);
    s = await F(p); ok(Array.isArray(s.results[1].evx) && s.results[1].ev === s.ev['1'].c, tag + 'result stores what the card gave each one');
    if (await p.locator('.f-draw').count()) { await p.click('.f-draw'); await p.waitForTimeout(250); }
    await playBack(p); await rank(p, [2, 1]); await p.click('[data-f=famok]'); await p.waitForTimeout(200); await nx(p); await nx(p); await p.waitForTimeout(3600);
    ok(await p.locator('#fambox .f-theater').count() === 1, tag + 'final opens on the crowning stage');
    await p.click('#fambox [data-f=results]'); await p.waitForTimeout(250); // 1.04: التفاصيل بـ«📜 استعراض النتائج»
    const fin = await T(p);
    ok(/بطلة? بطولة المجلس/.test(fin) && fin.includes('🔁 الثأر'), tag + 'final: champion (1.11: «بطلة» for نورة) + «🔁 الثأر» button');
    ok(await p.locator('#fambox .f-league').count() === 1 && fin.includes('الموسم 1 (بعد 1 من 5)'), tag + 'final shows the league/season line');
    ok(fin.includes('🏅 لقب جديد'), tag + 'final announces the first title');
    let lg = await L(p); ok(lg.length === 1 && lg[0].s === 1 && lg[0].q === 1 && lg[0].k === 'players' && lg[0].st.length === 3, tag + 'tournament saved to the league log');
    await p.screenshot({ path: S + '/r101_final_' + w + '.png' });
    // 🏅 الدوري من شاشة التتويج ثم رجوع
    await p.click('[data-f=league]'); await p.waitForTimeout(250);
    const lv = await T(p); ok(lv.includes('دوري المجلس') && lv.includes('الألقاب') && await p.locator('#fambox .f-board > div').count() === 3, tag + 'league view: season table + titles');
    await p.screenshot({ path: S + '/r101_league_' + w + '.png' });
    await p.click('[data-f=lgback]'); await p.waitForTimeout(250); ok((await T(p)).includes('🔁 الثأر'), tag + 'back from the league returns to the final');
    // ↩ تراجع يشيل البطولة من الدوري، والاعتماد يرجّعها مرة وحدة
    await p.click('[data-f=undo]'); await p.waitForTimeout(250); lg = await L(p); ok(lg.length === 0, tag + 'undo removes the tournament from the league');
    await rank(p, [2, 1]); await p.click('[data-f=famok]'); await p.waitForTimeout(400); await nx(p); lg = await L(p); ok(lg.length === 1, tag + 're-confirm saves it once');
    // 🔁 الثأر: نفس الأسماء، حامل اللقب، والأخير يختار أول لعبة
    const before = await F(p);
    const champ = before.teams.reduce((a, t) => (t.pts > a.pts ? t : a)).name;
    ok(await p.locator('#fambox .f-theater').count() === 1, tag + 're-confirm after undo opens the stage again');
    await p.click('#fambox [data-f=results]'); await p.waitForTimeout(250);
    await p.click('[data-f=again]'); await p.waitForTimeout(250);
    const rv = await T(p); s = await F(p);
    ok(s.idx === 0 && s.cards === true && s.rev && s.rev.champ.length >= 1, tag + 'rematch keeps names and rules: ' + JSON.stringify(s.rev));
    ok(/👑 حاملة? اللقب/.test(rv) && rv.includes(champ) && rv.includes('جولة الثأر') && rv.includes('الموسم 1 · البطولة 2 من 5'), tag + 'rematch stage: holder, revenge line, next season slot');
    ok(s.rev.last.length ? await p.locator('[data-fpick]').count() >= 2 && rv.includes('أخير البطولة اللي فاتت') : true, tag + 'with the pick rule, last place picks the first game');
    await p.screenshot({ path: S + '/r101_rematch_' + w + '.png' });
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(over <= 1, tag + 'no horizontal overflow ' + over);
    await c.close();
  }

  // ===== 2) حساب كل بطاقة (حالة محضّرة: أ 3 · ب 1 · ج 0 قبل اللعبة الثانية) =====
  {
    const [c, p] = await fresh(1366, 768);
    const base = { kind: 'teams', teams: [{ name: 'أ', pts: 3 }, { name: 'ب', pts: 1 }, { name: 'ج', pts: 0 }], n: 3, nReg: 3, idx: 1, started: 77, cards: true, waiting: true, results: [{ order: [[0], [1], [2]], pts: [3, 1, 0], mult: 1 }] };
    const cases = [
      ['hunt', [2, 0, 1], [1, 0, 5], 'صيد المتصدر: ج سبق المتصدر = 3+2'],
      ['hunt', [1, 2, 0], [0, 5, 3], 'صيد المتصدر: ب وج سبقوا المتصدر = +2 لكل واحد'],
      ['last', [2, 0, 1], [1, 0, 6], 'فزعة للأخير: ج (الأخير) نقاطه دبل'],
      ['wta', [1, 0, 2], [0, 3, 0], 'الأول ياخذ الكل'],
      ['dbl', [2, 0, 1], [2, 0, 6], 'دبل للكل']
    ];
    for (const [card, order, want, label] of cases) {
      await setF(p, Object.assign({}, base, { ev: { 1: { c: card } } })); await reopen(p);
      await rank(p, order.slice(0, 2));
      await p.click('[data-f=famok]'); await p.waitForTimeout(150); await nx(p);
      const s = await F(p); const got = s.results[1].pts;
      ok(JSON.stringify(got) === JSON.stringify(want), label + ' → ' + JSON.stringify(got));
    }
    // البطاقة + الجوكر ما يتراكبون (فزعة للأخير والجوكر = دبل وحدة)
    await setF(p, Object.assign({}, base, { joker: true, ev: { 1: { c: 'last' } }, teams: [{ name: 'أ', pts: 3 }, { name: 'ب', pts: 1 }, { name: 'ج', pts: 0, jk: 1 }] })); await reopen(p);
    await rank(p, [2, 0]); await p.click('[data-f=famok]'); await p.waitForTimeout(150); await nx(p);
    ok(JSON.stringify((await F(p)).results[1].pts) === '[1,0,6]', 'joker + «فزعة للأخير» do not stack (×2 not ×4)');
    // «ضمن اللقب» ما يكذب والبطاقة ما انسحبت: أ 6 ب 3 قبل الأخيرة (بدون بطاقات = محسومة)
    const lock = { kind: 'teams', teams: [{ name: 'أ', pts: 6 }, { name: 'ب', pts: 3 }], n: 3, nReg: 3, idx: 2, started: 78, results: [{ order: [[0], [1]], pts: [2, 0], mult: 1 }, { order: [[0], [1]], pts: [4, 3], mult: 1 }] };
    await setF(p, Object.assign({}, lock, { cards: false })); await reopen(p);
    ok(/ضمن(وا|ت|ن)? اللقب/.test(await T(p)), 'control: without cards the 3-point lead is a lock');
    await setF(p, Object.assign({}, lock, { cards: true })); await reopen(p);
    ok(!/ضمن(وا|ت|ن)? اللقب/.test(await T(p)) && (await T(p)).includes('يقدرون يفوزون: أ و ب') && (await T(p)).includes('بطاقة المفاجأة'), 'with an undrawn card the lead is NOT announced as a lock');
    await c.close();
  }

  // ===== 3) الموسم يخلص بالبطولة الخامسة: شيخ الموسم، لقب «فارس المجلس»، وحامل اللقب يحمي لقبه =====
  {
    const [c, p] = await fresh(1920, 1080);
    await p.evaluate(() => {
      const e = (q, st) => ({ fid: 100 + q, d: '2026-11-0' + q + 'T20:00:00Z', k: 'players', s: 1, q: q, st: st.map((n, i) => ({ n: n, pos: i + 1 })) });
      localStorage.setItem('majlis_league', JSON.stringify([e(1, ['سعود', 'فهد', 'نورة']), e(2, ['نورة', 'سعود', 'فهد']), e(3, ['فهد', 'نورة', 'سعود']), e(4, ['سعود', 'نورة', 'فهد'])]));
    });
    await setF(p, { kind: 'players', teams: [{ name: 'سعود', pts: 3 }, { name: 'فهد', pts: 1 }, { name: 'نورة', pts: 0 }], n: 2, nReg: 2, idx: 1, started: 555, waiting: true, results: [{ order: [[0], [1], [2]], pts: [3, 1, 0], mult: 1 }] });
    await reopen(p); await rank(p, [0, 1]); await p.click('[data-f=famok]'); await p.waitForTimeout(200); await nx(p); await nx(p); await p.waitForTimeout(3600);
    await p.click('#fambox [data-f=results]'); await p.waitForTimeout(250); 
    const t = await T(p);
    ok(t.includes('خلص الموسم 1') && t.includes('شيخ الموسم: سعود'), 'fifth tournament closes the season and crowns «شيخ الموسم»');
    ok(t.includes('لقب جديد لـسعود: «🗡️ فارس المجلس»'), 'third title unlocks «🗡️ فارس المجلس»');
    ok(t.includes('🛡️ اللقب باقي عند سعود') && t.includes('بطولتين ورا بعض'), 'holder kept the title (2 in a row)');
    ok(t.includes('⚔️ المواجهات: سعود'), 'head-to-head line champion vs runner-up');
    const lg = await L(p); ok(lg.length === 5 && lg[4].s === 1 && lg[4].q === 5, 'saved as season 1, tournament 5 of 5');
    await p.screenshot({ path: S + '/r101_season_end.png' });
    await p.click('[data-f=league]'); await p.waitForTimeout(250);
    const lv = await T(p); ok(lv.includes('خلص الموسم 1') && lv.includes('الموسم 2') && lv.includes('مين غلب مين') && lv.includes('🎖️ شيخ الموسم'), 'league view: season over, next season, rivalries, season title');
    await p.click('[data-f=lgback]'); await p.click('[data-f=again]'); await p.waitForTimeout(250);
    ok((await T(p)).includes('الموسم 2 · البطولة 1 من 5'), 'next tournament opens season 2');
    await c.close();
  }

  // ===== 4) سجل دوري تالف ما يكسر البطولة، والداكن مقروء =====
  {
    const [c, p] = await fresh(1366, 768, true);
    for (const bad of ['{', '[null,1,"x",{"st":null},{"st":[{"n":5}]},{"st":[{"n":"__proto__","pos":1},{"n":"ب","pos":"x"}]}]', '{"__proto__":{"x":1}}']) {
      await p.evaluate(v => { localStorage.setItem('majlis_league', v); localStorage.removeItem('majlis_fam'); }, bad);
      await reopen(p); ok((await T(p)).includes('بطولة المجلس') && !/undefined|NaN/.test(await T(p)), 'broken league log ' + bad.slice(0, 20) + ' → setup still fine');
    }
    await setF(p, { kind: 'teams', teams: [{ name: 'أ', pts: 3 }, { name: 'ب', pts: 0 }], n: 3, nReg: 3, idx: 1, started: 9, cards: true, results: [{ order: [[0], [1]], pts: [2, 0], mult: 1 }] });
    await reopen(p); await p.click('.f-draw'); await p.waitForTimeout(200);
    const con = await p.evaluate(() => { const el = document.querySelector('#fambox .f-card'); const cs = getComputedStyle(el); return { bg: cs.backgroundColor, fg: cs.color, b: getComputedStyle(el.querySelector('b')).color }; });
    ok(con.bg !== 'rgb(237, 233, 254)', 'dark mode: card is not a light box ' + JSON.stringify(con));
    await p.screenshot({ path: S + '/r101_dark_card.png' });
    await c.close();
  }
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(f ? f + ' FAILED' : 'all passed');
  process.exit(f ? 1 : 0);
})();
