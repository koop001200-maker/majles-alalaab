// 1.60 (بطلب المستخدم «صلّحه» بعد الجربوع الكامل): زرّا «⛶ شاشة كاملة» (يسار) و«🏠 الرئيسية» (يمين) بالرئيسية ثابتين من جهتين،
// وكان نص الأولى يمتد فوق الثانية لما تضيق الشاشة (جوال ٣٢٠، أو تكبير ≥١١٥٪ على جوال ≤٤١٢). الحين index.html ← fitPills():
// لو تداخلا → «شاشة كاملة» تصير ⛶ بس، ولو لسا → «الرئيسية» تصير 🏠 بس (والاسم بـaria-label). نفحصه من طريق المستخدم (البداية ← #go).
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
const SUBINIT = () => { try { localStorage.setItem('majlis_dev', '1'); localStorage.setItem('majlis_sub_v1', JSON.stringify({ plan: 'month', at: Date.now(), until: Date.now() + 9e11, name: '' })); } catch (e) {} };
const ZINIT = z => 'try{localStorage.setItem("majlis_zoom","' + z + '")}catch(e){}';
const pills = pg => pg.evaluate(() => { const r = id => { const e = document.getElementById(id), q = e.getBoundingClientRect(); return { l: Math.round(q.left), r: Math.round(q.right), t: Math.round(q.top), b: Math.round(q.bottom), tx: e.textContent.trim(), al: e.getAttribute('aria-label') }; }; return { fs: r('fs'), hm: r('hm'), W: innerWidth }; });
const inter = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1;
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const home = async (w, h, z, sub) => {
    const c = await b.newContext({ viewport: { width: w, height: h } }); if (sub) await c.addInitScript(SUBINIT); await c.addInitScript(ZINIT(z) + ';try{sessionStorage.setItem("majlis_nofs","1")}catch(e){}'); /* (1.93) حالة اللي طلع من الشاشة الكاملة: الزر «شاشة كاملة»؛ والكاملة نفحصها بضغطة الزر تحت */ c.setDefaultTimeout(8000);
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(500); await p.click('#go').then(() => p.click('#whoskip')); await p.waitForTimeout(700); // الشاشة الافتتاحية ← لعب حر ← الرئيسية
    return { c, p };
  };
  // ── (١) المقاسات الضيقة: ما يتداخلان، وكل واحد له اسم، وداخل الشاشة
  for (const sub of [false, true]) for (const [w, h, z] of [[320, 568, '1'], [320, 568, '1.3'], [360, 640, '1.15'], [360, 640, '1.3'], [390, 844, '1.3'], [412, 915, '1.3']]) {
    const tag = (sub ? 'مشترك' : 'ضيف') + ' ' + w + '×' + h + ' تكبير ' + Math.round(z * 100) + '٪';
    const { c, p } = await home(w, h, z, sub); const m = await pills(p);
    ok(!inter(m.fs, m.hm), tag + ': «شاشة كاملة» و«الرئيسية» ما يتداخلان (' + m.fs.l + '..' + m.fs.r + ' / ' + m.hm.l + '..' + m.hm.r + ')');
    ok(m.fs.l >= 0 && m.fs.r <= m.W && m.hm.l >= 0 && m.hm.r <= m.W, tag + ': الاثنين داخل الشاشة');
    ok(/شاشة كاملة/.test(m.fs.tx + (m.fs.al || '')) && /الرئيسية/.test(m.hm.tx + (m.hm.al || '')), tag + ': لكل زر اسم (نص أو aria-label)');
    await p.click('#fs'); await p.waitForTimeout(500); const g = await pills(p); ok(await p.evaluate(() => !!document.fullscreenElement) && /خروج/.test(g.fs.tx + (g.fs.al || '')) && !inter(g.fs, g.hm) && g.fs.l >= 0 && g.hm.r <= g.W, tag + ': وبالشاشة الكاملة «خروج» باسمه وما يتداخل (' + g.fs.tx + ' ' + g.hm.tx + ')');
    ok(p.errs.length === 0, tag + ': بدون أخطاء كونسول' + (p.errs.length ? ' — ' + p.errs[0].slice(0, 80) : ''));
    await c.close();
  }
  // ── (٢) اللي يكفيه المكان: النص كامل بدون تغيير
  for (const [w, h, z] of [[360, 640, '1'], [390, 844, '1'], [412, 915, '1'], [768, 1024, '1.3'], [1366, 768, '1'], [1920, 1080, '1']]) {
    const tag = 'مقاس يكفي ' + w + '×' + h + ' تكبير ' + Math.round(z * 100) + '٪';
    const { c, p } = await home(w, h, z, false); const m = await pills(p);
    ok(m.fs.tx === '⛶ شاشة كاملة' && m.fs.al === null, tag + ': «⛶ شاشة كاملة» بنصها الكامل (' + m.fs.tx + ')');
    ok(m.hm.tx === '🏠 الرئيسية' && m.hm.al === null, tag + ': «🏠 الرئيسية» بنصها الكامل (' + m.hm.tx + ')');
    await c.close();
  }
  // ── (٣) تغيّر بنفس الصفحة بدون إعادة تحميل: التكبير (A+/A−) وتغيير المقاس
  { const { c, p } = await home(390, 844, '1', false);
    let m = await pills(p); ok(m.fs.tx === '⛶ شاشة كاملة', 'ديناميكي ٣٩٠×٨٤٤: بتكبير ١٠٠٪ النص كامل');
    await p.evaluate(() => MAJLIS_ZOOM.set(1.3)); await p.waitForTimeout(500); m = await pills(p);
    ok(m.fs.tx === '⛶' && m.fs.al === 'شاشة كاملة' && !inter(m.fs, m.hm), 'ديناميكي: بعد A+ (١٣٠٪) «شاشة كاملة» صارت ⛶ وما فيه تداخل (' + m.fs.tx + ')');
    await p.evaluate(() => MAJLIS_ZOOM.set(1)); await p.waitForTimeout(500); m = await pills(p);
    ok(m.fs.tx === '⛶ شاشة كاملة' && m.fs.al === null, 'ديناميكي: بعد الرجوع ١٠٠٪ النص رجع كامل (' + m.fs.tx + ')');
    await p.setViewportSize({ width: 320, height: 568 }); await p.waitForTimeout(500); m = await pills(p);
    ok(m.fs.tx === '⛶' && !inter(m.fs, m.hm), 'ديناميكي: تضييق الشاشة لـ٣٢٠ → ⛶ وما فيه تداخل (' + m.fs.tx + ')');
    await p.setViewportSize({ width: 1366, height: 768 }); await p.waitForTimeout(500); m = await pills(p);
    ok(m.fs.tx === '⛶ شاشة كاملة' && m.hm.tx === '🏠 الرئيسية', 'ديناميكي: رجوع للعرض العريض → النصين كاملين');
    ok(p.errs.length === 0, 'ديناميكي: بدون أخطاء كونسول');
    await c.close(); }
  // ── (٤) حالة «الشاشة الكاملة» (✕ خروج) تتبع نفس القاعدة
  { const { c, p } = await home(390, 844, '1.3', false);
    await p.evaluate(() => { Object.defineProperty(document, 'fullscreenElement', { get: () => document.documentElement, configurable: true }); document.dispatchEvent(new Event('fullscreenchange')); }); await p.waitForTimeout(300);
    let m = await pills(p); ok(/خروج/.test(m.fs.tx + (m.fs.al || '')) && !inter(m.fs, m.hm), 'بالشاشة الكاملة ٣٩٠×٨٤٤ ١٣٠٪: زر الخروج باسمه وما يتداخل (' + m.fs.tx + ')');
    await p.setViewportSize({ width: 320, height: 568 }); await p.waitForTimeout(500); m = await pills(p);
    ok(m.fs.tx === '✕' && /خروج/.test(m.fs.al || '') && !inter(m.fs, m.hm), 'بالشاشة الكاملة ٣٢٠×٥٦٨ ١٣٠٪: الزر ✕ باسم «خروج…» وما يتداخل (' + m.fs.tx + ' / ' + m.fs.al + ')');
    await p.setViewportSize({ width: 1366, height: 768 }); await p.waitForTimeout(500); m = await pills(p);
    ok(m.fs.tx === '✕ خروج', 'بالشاشة الكاملة والعرض عريض: «✕ خروج» كاملة (' + m.fs.tx + ')');
    await p.evaluate(() => { delete document.fullscreenElement; document.dispatchEvent(new Event('fullscreenchange')); }); await p.waitForTimeout(300); m = await pills(p);
    ok(m.fs.tx === '⛶ شاشة كاملة', 'بعد الخروج من الشاشة الكاملة: رجع «⛶ شاشة كاملة» (' + m.fs.tx + ')');
    await c.close(); }
  // ── (٥) الأزرار المصغّرة تشتغل: 🏠 ترجّع للشاشة الافتتاحية، وزر ⛶ ما يطلّع خطأ
  { const { c, p } = await home(320, 568, '1.3', false);
    const m = await pills(p); ok(m.fs.tx === '⛶' && m.hm.tx === '🏠', 'الأزرار مصغّرة (٣٢٠×٥٦٨ ١٣٠٪): ' + m.fs.tx + ' ' + m.hm.tx);
    await p.click('#fs'); await p.waitForTimeout(300); ok(p.errs.length === 0, 'ضغط ⛶ المصغّر: بدون أخطاء');
    await p.click('#hm'); await p.waitForTimeout(700);
    ok(await p.evaluate(() => { const s = document.getElementById('splash'); return !!s && !s.hidden; }), 'ضغط 🏠 المصغّر يرجّع للشاشة الافتتاحية');
    ok(p.errs.length === 0, 'بدون أخطاء كونسول بعد الضغطتين');
    await c.close(); }
  await b.close(); console.log(f ? 'FAILS ' + f : 'ALL OK'); process.exit(f ? 1 : 0);
})();
