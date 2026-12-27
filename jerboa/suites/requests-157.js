// 1.57 (نتائج الجربوع الكامل): (1) (1.92) ضيف من الرابط مباشرة: سين جيم بقفل المشتركين والمافيا مفتوحة، بدون أي خطأ بالكونسول
// (2) الوضع الداكن مقروء: شارة «⭐ الأكثر اختياراً» بالرئيسية + سطر «طريقة اللعب» وشارات شرح لمّة المصوّر (كانت تباين ~1.4)
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
const lum = c => { const g = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * g(c[0]) + .7152 * g(c[1]) + .0722 * g(c[2]); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const num = s => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
// داخل الصفحة: لون النص + أول خلفية معتمة فوقه، لكل عنصر يطابق المحدد
const PROBE = sel => [].map.call(document.querySelectorAll(sel), e => {
  const r = e.getBoundingClientRect(); if (r.width < 4) return null;
  let bg = null; for (let q = e; q; q = q.parentElement) { const s = getComputedStyle(q); if (s.backgroundImage !== 'none') break; const m = s.backgroundColor.match(/[\d.]+/g); if (m && (m[3] == null || +m[3] >= .98) && !(m.length > 3 && +m[3] === 0)) { bg = s.backgroundColor; break; } }
  return { cls: (e.className || '').toString().split(' ')[0], txt: e.textContent.trim().slice(0, 14), color: getComputedStyle(e).color, bg };
}).filter(Boolean);
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  // ---- 1) صفحات المطورين بدون رمز: تحويل نظيف
  for (const pg of ['seenjeem.html', 'mafia.html']) {
    let n = 0, last = '', landed = true;
    for (let k = 0; k < 4; k++) {
      const c = await b.newContext({ viewport: { width: 1366, height: 768 } });
      await c.addInitScript(() => { try { sessionStorage.setItem('majlis_started', '1'); } catch (e) {} });
      const p = await c.newPage(); p.on('pageerror', e => { n++; last = e.message; });
      await p.goto('file://' + R + '/' + pg); await p.waitForTimeout(600);
      if (!p.url().endsWith(pg) || await p.locator('[aria-label="للمشتركين فقط"]').count() !== (pg === 'seenjeem.html' ? 1 : 0)) landed = false; await c.close();
    }
    ok(landed, pg + ': ' + (pg === 'seenjeem.html' ? 'قفل المشتركين' : 'مفتوحة') + ' (٤ مرات)');
    ok(n === 0, pg + ': بدون أخطاء بالكونسول' + (n ? ' — ' + last.slice(0, 80) : ''));
  }
  // ---- 2) الرئيسية داكن: شارة «الأكثر اختياراً»
  const dk = async () => { const c = await b.newContext({ viewport: { width: 1366, height: 768 } }); await c.addInitScript(() => { try { localStorage.setItem('majlis_dark', '1'); } catch (e) {} }); c.setDefaultTimeout(8000); return c; };
  { const c = await dk(); const p = await c.newPage(); await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(600); await p.click('#go').then(() => p.click('#whoskip')); await p.waitForTimeout(400);
    const r = await p.evaluate(PROBE, '.top-pick'); ok(r.length >= 1, 'داكن: شارة «الأكثر اختياراً» ظاهرة (' + r.length + ')');
    r.forEach(x => { const k = ratio(num(x.color), num(x.bg)); ok(k >= 4.5, 'داكن: «الأكثر اختياراً» مقروءة (تباين ' + k.toFixed(1) + ')'); });
    await c.close(); }
  // ---- 3) شرح لمّة المصوّر داكن: لكل لعبة نطلّع الشرح ونقيس
  { const c = await dk(); const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(600); await p.click('#go').then(() => p.click('#whoskip')); await p.waitForTimeout(300);
    await p.locator('a.game[href="jawlat.html"]').click(); await p.waitForTimeout(1400); await require('../jwopen.js')(p); const fr = p.frame({ name: 'majlis-play' });
    for (const n of ['فهد', 'نورة', 'جدي']) { await fr.fill('#jw-tvname', n); await fr.click('[data-a=tvadd]'); await fr.waitForTimeout(100); }
    await p.waitForTimeout(800);
    for (const g of ['year', 'quick', 'price']) {
      await fr.evaluate(g => { const S = JW_HOST.state(); S.settings.games = [g].concat(S.settings.games.filter(k => k !== g)); S.settings.off = {}; S.settings.games.forEach(k => { if (k !== g) S.settings.off[k] = true; }); S.settings.rounds = 1; JW_HOST.core.save(); JW_HOST.render(); }, g);
      await fr.click('[data-a=start]'); await fr.evaluate(() => JW_HOST.core.go('intro')); await fr.waitForSelector('.jw-demo', { timeout: 5000 }).catch(() => {});
      await fr.evaluate(() => { document.querySelectorAll('.jw-demo, .jw-demo *').forEach(e => e.getAnimations && e.getAnimations().forEach(a => { a.pause(); a.currentTime = 5600; })); }); await p.waitForTimeout(80);
      const r = await fr.evaluate(PROBE, 'p.jw-mode, .dm-key, .dm-note, .dm-yv span');
      ok(r.some(x => x.cls === 'jw-mode'), g + ' داكن: سطر طريقة اللعب ظاهر');
      ok(r.some(x => /dm-(key|note|yn)/.test(x.cls)), g + ' داكن: شارات الشرح ظاهرة (' + r.map(x => x.cls).join(',') + ')');
      r.forEach(x => { const k = ratio(num(x.color), num(x.bg)); ok(k >= 4.5, g + ' داكن: ' + x.cls + ' «' + x.txt + '» تباين ' + k.toFixed(1)); });
      await fr.evaluate(() => JW_HOST.act('end-yes')); await fr.waitForTimeout(300); await fr.click('[data-a=lobby]').catch(() => {}); await fr.waitForTimeout(300);
    }
    ok(errs.length === 0, 'جولة الشرح بدون أخطاء' + (errs.length ? ' — ' + errs[0].slice(0, 80) : '')); await c.close(); }
  await b.close(); console.log(f ? 'FAILS ' + f : 'ALL OK'); process.exit(f ? 1 : 0);
})();
