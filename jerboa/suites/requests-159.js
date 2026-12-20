// 1.59 (نتائج الجربوع الكامل — تمرير أفقي بالتكبير): مع تكبير ١٣٠٪ (CSS zoom على <html>) على هاتف ≤٤١٢:
// (١) الرئيسية للضيف: سطر «🎁 مجاناً لكم…» كان max-width:94vw، والـvw ما يتقلّص مع الـzoom فيصير ~١٢٢٪ من الشاشة وتنزاح الصفحة أفقياً.
// (٢) الموسوعة: حقل البحث (عرضه الطبيعي ~٢٠ حرف) كان حدّاً أدنى لشريط البحث، فبمجرد ظهور زر ✕ تفيض الصفحة.
// نفحصهما من طريق المستخدم (الرئيسية ← شاشة البداية ← #go) والموسوعة مباشرة (ما لها بطاقة بالرئيسية).
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
const ZINIT = z => 'try{localStorage.setItem("majlis_zoom","' + z + '")}catch(e){}';
const hs = pg => pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const ctx = async (w, h, z) => { const c = await b.newContext({ viewport: { width: w, height: h } }); await c.addInitScript(ZINIT(z)); c.setDefaultTimeout(8000); return c; };
  // ── (١) الرئيسية للضيف
  for (const z of ['1.3', '1.15', '1']) for (const [w, h] of [[360, 640], [390, 844], [320, 568], [412, 915]]) {
    const tag = 'الرئيسية (ضيف) ' + w + '×' + h + ' تكبير ' + Math.round(z * 100) + '٪';
    const c = await ctx(w, h, z); const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(500); await p.click('#go'); await p.waitForTimeout(700);
    const m = await hs(p); ok(m.sw <= m.iw + 1, tag + ': ما فيه تمرير أفقي (' + m.sw + ' / ' + m.iw + ')');
    const r = await p.evaluate(() => { const e = document.getElementById('freeline'); if (!e || e.hidden) return null; const q = e.getBoundingClientRect(); return { l: Math.round(q.left), r: Math.round(q.right), iw: innerWidth }; });
    ok(!!r, tag + ': سطر «مجاناً لكم» ظاهر للضيف');
    if (r) ok(r.l >= 0 && r.r <= r.iw, tag + ': السطر داخل الشاشة (' + r.l + '..' + r.r + ')');
    ok(errs.length === 0, tag + ': بدون أخطاء كونسول' + (errs.length ? ' — ' + errs[0].slice(0, 80) : ''));
    await c.close();
  }
  { // شاشة التلفزيون العادية: السطر يبقى بعرضه الطبيعي (ما تغيّر شي)
    const c = await ctx(1366, 768, '1'); const p = await c.newPage();
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(500); await p.click('#go'); await p.waitForTimeout(700);
    const w = await p.evaluate(() => { const e = document.getElementById('freeline'); return e && !e.hidden ? Math.round(e.getBoundingClientRect().width) : 0; });
    ok(w >= 350 && w <= 900, 'الرئيسية ١٣٦٦×٧٦٨ تكبير ١٠٠٪: سطر «مجاناً لكم» بسطر واحد بعرضه الطبيعي (' + w + ')');
    await c.close();
  }
  // ── (٢) الموسوعة: شريط البحث بزر ✕
  for (const z of ['1.3', '1']) for (const [w, h] of [[360, 640], [390, 844], [320, 568], [412, 915]]) {
    const tag = 'الموسوعة ' + w + '×' + h + ' تكبير ' + Math.round(z * 100) + '٪';
    const c = await ctx(w, h, z); const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/encyclopedia.html'); await p.waitForTimeout(500);
    let m = await hs(p); ok(m.sw <= m.iw + 1, tag + ': بدون كتابة — ما فيه تمرير أفقي (' + m.sw + ' / ' + m.iw + ')');
    await p.fill('#q', 'ا'); await p.waitForTimeout(350);
    m = await hs(p); ok(m.sw <= m.iw + 1, tag + ': بعد الكتابة (زر ✕ ظاهر) — ما فيه تمرير أفقي (' + m.sw + ' / ' + m.iw + ')');
    const r = await p.evaluate(() => { const c = document.getElementById('clear').getBoundingClientRect(), q = document.getElementById('q').getBoundingClientRect(); return { cl: Math.round(c.left), cr: Math.round(c.right), qw: Math.round(q.width), iw: innerWidth, hid: document.getElementById('clear').hidden }; });
    ok(!r.hid && r.cl >= 0 && r.cr <= r.iw, tag + ': زر ✕ ظاهر داخل الشاشة (' + r.cl + '..' + r.cr + ')');
    ok(r.qw >= 120, tag + ': حقل الكتابة يبقى صالح (' + r.qw + 'px)');
    ok(errs.length === 0, tag + ': بدون أخطاء كونسول' + (errs.length ? ' — ' + errs[0].slice(0, 80) : ''));
    await c.close();
  }
  { // سطح المكتب: الحقل يبقى عريض
    const c = await ctx(1366, 768, '1'); const p = await c.newPage();
    await p.goto('file://' + R + '/encyclopedia.html'); await p.waitForTimeout(500); await p.fill('#q', 'ا'); await p.waitForTimeout(350);
    const qw = await p.evaluate(() => Math.round(document.getElementById('q').getBoundingClientRect().width));
    ok(qw >= 400, 'الموسوعة ١٣٦٦×٧٦٨: حقل البحث يبقى عريض (' + qw + 'px)');
    await c.close();
  }
  // ── (٣) حوار «✍️ سجّلوا أسماءكم» (الشاشة الافتتاحية) بالتكبير: الصندوق كان max-height:92vh وwidth:94vw (ما يتقلّصان مع الـzoom)،
  //      فعلى جوال ٣٦٠×٦٤٠ زر «يلا ✔» يطلع تحت الشاشة، وعلى ١٠٢٤×٧٦٨ الصندوق مقصوص ٢٤٨px. الحين الصندوق داخل الشاشة، وإذا ما كفى يتمرر.
  for (const z of ['1.3', '1']) for (const [w, h] of [[360, 640], [390, 844], [844, 390], [768, 1024], [1024, 768], [1180, 820], [1280, 720]]) {
    const tag = 'حوار الأسماء ' + w + '×' + h + ' تكبير ' + Math.round(z * 100) + '٪';
    const c = await ctx(w, h, z); const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(500); // الشاشة الافتتاحية (بدون majlis_started)
    await p.click('#whobtn'); await p.waitForTimeout(500);
    const g = await p.evaluate(() => { const r = document.querySelector('#spnames .box').getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom), W: innerWidth, H: innerHeight }; });
    ok(g.l >= -1 && g.r <= g.W + 1 && g.t >= -1 && g.b <= g.H + 1, tag + ': الصندوق داخل الشاشة (' + g.l + '..' + g.r + ' / ' + g.t + '..' + g.b + ')');
    const hit = await p.evaluate(() => { const d = document.getElementById('namesdone'); d.scrollIntoView({ block: 'nearest' }); const r = d.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, e = document.elementFromPoint(cx, cy); return !!e && (e === d || d.contains(e)) && cx >= 0 && cx <= innerWidth && cy >= 0 && cy <= innerHeight; });
    ok(hit, tag + ': زر «يلا ✔» يوصله (بالتمرير لو لزم) ويتضغط');
    ok(errs.length === 0, tag + ': بدون أخطاء كونسول' + (errs.length ? ' — ' + errs[0].slice(0, 80) : ''));
    await c.close();
  }
  // ── (٤) حوار «شيخ المجلس»: نفس المشكلة (width:94vw) — على جوال ٣٦٠/٣٩٠ بتكبير ١٣٠٪ كان مقصوص ١٠٠px من اليسار
  for (const z of ['1.3', '1']) for (const [w, h] of [[360, 640], [390, 844]]) {
    const tag = 'حوار شيخ المجلس ' + w + '×' + h + ' تكبير ' + Math.round(z * 100) + '٪';
    const c = await b.newContext({ viewport: { width: w, height: h } }); await c.addInitScript(ZINIT(z)); await c.addInitScript('try{sessionStorage.setItem("majlis_started","1")}catch(e){}'); c.setDefaultTimeout(8000);
    const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(500);
    await p.evaluate(() => { document.getElementById('honorbtn').hidden = false; }); await p.click('#honorbtn'); await p.waitForTimeout(500);
    const g = await p.evaluate(() => { const r = document.getElementById('honorbox').getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), W: innerWidth }; });
    ok(g.l >= -1 && g.r <= g.W + 1, tag + ': الصندوق داخل الشاشة (' + g.l + '..' + g.r + ')');
    ok(errs.length === 0, tag + ': بدون أخطاء كونسول' + (errs.length ? ' — ' + errs[0].slice(0, 80) : ''));
    await c.close();
  }
  await b.close(); console.log(f ? 'FAILS ' + f : 'ALL OK'); process.exit(f ? 1 : 0);
})();
