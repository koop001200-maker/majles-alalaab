// طلب نسخة 1.02: «حسن النافذه حقت بطولة المجلس وخلها شاشه كاملة بتناسق… + نقسم اللعبه يصير يختار المستخدم وضع البطولة على طول»
// ① شاشة البداية بابين: 🏆 بطولة المجلس (عليه التركيز أول) و🎮 لعب حر (#go)
// ② البطولة شاشة كاملة: شريط فوق (الاسم ومسار الألعاب و🏠)، الساحة + الترتيب، والأزرار ثابتة تحت — بكل المقاسات وبالليلي
// الطريق الحقيقي: الرئيسية ← شاشة البداية ← «🏆 بطولة المجلس» (بدون majlis_started)
const R = process.env.JROOT || '/home/user/-.';
const W = require('../famwiz.js');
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
    return [c, p];
  };
  const T = p => p.textContent('#fambox');
  const nx = async p => { for (let i = 0; i < 3; i++) { const n = p.locator('#fambox [data-f=next]'); if (!(await n.count())) break; await n.click(); await p.waitForTimeout(80); } }; // 1.03: نتيجة اللعبة ← ترتيب البطولة ← المرحلة
  const playBack = async p => { await p.click('[data-f=play]'); await p.waitForTimeout(800); await p.goBack(); await p.waitForTimeout(700); };
  // التخطيط: الصندوق يغطي الشاشة، ما فيه تمرير عرضي، الأزرار ما تتداخل، والأزرار تحت داخل الشاشة
  const layout = p => p.evaluate(() => {
    const W = innerWidth, H = innerHeight, box = document.getElementById('fambox').getBoundingClientRect();
    // المربع الظاهر فعلاً: نقصّه بكل أب يتمرر (اللي تحت شريط الأزرار مخفي داخل لوحته، مو متداخل)
    const clip = el => { let r = el.getBoundingClientRect(), o = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
      for (let a = el.parentElement; a; a = a.parentElement) { const cs = getComputedStyle(a); if (cs.overflowY !== 'visible' || cs.overflowX !== 'visible') { const q = a.getBoundingClientRect(); o = { left: Math.max(o.left, q.left), top: Math.max(o.top, q.top), right: Math.min(o.right, q.right), bottom: Math.min(o.bottom, q.bottom) }; } }
      return o; };
    const vis = el => { const r = clip(el); return r.right - r.left > 0 && r.bottom - r.top > 0 && getComputedStyle(el).visibility !== 'hidden'; };
    const els = [...document.querySelectorAll('#fambox button, #fambox input')].filter(vis), clash = [];
    for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
      const a = clip(els[i]), c = clip(els[j]);
      if (els[i].contains(els[j]) || els[j].contains(els[i])) continue;
      const x = Math.min(a.right, c.right) - Math.max(a.left, c.left), y = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top);
      if (x > 3 && y > 3) clash.push((els[i].textContent || els[i].value || '').trim().slice(0, 14) + ' × ' + (els[j].textContent || els[j].value || '').trim().slice(0, 14));
    }
    const foot = [...document.querySelectorAll('#fambox .f-foot button')].filter(vis).map(el => el.getBoundingClientRect());
    const main = document.querySelector('#fambox .f-main'), side = document.querySelector('#fambox .f-side'), mr = main && main.getBoundingClientRect(), sr = side && side.getBoundingClientRect();
    const panelsClash = mr && sr ? Math.min(mr.right, sr.right) - Math.max(mr.left, sr.left) > 3 && Math.min(mr.bottom, sr.bottom) - Math.max(mr.top, sr.top) > 3 : false;
    return {
      full: Math.abs(box.left) <= 1 && Math.abs(box.top) <= 1 && Math.abs(box.width - W) <= 1 && Math.abs(box.height - H) <= 1,
      hscroll: document.documentElement.scrollWidth > W + 1 || document.getElementById('fambox').scrollWidth > W + 1,
      clash, panelsClash, footIn: foot.length > 0 && foot.every(r => r.top >= 0 && r.bottom <= H + 1 && r.left >= -1 && r.right <= W + 1),
      parts: !!document.querySelector('#fambox > .f-top .f-home') && !!main && !!document.querySelector('#fambox > .f-foot')
    };
  });
  const checkLayout = async (p, tag) => {
    const L = await layout(p);
    ok(L.full && L.parts, tag + ': full screen with top bar, arena and bottom bar');
    ok(!L.hscroll, tag + ': no sideways scroll');
    ok(!L.clash.length && !L.panelsClash, tag + ': nothing overlaps ' + L.clash.slice(0, 3).join(' | '));
    ok(L.footIn, tag + ': bottom buttons are on screen');
  };

  // ===== 1) التلفزيون: البابين، والتركيز على البطولة، وبطولة من البداية للنهاية =====
  {
    const [c, p] = await fresh(1920, 1080);
    const sp = await p.evaluate(() => {
      const a = document.getElementById('spfam').getBoundingClientRect(), g = document.getElementById('go').getBoundingClientRect();
      const inV = r => r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth;
      return { both: inV(a) && inV(g), apart: a.right <= g.left + 1 || g.right <= a.left + 1 || a.bottom <= g.top + 1 || g.bottom <= a.top + 1, focus: document.activeElement && document.activeElement.id, tour: document.getElementById('spfam').textContent, free: document.getElementById('go').textContent };
    });
    ok(sp.both && sp.apart, 'TV splash: two side-by-side doors, both on screen');
    ok(/بطولة المجلس/.test(sp.tour) && /لعب حر/.test(sp.free), 'TV splash: «🏆 بطولة المجلس» and «🎮 لعب حر»');
    ok(sp.focus === 'spfam', 'TV splash: remote focus starts on the tournament (got ' + sp.focus + ')');
    await p.keyboard.press('Enter'); await p.waitForTimeout(500);
    ok(await p.locator('#famdlg').isVisible() && !(await p.locator('#splash').isVisible()), 'OK on the remote opens the tournament setup straight away');
    ok(await p.evaluate(() => document.querySelector('main').hasAttribute('inert')), 'home page behind is inert');
    ok(await p.evaluate(() => !document.activeElement.classList.contains('f-home') && !!document.activeElement.closest('#fambox')), 'first focus is inside the setup, not on 🏠');
    await checkLayout(p, 'TV setup');
    await p.screenshot({ path: S + '/r102_tv_setup.png' });
    await p.click('[data-f-kind=players]'); await p.fill('[data-ft="0"]', 'سعود'); await p.fill('[data-ft="1"]', 'فهد'); await p.click('[data-f=addteam]'); await p.fill('[data-ft="2"]', 'نورة');
    await W.step(p, 3); await p.uncheck('[data-f-ev]'); await W.begin(p); await p.waitForTimeout(300);
    ok((await T(p)).includes('اللعبة 1 من 3'), 'TV stage: says game 1 of 3');
    ok(await p.locator('#fambox .f-main .f-big').count() === 1 && await p.locator('#fambox .f-side .f-board').count() === 1 && await p.locator('#fambox .f-foot [data-f=play]').count() === 1, 'TV stage: game in the arena, standings on the side, start button in the bottom bar');
    ok(await p.evaluate(() => { const li = [...document.querySelectorAll('#fambox .f-prog li')]; return li.length === 3 && li[0].classList.contains('now'); }), 'TV stage: 3 progress dots, first lit');
    await checkLayout(p, 'TV stage');
    // 🏠 الرئيسية: تختفي البطولة وتبقى محفوظة، وشاشة البداية تقول «كمّلوا»
    await p.click('#fambox .f-home'); await p.waitForTimeout(300);
    ok(!(await p.locator('#famdlg').isVisible()) && await p.evaluate(() => !!localStorage.getItem('majlis_fam')), '🏠 hides the tournament and keeps it saved');
    ok(await p.locator('#fambar').isVisible(), 'home shows the tournament-in-progress pill');
    await p.click('#hm'); await p.waitForTimeout(400);
    const sub = await p.textContent('#spfamsub');
    ok(/كمّلوا/.test(sub) && sub.includes('اللعبة 1 من 3'), 'splash tournament door says continue + game 1 of 3 (' + sub + ')');
    await p.click('#spfam'); await p.waitForTimeout(400);
    ok((await T(p)).includes('اللعبة 1 من 3') && await p.locator('[data-f=play]').count() === 1, 'tournament door resumes the same tournament');
    await playBack(p);
    ok(await p.locator('#famdlg').isVisible() && (await T(p)).includes('ترتيب'), 'after the game: full-screen ranking screen');
    ok(await p.locator('#fambox .f-foot [data-f=famok]').count() === 1 && await p.locator('#fambox .f-side .f-board').count() === 1, 'ranking: approve in the bottom bar, standings on the side');
    await p.click('[data-fw="1"]'); await p.click('[data-fw="0"]'); await p.waitForTimeout(150);
    await checkLayout(p, 'TV ranking');
    await p.click('[data-f=famok]'); await p.waitForTimeout(300); await nx(p);
    ok(await p.evaluate(() => { const li = [...document.querySelectorAll('#fambox .f-prog li')]; return li[0].classList.contains('done') && li[1].classList.contains('now'); }), 'after approving: dot 1 done, dot 2 lit');
    for (const ord of [[0, 2], [2, 1]]) { await playBack(p); for (const i of ord) await p.click('[data-fw="' + i + '"]'); await p.click('[data-f=famok]'); await p.waitForTimeout(400); await nx(p); }
    ok((await T(p)).includes('بطل بطولة المجلس') && await p.locator('#fambox .f-foot [data-f=results]').count() === 1, 'final: crowning stage with «📜 استعراض النتائج» in the bottom bar');
    await checkLayout(p, 'TV stage');
    await p.click('#fambox [data-f=results]'); await p.waitForTimeout(250); 
    ok(await p.locator('#fambox .f-foot [data-f=again]').count() === 1, 'results: 🔁 الثأر in the bottom bar');
    await checkLayout(p, 'TV final');
    await p.screenshot({ path: S + '/r102_tv_final.png' });
    await p.click('#fambox .f-foot [data-f=league]'); await p.waitForTimeout(300);
    ok((await T(p)).includes('دوري المجلس') && await p.locator('#fambox .f-side').count() === 1, 'league: table in the arena, titles on the side');
    await checkLayout(p, 'TV league');
    await p.click('[data-f=lgback]'); await p.waitForTimeout(200);
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    ok(!(await p.locator('#famdlg').isVisible()), 'Escape still closes the tournament screen');
    // «لعب حر» يروح للرئيسية مثل قبل
    await p.click('#hm'); await p.waitForTimeout(300); await p.click('#go').then(() => p.click('#whoskip')); await p.waitForTimeout(700);
    ok(!(await p.locator('#splash').isVisible()) && !(await p.locator('#famdlg').isVisible()) && await p.evaluate(() => document.activeElement && document.activeElement.classList.contains('game')), '«🎮 لعب حر» goes to the games and focuses the first game');
    await c.close();
  }

  // ===== 2) المقاسات الثانية: الجوال الطولي والعرضي وتلفزيون صغير =====
  for (const [w, h] of [[390, 844], [844, 390], [960, 540], [1366, 768]]) {
    const tag = w + 'x' + h;
    const [c, p] = await fresh(w, h);
    const sp = await p.evaluate(() => { const r = ['spfam', 'go'].map(id => document.getElementById(id).getBoundingClientRect()); return { inV: r.every(x => x.top >= 0 && x.bottom <= innerHeight + 1 && x.left >= 0 && x.right <= innerWidth + 1), hs: document.documentElement.scrollWidth > innerWidth + 1 }; });
    ok(sp.inV && !sp.hs, tag + ' splash: both doors fit');
    await p.click('#spfam'); await p.waitForTimeout(400);
    await checkLayout(p, tag + ' setup');
    await p.fill('[data-ft="0"]', 'الصقور'); await p.fill('[data-ft="1"]', 'النخيل');
    await W.begin(p); await p.waitForTimeout(300);
    await checkLayout(p, tag + ' stage');
    await p.screenshot({ path: S + '/r102_' + tag + '_stage.png' });
    await c.close();
  }

  // ===== 3) الليلي: اللوحات غامقة، والخلفية ما فيها مستطيل فاتح، والنقاط ملوّنة =====
  {
    const [c, p] = await fresh(1920, 1080, true);
    const card = await p.evaluate(() => [getComputedStyle(document.getElementById('spfam')).backgroundColor, getComputedStyle(document.getElementById('go')).backgroundColor]);
    ok(card[0] !== card[1], 'dark splash: the two doors have different colours ' + card.join(' / '));
    await p.click('#spfam'); await p.waitForTimeout(400);
    await p.fill('[data-ft="0"]', 'أ'); await p.fill('[data-ft="1"]', 'ب'); await W.step(p, 3); await p.uncheck('[data-f-ev]'); await W.begin(p); await p.waitForTimeout(300);
    await playBack(p); await p.click('[data-fw="0"]'); await p.click('[data-f=famok]'); await p.waitForTimeout(300); await nx(p);
    const d = await p.evaluate(() => {
      const lum = s => { const m = s.match(/\d+(\.\d+)?/g).map(Number); return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255; };
      const bg = el => getComputedStyle(el).backgroundColor;
      return { body: bg(document.querySelector('#fambox .f-body')), main: lum(bg(document.querySelector('#fambox .f-main'))), side: lum(bg(document.querySelector('#fambox .f-side'))), done: bg(document.querySelector('#fambox .f-prog li.done')), text: lum(getComputedStyle(document.querySelector('#fambox .f-big')).color) };
    });
    ok(/rgba\(0, 0, 0, 0\)|transparent/.test(d.body), 'dark: no box behind the panels (' + d.body + ')');
    ok(d.main < 0.3 && d.side < 0.3 && d.text > 0.6, 'dark: dark panels with light text ' + JSON.stringify(d));
    ok(d.done === 'rgb(63, 122, 92)', 'dark: finished dot is green (' + d.done + ')');
    await p.screenshot({ path: S + '/r102_dark_stage.png' });
    await c.close();
  }

  // ===== 4) شيخ المجلس (نفس كلاس .fam) ما تأثر: يبقى نافذة وسط الشاشة =====
  {
    const [c, p] = await fresh(1920, 1080);
    await p.click('#go', { force: true }).then(() => p.click('#whoskip')); await p.waitForTimeout(700);
    await p.evaluate(() => { document.getElementById('honorbtn').hidden = false; }); await p.click('#honorbtn'); await p.waitForTimeout(300);
    const r = await p.evaluate(() => { const x = document.getElementById('honorbox').getBoundingClientRect(); return x.width < innerWidth - 100; });
    ok(r, '👑 شيخ المجلس stays a centred window (not full screen)');
    await c.close();
  }

  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(f ? f + ' FAILED' : 'all passed');
  process.exit(f ? 1 : 0);
})();
