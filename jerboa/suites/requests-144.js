// طلب نسخة 1.44:
// ١) لمّة: ملصقات اللاعبين كلها رسم بنفس أسلوب الضب والجربوع (SVG) بدل إيموجي الجهاز — بالجوال وعلى التلفزيون (حتى بوضع «كل واحد لحاله»)
// ٢) مواضيع وفئات جديدة متنوعة: سين جيم (٦ فئات × ٣٦)، من أنا؟ (٦ أقسام × ١٢)، خمّن وش هو (٤ فئات، ٧٣ كلمة) — والبنوك المحفوظة تترقّى
const R = process.env.JROOT || '/home/user/-.';
const fs = require('fs');
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
const sub = () => { try { localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1', JSON.stringify({ plan: 'month', at: Date.now(), until: Date.now() + 9e11, name: '' })); localStorage.setItem('majlis_fam_snd', '0'); } catch (e) {} };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const errs = [];
  // ===== ١) ملصقات لمّة =====
  {
    const ui = fs.readFileSync(R + '/js/jw-ui.js', 'utf8'), ph = fs.readFileSync(R + '/js/jw-phone.js', 'utf8');
    const avs = JSON.parse(ph.match(/var AVATARS = (\[[^\]]*\])/)[1]);
    ok(avs.length >= 24 && avs.every(a => a[0] === '@'), 'كل ملصقات الجوال رسم (' + avs.length + ') — ما فيه إيموجي');
    ok(avs.every(a => fs.existsSync(R + '/img/av/' + a.slice(1) + '.svg') && ui.indexOf('"' + a + '"') >= 0), 'كل ملصق له ملف SVG واسم عربي');
    const c = await b.newContext({ viewport: { width: 1600, height: 900 } }); await c.addInitScript(sub);
    const tv = await c.newPage(); tv.on('pageerror', e => errs.push('tv: ' + e.message));
    await tv.goto('file://' + R + '/jawlat.html'); await tv.waitForTimeout(900);
    const code = await tv.evaluate(() => JW_HOST.state().code);
    const phs = [];
    for (const [i, nm, av] of [[1, 'نورة', '@falcon'], [2, 'فهد', '@camel']]) {
      const p = await c.newPage(); p.setViewportSize({ width: 390, height: 844 }); p.on('pageerror', e => errs.push('ph: ' + e.message));
      await p.goto('file://' + R + '/jawlat.html?room=' + code + '&local=1&p=' + i); await p.waitForTimeout(400);
      if (i === 1) {
        const pick = await p.evaluate(() => { const bs = [...document.querySelectorAll('.avs .avb')]; return { n: bs.length, img: bs.filter(x => x.querySelector('img.avimg')).length, txt: bs.filter(x => !x.querySelector('img')).length }; });
        ok(pick.n >= 24 && pick.img === pick.n, 'منتقي الصورة بالجوال: كل الأزرار ملصقات مرسومة (' + pick.img + '/' + pick.n + ')');
        await p.screenshot({ path: '/tmp/r144-avatars.png' });
      }
      await p.fill('#jn', nm); await p.click('.avb[data-av="' + av + '"]'); await p.click('#jf button[type=submit]'); await p.waitForTimeout(700);
      phs.push(p);
    }
    await tv.waitForTimeout(1500);
    const solo = tv.locator('[data-a=solo][data-v="1"]');
    if (await solo.count()) { await solo.first().click(); await tv.waitForTimeout(600); }
    const lob = await tv.evaluate(() => { const L = document.querySelector('.jw-lobby'); const imgs = [...L.querySelectorAll('img.avimg')].map(i => i.getAttribute('src')); return { imgs, txt: L.innerText }; });
    ok(lob.imgs.some(s => /falcon/.test(s)) && lob.imgs.some(s => /camel/.test(s)), 'التلفزيون (لحاله): ملصقات اللاعبين مرسومة بالردهة');
    const st = await tv.evaluate(() => JW_HOST.state().players.map(p => p.av));
    ok(st.indexOf('@falcon') >= 0 && st.indexOf('@camel') >= 0, 'الملصق يوصل للتلفزيون');
    await tv.screenshot({ path: '/tmp/r144-lobby.png' });
    // ملصق قديم (إيموجي محفوظ) ما يخرب
    const old = await tv.evaluate(() => JW_UI.AV('🦊'));
    ok(old === '🦊', 'ملصق إيموجي قديم محفوظ يبقى يشتغل');
    await c.close();
  }
  // ===== ٢) سين جيم =====
  {
    const c = await b.newContext(); await c.addInitScript(sub); const p = await c.newPage(); p.on('pageerror', e => errs.push('sj: ' + e.message));
    await p.goto('file://' + R + '/seenjeem.html'); await p.waitForTimeout(500);
    const d = await p.evaluate(() => { const D = window.SJ_DATA, NEW = ['body', 'arabic', 'math', 'flags', 'jobs']; const ids = {}; let dup = 0; D.questions.forEach(q => { if (ids[q.id]) dup++; ids[q.id] = 1; }); return { n: D.cats.length, dup, per: NEW.map(c => [200, 400, 600].map(v => D.questions.filter(q => q.c === c && q.p === v && q.q && q.a).length).join('/')) }; });
    ok(d.n === 27 && d.dup === 0, 'سين جيم: ٢٧ فئة بدون أسئلة مكررة (' + d.n + ')');
    ok(d.per.every(x => x.split('/').every(n => +n >= 12)), 'كل فئة جديدة ١٢+ سؤال لكل قيمة (' + d.per.join(' · ') + ')');
    const board = await p.evaluate(() => { const D = window.SJ_DATA; return D.cats.filter(c => ['body', 'arabic', 'math', 'flags', 'jobs'].indexOf(c.id) >= 0).map(c => c.name); });
    ok(board.length === 5, 'الفئات الجديدة بالقائمة: ' + board.join('، '));
    await c.close();
  }
  // ===== ٣) من أنا؟ =====
  {
    const c = await b.newContext(); await c.addInitScript(sub); const p = await c.newPage(); p.on('pageerror', e => errs.push('mak: ' + e.message));
    await p.goto('file://' + R + '/min-akoon.html'); await p.waitForTimeout(500);
    const d = await p.evaluate(() => { const NEW = ['food', 'world', 'jobs', 'body', 'space', 'sports']; return { n: CATEGORIES.length, per: NEW.map(c => DEFAULT_QUESTIONS.filter(q => q.cat === c && q.clues.length === 4 && q.answer).length), all: DEFAULT_QUESTIONS.length }; });
    ok(d.n === 18 && d.per.every(x => x === 12), 'من أنا؟: ١٨ قسم، وكل قسم جديد ١٢ بطاقة بأربع معلومات (' + d.per.join('/') + ')');
    // بنك وإعدادات محفوظة قديمة (قبل 1.44): تنضاف البطاقات والأقسام
    await p.evaluate(() => { const old = DEFAULT_QUESTIONS.filter(q => !/^(fd|wd|jb|bd|sp|st)\d+$/.test(q.id)).slice(0, 250); localStorage.setItem('mak_bank_v1', JSON.stringify(old)); localStorage.setItem('mak_bank_ver', '3'); localStorage.setItem('mak_settings_v1', JSON.stringify({ cats: ['prophets', 'sahaba', 'seerah', 'quran', 'places', 'worship', 'general', 'whoami', 'ksa', 'science', 'nature', 'home'] })); localStorage.removeItem('mak_cats_v'); });
    const keys = await p.evaluate(() => Object.keys(localStorage).filter(k => /mak/.test(k)));
    await p.reload(); await p.waitForTimeout(500);
    await p.click('[data-act=setup]'); await p.waitForTimeout(300); const qt = p.locator('[data-mjtab="mak:questions"]'); if (await qt.count()) { await qt.click(); await p.waitForTimeout(200); }
    const on = await p.evaluate(() => ['food', 'world', 'jobs', 'body', 'space', 'sports'].map(c => { const x = document.querySelector('[data-cat="' + c + '"]'); return x && x.getAttribute('aria-pressed'); }));
    ok(on.every(x => x === 'true'), 'إعدادات قديمة فيها كل الأقسام: الأقسام الجديدة تنضاف مفعّلة (' + on.join(',') + ')');
    const m = await p.evaluate(() => { const B = JSON.parse(localStorage.getItem('mak_bank_v1') || '[]'); return { v: localStorage.getItem('mak_bank_ver'), n: B.length, nw: B.filter(q => /^(fd|wd|jb|bd|sp|st)\d+$/.test(q.id)).length }; });
    ok(m.v === '4' && m.nw === 72 && m.n === 322, 'بنك محفوظ قديم: انضافت ٧٢ بطاقة جديدة بس (' + JSON.stringify(m) + ')');
    await c.close();
  }
  // ===== ٤) خمّن وش هو — من الطريق الحقيقي (الرئيسية ← لعب حر ← خمّن ← الإعدادات) =====
  {
    const c = await b.newContext({ viewport: { width: 1920, height: 1080 } }); await c.addInitScript(sub); const p = await c.newPage(); p.on('pageerror', e => errs.push('kh: ' + e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(800); await p.click('#go').then(() => p.click('#whoskip')); await p.waitForTimeout(400);
    await p.locator('a.game[href="khammen.html"]').click(); await p.waitForTimeout(1500);
    const fr = p.frame({ name: 'majlis-play' });
    ok(!!fr, 'خمّن انفتحت من الرئيسية');
    if (fr) {
      await fr.click('[data-ui=setup]'); await fr.waitForTimeout(300);
      const t = fr.locator('[data-mjtab="kh:items"]'); if (await t.count()) { await t.click(); await fr.waitForTimeout(250); }
      const chips = await fr.evaluate(() => [...document.querySelectorAll('[data-cat]')].map(x => ({ id: x.getAttribute('data-cat'), t: x.innerText.trim(), r: x.getBoundingClientRect() })).filter(x => x.r.width).map(x => ({ id: x.id, t: x.t, in: x.r.bottom <= innerHeight + 1 && x.r.top >= 0 })));
      const nw = chips.filter(x => ['world', 'body', 'space', 'old'].indexOf(x.id) >= 0);
      ok(nw.length === 4 && nw.every(x => x.in), 'إعدادات خمّن: الفئات الأربع الجديدة ظاهرة داخل الشاشة (' + nw.map(x => x.t).join('، ') + ')');
      await p.screenshot({ path: '/tmp/r144-kh.png' });
      const d = await fr.evaluate(() => { const B = KH_TEST.bank(); const by = {}; B.forEach(it => by[it.cat] = (by[it.cat] || 0) + 1); return { w: by.world, b: by.body, s: by.space, o: by.old, opts: ['برج إيفل', 'رئة', 'زحل', 'بيجر'].map(n => { const it = B.find(x => x.name === n); return KH_TEST.pool(it).slice(0, 5).every(x => x.cat === it.cat); }) }; });
      ok(d.w === 20 && d.b === 19 && d.s === 18 && d.o === 16, 'البنك فيه الفئات الجديدة (' + [d.w, d.b, d.s, d.o].join('/') + ')');
      ok(d.opts.every(Boolean), 'خيارات 🎯 للكلمات الجديدة من نفس فئتها');
    }
    await c.close();
  }
  ok(!errs.length, 'بدون أخطاء صفحة ' + errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(f ? f + ' FAIL' : 'ALL OK'); process.exit(f ? 1 : 0);
})();
