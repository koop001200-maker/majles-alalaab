// طلب نسخة 1.43 — الشاشة الكاملة بالآيفون:
// سفاري الآيفون ما يدعم الشاشة الكاملة للصفحات (حتى iOS 26) — بدل زر ما يسوي شي تطلع نافذة تشرح «إضافة إلى الشاشة الرئيسية»،
// والموقع فيه manifest وميتا تطبيق الويب وأيقونة عشان ينفتح كتطبيق من الشاشة الرئيسية. (محاكاة: نشيل الـAPI ونحط وكيل آيفون)
const R = process.env.JROOT || '/home/user/-.';
const fs = require('fs');
const { chromium, devices } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
const iphone = (standalone) => {
  try {
    delete Element.prototype.requestFullscreen; delete Element.prototype.webkitRequestFullscreen;
    Object.defineProperty(Document.prototype, 'fullscreenEnabled', { configurable: true, get: () => false });
    if (standalone) Object.defineProperty(Navigator.prototype, 'standalone', { configurable: true, get: () => true });
    localStorage.setItem('majlis_fam_snd', '0');
  } catch (e) {}
};
const sub = () => { try { localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1', JSON.stringify({ plan: 'month', at: Date.now(), until: Date.now() + 9e11, name: '' })); } catch (e) {} };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const errs = [];
  const dev = devices['iPhone 13'];
  const hint = async p => p.evaluate(() => { const h = document.getElementById('mj-fshint'); if (!h) return null; const r = h.querySelector('section').getBoundingClientRect(); return { txt: h.innerText, fit: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth, focus: document.activeElement && document.activeElement.getAttribute('data-mjfs') }; });
  // ===== ١) الملفات =====
  {
    const idx = fs.readFileSync(R + '/index.html', 'utf8');
    let man = null; try { man = JSON.parse(fs.readFileSync(R + '/manifest.webmanifest', 'utf8')); } catch (e) {}
    ok(man && man.display === 'standalone' && man.start_url === 'index.html' && man.icons.every(i => fs.existsSync(R + '/' + i.src)), 'manifest سليم (standalone) وأيقوناته موجودة');
    ok(/rel="manifest"/.test(idx) && /apple-mobile-web-app-capable" content="yes"/.test(idx) && /apple-touch-icon" href="img\/icon-180.png"/.test(idx) && fs.existsSync(R + '/img/icon-180.png'), 'index فيه ميتا تطبيق الويب + أيقونة الآيفون');
  }
  // ===== ٢) آيفون بسفاري: الرئيسية ← ⛶ =====
  {
    const c = await b.newContext({ ...dev }); await c.addInitScript(iphone, false); await c.addInitScript(sub);
    const p = await c.newPage(); p.on('pageerror', e => errs.push('ip: ' + e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(700);
    await p.click('#go').then(() => p.click('#whoskip')); await p.waitForTimeout(400);
    ok(await p.isVisible('#fs'), 'آيفون سفاري: زر «⛶ شاشة كاملة» ظاهر');
    await p.click('#fs'); await p.waitForTimeout(300);
    let h = await hint(p);
    ok(h && /إضافة إلى الشاشة الرئيسية/.test(h.txt) && /المشاركة/.test(h.txt), 'الضغط يطلع شرح «إضافة إلى الشاشة الرئيسية» بالخطوات');
    ok(h && h.fit && h.focus === 'ok', 'النافذة داخل الشاشة والتركيز على «تم»');
    await p.click('#mj-fshint [data-mjfs=ok]'); await p.waitForTimeout(200);
    ok(!(await hint(p)), '«تم» يسكّرها');
    // لعبة من الرئيسية: زر الشاشة الكاملة باللعبة يطلع نفس الشرح فوق الصفحة كلها
    await p.locator('a.game[href="khammen.html"]').click(); await p.waitForTimeout(1500);
    const fr = p.frame({ name: 'majlis-play' });
    await fr.click('[data-ui=setup]'); await fr.waitForTimeout(250); await fr.click('.setup-foot [data-ui=start]'); await fr.waitForTimeout(300);
    await fr.click('[data-ui=fullscreen]'); await p.waitForTimeout(600);
    h = await hint(p);
    ok(h && /إضافة إلى الشاشة الرئيسية/.test(h.txt), 'داخل لعبة (خمّن): زر ملء الشاشة يطلع الشرح على الصفحة الأم');
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    ok(!(await hint(p)) && await p.isVisible('iframe[name=majlis-play]'), 'Esc يسكّر الشرح واللعبة باقية مفتوحة');
    await c.close();
  }
  // ===== ٣) مفتوح من الشاشة الرئيسية (standalone) =====
  {
    const c = await b.newContext({ ...dev }); await c.addInitScript(iphone, true); await c.addInitScript(sub);
    const p = await c.newPage(); p.on('pageerror', e => errs.push('st: ' + e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(700);
    await p.click('#go').then(() => p.click('#whoskip')); await p.waitForTimeout(400);
    ok(!(await p.isVisible('#fs')), 'من الشاشة الرئيسية: زر الشاشة الكاملة مخفي (هي أكبر شاشة أصلاً)');
    await p.locator('a.game[href="khammen.html"]').click(); await p.waitForTimeout(1500);
    const fr = p.frame({ name: 'majlis-play' });
    await fr.click('[data-ui=setup]'); await fr.waitForTimeout(250); await fr.click('.setup-foot [data-ui=start]'); await fr.waitForTimeout(300);
    await fr.click('[data-ui=fullscreen]'); await p.waitForTimeout(600);
    const h = await hint(p);
    ok(h && /أنتم بالشاشة الكاملة/.test(h.txt) && !/المشاركة/.test(h.txt), 'زر اللعبة يقول «أنتم بالشاشة الكاملة» بدون خطوات الإضافة');
    await c.close();
  }
  // ===== ٤) لعبة مفتوحة لحالها بالآيفون + جوال لمّة =====
  {
    const c = await b.newContext({ ...dev }); await c.addInitScript(iphone, false); await c.addInitScript(sub);
    const p = await c.newPage(); p.on('pageerror', e => errs.push('dir: ' + e.message));
    await p.goto('file://' + R + '/khammen.html'); await p.waitForTimeout(600);
    await p.click('[data-ui=setup]'); await p.waitForTimeout(250); await p.click('.setup-foot [data-ui=start]'); await p.waitForTimeout(300);
    await p.click('[data-ui=fullscreen]'); await p.waitForTimeout(700);
    ok(/إضافة إلى الشاشة الرئيسية/.test((await hint(p) || {}).txt || ''), 'خمّن مفتوحة لحالها: زر ملء الشاشة يطلع الشرح');
    // جوال لاعب بلمّة
    const tv = await c.newPage(); // نفس السياق: الاتصال المحلي (local=1) بين الصفحات
    await tv.goto('file://' + R + '/jawlat.html'); await tv.waitForTimeout(800);
    const code = await tv.evaluate(() => JW_HOST.state().code);
    const ph = await c.newPage(); ph.on('pageerror', e => errs.push('ph: ' + e.message));
    await ph.goto('file://' + R + '/jawlat.html?room=' + code + '&local=1&p=1'); await ph.waitForTimeout(300);
    await ph.fill('#jn', 'نورة'); await ph.click('#jf button[type=submit]'); await ph.waitForTimeout(600);
    const pfs = ph.locator('.pfs[data-p=fs]');
    ok(await pfs.count() === 1, 'جوال لمّة بالآيفون: زر ⛶ موجود');
    if (await pfs.count()) { await pfs.click(); await ph.waitForTimeout(700); ok(/إضافة إلى الشاشة الرئيسية/.test((await hint(ph) || {}).txt || ''), 'والضغط يطلع الشرح'); }
    await c.close();
  }
  // ===== ٥) متصفح يدعمها (كروم): ما يتغيّر شي =====
  {
    const c = await b.newContext({ viewport: { width: 1366, height: 768 } }); await c.addInitScript(sub);
    const p = await c.newPage(); p.on('pageerror', e => errs.push('cr: ' + e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(600);
    await p.click('#go').then(() => p.click('#whoskip')); await p.waitForTimeout(400);
    ok(await p.evaluate(() => !!document.fullscreenElement) && !(await hint(p)), 'كروم: كاملة من أول ضغطة (1.93) وبدون الشرح');
    await p.click('#fs'); await p.waitForTimeout(500); ok(!(await p.evaluate(() => !!document.fullscreenElement)), 'كروم: «خروج» يطلع');
    await p.click('#fs'); await p.waitForTimeout(800);
    ok(await p.evaluate(() => !!document.fullscreenElement) && !(await hint(p)), 'كروم: الزر يدخل شاشة كاملة مثل قبل وبدون الشرح');
    await c.close();
  }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(f ? f + ' FAIL' : 'ALL OK'); process.exit(f ? 1 : 0);
})();
