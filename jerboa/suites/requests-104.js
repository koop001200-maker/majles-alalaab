// طلب نسخة 1.04: «حط التتويج له قيمه يصير الحاله في الصفحه واضاءه مسرح على الاول وكذا وتحت زر لاستعراض النتائج وجرب كل شيء واضف لو تشوف فيه طرق احسن»
// ① التتويج مسرح: الشاشة كلها تطفى (بالفاتح والليلي)، ستارة تنفتح، كشافات تدور مع الطبل، كل مركز ينكشف تحت ضوءه، والأول تحت كشاف ذهبي ويخفت ضوء الباقين
// ② تحت: «📜 استعراض النتائج» ← الترتيب النهائي والجوائز والدوري ونتيجة كل لعبة، ومنها «🎭 رجوع للمسرح» و«🎬 أعد التتويج»
// ③ جرب كل شيء: المقاسات، الليلي، حركة أقل، فرق ولاعبين، ٥ لاعبين، تعادل ← فاصلة/تقاسم، تراجع، فتح البطولة من جديد، والأصوات تنقطع لما تتغير الشاشة
// الطريق الحقيقي: الرئيسية ← شاشة البداية ← «🏆 بطولة المجلس» (بدون majlis_started)
const R = process.env.JROOT || '/home/user/-.';
const S = process.env.S || '/tmp';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const fresh = async (w, h, o) => {
    o = o || {};
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: o.reduce ? 'reduce' : 'no-preference' });
    if (o.dark) await c.addInitScript(() => { try { localStorage.setItem('majlis_dark', '1'); } catch (e) {} });
    await c.addInitScript(() => { window.__snd = 0; const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ['createOscillator', 'createBufferSource'].forEach(k => { const o = A.prototype[k]; A.prototype[k] = function () { window.__snd++; return o.apply(this, arguments); }; }); });
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(700);
    return [c, p];
  };
  const T = p => p.textContent('#fambox');
  const F = p => p.evaluate(() => JSON.parse(localStorage.getItem('majlis_fam')));
  const snd = p => p.evaluate(() => window.__snd);
  const op = (p, sel, pseudo) => p.$eval(sel, (e, ps) => +getComputedStyle(e, ps || null).opacity, pseudo || null);
  const tx = (p, sel) => p.$eval(sel, e => { const m = new DOMMatrix(getComputedStyle(e).transform); return m.m41 / e.offsetWidth; });
  const playBack = async p => { await p.click('[data-f=play]'); await p.waitForTimeout(800); await p.goBack(); await p.waitForTimeout(700); };
  const rank = async (p, order) => { for (const i of order) { await p.click('[data-fw="' + i + '"]'); await p.waitForTimeout(50); } };
  const nx = async p => { for (let i = 0; i < 3; i++) { const n = p.locator('#fambox [data-f=next]'); if (!(await n.count())) break; await n.click(); await p.waitForTimeout(120); } };
  const focusF = p => p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-f'));
  // بطولة من الطريق الحقيقي: Enter على باب البطولة، ٣ لاعبين (أو ٥)، لعبتين، بدون بطاقات
  const tour = async (p, names, orders) => {
    await p.keyboard.press('Enter'); await p.waitForTimeout(500);
    await p.click('[data-f-kind=players]');
    for (let i = 0; i < names.length; i++) { if (i >= 2) await p.click('[data-f=addteam]'); await p.fill('[data-ft="' + i + '"]', names[i]); }
    await p.uncheck('[data-f-ev]'); await p.click('#fambox [data-fn="2"]'); await p.waitForTimeout(80);
    await p.click('[data-f=start]'); await p.waitForTimeout(300);
    for (const ord of orders) { await playBack(p); await rank(p, ord); await p.click('[data-f=famok]'); await p.waitForTimeout(150); await nx(p); }
  };
  const layout = p => p.evaluate(() => {
    const W = innerWidth, H = innerHeight;
    const clip = el => { let r = el.getBoundingClientRect(), o = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
      for (let a = el.parentElement; a; a = a.parentElement) { const cs = getComputedStyle(a); if (cs.overflowY !== 'visible' || cs.overflowX !== 'visible') { const q = a.getBoundingClientRect(); o = { left: Math.max(o.left, q.left), top: Math.max(o.top, q.top), right: Math.min(o.right, q.right), bottom: Math.min(o.bottom, q.bottom) }; } }
      return o; };
    const vis = el => { const r = clip(el); return r.right - r.left > 0 && r.bottom - r.top > 0; };
    const els = [...document.querySelectorAll('#fambox button')].filter(vis), clash = [];
    for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
      const a = clip(els[i]), c = clip(els[j]);
      if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > 3 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 3) clash.push((els[i].textContent || '').trim().slice(0, 14) + ' × ' + (els[j].textContent || '').trim().slice(0, 14));
    }
    const foot = [...document.querySelectorAll('#fambox .f-foot button')].filter(vis).map(el => el.getBoundingClientRect());
    const th = document.querySelector('#fambox .f-theater'); let podOut = false;
    if (th) { const t = th.getBoundingClientRect(); podOut = [...document.querySelectorAll('#fambox .f-podium > div')].some(d => { const r = d.getBoundingClientRect(); return r.left < Math.max(0, t.left) - 1 || r.right > Math.min(W, t.right) + 1; }); }
    return { hscroll: document.documentElement.scrollWidth > W + 1 || document.getElementById('fambox').scrollWidth > W + 1, clash, footIn: foot.length > 0 && foot.every(r => r.top >= 0 && r.bottom <= H + 1 && r.left >= -1 && r.right <= W + 1), podOut };
  });
  const checkLayout = async (p, tag) => { const L = await layout(p); ok(!L.hscroll && !L.clash.length && L.footIn && !L.podOut, tag + ' layout ok ' + JSON.stringify(L)); };
  const dark = async (p, sel) => p.$eval(sel, e => { const m = (getComputedStyle(e).backgroundImage + ' ' + getComputedStyle(e).backgroundColor).match(/rgba?\([^)]+\)/g) || []; const lum = c => { const v = c.match(/[\d.]+/g).map(Number); return (v[0] * .2126 + v[1] * .7152 + v[2] * .0722) / 255; }; return m.length && lum(m[0]) < .3; });

  // ===== 1) التلفزيون: المسرح من أوله لآخره، ثم «📜 استعراض النتائج» =====
  {
    const [c, p] = await fresh(1920, 1080);
    await tour(p, ['سعود', 'فهد', 'نورة'], [[2, 0, 1]]);
    await playBack(p); await rank(p, [0, 1]);
    const s0 = await snd(p);
    await p.click('[data-f=famok]'); await p.waitForTimeout(150); await nx(p); // نتيجة آخر لعبة ← لحظة التتويج
    const t0 = Date.now(), at = ms => p.waitForTimeout(Math.max(0, ms - (Date.now() - t0)));
    ok(await p.evaluate(() => document.getElementById('famdlg').classList.contains('f-stage')), 'the whole screen switches to stage mode');
    ok(await dark(p, '#fambox'), 'stage background is dark (light mode too)');
    ok(await p.locator('#fambox .f-theater.f-live').count() === 1 && await p.locator('#fambox .f-curtain').count() === 2 && await p.locator('#fambox .f-beam').count() === 2, 'stage: curtains + 2 sweeping searchlights');
    ok(await p.locator('#fambox .f-side').count() === 0, 'stage takes the full width (no side panel)');
    ok(await focusF(p) === 'results', 'remote: focus on «📜 استعراض النتائج»');
    ok((await p.textContent('#fambox .f-foot [data-f=results]')).includes('استعراض النتائج'), 'bottom button: «📜 استعراض النتائج»');
    ok(Math.abs(await tx(p, '#fambox .f-cl')) < .3, 'curtains start closed');
    await at(1500);
    ok(await op(p, '#fambox .f-b1') > .5, 'searchlights sweep during the drum roll');
    ok(await op(p, '#fambox .f-st-champ') < .3, 'champion still hidden during the drum roll');
    await at(2700);
    ok(await tx(p, '#fambox .f-cl') < -.85 && await tx(p, '#fambox .f-cr') > .85, 'curtains opened to the sides');
    ok(await op(p, '#fambox .f-podium > div.p3', '::before') > .5 && await op(p, '#fambox .f-podium > div.p1', '::before') < .1, '3rd place lit first, 1st still dark');
    await at(4200);
    ok(await op(p, '#fambox .f-podium > div.p2', '::before') > .5 && await op(p, '#fambox .f-podium > div.p1', '::before') < .1, 'then 2nd under its light');
    await at(7400);
    ok(await op(p, '#fambox .f-st-champ') > .9 && await op(p, '#fambox .f-crown') > .9, 'champion name + crown revealed');
    ok((await p.textContent('#fambox .f-st-champ')).includes('سعود'), 'champion is سعود (1+3 = 4)');
    ok(await op(p, '#fambox .f-podium > div.p1', '::before') > .9, 'gold spotlight on 1st');
    ok(await op(p, '#fambox .f-podium > div.p2', '::before') < .6 && await op(p, '#fambox .f-podium > div.p3', '::before') < .6, 'other spotlights dim to focus on the champion');
    ok(await op(p, '#fambox .f-b1') < .1, 'searchlights off after the reveal');
    ok(await snd(p) > s0 + 20, 'drum, claps and fanfare played (' + (await snd(p) - s0) + ' sounds)');
    ok(await p.locator('.f-confetti').count() >= 1, 'confetti for the champion');
    await p.screenshot({ path: S + '/r104_stage_1920.png' });
    await checkLayout(p, 'stage 1920');
    // 📜 استعراض النتائج
    await p.click('#fambox [data-f=results]'); await p.waitForTimeout(700);
    ok(!(await p.evaluate(() => document.getElementById('famdlg').classList.contains('f-stage'))), 'results: lights back on (normal arena)');
    ok(await p.locator('#fambox .f-main .f-board > div').count() === 3 && (await T(p)).includes('الترتيب النهائي'), 'results: final standings');
    ok((await T(p)).includes('جوائز البطولة') && await p.locator('#fambox .f-awards p').count() >= 1, 'results: tournament awards');
    ok(await p.locator('#fambox .f-league').count() === 1, 'results: league/season box');
    const gd = await p.$$eval('#fambox .f-gd li', l => l.map(x => x.textContent));
    ok(gd.length === 2 && gd[0].includes('🥇 نورة') && gd[0].includes('+3') && gd[1].includes('🥇 سعود'), 'results: each game with its podium and points ' + JSON.stringify(gd));
    ok(await focusF(p) === 'again', 'remote: focus on «🔁 الثأر»');
    await p.screenshot({ path: S + '/r104_results_1920.png' });
    await checkLayout(p, 'results 1920');
    // الدوري ثم رجوع → شاشة النتائج نفسها
    await p.click('#fambox [data-f=league]'); await p.waitForTimeout(200); await p.click('#fambox [data-f=lgback]'); await p.waitForTimeout(200);
    ok(await p.locator('#fambox .f-gd').count() === 1, 'league → back returns to the results');
    // 🎭 رجوع للمسرح: ثابت (بدون إعادة الكشف)
    await p.click('#fambox [data-f=stage]'); await p.waitForTimeout(250);
    ok(await p.locator('#fambox .f-theater').count() === 1 && await p.locator('#fambox .f-theater.f-live').count() === 0 && await op(p, '#fambox .f-st-champ') > .9, '«🎭 رجوع للمسرح»: stage stays lit, no replay');
    ok(await focusF(p) === 'results', 'focus back on «📜 استعراض النتائج»');
    // 🎬 أعد التتويج
    const s1 = await snd(p);
    await p.click('#fambox [data-f=recrown]'); await p.waitForTimeout(400);
    ok(await p.locator('#fambox .f-theater.f-live').count() === 1 && await op(p, '#fambox .f-st-champ') < .3, '«🎬 أعد التتويج» replays the reveal');
    ok(await snd(p) > s1, 'replay plays the drum again');
    // الانتقال وسط الطبل يقطع الحركة (ما يكمل الكشف بشاشة ثانية)
    await p.click('#fambox [data-f=results]'); await p.waitForTimeout(5500);
    ok(await p.locator('.f-confetti').count() === 0, 'leaving mid-reveal cancels the remaining celebration');
    ok(await p.evaluate(() => JSON.parse(localStorage.getItem('majlis_honor') || '[]').length) === 1 && await p.evaluate(() => JSON.parse(localStorage.getItem('majlis_league') || '[]').length) === 1, 'replays never save twice');
    // 🏠 ثم فتح البطولة من جديد → المسرح ثابت
    await p.click('#fambox [data-f=hide]'); await p.waitForTimeout(200);
    await p.click('#fambtn'); await p.waitForTimeout(300);
    ok(await p.locator('#fambox .f-theater').count() === 1 && await p.locator('#fambox .f-theater.f-live').count() === 0, 'reopening shows the lit stage (no forced replay)');
    // تراجع من المسرح ← ترتيب آخر لعبة، والاعتماد يرجّع الكشف
    await p.click('#fambox [data-f=undo]'); await p.waitForTimeout(250);
    ok((await F(p)).waiting && await p.locator('#fambox [data-f=famok]').count() === 1 && !(await p.evaluate(() => document.getElementById('famdlg').classList.contains('f-stage'))), 'undo from the stage → ranking of the last game (lights on)');
    await rank(p, [1, 0]); await p.click('[data-f=famok]'); await p.waitForTimeout(150); await nx(p);
    ok(await p.locator('#fambox .f-theater.f-live').count() === 1, 'new result → the ceremony plays again');
    await p.waitForTimeout(6600);
    ok((await p.textContent('#fambox .f-st-champ')).includes('فهد') || (await p.textContent('#fambox .f-st-champ')).includes('نورة'), 'new champion on the stage: ' + (await p.textContent('#fambox .f-st-champ')));
    await p.click('#fambox [data-f=done]'); await p.waitForTimeout(200);
    ok(await p.locator('#famdlg').isHidden() && !(await F(p)), '«تم» closes and ends the tournament');
    await c.close();
  }

  // ===== 2) الجوال ٣٩٠×٨٤٤ بالليلي =====
  {
    const [c, p] = await fresh(390, 844, { dark: true });
    await tour(p, ['سعود', 'فهد', 'نورة'], [[2, 0, 1], [0, 1, 2]]);
    ok(await dark(p, '#fambox'), 'dark mode: stage is dark too');
    await p.waitForTimeout(7200);
    await p.screenshot({ path: S + '/r104_stage_390_dark.png' });
    await checkLayout(p, 'stage 390 dark');
    ok(await p.$eval('#fambox .f-st-champ b', e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }), 'champion name fits the phone width');
    await p.click('#fambox [data-f=results]'); await p.waitForTimeout(700);
    await p.screenshot({ path: S + '/r104_results_390_dark.png' });
    await checkLayout(p, 'results 390 dark');
    ok(await dark(p, '#fambox .f-awards p'), 'dark: award cards are dark');
    await c.close();
  }

  // ===== 3) جوال بالعرض ٨٤٤×٣٩٠ + ٩٦٠×٥٤٠ =====
  for (const [w, h] of [[844, 390], [960, 540]]) {
    const [c, p] = await fresh(w, h);
    await tour(p, ['سعود', 'فهد', 'نورة'], [[2, 0, 1], [0, 1, 2]]);
    await p.waitForTimeout(7200);
    await p.screenshot({ path: S + '/r104_stage_' + w + '.png' });
    await checkLayout(p, 'stage ' + w + 'x' + h);
    await p.click('#fambox [data-f=results]'); await p.waitForTimeout(700);
    await checkLayout(p, 'results ' + w + 'x' + h);
    await c.close();
  }

  // ===== 4) حركة أقل (١٣٦٦): المسرح ثابت ومضاء، بدون كشافات دوّارة =====
  {
    const [c, p] = await fresh(1366, 768, { reduce: true });
    await tour(p, ['سعود', 'فهد', 'نورة', 'ريم', 'عبدالرحمن'], [[2, 0, 1, 3], [0, 1, 4, 2]]);
    ok(await p.locator('#fambox .f-theater').count() === 1 && await p.locator('#fambox .f-beam').count() === 0, 'reduced motion: stage without sweeping lights');
    ok(await op(p, '#fambox .f-st-champ') > .9 && Math.abs(await tx(p, '#fambox .f-cl')) > .85, 'reduced motion: champion shown at once, curtains already open');
    ok(await op(p, '#fambox .f-podium > div.p2', '::before') < .6 && await op(p, '#fambox .f-podium > div.p1', '::before') > .9, 'reduced motion: spotlight focused on 1st');
    const rest = await p.textContent('#fambox .f-rest'); ok(rest.includes('4.') && rest.includes('5.'), '5 players: 4th and 5th listed under the podium: ' + rest);
    await checkLayout(p, 'stage 1366 reduce 5 players');
    await p.click('#fambox [data-f=results]'); await p.waitForTimeout(200);
    ok(await p.locator('#fambox .f-main .f-board > div').count() === 5, 'results: all 5 in the final standings');
    await c.close();
  }

  // ===== 5) فرق: تعادل كامل ← لعبة فاصلة ← مسرح البطل، وتقاسم اللقب ← مسرح لاثنين =====
  {
    const [c, p] = await fresh(1366, 768, { reduce: true });
    const tie = () => p.evaluate(() => { const g = [...document.querySelectorAll('a.game:not(.locked)')].map(a => a.getAttribute('href')); localStorage.setItem('majlis_fam', JSON.stringify({ kind: 'teams', teams: [{ name: 'العيال', pts: 2 }, { name: 'البنات', pts: 2 }], games: g.slice(0, 2), nReg: 2, idx: 2, started: 41, results: [{ order: [[0, 1]], pts: [1, 1], mult: 1 }, { order: [[0, 1]], pts: [1, 1], mult: 1 }] })); });
    await tie(); await p.reload(); await p.waitForTimeout(600);
    await p.keyboard.press('Enter'); await p.waitForTimeout(400); // باب البطولة: «🏁 البطولة خلصت — شوفوا التتويج»
    ok((await T(p)).includes('تعادل على اللقب') && await p.locator('#fambox .f-theater').count() === 0 && !(await p.evaluate(() => document.getElementById('famdlg').classList.contains('f-stage'))), 'unresolved tie: no stage yet (playoff / share choice)');
    await p.click('[data-f=playoff]'); await p.waitForTimeout(150);
    await p.evaluate(() => { const f = JSON.parse(localStorage.getItem('majlis_fam')); f.waiting = true; localStorage.setItem('majlis_fam', JSON.stringify(f)); });
    await p.click('#fambox [data-f=hide]'); await p.click('#fambtn'); await p.waitForTimeout(200);
    await rank(p, [1]); await p.click('[data-f=famok]'); await p.waitForTimeout(250);
    ok(await p.locator('#fambox .f-theater').count() === 1 && (await p.textContent('#fambox .f-st-champ')).includes('البنات'), 'playoff winner gets the stage');
    ok((await T(p)).includes('انحسم باللعبة الفاصلة'), 'stage explains the tiebreak');
    ok(await p.locator('#fambox .f-podium > div').count() === 2, '2 teams: 2-step podium');
    await checkLayout(p, 'stage playoff');
    await tie(); await p.click('#fambox [data-f=hide]'); await p.click('#fambtn'); await p.waitForTimeout(200);
    await p.click('[data-f=share]'); await p.waitForTimeout(250);
    const co = await p.textContent('#fambox .f-st-champ'); ok(co.includes('العيال') && co.includes('البنات') && await p.locator('#fambox .f-podium > div.p1').count() === 2, 'shared title: both names crowned, both under gold light');
    await p.screenshot({ path: S + '/r104_stage_shared.png' });
    await c.close();
  }

  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await b.close();
  console.log(f ? 'FAILS ' + f : 'all passed'); process.exit(f ? 1 : 0);
})();
