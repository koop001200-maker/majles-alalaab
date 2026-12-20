// يصوّر لقطات شرح لمّة من اللعبة نفسها: img/demo/<لعبة>-1.jpg (شاشة التلفزيون وقت السؤال) -2 (الجوال) -3 (كشف التلفزيون)
// الاستعمال: node tools/jw-demo-shots.js [ألعاب مفصولة بفاصلة] [مجلد الإخراج]  — يحتاج --allow-file-access-from-files (مضاف تلقائياً)
const R = process.env.JROOT || require('path').resolve(__dirname, '..'); const { chromium } = require('playwright');
const only = process.argv[2] ? process.argv[2].split(',') : null; const OUT = process.argv[3] || R + '/img/demo/';
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const errs = [];
  const c = await b.newContext({ viewport: { width: 1600, height: 900 }, reducedMotion: 'reduce', hasTouch: true }); c.setDefaultTimeout(6000);
  await c.addInitScript(() => { try { localStorage.setItem('majlis_fam_snd', '0'); } catch (e) {} });
  const tv = await c.newPage(); tv.on('pageerror', e => errs.push(e.message));
  await tv.goto('file://' + R + '/index.html'); await tv.waitForTimeout(700); await tv.click('#go'); await tv.waitForTimeout(400);
  await tv.locator('a.game[href="jawlat.html"]').click(); await tv.waitForTimeout(1400); const fr = tv.frame({ name: 'majlis-play' });
  const code = await fr.evaluate(() => JW_HOST.state().code);
  await fr.evaluate(() => { const S = JW_HOST.state(); S.settings.teamsN = 3; JW_HOST.core.save(); JW_HOST.render(); }); await fr.waitForTimeout(300);
  const ph = [];
  for (const [k, nm] of [[1, 'فهد'], [2, 'نورة'], [3, 'سعود']]) { const p = await c.newPage(); await p.setViewportSize({ width: 390, height: 844 }); p.on('pageerror', e => errs.push('ph' + k + ' ' + e.message));
    await p.goto('file://' + R + '/jawlat.html?room=' + code + '&local=1&p=' + k); await p.waitForTimeout(300); await p.fill('#jn', nm); await p.click('#jf button[type=submit]'); await p.waitForTimeout(400); ph.push(p); }
  const games = only || await fr.evaluate(() => JW_HOST.state().settings.games.filter(k => !JW_HOST.state().settings.off[k]));
  const st = () => fr.evaluate(() => { const s = JW_HOST.state(); return { ph: s.phase, g: JW_HOST.core.cur() }; });
  const tryc = async (pg, sel, fn) => { try { if (await pg.locator(sel).count()) { await fn(); return true; } } catch (e) {} return false; };
  // إجابات متفاوتة ومعقولة من الحقيقة نفسها (الأول صح تقريباً، والثاني قريب، والثالث بعيد) عشان الكشف يبيّن الترتيب
  const smart = async (pg, pi) => {
    const T = await fr.evaluate(() => { const S = JW_HOST.state(), k = JW_HOST.core.cur(), it = S.item || {}; const o = { k: k };
      if (k === 'price') o.v = it.p; if (k === 'num') o.v = it.a; if (k === 'pin') { o.lat = it.lat; o.lon = it.lon; }
      if (k === 'year') { const y = JW_HOST.core.yrItem(); o.v = y && y.y; } if (k === 'fd2') o.ok = it.ok; if (k === 'fd1') o.c = it.c;
      if (k === 'wh') { const c = (window.FD_COUNTRIES || {})[it.country]; if (c) { o.lat = c.lat; o.lon = c.lon; } }
      if (k === 'order') o.sh = it.sh; if (k === 'snap') o.a = it.a; return o; });
    const k = T.k, F = [[1.15, 0.6, 2.4], [1.1, 0.7, 1.8]];
    try {
      if ((k === 'price' || k === 'num') && T.v != null && await pg.locator('#pv').count()) { const f = F[k === 'price' ? 0 : 1][pi] || 1; await pg.fill('#pv', String(Math.max(1, Math.round(T.v * f)))); await pg.waitForTimeout(100); await pg.click('[data-p=send]'); return true; }
      if (k === 'year' && T.v != null && await pg.locator('#pyr').count()) { const d = [6, -14, 33][pi]; await pg.evaluate(v => { const r = document.querySelector('#pyr'); r.value = Math.max(+r.min, Math.min(+r.max, v)); r.dispatchEvent(new Event('input', { bubbles: true })); }, T.v + d); await pg.click('[data-p=yrok]'); return true; }
      if ((k === 'pin' || k === 'wh') && T.lat != null) { const o = [[1.5, 2.5], [-6, 9], [22, -34]][pi]; await pg.evaluate(a => JW_PHONE.pin(a[0], a[1]), [T.lat + o[0], T.lon + o[1]]); await pg.waitForTimeout(150); await pg.click(k === 'wh' ? '[data-p=whsend]' : '[data-p=send]'); return true; }
      if (k === 'fd2' && T.ok != null && await pg.locator('[data-p=fdc],[data-fdsel]').count() === 0 && await pg.locator('[data-p=opt]').count()) { await pg.locator('[data-p=opt]').nth(pi === 0 ? T.ok : (T.ok + pi) % 5).click(); return true; }
      if (k === 'fd1' && T.c) { const want = [T.c, 'SA', 'CN'][pi]; const b = pg.locator('[data-fdsel="' + want + '"]'); if (await b.count()) { await b.first().click(); await pg.waitForTimeout(120); await pg.click('[data-p=fdc]'); return true; } }
      if (k === 'snap' && T.a && await pg.locator('input:not([type=range])').count() && pi < 2) { await pg.locator('input:not([type=range])').first().fill(pi === 0 ? T.a : 'جمل'); await pg.waitForTimeout(100); await pg.click('[data-p=send]'); return true; }
      if (k === 'order' && T.sh && await pg.locator('[data-p=ord]').count()) { const n = T.sh.length, seq = []; for (let i = 0; i < n; i++) seq.push(T.sh.indexOf(i)); if (pi === 1) { const a = seq[0]; seq[0] = seq[1]; seq[1] = a; } if (pi === 2) seq.reverse();
        for (const d of seq) { const l = pg.locator('[data-p=ord][data-i="' + d + '"]'); if (await l.count()) { await l.first().click(); await pg.waitForTimeout(80); } } if (await pg.locator('[data-p=ordsend]').count()) await pg.click('[data-p=ordsend]'); return true; }
    } catch (e) { console.log(' smart-err', k, e.message.slice(0, 80)); }
    return false; };
  const bot = async (pg, right, pi) => {
    if (pi != null && await smart(pg, pi)) return;
    if (right != null && await pg.locator('[data-p=opt],[data-p=cell]').count()) { const idx = await fr.evaluate(() => { var S = JW_HOST.state(), k = JW_HOST.core.cur(), it = S.item || {}; if (k === 'quiz') return it.ok; if (k === 'quick' || k === 'desc') { var st = it.st && it.st[S.stage]; return st ? st.ok : null; } return null; });
      if (idx != null) { const sel = (await pg.locator('[data-p=cell]').count()) ? '[data-p=cell]' : '[data-p=opt]'; const n = await pg.locator(sel).count(); const j = right ? idx : (idx + 1) % n; try { await pg.locator(sel).nth(j).click(); } catch (e) {} return; } }
    if (await tryc(pg, '#pyr', async () => { await pg.evaluate(() => { const r = document.querySelector('#pyr'); r.value = Math.round((+r.min + +r.max) / 2); r.dispatchEvent(new Event('input', { bubbles: true })); }); await pg.click('[data-p=yrok]'); })) return;
    if (await tryc(pg, '[data-p=fdc]', async () => { await pg.click('[data-p=fdc]'); })) return;
    if (await tryc(pg, '[data-fdsel]', async () => { await pg.locator('[data-fdsel]').first().click(); await pg.waitForTimeout(100); await pg.click('[data-p=fdc]'); })) return;
    if (await tryc(pg, '[data-p=whsend]', async () => { await pg.evaluate(() => JW_PHONE.pin(30 + Math.random() * 20, 10 + Math.random() * 30)); await pg.waitForTimeout(100); await pg.click('[data-p=whsend]'); })) return;
    if (await tryc(pg, '#pmap', async () => { await pg.evaluate(() => JW_PHONE.pin(34 + Math.random() * 20, -118 + Math.random() * 60)); await pg.waitForTimeout(100); await pg.click('[data-p=send]'); })) return;
    if (await tryc(pg, '[data-p=opt]', async () => { await pg.locator('[data-p=opt]').nth(Math.floor(Math.random() * 2)).click(); })) return;
    if (await tryc(pg, '#pv', async () => { await pg.fill('#pv', '100'); await pg.waitForTimeout(100); await pg.click('[data-p=send]'); })) return;
    if (await tryc(pg, '#pg', async () => { await pg.fill('#pg', 'جمل'); await pg.click('[data-p=guess]'); })) return;
    if (await tryc(pg, '[data-p=cell]:not([disabled])', async () => { await pg.locator('[data-p=cell]:not([disabled])').first().click(); })) return;
    if (await tryc(pg, '[data-p=ord]', async () => { const n = await pg.locator('[data-p=ord]').count(); for (let i = 0; i < n; i++) { const l = pg.locator('[data-p=ord]:not([disabled])'); if (!(await l.count())) break; await l.first().click(); await pg.waitForTimeout(60); } if (await pg.locator('[data-p=ordsend]').count()) await pg.click('[data-p=ordsend]'); })) return;
    if (await tryc(pg, '[data-p=star]', async () => { const n = await pg.locator('[data-p=star][data-v="4"]').count(); for (let i = 0; i < n; i++) await pg.locator('[data-p=star][data-v="4"]').nth(i).click(); await pg.click('[data-p=rate]'); })) return;
  };
  const imgsOk = async () => { for (let i = 0; i < 20; i++) { const ok = await fr.evaluate(() => [].every.call(document.querySelectorAll('section.stage img'), im => im.complete && im.naturalWidth > 0)); if (ok) return; await fr.waitForTimeout(250); } };
  const shotTv = async (n, g) => { await imgsOk(); await fr.waitForTimeout(500);
    const r = await fr.evaluate(() => { var hs = [].map.call(document.querySelectorAll('header'), h => h.getBoundingClientRect().bottom), f = document.querySelector('footer.hostbar'); return { top: Math.max.apply(null, [0].concat(hs)), bot: f ? f.getBoundingClientRect().top : innerHeight, w: innerWidth }; });
    await tv.screenshot({ path: OUT + g + '-' + n + '.jpg', type: 'jpeg', quality: 80, clip: { x: 0, y: r.top + 4, width: r.w, height: Math.max(100, r.bot - r.top - 8) } }); };
  const shotPh = async (pg, g) => { await pg.waitForTimeout(500); await pg.screenshot({ path: OUT + g + '-2.jpg', type: 'jpeg', quality: 82 }); };
  for (const g of games) {
    console.log('=== ' + g);
    await fr.evaluate(([g]) => { const S = JW_HOST.state(); S.settings.games = [g].concat(S.settings.games.filter(k => k !== g)); S.settings.off = {}; S.settings.games.forEach(k => { if (k !== g) S.settings.off[k] = true; }); S.settings.rounds = 1; S.settings.yrN = 1; S.settings.whLen = 0; S.settings.fdLen = 0; S.settings.yrTimer = 'none'; S.settings.duel = false; JW_HOST.core.save(); JW_HOST.render(); }, [g]);
    if (g === 'snap') await fr.evaluate(() => { var a = JW_BANK.snap.filter(x => x.k === 'zoom'); JW_BANK.snap.length = 0; a.forEach(x => JW_BANK.snap.push(x)); });
    if (g === 'draw') await fr.evaluate(() => { var a = JW_BANK.draw.filter(x => x.w === 'بيت'); if (a.length) window.__dw = JW_BANK.draw.slice(), JW_BANK.draw.length = 0, a.forEach(x => JW_BANK.draw.push(x)); });
    await fr.click('[data-a=start]').catch(e => console.log('NOSTART')); const done = {}; let drawn = false;
    for (let i = 0; i < 160; i++) {
      const s = await st();
      if (g === 'quick' && done.a && await fr.evaluate(() => !!JW_HOST.state().flash)) { await fr.waitForTimeout(500); await shotTv(3, g); console.log(' flash ok'); break; }
      if (s.ph === 'reveal') { await fr.waitForTimeout(700); await shotTv(3, g); console.log(' reveal ok'); break; }
      if (s.ph === 'board' || s.ph === 'final') { console.log(' no reveal'); break; }
      if (s.ph === 'intro' || s.ph === 'ready') await fr.evaluate(() => JW_HOST.act('skip'));
      if (s.ph === 'play') {
        if (g === 'draw') {
          const cv = []; for (const p of ph) if (await p.locator('#pcv').count()) cv.push(p);
          if (cv.length && !drawn) { for (const p of cv) { const bx = await p.locator('#pcv').boundingBox(); const X = bx.x, Y = bx.y, W = bx.width, H = bx.height;
              for (const path of [[[.2, .9], [.2, .5], [.5, .2], [.8, .5], [.8, .9], [.2, .9]], [[.42, .9], [.42, .65], [.58, .65], [.58, .9]], [[.62, .52], [.72, .52], [.72, .62], [.62, .62], [.62, .52]]]) { await p.mouse.move(X + W * path[0][0], Y + H * path[0][1]); await p.mouse.down(); for (const [a, bb] of path.slice(1)) await p.mouse.move(X + W * a, Y + H * bb, { steps: 8 }); await p.mouse.up(); } }
            await fr.waitForTimeout(900); drawn = true; await shotTv(1, g); await shotPh(cv[0], g); done.a = 1; }
          else if (drawn) { for (const p of ph) { if (await p.locator('[data-p=star]').count()) await bot(p); } }
          await fr.waitForTimeout(400); continue;
        }
        if (g === 'desc') {
          if (!done.s1 && await fr.locator('.jw-descw').count()) { await shotTv(1, g); done.s1 = 1; }
          if (!done.s2 && await ph[0].locator('[data-p=opt]').count()) { await shotPh(ph[0], g); done.s2 = 1; }
          if (done.s2 && !done.a) { for (const [pi, p] of ph.entries()) await bot(p, pi < 2, pi); done.a = 1; }
          if (done.a && i % 5 === 0) for (const [pi, p] of ph.entries()) await bot(p, pi < 2, pi);
          await fr.waitForTimeout(300); continue;
        }
        if (!done.s1) { await fr.waitForTimeout(900); await shotTv(1, g); await shotPh(ph[0], g); done.s1 = 1; }
        if (!done.a || i % 6 === 0) { for (const [pi, p] of ph.entries()) await bot(p, pi < 2, pi); done.a = 1; }
      }
      await fr.waitForTimeout(400);
    }
    await fr.evaluate(() => JW_HOST.act('end-yes')); await fr.waitForTimeout(400); await fr.click('[data-a=lobby]').catch(() => {}); await fr.waitForTimeout(400);
  }
  console.log('ERR', [...new Set(errs)].join('|') || 'none'); await b.close();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
