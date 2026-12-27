// 1.69: تجهيز بطولة المجلس نافذة ورا نافذة (الأسماء ← الألعاب ← القوانين) — من شاشة البداية مثل المستخدم، بالريموت وبالجوال.
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch(), errs = [];
  const fresh = async (w, h, o = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); c.setDefaultTimeout(6000);
    if (o.dark) await c.addInitScript("localStorage.setItem('majlis_dark','1')");
    if (o.init) await c.addInitScript(o.init);
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss());
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(700); return [c, p];
  };
  const V = p => p.evaluate(() => {
    const q = s => document.querySelectorAll('#fambox ' + s).length, a = document.activeElement;
    return { step: +document.getElementById('fambox').getAttribute('data-fstep') || 0, names: q('[data-ft]'), games: q('[data-fg]'), rules: q('.f-dbl'), hide: q('[data-f-hide]'), board: q('.f-board'),
      now: (document.querySelector('#fambox .f-steps .now') || {}).textContent, foc: a && (a.getAttribute('data-f') || (a.hasAttribute('data-fg') ? 'game' : a.hasAttribute('data-ft') ? 'name' + a.getAttribute('data-ft') : a.tagName)),
      words: [...document.querySelectorAll('#fambox .f-main > :not(.f-names)')].map(e => e.innerText).join(' ').trim().split(/\s+/).length /* 1.96: الأسماء الجاهزة أزرار مو شرح */ };
  });
  const F = p => p.evaluate(() => JSON.parse(localStorage.getItem('majlis_fam')));
  const key = async (p, ...k) => { for (const x of k) { await p.keyboard.press(x); await p.waitForTimeout(90); } };

  // ===== ١) الريموت بس: من شاشة البداية لين «اللعبة ١» =====
  try {
    const [c, p] = await fresh(1366, 768);
    await key(p, 'Enter'); await p.waitForTimeout(300);
    let v = await V(p);
    ok(v.step === 1 && v.names === 2 && !v.games && !v.rules && !v.hide && !v.board, 'النافذة ١: الأسماء بس (ما فيه ألعاب ولا قوانين ولا ترتيب)');
    ok(v.words <= 12 && v.foc === 'nextstep', 'كلامها قليل (' + v.words + ' كلمة) والتركيز على «التالي»');
    await key(p, 'Enter'); v = await V(p);
    ok(v.step === 2 && v.games >= 6 && !v.names && !v.rules && /الألعاب/.test(v.now), 'النافذة ٢: الألعاب بس');
    ok(v.foc === 'game' && await p.locator('#fambox [data-fg][aria-pressed=true]').count() === 0, 'ما فيه لعبة مختارة من عندنا، والتركيز على أول لعبة');
    await key(p, 'Enter'); ok((await V(p)).foc === 'game', 'بعد الاختيار التركيز يبقى على نفس اللعبة');
    await key(p, 'ArrowLeft', 'Enter');
    const picks = await p.$$eval('#fambox [data-fg][aria-pressed=true]', l => l.map(x => x.getAttribute('data-fg')));
    ok(picks.length === 2, 'اختيار لعبتين بالأسهم');
    for (let i = 0; i < 6 && (await V(p)).foc !== 'nextstep'; i++) await key(p, 'ArrowDown');
    if ((await V(p)).foc !== 'nextstep') await key(p, 'ArrowLeft');
    ok((await V(p)).foc === 'nextstep', '▼ توصل «التالي»');
    await key(p, 'Enter'); v = await V(p);
    ok(v.step === 3 && v.rules === 4 && v.hide === 3 && !v.names && !v.games, 'النافذة ٣: القوانين الإضافية بس');
    ok(v.foc === 'start', 'التركيز على «يلا نبدأ»: اللي ما يبي قوانين يضغط مرة وحدة');
    await key(p, 'Enter'); await p.waitForTimeout(200);
    const t = await F(p); ok(t && t.games.join() === picks.join() && t.nReg === 2 && t.cards === true, 'البطولة بدت بنفس الألعاب المختارة');
    ok(/اللعبة 1 من 2/.test(await p.textContent('#fambox')) && /نقطة عن كل فريق/.test(await p.textContent('#fambox')), 'شاشة اللعبة ١ وفيها طريقة الحساب بسطر');
    await c.close();
  } catch (e) { ok(false, 'الريموت: ' + e.message.split('\n')[0]); }

  // ===== ٢) الأخطاء والرجوع وحفظ اللي انكتب =====
  try {
    const [c, p] = await fresh(390, 844);
    await p.evaluate(() => document.getElementById('spfam').click()); await p.waitForTimeout(200);
    await p.click('[data-f-kind=players]'); await p.click('[data-f=addteam]');
    ok((await V(p)).foc === 'name2', '«➕ لاعب» يحط المؤشر بالخانة الجديدة');
    await p.click('[data-f=nextstep]'); let v = await V(p);
    ok(v.step === 1 && /اكتبوا اسم/.test(await p.textContent('.f-err')) && v.foc === 'name0', 'اسم ناقص: ما يعدّي، والمؤشر على الخانة الناقصة');
    await p.keyboard.type('سعود'); ok(await p.locator('.f-err').count() === 0, 'رسالة الخطأ تختفي أول ما يكتب');
    await key(p, 'Enter'); await p.keyboard.type('نورة'); await key(p, 'Enter'); await p.keyboard.type('سعود'); await key(p, 'Enter');
    ok((await V(p)).step === 1 && /مختلفة/.test(await p.textContent('.f-err')) && (await V(p)).foc === 'name2', 'اسم مكرر: ما يعدّي، والمؤشر على المكرر');
    await p.fill('[data-ft="2"]', 'فهد'); await key(p, 'Enter');
    ok((await V(p)).step === 2, 'Enter بآخر اسم يروح للألعاب');
    await p.click('[data-f=nextstep]'); ok((await V(p)).step === 2 && /لعبتين على الأقل/.test(await p.textContent('.f-err')), 'بدون ألعاب: ما يعدّي');
    const g = p.locator('#fambox [data-fg]'); await g.nth(2).click(); await p.click('[data-f=nextstep]'); ok((await V(p)).step === 2, 'لعبة وحدة: ما يعدّي');
    for (const i of [0, 1, 3, 4]) await g.nth(i).click();
    ok(await g.nth(5).isDisabled(), 'خمس ألعاب الحد الأعلى');
    ok((await g.nth(2).textContent()).startsWith('1') && (await g.nth(0).textContent()).startsWith('2'), 'الرقم على اللعبة = ترتيبها');
    await g.nth(2).click(); ok((await g.nth(0).textContent()).startsWith('1'), 'شيل لعبة: الترتيب يتعدّل');
    await p.click('[data-f=nextstep]'); await p.uncheck('[data-f-ev]'); await p.check('[data-f-pick]'); await p.check('[data-f-jk]');
    await p.click('[data-f-hide=all]'); ok(await p.locator('[data-f-pick]').isDisabled() && await p.locator('[data-f-jk]').isChecked(), 'الترتيب المخفي يطفّي «الأخير يختار» وما يمس الباقي');
    await p.click('[data-f=prevstep]'); await p.click('[data-f=prevstep]');
    ok((await V(p)).step === 1 && await p.inputValue('[data-ft="2"]') === 'فهد', '«رجوع» يرجّع للأسماء مثل ما انكتبت');
    await p.click('[data-f=nextstep]'); ok(await p.locator('#fambox [data-fg][aria-pressed=true]').count() === 4, 'والألعاب محفوظة');
    await p.click('[data-f=nextstep]'); ok(!(await p.isChecked('[data-f-ev]')) && await p.isChecked('[data-f-jk]') && await p.getAttribute('[data-f-hide=all]', 'aria-pressed') === 'true', 'والقوانين محفوظة');
    await key(p, 'Escape'); ok((await V(p)).step === 2, 'Escape يرجّع خطوة'); await key(p, 'Escape', 'Escape'); ok(!(await p.locator('#famdlg').isVisible()), 'ومن الأولى يطلع');
    await p.click('#fambtn'); await p.waitForTimeout(100); ok((await V(p)).step === 1 && await p.locator('[data-f=league]').count() === 0, 'الدخول من جديد يبدأ من الأسماء، وبدون زر الدوري لين يصير فيه سجل');
    await p.click('[data-f=nextstep]'); await p.click('[data-f=randgames]'); ok(await p.locator('#fambox [data-fg][aria-pressed=true]').count() === 3, '«🎲 اختاروا لنا» = ٣ ألعاب');
    await c.close();
  } catch (e) { ok(false, 'الجوال: ' + e.message.split('\n')[0]); }

  // ===== ٣) الدوري: الزر من نافذة الأسماء ويرجّع لها =====
  try {
    const [c, p] = await fresh(1366, 768, { init: "localStorage.setItem('majlis_league_v1','[]')" });
    const K = await p.evaluate(() => { const m = document.documentElement.innerHTML.match(/LEAGUE_KEY\s*=\s*"([^"]+)"/); return m && m[1]; });
    await p.evaluate(k => localStorage.setItem(k, JSON.stringify([{ fid: 1, k: 'teams', s: 1, q: 1, st: [{ n: 'أ', pos: 1 }, { n: 'ب', pos: 2 }] }])), K);
    await p.evaluate(() => document.getElementById('spfam').click()); await p.waitForTimeout(200);
    await p.fill('[data-ft="0"]', 'الهلالي'); await p.click('[data-f=league]'); await p.waitForTimeout(100); await p.click('[data-f=lgback]'); await p.waitForTimeout(100);
    ok((await V(p)).step === 1 && await p.inputValue('[data-ft="0"]') === 'الهلالي', 'الدوري ثم رجوع: نفس النافذة والاسم المكتوب باقي');
    await c.close();
  } catch (e) { ok(false, 'الدوري: ' + e.message.split('\n')[0]); }

  // ===== ٤) المقاسات: كل نافذة تكفي بدون تمرير عرضي والأزرار داخل الشاشة =====
  for (const [w, h, dark, z] of [[1920, 1080], [1366, 768, 1], [960, 540], [844, 390], [390, 844], [360, 640, 1], [390, 844, 0, 1.3], [768, 1024]]) {
    try {
      const [c, p] = await fresh(w, h, { dark }), bad = [];
      await p.evaluate(() => document.getElementById('spfam').click());
      if (z) await p.evaluate(z => { document.documentElement.style.zoom = z; document.documentElement.style.setProperty('--mz', z); }, z);
      await p.waitForTimeout(200);
      for (const s of [1, 2, 3]) {
        const m = await p.evaluate(() => { const B = document.getElementById('fambox'), r = [...B.querySelectorAll('.f-foot button, .f-steps li, .f-tools button')].map(x => x.getBoundingClientRect()), M = B.querySelector('.f-main'), y = B.querySelector('.f-body');
          return { hs: Math.max(B.scrollWidth - B.clientWidth, M.scrollWidth - M.clientWidth, y.scrollWidth - y.clientWidth), out: r.some(x => x.left < -1 || x.right > innerWidth + 1 || x.top < -1 || x.bottom > innerHeight + 1), cut: [...M.querySelectorAll('button')].some(x => x.scrollWidth > x.clientWidth + 2) }; });
        if (m.hs > 1 || m.out || m.cut) bad.push(s + JSON.stringify(m));
        if (s === 2) await p.click('[data-f=randgames]'); if (s < 3) await p.click('[data-f=nextstep]'); await p.waitForTimeout(120);
      }
      ok(!bad.length, w + '×' + h + (dark ? ' ليلي' : '') + (z ? ' تكبير' : '') + ': النوافذ الثلاث مرتّبة ' + bad.join(' ')); await c.close();
    } catch (e) { ok(false, w + '×' + h + ': ' + e.message.split('\n')[0]); }
  }
  ok(!errs.length, 'ما فيه أخطاء ' + errs.slice(0, 3)); await b.close(); console.log(f ? 'FAILS ' + f : 'ALL OK'); process.exit(f ? 1 : 0);
})();
