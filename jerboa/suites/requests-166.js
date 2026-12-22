// 1.70: ألعاب البطولة تناسب عدد اللاعبين (شخصين + برا السالفة = ممنوع) — بالاختيار، والعشوائي، والفاصلة، والثأر، والبطولات القديمة.
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch(), errs = [];
  const fresh = async (sub, w = 1366, h = 768) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); c.setDefaultTimeout(5000);
    if (sub) await c.addInitScript("localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1',JSON.stringify({plan:'month',at:Date.now(),until:Date.now()+9e11,name:''}))");
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(600); return [c, p];
  };
  const G = (p, h) => p.locator('#fambox [data-fg="' + h + '"]');
  const F = p => p.evaluate(() => JSON.parse(localStorage.getItem('majlis_fam')));
  const run = async (name, fn) => { try { await fn(); } catch (e) { ok(false, name + ': ' + e.message.split('\n')[0]); } };
  const load = async (p, o) => { await p.evaluate(o => { localStorage.setItem('majlis_fam', JSON.stringify(o)); document.getElementById('famdlg').hidden = true; document.getElementById('fambtn').click(); }, o); await p.waitForTimeout(120); };
  const T = n => ['سعود', 'نورة', 'فهد', 'ريم'].slice(0, n).map(x => ({ name: x, pts: 0 }));

  for (const [w, h] of [[1366, 768], [390, 844]]) await run('شخصين ' + w, async () => {
    const [c, p] = await fresh(false, w, h);
    await p.evaluate(() => document.getElementById('spfam').click()); await p.waitForTimeout(200);
    await p.click('[data-f-kind=players]'); await p.fill('[data-ft="0"]', 'سعود'); await p.fill('[data-ft="1"]', 'نورة'); await p.click('[data-f=nextstep]');
    ok(await G(p, 'bara.html').isDisabled() && /من 3 وفوق/.test(await G(p, 'bara.html').textContent()), w + ' شخصين: برا السالفة مقفلة وعليها السبب');
    ok(await p.locator('#fambox [data-fg]:disabled').count() === 1, w + ' وباقي الألعاب مفتوحة');
    let hit = 0; for (let i = 0; i < 40; i++) { await p.evaluate(() => document.querySelector('#fambox [data-f=randgames]').click()); if (await G(p, 'bara.html').getAttribute('aria-pressed') === 'true') hit++; }
    ok(!hit, w + ' «🎲 اختاروا لنا» ٤٠ مرة: ما تطلع برا السالفة (' + hit + ')');
    await p.click('[data-f=prevstep]'); await p.click('[data-f=addteam]'); await p.fill('[data-ft="2"]', 'فهد'); await p.click('[data-f=nextstep]');
    ok(await G(p, 'bara.html').isEnabled(), w + ' صاروا ٣: برا السالفة تنفتح');
    for (const x of await p.$$eval('#fambox [data-fg][aria-pressed=true]', l => l.map(e => e.getAttribute('data-fg')))) await G(p, x).click();
    await G(p, 'bara.html').click(); await G(p, 'khammen.html').click(); await G(p, 'huruf.html').click();
    await p.click('[data-f=prevstep]'); await p.click('[data-f=delteam]'); await p.click('[data-f=nextstep]');
    const on = await p.$$eval('#fambox [data-fg][aria-pressed=true]', l => l.map(e => e.getAttribute('data-fg')).sort().join());
    ok(on === 'huruf.html,khammen.html', w + ' رجعوا ٢: برا السالفة تنشال والباقي يبقى (' + on + ')');
    await p.click('[data-f=nextstep]'); await p.click('[data-f=start]'); await p.waitForTimeout(150);
    ok((await F(p)).games.join() === 'khammen.html,huruf.html', w + ' البطولة تبدأ بدونها'); await c.close();
  });

  await run('٣ فرق', async () => {
    const [c, p] = await fresh(true); await p.evaluate(() => document.getElementById('spfam').click()); await p.waitForTimeout(200);
    await p.click('[data-f=nextstep]'); ok(await G(p, 'hurouf.html').isEnabled() && await G(p, 'suwar.html').isEnabled(), 'فريقين: حروف وألوف وتحدي الصور مفتوحة');
    await p.click('[data-f=prevstep]'); await p.click('[data-f=addteam]'); await p.click('[data-f=nextstep]');
    ok(await G(p, 'hurouf.html').isDisabled() && await G(p, 'suwar.html').isDisabled() && /لفريقين بس/.test(await G(p, 'hurouf.html').textContent()) && await G(p, 'bara.html').isEnabled(), '٣ فرق: الثنتين مقفلة «لفريقين بس»، وبرا السالفة مفتوحة');
    await c.close();
  });

  await run('الفاصلة', async () => {
    const [c, p] = await fresh(false); let bad = 0, n = 0;
    const all = await p.$$eval('a.game:not(.locked)', l => l.map(a => a.getAttribute('href'))), g = all.filter(x => x !== 'bara.html');
    for (let i = 0; i < 8; i++) { // تعادل اثنين من ثلاثة، والباقية الوحيدة اللي ما انلعبت برا السالفة
      const t = T(3); await load(p, { kind: 'players', teams: t, games: g, nReg: g.length, idx: g.length, started: 5 + i, waiting: false, results: g.map((x, k) => k < 2 ? { order: k ? [[1], [0], [2]] : [[0], [1], [2]], pts: k ? [1, 3, 0] : [3, 1, 0], mult: 1 } : k === 2 ? { order: [[0, 1], [2]], pts: [2, 2, 0], mult: 1 } : { skipped: true }) });
      if (!(await p.locator('[data-f=playoff]').count())) continue; await p.click('[data-f=playoff]'); n++; const z = await F(p); if (z.games[z.games.length - 1] === 'bara.html') bad++;
    }
    ok(n === 8 && !bad, 'فاصلة بين اثنين: ما تطلع برا السالفة (' + n + ' مرات، ' + bad + ' غلط)'); await c.close();
  });

  await run('قديمة', async () => {
    const [c, p] = await fresh(false);
    await load(p, { kind: 'players', teams: T(2), games: ['bara.html', 'khammen.html'], nReg: 2, idx: 0, started: 3, waiting: false, results: [] });
    ok(await p.locator('[data-f=play]').count() === 0 && /من 3 وفوق/.test(await p.textContent('#fambox .f-main')), 'بطولة قديمة لشخصين فيها برا السالفة: تقول السبب بدل ما تفتحها');
    await p.click('.f-go[data-f=skipgame]'); await p.waitForTimeout(120); ok(await p.locator('[data-f=play]').count() === 1 && /خمّن/.test(await p.textContent('#fambox .f-big')), 'وتخطيها يكمّل باللعبة الثانية');
    await c.close();
  });
  ok(!errs.length, 'ما فيه أخطاء ' + errs.slice(0, 3)); await b.close(); console.log(f ? 'FAILS ' + f : 'ALL OK'); process.exit(f ? 1 : 0);
})();
