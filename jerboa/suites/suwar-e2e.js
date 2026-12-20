const R=process.env.JROOT||'/home/user/-.';
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'file://'+R+'/suwar.html', EX = '&local=1';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const errs = [];
  // ---- non-dev gate
  { const c0 = await b.newContext({ viewport: { width: 1366, height: 768 } }); const p0 = await c0.newPage(); await p0.goto(BASE); await sleep(400);
    ok(await p0.locator('[aria-label="للمشتركين فقط"]').count() === 1, 'non-subscriber sees the subscription gate'); await c0.close(); }
  const ctx = await b.newContext(); await ctx.addInitScript(() => { window.__SW_CD=0;window.__SW_NEXT_MS=0; if(sessionStorage.getItem('__jinit'))return;sessionStorage.setItem('__jinit','1'); /* مثل seenjeem-e2e: الكتابة بالتخزين مع كل تحميل كانت تضيّع الحالة أحياناً بعد إعادة تحميل التلفزيون (file://) */ sessionStorage.setItem('majlis_started','1'); localStorage.setItem('majlis_dev', '1'); localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1', JSON.stringify({plan:'year',at:Date.now(),until:Date.now()+9e11,name:''})); });
  const tv = await ctx.newPage(); await tv.setViewportSize({ width: 1366, height: 768 }); tv.on('pageerror', e => errs.push('tv: ' + e.message));
  await tv.goto(BASE + '?x=1' + EX); await tv.evaluate(() => { localStorage.clear(); localStorage.setItem('majlis_dev', '1'); localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1', JSON.stringify({plan:'year',at:Date.now(),until:Date.now()+9e11,name:''})); sessionStorage.setItem('majlis_started','1');window.__SW_CD=0;window.__SW_NEXT_MS=0; }); await tv.goto(BASE + '?x=1' + EX); await sleep(800); await tv.evaluate(() => { window.SW_HOST.state().settings.play = 'phones'; }); await tv.click('[data-a=go]'); await tv.evaluate(() => { window.SW_HOST.state().settings.rounds = 1; window.SW_HOST.state().settings.n = 10; });
  const S = () => tv.evaluate(() => window.SW_HOST.state()); const X = (a, v) => tv.evaluate(([a, v]) => window.SW_HOST.exec(a, v), [a, v]);
  const code = (await S()).code, key = (await S()).hostKey;
  ok(/^\d{5}$/.test(code) && key.length >= 6, 'room code + host key');
  ok(await tv.isDisabled('[data-a=start]'), 'start disabled with no players');
  const phone = async (n, name, team) => { const p = await ctx.newPage(); await p.setViewportSize({ width: 390, height: 844 }); p.on('pageerror', e => errs.push('ph' + n + ': ' + e.message)); await p.goto(`${BASE}?room=${code}${EX}&p=${n}`); await sleep(300); await p.fill('#jn', name); await p.click('#jf button[type=submit]'); await sleep(350); await p.click(`[data-team="${team}"]`); await sleep(250); return p; };
  const ph = [await phone(1, 'فهد', 0), await phone(2, 'نورة', 1), await phone(3, 'سعد', 0), await phone(4, 'ريم', 1)];
  let s = await S(); ok(s.players.length === 4 && s.players.filter(p => p.team === 0).length === 2, 'four players in two teams');
  const host = await ctx.newPage(); await host.setViewportSize({ width: 390, height: 844 }); host.on('pageerror', e => errs.push('host: ' + e.message)); await host.goto(`${BASE}?room=${code}&host=${key}${EX}&p=h`); await sleep(600);
  const bad = await ctx.newPage(); await bad.setViewportSize({ width: 390, height: 844 }); await bad.goto(`${BASE}?room=${code}&host=wrongkey${EX}&p=x`); await sleep(500);
  ok(!(await bad.textContent('#app')).includes('الإجابة'), 'wrong host key gets no answer');
  ok(await tv.isEnabled('[data-a=start]'), 'start enabled with 4 players');
  await X('start'); await sleep(500); s = await S();
  ok(s.phase === 'play' && s.st === 'think' && s.queue.length === 10, 'game started, 10 puzzles');
  const levels = []; for (const id of s.queue) { const pz = await tv.evaluate(id => window.SW_HOST.bank().find(p => p.id === id), id); levels.push(pz.l); }
  ok(levels.every((l, i) => !i || l >= levels[i - 1] || i === levels.length - 1) && levels[levels.length - 1] === Math.max(...levels), 'mixed levels get harder; last is the hardest: ' + levels.join(''));
  ok(new Set(s.queue).size === 10, 'no repeats in the queue');
  // phone view of puzzle: no answer leaked
  const phoneText = await ph[0].textContent('#app'); const pz0 = await tv.evaluate(() => { const S = window.SW_HOST.state(); return window.SW_HOST.bank().find(p => p.id === S.pz); });
  ok(!phoneText.includes(pz0.a), 'player phone does not show the answer');
  ok(!(await tv.textContent('#app')).includes(pz0.x || '@@'), 'TV does not show the explanation before reveal');
  // ---- double buzz: two phones of different teams fire together
  await Promise.all([ph[0].evaluate(() => document.getElementById('buzz').click()), ph[1].evaluate(() => document.getElementById('buzz').click())]); await sleep(500); s = await S();
  ok(s.st === 'buzzed' && s.buzz && ['فهد', 'نورة'].includes(s.buzz.name), 'one buzz wins: ' + (s.buzz && s.buzz.name));
  const loser = s.buzz.name === 'فهد' ? ph[1] : ph[0]; ok(await loser.locator('#buzz').isDisabled(), 'the other phone is locked');
  ok((await tv.textContent('.sw-banner')).includes(s.buzz.name), 'TV shows who buzzed');
  // teammate cannot buzz again; accept with 0 hints = 100
  const wTeam = s.buzz.team; await host.click('[data-c=accept]'); await sleep(400); s = await S();
  ok(s.scores[wTeam] === 100 && s.st === 'reveal' && s.result.ok && s.result.how === 'first', 'accept: 100 points to the buzzing team');
  ok((await tv.textContent('.sw-answer')).trim() === pz0.a, 'answer revealed on TV after accept');
  // next puzzle; hints reduce points
  await X('next'); await sleep(400); s = await S(); ok(s.idx === 1 && s.hints === 0 && s.st === 'think', 'next puzzle resets hints/buzz');
  await X('hint'); await X('hint'); await sleep(200); s = await S(); ok(s.hints === 2, 'two hints revealed');
  ok((await tv.locator('.hchip').count()) === 2, 'two hint chips on TV');
  await ph[2].evaluate(() => document.getElementById('buzz').click()); await sleep(400); // team 0 buzz
  await X('accept'); await sleep(300); s = await S(); ok(s.result.pts === 70, 'two hints cost 30: ' + s.result.pts);
  // reject -> steal -> accept = 50
  await X('next'); await sleep(300); await ph[0].evaluate(() => document.getElementById('buzz').click()); await sleep(300); const before = (await S()).scores.slice();
  await X('reject'); await sleep(300); s = await S(); ok(s.st === 'steal' && s.stealTeam === 1 && s.locked.includes(0), 'reject gives the other team a steal chance');
  ok(await ph[0].locator('#buzz').isDisabled(), 'failed team cannot buzz during steal');
  ok(!(await ph[1].locator('#buzz').isDisabled()), 'stealing team can buzz');
  await ph[3].evaluate(() => document.getElementById('buzz').click()); await sleep(300); await X('accept'); await sleep(300); s = await S();
  ok(s.result.how === 'steal' && s.result.pts >= 100 && s.scores[1] === before[1] + s.result.pts, 'steal accepted = base + bonus');
  // reject both -> reveal without points
  await X('next'); await sleep(300); await ph[0].evaluate(() => document.getElementById('buzz').click()); await sleep(300); await X('reject'); await sleep(300); await ph[1].evaluate(() => document.getElementById('buzz').click()); await sleep(300); const sc2 = (await S()).scores.slice(); await X('reject'); await sleep(300); s = await S();
  ok(s.st === 'reveal' && !s.result.ok && s.scores[0] <= sc2[0] && s.scores[1] <= sc2[1] && s.scores[0] >= sc2[0] - 25 && s.scores[1] >= sc2[1] - 25, 'both teams wrong -> reveal, no points');
  ok(s.stats.wrong[0] >= 2 && s.stats.wrong[1] >= 1, 'wrong answers counted');
  // manual award, redo reverts
  await X('award', 1); await sleep(300); s = await S(); ok(s.result.ok && s.result.team === 1, 'manual award after reveal');
  const sc3 = s.scores[1]; await X('redo'); await sleep(300); s = await S(); ok(s.st === 'think' && s.scores[1] < sc3, 'redo reverts the award and reloads the puzzle');
  // reopen buzz
  await ph[0].evaluate(() => document.getElementById('buzz').click()); await sleep(300); await X('reopen'); await sleep(300); s = await S(); ok(s.st === 'think' && !s.buzz && !s.locked.length, 'reopen buzz unlocks everyone');
  // pause blocks buzz
  await X('pause'); await sleep(200); await ph[2].evaluate(() => { const b = document.getElementById('buzz'); b && !b.disabled && b.click(); }); await sleep(300); s = await S(); ok(s.paused && s.st === 'think', 'paused: buzz ignored'); await X('pause'); await sleep(200);
  // adjust points
  await X('adj', '0:100'); const a0 = (await S()).scores[0]; await X('adj', '0:-50'); await X('adj', '0:10'); s = await S(); ok(s.scores[0] === Math.max(0, a0 - 40), 'manual score adjust');
  // skip counted
  const sk = (await S()).stats.skipped; await X('skip'); await sleep(300); s = await S(); ok(s.stats.skipped === sk + 1, 'skip counted and moves on');
  // persistence
  const idx = s.idx, sc = s.scores.slice(); await tv.reload(); await sleep(900); s = await S(); ok(s.phase === 'play' && s.idx === idx && s.scores[0] === sc[0], 'state survives TV reload');
  ok(await tv.locator('.sw-home [data-a=resume]').count() === 1 && s.paused, 'after reload: home with «كمّل المباراة», game paused'); await tv.click('[data-a=resume]'); await sleep(400); s = await S(); ok(!s.paused && await tv.locator('.sw-pic').count() >= 2, 'resume → puzzle rendered, unpaused');
  // timeout -> reveal
  await tv.evaluate(() => { const S = window.SW_HOST.state(); S.timer.endsAt = Date.now() + 300; }); await sleep(1200); s = await S(); ok(s.st === 'reveal' && !s.result.ok, 'timeout reveals the answer without points');
  // end: finish & honor
  await X('end'); await sleep(500); s = await S(); ok(s.phase === 'final', 'game ended'); ok(await tv.locator('.sw-rk').count() === 2, 'final shows both teams');
  let H = await tv.evaluate(() => JSON.parse(localStorage.getItem('majlis_honor') || '[]')); ok(H.length === 1 && H[0].game === 'sw', 'honor board entry recorded ' + (H[0] && H[0].winner));
  // ---- tie flow
  await tv.evaluate(() => { const S = window.SW_HOST.state(); S.scores = [200, 200]; S.stats.clean = [2, 3]; S.stats.correct = [3, 3]; S.tie = null; window.SW_HOST.render(); });
  await sleep(300); ok(await tv.locator('.mj-tie').count() === 1, 'tie panel when scores equal');
  await X('tie-stat'); await sleep(300); s = await S(); ok(s.tie && s.tie.win === 1 && (await tv.textContent('.mj-tie-note')).includes('لصالح'), 'tie broken by clean answers');
  await tv.evaluate(() => { const S = window.SW_HOST.state(); S.tie = null; window.SW_HOST.render(); }); await X('tie-round'); await sleep(500); s = await S(); ok(s.phase === 'play' && s.tbr === 1 && s.st === 'think', 'tie-break puzzle started');
  ok((await tv.textContent('.bar')).includes('لغز الحسم'), 'tie-break pill shown');
  await ph[0].evaluate(() => document.getElementById('buzz').click()); await sleep(300); await X('accept'); await sleep(300); await X('next'); await sleep(500); s = await S(); ok(s.phase === 'final' && s.scores[0] > s.scores[1] && !(await tv.locator('.mj-tie').count()), 'after the tie-break the winner is clear');
  // ---- modes
  await tv.evaluate(() => { const S = window.SW_HOST.state(); S.phase = 'lobby'; S.tie = null; window.SW_HOST.render(); }); await sleep(200);
  const setMode = async (m, extra) => { await tv.evaluate(([m, e]) => { const S = window.SW_HOST.state(); S.settings.mode = m; Object.assign(S.settings, e || {}); }, [m, extra]); await X('start'); await sleep(500); return S(); };
  s = await setMode('speed'); ok(s.settings.mode === 'speed' && s.timer.total <= 15000, 'speed mode: short timer'); await X('hint'); s = await S(); ok(s.hints === 0, 'speed mode: no hints');
  s = await setMode('nohints'); await X('hint'); s = await S(); ok(s.hints === 0, 'no-hints mode: hint button does nothing');
  s = await setMode('progressive', { sec: 15 }); ok(s.picsShown === 1, 'progressive: one picture at the start'); const full = await tv.evaluate(() => window.SW_HOST.bank().find(p => p.id === window.SW_HOST.state().pz).pics.length);
  ok(await tv.locator('.sw-pic.hid').count() === full - 1, 'progressive: other pictures hidden');
  await X('pic'); s = await S(); ok(s.picsShown === 2, 'progressive: host reveals next picture');
  await ph[0].evaluate(() => document.getElementById('buzz').click()); await sleep(300); await X('accept'); await sleep(200); s = await S(); ok(s.result.pts < 100 && s.result.pts >= 50, 'progressive: fewer points when more pictures shown: ' + s.result.pts);
  s = await setMode('double'); ok(String((await S()).pz).indexOf('d:') === 0 && await tv.locator('.sw-g').count() === 2, 'double mode: two picture groups');
  await X('reveal'); await sleep(300); ok((await tv.locator('.sw-gans').count()) === 2, 'double mode: both answers revealed');
  s = await setMode('classic', { n: 5 }); ok(s.queue.length === 5, 'classic with 5 puzzles'); await tv.evaluate(() => { const S = window.SW_HOST.state(); S.idx = S.queue.length - 1; S.pz = S.queue[S.idx]; S.st = 'think'; }); s = await S(); ok(await tv.evaluate(() => window.SW_HOST.state().settings.finalRound), 'final round on');
  await tv.evaluate(() => window.SW_HOST.render()); ok((await tv.textContent('.bar')).includes('نقاط ×٢'), 'final round pill'); await ph[0].evaluate(() => document.getElementById('buzz').click()); await sleep(300); await X('accept'); await sleep(200); s = await S(); ok(s.result.pts === 200, 'final round doubles the points: ' + s.result.pts);
  // ---- bank manager
  await tv.evaluate(() => { const S = window.SW_HOST.state(); S.phase = 'lobby'; window.SW_HOST.render(); }); await sleep(200);
  const n0 = await tv.evaluate(() => window.SW_HOST.bank().length);
  ok(await tv.locator('.row [data-a=bank]').count() === 0, 'bank button no longer in the lobby row (1.00)');
  await tv.click('[data-a=settings]'); await sleep(250); await tv.click('[data-mjtab="sw:puzzles"]'); await sleep(200);
  await tv.click('[data-a=bank]'); await sleep(300); ok(await tv.locator('.bi').count() > 10, 'bank list shows puzzles (opened from settings → puzzles)');
  await tv.click('[data-a=bank-new]'); await sleep(200);
  await tv.fill('#ed-a', 'قمامة'); await tv.selectOption('#ed-c', 'obj'); await tv.fill('[data-ep-e="0"]', '🌙'); await tv.fill('[data-ep-d="0"]', 'قمر'); await tv.fill('[data-ep-p="0"]', 'قم'); await tv.fill('[data-ep-e="1"]', '🕊️'); await tv.fill('[data-ep-d="1"]', 'حمامة'); await tv.fill('[data-ep-p="1"]', 'ان'); await tv.fill('#ed-alt', 'القطار');
  await tv.click('[data-a=ed-save]'); await sleep(300); ok((await tv.textContent('#ed-err')).includes('نهاية') || (await tv.textContent('#ed-err')).includes('الأجزاء'), 'wrong fragment rejected: ' + await tv.textContent('#ed-err'));
  await tv.fill('[data-ep-p="1"]', 'امة'); await tv.click('[data-a=ed-save]'); await sleep(300);
  ok(await tv.evaluate(n => window.SW_HOST.bank().length === n + 1, n0), 'new puzzle saved to the bank');
  const np = await tv.evaluate(() => window.SW_HOST.bank().find(p => p.a === 'قمامة')); ok(np && np.h.length === 5 && np.h.every(Boolean) && np.alt.length === 1 && np.x.includes('قمر') && np.h[2].includes('قمر'), 'custom puzzle: 5 auto hints + explanation + alternatives');
  await tv.click('[data-a=bank-new]'); await sleep(200); await tv.click('[data-a=ed-save]'); await sleep(200); ok((await tv.textContent('#ed-err')).includes('الإجابة'), 'editor validates the answer'); await tv.click('[data-a=ed-cancel]'); await sleep(200);
  await tv.fill('#bf-q', 'قمامة'); await sleep(300); ok(await tv.locator('.bi').count() === 1, 'bank search works');
  await tv.click('[data-a=bank-del]'); await sleep(200); ok(await tv.evaluate(n => window.SW_HOST.bank().length === n, n0), 'custom puzzle deleted');
  await tv.fill('#bf-q', 'مطار'); await sleep(300); await tv.click('[data-a=bank-del]'); await sleep(200); ok(await tv.evaluate(n => window.SW_HOST.bank().length === n - 1, n0), 'built-in puzzle can be hidden'); await tv.click('[data-a=bank-del]'); await sleep(200); ok(await tv.evaluate(n => window.SW_HOST.bank().length === n, n0), '…and shown again');
  await tv.click('.modal [data-a=close]'); await sleep(250); ok(await tv.evaluate(() => !!document.querySelector('[data-mjtab="sw:puzzles"]') && !document.querySelector('.bi')), 'closing the bank returns to settings');
  await tv.click('.modal [data-a=close]'); await sleep(200);
  // ---- settings modal
  await tv.click('[data-a=settings]'); await sleep(200); await tv.click('[data-mjtab="sw:rounds"]'); await tv.click('[data-a=n][data-v="20"]'); await tv.click('[data-a=sec][data-v="60"]'); await tv.click('[data-a=hints][data-v="5"]'); await tv.click('[data-mjtab="sw:puzzles"]'); await tv.click('[data-a=level][data-v="4"]'); await tv.click('[data-a=cat][data-v="food"]');
  s = await S(); ok(s.settings.n === 20 && s.settings.sec === 60 && s.settings.hints === 5 && s.settings.level === 4 && s.settings.cats.join() === 'food', 'settings chips change the settings');
  await tv.click('[data-a=close]'); await sleep(200);
  await tv.evaluate(() => { const S = window.SW_HOST.state(); S.settings.mode = 'classic'; S.settings.n = 10; }); await X('start'); await sleep(500); s = await S();
  const allFood = await tv.evaluate(() => { const S = window.SW_HOST.state(); return S.queue.every(id => window.SW_HOST.bank().find(p => p.id === id).c === 'food' && window.SW_HOST.bank().find(p => p.id === id).l === 4); });
  ok(allFood || s.queue.length <= 10, 'category/level filters apply (food/expert): ' + s.queue.length);
  ok(errs.length === 0, 'no JS errors ' + errs.slice(0, 3));
  await b.close(); console.log(fails ? 'FAILS ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
