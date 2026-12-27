// إصلاحات نسخة 0.94 (من تقرير الجربوع على 0.92):
// 1) نقاط الشرح ما تنحسب «زر أسود» (لون شفاف بدل opacity)
// 2) الخلفية تقفل الشرح بس لو الضغطة بدأت عليها: ضغطتين مستعجلة على زر الفتح، أو سحب من الكرت للخلفية، ما تقفله
// 3) تحدي الصور: نقاط خربانة بالتخزين ما تنحقن بالشرح ولا تطلع NaN/null
// 4) سين جيم: أزرار الصفحة الأولى كلها بالشاشة بالجوال الأفقي (حتى مع مباراة محفوظة وأسماء من المجلس)
// 5) تحدي الصور: شاشة إعداد المباراة ما تطلع أعرض من الجوال
// 6) خط رسومات الشرح ما يصغر تحت ٩px بمقاسات الجوال (أفقي وطولي)
// 7) «يلا نلعب» وفيه لعبة محفوظة: يضغط «كمّل» مو «لعبة جديدة»
// 8) فتح الشرح وهو مفتوح ما يضيّع التركيز بعد الإغلاق
// 9) داخل الرئيسية: «رجوع» المتصفح والشرح مفتوح يقفل الشرح بس
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
const sub = () => { try { sessionStorage.setItem('majlis_started', '1'); if (sessionStorage.getItem('__jinit')) return; sessionStorage.setItem('__jinit', '1'); localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1', JSON.stringify({ plan: 'month', at: Date.now(), until: Date.now() + 9e11, name: '' })); } catch (e) {} };
const GAMES = [['min-akoon.html', 'mak'], ['khammen.html', 'kh'], ['huruf.html', 'hf'], ['rattebha.html', 'rt'], ['hurouf.html', 'hu'], ['seenjeem.html', 'sj'], ['suwar.html', 'sw'], ['codenames.html', 'cn'], ['wsh.html', 'wsh'], ['bara.html', 'br']];
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const ctx = async (W, H, init, more) => { const c = await b.newContext(Object.assign({ viewport: { width: W, height: H }, reducedMotion: 'reduce' }, more || {})); await c.addInitScript(sub); if (init) await c.addInitScript(init); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss()); return [c, p]; };

  // يبدأ مباراة سين جيم (مع أسماء المجلس الزر يبدأ على طول، وبدونها يمر بالإعداد)
  const sjStart = async p => {
    await p.locator('.home .stack > button:not([data-a="resume"])').first().click(); await p.waitForTimeout(400);
    if (await p.locator('.screen.ts').count()) {
      if (!(await p.locator('.setup-foot [data-a="start"]:not([disabled])').count())) { await p.evaluate(() => { const t = document.querySelector('[data-mjtab="sj:cats"]'); if (t) t.click(); }); await p.locator('[data-a="rand"]').first().click(); await p.waitForTimeout(200); }
      await p.locator('.setup-foot [data-a="start"]:not([disabled])').first().click(); await p.waitForTimeout(500);
    }
  };

  // ===== 1) النقاط ما فيها «زر أسود» (نفس قاعدة sweep) =====
  {
    const [c, p] = await ctx(1366, 768);
    const blacks = [];
    for (const [page, key] of GAMES) {
      await p.goto('file://' + R + '/' + page); await p.waitForTimeout(300);
      const r = await p.evaluate(k => { MAJLIS_HOWTO.open(k, 1); const dark = s => { const m = s.match(/\d+(\.\d+)?/g); if (!m) return false; const [r, g, b, a = 1] = m.map(Number); return a > 0.5 && (r + g + b) / 3 < 45; };
        const out = [...document.querySelectorAll('.mjh button')].filter(b => b.getBoundingClientRect().width && dark(getComputedStyle(b).backgroundColor)).map(b => b.className || b.getAttribute('data-mjh'));
        const dots = [...document.querySelectorAll('.mjh-dots button')], off = dots.find(d => !d.classList.contains('on')), on = dots.find(d => d.classList.contains('on'));
        return { out, n: dots.length, diff: getComputedStyle(off, '::before').backgroundColor !== getComputedStyle(on, '::before').backgroundColor && dots.every(d => { const r = d.getBoundingClientRect(); return r.width >= 24 && r.height >= 28; }), op: getComputedStyle(off).opacity }; }, key);
      if (r.out.length) blacks.push(key + ':' + r.out.join(','));
      if (key === 'kh') ok(r.n >= 4 && r.diff && r.op === '1', 'dots: current dot has its own color, the rest are faint by color (no opacity)');
    }
    ok(blacks.length === 0, 'no howto button counts as «black button» in light mode ' + blacks.join(' | '));
    await c.close();
  }

  // ===== 2) الخلفية: ضغطتين مستعجلة + سحب من الكرت ما يقفل، وضغطة حقيقية على الخلفية تقفل =====
  {
    const [c, p] = await ctx(1920, 1080);
    await p.goto('file://' + R + '/wsh.html'); await p.waitForTimeout(500);
    const box = await p.locator('[data-mjhow="wsh"]').boundingBox();
    await p.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2); await p.waitForTimeout(250);
    ok(await p.evaluate(() => MAJLIS_HOWTO.isOpen()), 'wsh TV: double-click on «كيف نخدع ونكشف؟» leaves the howto open');
    const reopen = () => p.evaluate(() => { if (!MAJLIS_HOWTO.isOpen()) MAJLIS_HOWTO.open('wsh'); });
    await reopen(); await p.waitForTimeout(600);
    const cb = await p.locator('.mjh-card').boundingBox();
    for (const [sx, sy, what] of [[cb.x + cb.width * 0.3, cb.y + cb.height * 0.5, 'text'], [cb.x + cb.width * 0.7, cb.y + cb.height * 0.5, 'art'], [cb.x + cb.width * 0.5, cb.y + 30, 'title']]) {
      if (!(await p.evaluate(() => MAJLIS_HOWTO.isOpen()))) { await reopen(); await p.waitForTimeout(600); }
      await p.mouse.move(sx, sy); await p.mouse.down(); await p.mouse.move(5, 5, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(120);
      ok(await p.evaluate(() => MAJLIS_HOWTO.isOpen()), 'drag from card ' + what + ' to the backdrop keeps it open');
    }
    await p.mouse.click(5, 5); await p.waitForTimeout(150);
    ok(!(await p.evaluate(() => MAJLIS_HOWTO.isOpen())), 'a real click on the backdrop still closes it');
    await c.close();
  }

  // ===== 3) تحدي الصور: نقاط خربانة =====
  for (const bad of ['<img src=x onerror="window.__pwn=1">', 'abc', null, true, -40, '']) {
    const [c, p] = await ctx(1366, 768, `(() => { try { if (sessionStorage.getItem('__sw')) return; sessionStorage.setItem('__sw', '1'); localStorage.setItem('sw_host_v1', JSON.stringify({ players: [], settings: { pts: { first: ${JSON.stringify(bad)}, hint: ${JSON.stringify(bad)}, bonus: ${JSON.stringify(bad)} } } })); } catch (e) {} })()`);
    await p.goto('file://' + R + '/suwar.html'); await p.waitForTimeout(500);
    const t = await p.evaluate(async () => { MAJLIS_HOWTO.open('sw'); let all = ''; const n = document.querySelectorAll('.mjh-dots button').length; for (let i = 0; i < n; i++) { MAJLIS_HOWTO.open('sw', i); await new Promise(r => setTimeout(r, 30)); all += document.querySelector('.mjh-body').innerText + '\n'; } return { all, pwn: !!window.__pwn, img: !!document.querySelector('.mjh img[src="x"]') }; });
    ok(!t.pwn && !t.img && !/NaN|null|undefined|abc|true|−-/.test(t.all) && /100/.test(t.all) && /−15/.test(t.all), 'sw howto with pts=' + JSON.stringify(bad) + ': defaults shown, nothing injected');
    await c.close();
  }

  // ===== 4) سين جيم: الصفحة الأولى بالجوال الأفقي =====
  for (const who of [false, true]) {
    const [c, p] = await ctx(1366, 768, who ? `(() => { try { if (!localStorage.getItem('majlis_who')) localStorage.setItem('majlis_who', JSON.stringify({ kind: 'teams', names: ['الصقور', 'النمور'] })); } catch (e) {} })()` : null);
    await p.goto('file://' + R + '/seenjeem.html?sj=old'); await p.waitForTimeout(500);
    await sjStart(p);
    for (const [W, H] of [[844, 390], [812, 375], [740, 360], [667, 375], [640, 360], [390, 844], [360, 640]]) {
      await p.setViewportSize({ width: W, height: H }); await p.goto('file://' + R + '/seenjeem.html?sj=old'); await p.waitForSelector('[data-a="resume"]', { timeout: 4000 }).catch(() => {}); await p.waitForTimeout(250); // (0.96) انتظار الرسم بدل وقت ثابت: مرة بالتشغيل الكامل ما لحق
      const r = await p.evaluate(() => ({ resume: !!document.querySelector('[data-a="resume"]'), off: [...document.querySelectorAll('.home button')].filter(b => b.offsetParent).filter(b => { const r = b.getBoundingClientRect(); return r.bottom > innerHeight + 2 || r.top < -2 || r.right > innerWidth + 2 || r.left < -2; }).map(b => b.textContent.trim().slice(0, 14)) }));
      ok(r.resume && r.off.length === 0, `sj home ${W}x${H} saved match${who ? ' + majlis names' : ''}: every button on screen ${JSON.stringify(r.off)}`);
    }
    await c.close();
  }

  // ===== 5) تحدي الصور: إعداد المباراة بالجوال =====
  for (const [W, H] of [[390, 844], [360, 640]]) {
    const [c, p] = await ctx(W, H, null, { isMobile: true, hasTouch: true });
    await p.goto('file://' + R + '/suwar.html'); await p.waitForTimeout(500);
    await p.click('[data-a="ui-setup"]'); await p.waitForTimeout(400);
    const r = await p.evaluate(() => { const s = document.querySelector('.sw-setup'); return { w: Math.round(s.getBoundingClientRect().width), off: [...s.querySelectorAll('button')].filter(b => b.offsetParent).filter(b => { const r = b.getBoundingClientRect(); return r.left < -2 || r.right > innerWidth + 2; }).map(b => b.textContent.trim().slice(0, 12)) }; });
    ok(r.w <= W && r.off.length === 0, `sw setup ${W}x${H}: fits the width (${r.w}px) ${JSON.stringify(r.off)}`);
    await c.close();
  }

  // ===== 6) خط رسومات الشرح بالجوال (أفقي وطولي) =====
  for (const [W, H] of [[844, 390], [667, 375], [640, 360], [360, 640], [390, 664]]) {
    const [c, p] = await ctx(W, H);
    const bad = [];
    for (const [page, key] of GAMES) {
      await p.goto('file://' + R + '/' + page); await p.waitForTimeout(300);
      const n = await p.evaluate(k => { MAJLIS_HOWTO.open(k); return document.querySelectorAll('.mjh-dots button').length; }, key);
      for (let i = 0; i < n; i++) {
        const r = await p.evaluate(i => { MAJLIS_HOWTO.open(document.querySelector('[data-mjhow]').getAttribute('data-mjhow'), i);
          const card = document.querySelector('.mjh-card'); card.classList.add('mjh-measure');
          let m = 99, who = ''; document.querySelectorAll('.mjh-art *, .mjh-txt *').forEach(e => { if (![...e.childNodes].some(n => n.nodeType === 3 && /[؀-ۿA-Za-z0-9]/.test(n.textContent))) return; if (!e.getBoundingClientRect().width) return; const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < m) { m = fs; who = e.textContent.trim().slice(0, 16); } });
          const q = s => document.querySelector(s), body = q('.mjh-body'), art = q('.mjh-art'), txt = q('.mjh-txt');
          const over = Math.max(body.scrollHeight - body.clientHeight, txt.scrollHeight - txt.clientHeight, art.scrollHeight - art.clientHeight, art.scrollWidth - art.clientWidth);
          card.classList.remove('mjh-measure'); return { m, who, over }; }, i);
        if (r.m < 9 || r.over > 2) bad.push(`${key} s${i + 1} ${r.m.toFixed(1)}px «${r.who}» over=${r.over}`);
      }
    }
    ok(bad.length === 0, `howto ${W}x${H}: every slide fits with text ≥ 9px ${bad.slice(0, 4).join(' | ')}`);
    await c.close();
  }

  // ===== 7) «يلا نلعب» وفيه مباراة محفوظة: يضغط «كمّل» =====
  {
    const [c, p] = await ctx(1920, 1080);
    await p.goto('file://' + R + '/seenjeem.html?sj=old'); await p.waitForTimeout(400);
    await sjStart(p);
    const before = await p.evaluate(() => Object.keys(localStorage).filter(k => /sj|seen/i.test(k)).map(k => k + '=' + localStorage.getItem(k).length).join(','));
    await p.goto('file://' + R + '/seenjeem.html?sj=old'); await p.waitForTimeout(400);
    await p.evaluate(() => { window.__hit = ''; document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.home button'); if (b) window.__hit = b.getAttribute('data-a'); }, true); });
    await p.click('[data-mjhow="sj"]'); await p.waitForTimeout(150);
    const n = await p.evaluate(() => document.querySelectorAll('.mjh-dots button').length);
    for (let i = 1; i < n; i++) await p.keyboard.press('ArrowLeft');
    await p.click('.mjh-next.go'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => window.__hit) === 'resume', 'sj: «يلا نلعب» with a saved match presses «متابعة المباراة» (got ' + await p.evaluate(() => window.__hit) + ')');
    ok(before.length > 0, 'sj: a saved match existed (' + before.slice(0, 60) + ')');
    await c.close();
  }

  // ===== 8) فتح الشرح وهو مفتوح ثم Escape: التركيز يرجع للزر =====
  {
    const [c, p] = await ctx(1366, 768);
    await p.goto('file://' + R + '/khammen.html'); await p.waitForTimeout(400);
    await p.focus('[data-mjhow="kh"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(100);
    await p.evaluate(() => MAJLIS_HOWTO.open('kh', 2)); await p.waitForTimeout(80);
    await p.keyboard.press('Escape'); await p.waitForTimeout(80);
    ok(await p.evaluate(() => document.activeElement === document.querySelector('[data-mjhow="kh"]')), 'open twice then Escape: focus returns to the howto button');
    await c.close();
  }

  // ===== 9) داخل الرئيسية: «رجوع» يقفل الشرح بس =====
  {
    const [c, p] = await ctx(1920, 1080);
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(600);
    await p.evaluate(() => { const a = document.querySelector('a.game[href="khammen.html"]'); a.click(); }); await p.waitForTimeout(1500);
    const fr = p.frames().find(x => x !== p.mainFrame() && /khammen\.html/.test(x.url()));
    ok(!!fr, 'index: khammen opens inside the home frame');
    if (fr) {
      await fr.click('[data-mjhow="kh"]'); await p.waitForTimeout(300);
      ok(await fr.evaluate(() => MAJLIS_HOWTO.isOpen()), 'index frame: howto open');
      await p.goBack(); await p.waitForTimeout(500);
      const st = await p.evaluate(() => ({ play: !document.querySelector('.play, #play') || !(document.querySelector('#play') || document.querySelector('.play')).hidden, frame: !!document.querySelector('iframe[name="majlis-play"]'), hash: location.hash }));
      ok(st.frame && /play=khammen/.test(st.hash), 'Back with howto open keeps the game open ' + JSON.stringify(st));
      ok(st.frame && !(await fr.evaluate(() => MAJLIS_HOWTO.isOpen())), 'Back closed the howto inside the game');
      await p.goBack(); await p.waitForTimeout(500);
      ok(!(await p.evaluate(() => !!document.querySelector('iframe[name="majlis-play"]'))), 'second Back leaves the game as before');
    }
    await c.close();
  }

  // ===== 10) ذيل الشرح بالجوال الضيّق: ولا زر يركب على زر (آخر لقطة «فهمت! يلا نلعب» عريض) =====
  for (const [W, H] of [[390, 844], [360, 640], [320, 568]]) {
    const [c, p] = await ctx(W, H);
    const bad = [];
    for (const [page, key] of GAMES) {
      await p.goto('file://' + R + '/' + page); await p.waitForTimeout(250);
      const n = await p.evaluate(k => { MAJLIS_HOWTO.open(k); return document.querySelectorAll('.mjh-dots button').length; }, key);
      for (let i = 0; i < n; i++) {
        const o = await p.evaluate(([k, i]) => { MAJLIS_HOWTO.open(k, i); const bs = [...document.querySelectorAll('.mjh button')].filter(b => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(b).visibility !== 'hidden'; }).filter(b => { const r = b.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return t && (t === b || b.contains(t)); });
          for (let a = 0; a < bs.length; a++) for (let z = a + 1; z < bs.length; z++) { const x = bs[a].getBoundingClientRect(), y = bs[z].getBoundingClientRect(); if (Math.min(x.right, y.right) - Math.max(x.left, y.left) > 2 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 2) return (bs[a].textContent || bs[a].className).trim().slice(0, 10) + '×' + (bs[z].textContent || bs[z].className).trim().slice(0, 10); } return ''; }, [key, i]);
        if (o) bad.push(key + ' s' + (i + 1) + ' ' + o);
      }
    }
    ok(bad.length === 0, `howto footer ${W}x${H}: no buttons overlap on any slide ${bad.slice(0, 4).join(' | ')}`);
    await c.close();
  }

  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(f ? f + ' FAILED' : 'all passed');
  process.exit(f ? 1 : 0);
})();
