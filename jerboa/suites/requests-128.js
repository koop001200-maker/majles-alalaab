// طلب 1.28: لمّة — اختيار سنة الصورة من الجوال، خريطة الدول بالجوال تقبل أكثر من ضغطة، ترتيب بكسب الجولة، ٦ ثواني بين الألعاب، أصوات الجوال
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const errs = [];
  const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce', hasTouch: true }); c.setDefaultTimeout(8000);
  await c.addInitScript(() => { try { localStorage.setItem('majlis_fam_snd', '0'); } catch (e) {} });
  const tv = await c.newPage(); tv.on('pageerror', e => errs.push('tv ' + e.message));
  await tv.goto('file://' + R + '/index.html'); await tv.waitForTimeout(700); await tv.click('#go').then(() => tv.click('#whoskip')); await tv.waitForTimeout(400);
  await tv.locator('a.game[href="jawlat.html"]').click(); await tv.waitForTimeout(1400); await require('../jwopen.js')(tv); const fr = tv.frame({ name: 'majlis-play' });
  const code = await fr.evaluate(() => JW_HOST.state().code);
  const join = async (k, nm) => { const p = await c.newPage(); await p.setViewportSize({ width: 390, height: 844 }); p.on('pageerror', e => errs.push('ph ' + e.message)); await p.addInitScript(() => { window.__osc = 0; const AC = window.AudioContext || window.webkitAudioContext; if (AC) { const o = AC.prototype.createOscillator; AC.prototype.createOscillator = function () { window.__osc++; return o.call(this); }; } }); await p.goto('file://' + R + '/jawlat.html?room=' + code + '&local=1&p=' + k); await p.waitForTimeout(300); await p.fill('#jn', nm); await p.click('#jf button[type=submit]'); await p.waitForTimeout(400); return p; };
  const p1 = await join(1, 'فهد'), p2 = await join(2, 'نورة');
  const st = () => fr.evaluate(() => { const s = JW_HOST.state(); return { ph: s.phase, g: JW_HOST.core.cur(), gi: s.gi, ri: s.ri, t: s.timer && s.timer.total, ans: s.ans, turn: s.yr && s.yr.turns[s.yr.turn], tl: s.teams.map(t => t.score) }; });
  const only = async games => { await fr.evaluate(g => { const S = JW_HOST.state(); S.settings.games = g.concat(S.settings.games.filter(k => g.indexOf(k) < 0)); S.settings.off = {}; S.settings.games.forEach(k => { if (g.indexOf(k) < 0) S.settings.off[k] = true; }); S.settings.rounds = 2; S.settings.yrN = 2; S.settings.yrTimer = 'none'; S.settings.duel = false; JW_HOST.core.save(); }, games); };
  const to = async (g, ph) => { for (let i = 0; i < 80; i++) { const s = await st(); if (s.g === g && s.ph === ph) return s; if (['intro', 'ready', 'board', 'reveal'].includes(s.ph)) await fr.click('[data-a=skip]').catch(() => {}); await fr.waitForTimeout(200); } return st(); };

  // 1) سنة الصورة من الجوال
  await only(['year']); await fr.click('[data-a=start]'); await fr.waitForTimeout(300);
  let s = await to('year', 'play');
  const first = 0, ph = { 0: p1, 1: p2 }, a = ph[first], o = ph[1 - first]; // (1.45) الكل مع بعض — مو بالدور
  await a.waitForSelector('#pyr'); await o.waitForSelector('#pyr');
  ok(await a.locator('#pyr').count() === 1 && await a.locator('[data-p=yrstep]').count() === 4 && await a.locator('[data-p=yrok]').count() === 1, 'جوال اللاعب: منزلق + ±1/±10 + تأكيد');
  ok(await o.locator('#pyr').count() === 1, 'الجوال الثاني يختار بنفس الوقت (1.45)');
  const lo = await a.evaluate(() => +document.querySelector('#pyr').min), v0 = +(await a.textContent('#pyn'));
  await a.click('[data-p=yrstep][data-v="10"]'); await a.waitForTimeout(150);
  ok(+(await a.textContent('#pyn')) === v0 + 10, '+10 يغيّر السنة (' + v0 + '→' + (v0 + 10) + ')');
  await a.evaluate(() => { const r = document.querySelector('#pyr'); r.value = 1950; r.dispatchEvent(new Event('input', { bubbles: true })); });
  ok((await a.textContent('#pyn')).trim() === '1950' && /1950/.test(await a.textContent('[data-p=yrok]')), 'المنزلق يحدّث الرقم وزر التأكيد');
  await a.click('[data-p=yrok]'); await fr.waitForTimeout(500);
  s = await st(); ok(s.ans['y' + first] && s.ans['y' + first].v === 1950 && s.ph === 'play', 'التأكيد وصل التلفزيون (1950) وننتظر الثاني');
  await o.evaluate(() => { const r = document.querySelector('#pyr'); r.value = 1990; r.dispatchEvent(new Event('input', { bubbles: true })); });
  await a.waitForTimeout(200); ok(await a.locator('#pyr').count() === 0, 'اللي أكّد ما يقدر يغيّر');
  await o.click('[data-p=yrok]'); s = await to('year', 'reveal'); ok(s.ph === 'reveal', 'الاثنين أكّدوا ← الكشف');
  await tv.screenshot({ path: '/tmp/r128-yr.png' });

  // 2) ترتيب: كسب الجولة + ٦ ثواني
  s = await st(); for (let i = 0; i < 6 && s.ph === 'reveal'; i++) { await fr.evaluate(() => JW_HOST.act('skip')); await fr.waitForTimeout(250); s = await st(); }
  ok(s.ph === 'board' && s.t === 8000, 'شاشة الترتيب مؤقتها ٨ ثواني (' + s.t + ')');
  const g = await fr.evaluate(() => [...document.querySelectorAll('.srow .gain')].map(x => x.textContent.trim()));
  ok(g.length === 2 && g.every(x => /^[+-]?\d+$/.test(x)), 'كل صف فيه كسب الجولة: ' + g.join(','));
  ok(await fr.locator('.jw-next #ring').count() === 1, 'عدّاد «التالي» ظاهر');
  await tv.screenshot({ path: '/tmp/r128-board.png' });

  // 3) أصوات الجوال: بداية/كشف
  const o0 = await p1.evaluate(() => window.__osc);
  await fr.evaluate(() => JW_HOST.act('skip')); await fr.waitForTimeout(4200);
  ok((await p1.evaluate(() => window.__osc)) > o0, 'الجوال يطلع نغمة مع تغيّر المرحلة (' + o0 + '→' + (await p1.evaluate(() => window.__osc)) + ')');

  // 4) ٦ ثواني بين لعبتين
  await fr.evaluate(() => JW_HOST.act('end-yes')); await fr.waitForTimeout(500); await fr.click('[data-a=lobby]'); await fr.waitForTimeout(400);
  await only(['quiz', 'num']); await fr.click('[data-a=start]'); await fr.waitForTimeout(300);
  s = await st(); ok(s.ph === 'ready' && s.gi === 0, 'أول لعبة: استعدوا (بدون مقدمة، 1.65)'); const t1 = s.t;
  for (let i = 0; i < 40; i++) { s = await st(); if (s.gi === 1 && s.ph === 'ready') break; await fr.evaluate(() => JW_HOST.act('skip')); await fr.waitForTimeout(150); }
  ok(s.gi === 1 && s.ph === 'ready' && (s.t === 3000 || s.t === 6000), 'بين لعبة ولعبة: استعدوا بدون مقدمة (' + s.t + ') وتبدأ تلقائي · أول لعبة ' + t1);

  // 5) خريطة الدول: أكثر من ضغطة
  await fr.evaluate(() => JW_HOST.act('end-yes')); await fr.waitForTimeout(500); await fr.click('[data-a=lobby]'); await fr.waitForTimeout(400);
  await only(['fd1']); await fr.click('[data-a=start]'); await fr.waitForTimeout(300); await to('fd1', 'play');
  await p1.click('[data-p=fdtab][data-v=map]'); await p1.waitForSelector('#fdmap svg');
  const pos = code => p1.evaluate(c => { const q = FD_COUNTRIES[c], svg = document.querySelector('#fdmap svg'), vb = svg.viewBox.baseVal, r = svg.getBoundingClientRect(), k = Math.min(r.width / vb.width, r.height / vb.height), ox = r.left + (r.width - vb.width * k) / 2, oy = r.top + (r.height - vb.height * k) / 2; return { x: ox + ((q.lon + 180) / 360 * 1000 - vb.x) * k, y: oy + ((90 - q.lat) / 180 * 500 - vb.y) * k }; }, code);
  const sel = () => p1.evaluate(() => (document.querySelector('#fdsel [data-p=fdc]') || {}).dataset && document.querySelector('#fdsel [data-p=fdc]').dataset.c);
  const seq = []; for (const cc of ['JP', 'BR', 'FR', 'AU']) { const q = await pos(cc); await p1.touchscreen.tap(q.x, q.y); await p1.waitForTimeout(200); seq.push(await sel()); }
  ok(seq[0] && seq[1] && seq[2] && seq[3] && new Set(seq).size >= 3, 'الخريطة: كل ضغطة تغيّر الاختيار (' + seq.join(',') + ')');
  await p1.screenshot({ path: '/tmp/r128-map.png' });
  ok(errs.length === 0, 'ما فيه أخطاء صفحات ' + errs.join(' | '));
  await b.close(); console.log(f ? 'FAILS ' + f : 'all passed'); process.exit(f ? 1 : 0);
})();
