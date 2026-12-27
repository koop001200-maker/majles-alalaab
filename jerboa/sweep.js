/* التقلّب الشامل: كل صفحات المشروع × (زائر / مشترك / مشترك+داكن) × كل الأحجام: مشي موجّه + تقلّبات عشوائية + حالات غريبة */
const { chromium, ROOT, arg, QUICK, SEED, rnd, pick, err, warn, pages, url, open } = require('./lib');
const path = require('path');
const HOPS = +arg('hops', QUICK ? 30 : 100); // (1.58) --hops N لزيادة التغطية على صفحة/مقاس محدد
const ONLY = arg('page', null);
const ONLYSCR = arg('screen', null);
const SCREENS = ONLYSCR ? [ONLYSCR.split('x').map(Number)] : QUICK ? [[1920, 1080], [390, 844]] : [[1920, 1080], [1366, 768], [1024, 768], [768, 1024], [844, 390], [390, 844], [360, 640]];
const ZV = [{ n: 'zoom130', sub: true, init: () => { try { localStorage.setItem('majlis_zoom', '1.3'); } catch (e) {} } }, { n: 'zoom70', sub: true, init: () => { try { localStorage.setItem('majlis_zoom', '0.7'); } catch (e) {} } }];
const VARIANTS = arg('zoom', false) ? ZV : QUICK ? [{ n: 'sub', sub: true }] : [{ n: 'guest' }, { n: 'sub', sub: true }, { n: 'sub+dark', sub: true, dark: true }, ...ZV];
const CN2 = [{ n: 'cn-solo', sub: true, init: () => { try { localStorage.setItem('majlis_cn3', '0'); } catch (e) {} } }, { n: 'cn-solo+dark', sub: true, dark: true, init: () => { try { localStorage.setItem('majlis_cn3', '0'); } catch (e) {} } }]; // «بدون جوالات» (كود نيمز القديمة)؛ والباقي صار يفتح «شفرة المجلس»
const ONLYV = arg('variant', null);
const NASTY = ['', ' ', '   ', 'a'.repeat(400), '😀🐪☕', '<script>window.__pwn=1</script>', '"><img src=x onerror=window.__pwn=1>', "'; DROP TABLE users;--", 'مرحبا'.repeat(60), '‮evil‬', 'null', '0', '-1', '١٢٣٤٥', '\n\n\n', '%00', '{{7*7}}', '𒀀𒀁𒀂', 'ـــــــــــ'];
const note = (page, scr, kind, msg) => { if (/under 10px: ف \d/.test(msg)) return; (kind === 'invariant' && /tap target|tiny buttons|under 10px|vertical scroll/.test(msg) ? warn : err)('sweep', `${page} @ ${scr}`, kind + ': ' + msg); };

async function hop(p, page, scr, i, rec) {
  const act = pick(['click', 'click', 'click', 'click', 'type', 'dbl', 'key', 'spam', 'hover', 'resize', 'reload', 'back', 'corrupt', 'scroll', 'longpress']);
  let els = [];
  try { els = await p.$$('button:not([disabled]), a[href], [data-act], [data-ui], [data-a], .tile, input, select, summary, [role=button]'); } catch (e) { return; }
  const vis = []; for (const e of els) { if (await e.isVisible().catch(() => false)) vis.push(e); }
  const ri = rec.push(act) - 1; // (1.58) نسجّل تفاصيل القفزة (نص الزر/المقاس/المفتاح) عشان أي خطأ يتعاد إنتاجه
  try {
    if (act === 'click' && vis.length) { const e = pick(vis); rec[ri] = 'click:' + ((await e.textContent().catch(() => '')) || '').trim().replace(/\s+/g, ' ').slice(0, 12); const href = await e.getAttribute('href'); if (href && /^(https?:|mailto:)/.test(href)) return; await e.click({ timeout: 800, noWaitAfter: true }).catch(() => {}); }
    else if (act === 'dbl' && vis.length) await pick(vis).dblclick({ timeout: 800, noWaitAfter: true }).catch(() => {});
    else if (act === 'spam' && vis.length) { const e = pick(vis); for (let k = 0; k < 12; k++) await e.click({ timeout: 300, noWaitAfter: true, force: true }).catch(() => {}); }
    else if (act === 'longpress' && vis.length) { const b = await pick(vis).boundingBox().catch(() => null); if (b) { await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.waitForTimeout(700); await p.mouse.up(); } }
    else if (act === 'type') { const ins = (await p.$$('input[type=text],input:not([type]),input[type=search],input[type=number],textarea')); const v = []; for (const e of ins) if (await e.isVisible().catch(() => false)) v.push(e); if (v.length) { const e = pick(v); await e.fill(pick(NASTY)).catch(() => {}); await e.press('Enter').catch(() => {}); } }
    else if (act === 'key') { const k = pick(['Escape', 'Enter', 'Space', 'Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Backspace', 'Delete', 'F5', 'Control+a']); rec[ri] = 'key:' + k; await p.keyboard.press(k); }
    else if (act === 'hover' && vis.length) await pick(vis).hover({ timeout: 500 }).catch(() => {});
    else if (act === 'resize') { const w = pick([360, 390, 844, 1024, 1366, 1920]), h = pick([390, 640, 768, 844, 1080]); rec[ri] = 'resize:' + w + 'x' + h; await p.evaluate(() => document.fullscreenElement && document.exitFullscreen().then(() => new Promise(r => setTimeout(r, 150)))).catch(() => {}); await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(500); }
    else if (act === 'reload') await p.reload({ waitUntil: 'domcontentloaded' });
    else if (act === 'back') { await p.goBack({ timeout: 800 }).catch(() => {}); }
    else if (act === 'corrupt') await p.evaluate(() => { const ks = Object.keys(localStorage); if (ks.length) localStorage.setItem(ks[Math.floor(Math.random() * ks.length)], ['{', 'null', '[]', '"x"', '{"a":', '123'][Math.floor(Math.random() * 6)]); });
    else if (act === 'scroll') await p.mouse.wheel(0, pick([-800, 800, 3000]));
  } catch (e) { /* hopping into a navigation is fine */ }
}

async function invariants(p, page, scr, rec) {
  const r = await p.evaluate(() => {
    const out = []; const de = document.documentElement;
    const dark = c => { const m = c.match(/\d+(\.\d+)?/g); if (!m) return false; const [r, g, b, a = 1] = m.map(Number); return a > 0.5 && (r + g + b) / 3 < 45; };
    // 1. page itself never scrolls (TV-first, no scrolling) — except the documented tiny-landscape leftover
    // (1.91) الرئيسية (١٣ لعبة) ومكرك تتمرر بالجوال ومع التكبير بالتصميم — بشرط توصل لآخرها فعلاً، وإلا خطأ مقصوص
    const over = de.scrollHeight > innerHeight + 2 && innerHeight > 420, phoneScroll = document.querySelector('[data-phone-scroll]') && (innerWidth <= 640 || (parseFloat(getComputedStyle(de).zoom) || 1) > 1);
    if (over && phoneScroll) { const se = document.scrollingElement, y = se.scrollTop, by = document.body.scrollTop; scrollTo(0, 1e6); document.body.scrollTop = 1e6; const moved = se.scrollTop + document.body.scrollTop; se.scrollTop = y; document.body.scrollTop = by; if (!moved && !document.querySelector('[role="dialog"]:not([hidden]), .splash:not([hidden])')) out.push(`page cut off, cannot scroll ${de.scrollHeight}>${innerHeight}`); }
    else if (over && !document.querySelector('[data-free-scroll]')) out.push(`vertical scroll ${de.scrollHeight}>${innerHeight}`); // (1.57) صفحات التمرير الحر (موسوعة/كود نيمز/حروف) تتمرر بالتصميم
    if (de.scrollWidth > innerWidth + 2) { const off = [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 2 && getComputedStyle(e).position !== 'fixed'; }).slice(0, 3).map(e => e.tagName.toLowerCase() + '.' + String(e.className).slice(0, 20));
      // (1.58) المسبّب الفعلي: أول عنصر خارج الشاشة لو انشال (display:none) ينقص عرض الصفحة — يشتغل بس لما يصير الخطأ
      const base = de.scrollWidth, cul = []; for (const e of document.querySelectorAll('body *')) { const r = e.getBoundingClientRect(); if (!r.width || (r.left >= -2 && r.right <= innerWidth + 2)) continue; const o = e.style.display; e.style.display = 'none'; const w = de.scrollWidth; e.style.display = o; if (w < base - 5) { cul.push(e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + '.' + String(e.className).trim().split(/\s+/).slice(0, 2).join('.') + ' «' + (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 20) + '» ' + Math.round(r.left) + '..' + Math.round(r.right)); if (cul.length >= 2) break; } }
      out.push(`horizontal scroll ${de.scrollWidth}>${innerWidth} by ${off.join(' ')}${cul.length ? ' | المسبّب: ' + cul.join(' ; ') : ''}`); }
    // 2. unfilled template tokens, "undefined", "NaN", "[object Object]" on screen
    const t = document.body.innerText || ''; const bad = t.match(/undefined|NaN|\[object Object\]/); if (bad) out.push('bad text on screen: ' + bad[0]);
    // 3. visible buttons that are black (touch/hover bug)
    const darkTheme = document.body.classList.contains('g-hu') || document.documentElement.getAttribute('data-mode') === 'dark'; /* (1.57) الداكن: الأزرار البنية الغامقة تصميم مقصود (قراءتها يغطيها فحص التباين) */ (darkTheme ? [] : document.querySelectorAll('button, .btn, a.game, .tile')).forEach(b => { const r = b.getBoundingClientRect(); if (!r.width || !r.height) return; const cs = getComputedStyle(b); if (dark(cs.backgroundColor) && !/^(#?fs)$/.test(b.id) && !b.classList.contains('lock') && !b.closest('.mp-back, .splash')) out.push('black button: ' + (b.textContent || b.className).trim().slice(0, 24)); });
    // 4. tiny tap targets (<28px) among visible buttons
    const tinyList = []; document.querySelectorAll('button:not([disabled])').forEach(b => { const r = b.getBoundingClientRect(); if (r.width && r.height && (r.height < 22 || r.width < 22) && getComputedStyle(b).visibility !== 'hidden') tinyList.push((b.textContent || b.className || b.id).trim().slice(0, 14) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); }); if (tinyList.length) out.push('tiny buttons (<22px): ' + tinyList.slice(0, 4).join(' | '));
    // 4b. text too small to read, text clipped by its box, buttons overlapping each other
    const uz = Math.min(1, parseFloat(getComputedStyle(document.documentElement).zoom) || 1); /* (1.91) اللي صغّر الموقع بنفسه (70%) نقيس له نفس الحد بنسبة تصغيره */ let small = 0, smallList = [], clipped = [];
    document.querySelectorAll('button, .btn, h1, h2, h3, p, label, span, b, small').forEach(e => {
      const r = e.getBoundingClientRect(); if (!r.width || !r.height || !(e.textContent || '').trim() || e.children.length > 3) return;
      const fs = parseFloat(getComputedStyle(e).fontSize) * (parseFloat(getComputedStyle(document.documentElement).zoom) || 1) * (parseFloat(getComputedStyle(document.body).zoom) || 1);
      if (fs < 10 * uz - 0.05 && getComputedStyle(e).visibility !== 'hidden') { small++; smallList.push((e.textContent || '').trim().slice(0, 14) + ' ' + fs.toFixed(1) + 'px'); }
      const cs = getComputedStyle(e); if ((cs.overflow === 'hidden' || cs.overflowX === 'hidden') && cs.textOverflow !== 'ellipsis' && e.scrollWidth > e.clientWidth + 3 && e.clientWidth > 0 && /button|btn|chip|tab/.test(e.tagName + e.className)) clipped.push((e.textContent || '').trim().slice(0, 16));
    });
    if (small > 3) out.push(small + ' text elements under 10px: ' + smallList.slice(0, 3).join(' | '));
    if (clipped.length) out.push('clipped text: ' + clipped.slice(0, 3).join(' | '));
    const bs = [...document.querySelectorAll('button:not([disabled]):not(.hx), a.btn')].filter(b => { const r = b.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0) || getComputedStyle(b).visibility === 'hidden') return false; for (let q = b; q && q.nodeType === 1; q = q.parentElement) if (parseFloat(getComputedStyle(q).opacity) < 0.05) return false; /* (1.58) شفاف تماماً (شاشة البداية وهي تطلع ٤٨٠ms) ما يُعدّ ظاهر */ const t = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2))); return !!t && (b === t || b.contains(t) || t.contains(b)); }).slice(0, 60);
    /* (1.57) زرّ داخل منطقة تمرير/قصّ وزرّ برّاها: تقاطع الصناديق مجرد جزء مقصوص مو تداخل ظاهر — نتجاهله (التداخل بين زرّين بنفس المنطقة أو برّاها كلها يبقى خطأ) */
    const scr = e => { for (let q = e.parentElement; q && q !== document.body && q !== document.documentElement; q = q.parentElement) { const s = getComputedStyle(q); if (/(auto|scroll|hidden|clip)/.test(s.overflowX + s.overflowY) && (q.scrollHeight > q.clientHeight + 1 || q.scrollWidth > q.clientWidth + 1)) return q; } return null; };
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { if (bs[i].contains(bs[j]) || bs[j].contains(bs[i])) continue; const a = bs[i].getBoundingClientRect(), b = bs[j].getBoundingClientRect(); const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (ox > 6 && oy > 6 && getComputedStyle(bs[i]).position !== 'fixed' && getComputedStyle(bs[j]).position !== 'fixed' && scr(bs[i]) === scr(bs[j])) { out.push('buttons overlap: ' + (bs[i].textContent || bs[i].className).trim().slice(0, 12) + ' × ' + (bs[j].textContent || bs[j].className).trim().slice(0, 12) + ' [' + Math.round(ox) + 'x' + Math.round(oy) + '] in ' + (bs[i].parentElement.className || bs[i].parentElement.id) + ' view ' + location.hash); i = bs.length; break; } }
    // 5. injected markup must never execute
    if (window.__pwn) out.push('XSS: injected script ran');
    // 6. elements hanging off-screen
    document.querySelectorAll('.btn, button, h1, h2').forEach(b => { const r = b.getBoundingClientRect(); if (r.width && (r.right < -4 || r.left > innerWidth + 4) && !scr(b)) out.push('element outside screen: ' + (b.textContent || '').trim().slice(0, 20)); }); /* (1.58) داخل شريط/منطقة تمرير (شرائح التصنيفات…) يوصله بالتمرير = تصميم، مو خطأ */
    return out;
  }).catch(() => []);
  if (!r.length) return;
  // (1.58) الخطأ أحياناً يصير بعد ما القفزات نقلت الصفحة (ضغطة «الرئيسية») أو غيّرت المقاس (resize) فالعنوان يخدع — نكتب الواقع
  const at = await p.evaluate(() => location.pathname.split('/').pop().replace(/\.html$/, '') + ' ' + innerWidth + 'x' + innerHeight).catch(() => ''), [apg, asz] = at.split(' ');
  const moved = !!at && (apg !== page || asz !== scr.split(/[\/ ]/)[0]);
  const here = moved ? ' ‹فعلياً على ' + at + (rec && rec.length ? ' | آخر القفزات: ' + rec.slice(-4).join(',') : '') + '›' : '';
  r.forEach(m => note(page, scr, 'invariant', m + here));
}

module.exports = async function () {
  const b = await chromium.launch(); let hopsDone = 0, runs = 0;
  const list = pages().filter(f => !ONLY || f.includes(ONLY));
  for (const file of list) for (const v of (file === 'codenames.html' ? VARIANTS.concat(CN2) : VARIANTS).filter(v => !ONLYV || v.n === ONLYV)) for (const [w, h] of SCREENS) {
    const name = file.replace('.html', ''), scr = `${w}x${h}/${v.n}`; runs++;
    const p = await open(b, [w, h], v); const rec = [];
    const flush = () => { while (p.errs.length) { const e = p.errs.shift(); err('sweep', `${name} @ ${scr}`, e + ' | last hops: ' + rec.slice(-6).join(',')); } };
    await p.goto(url(file)).catch(e => err('sweep', `${name} @ ${scr}`, 'load: ' + e.message));
    await p.waitForTimeout(250); await invariants(p, name, scr);
    for (let i = 0; i < (QUICK ? 10 : 24); i++) {
      const sel = ['[data-act=answer]', '[data-award]', '[data-act=next]', '[data-ui=next]', '[data-ui=to-scores]', '[data-a=start]', '[data-a=go]', '[data-a=brief-go]', '[data-a=play]', '[data-a=ui-setup]', '.tile:not([disabled])', '#d-next', '#h-start', '[data-act=quick]', '[data-ui=quick]', '.btn.go:not([disabled])', '.btn.primary:not([disabled])', '.start'];
      let done = false;
      for (const q of sel) { const e = await p.$(q).catch(() => null); if (e && await e.isVisible().catch(() => false)) { await e.click({ timeout: 700, noWaitAfter: true }).catch(() => {}); done = true; break; } }
      await p.waitForTimeout(done ? 220 : 80);
      if (i % 2 === 1) await invariants(p, name, scr + ' walk').catch(() => {});
    }
    await p.goto(url(file)).catch(() => {}); await p.waitForTimeout(150);
    for (let i = 0; i < HOPS; i++) {
      await hop(p, name, scr, i, rec).catch(() => {}); hopsDone++;
      if (!p.url().includes(file) && !p.url().includes('index')) await p.goto(url(file)).catch(() => {});
      if (i % 4 === 3) await invariants(p, name, scr, rec).catch(() => {});
    }
    flush();
    await p.evaluate(() => localStorage.clear()).catch(() => {}); await p.reload({ waitUntil: 'domcontentloaded' }).catch(() => {}); await p.waitForTimeout(200); await invariants(p, name, scr + ' بعد مسح التخزين', rec);
    await p.context().setOffline(true); await p.reload({ waitUntil: 'domcontentloaded' }).catch(() => {}); await p.waitForTimeout(200); await invariants(p, name, scr + ' بدون إنترنت', rec);
    flush();
    await p.context().close();
  }
  await b.close();
  return { hops: hopsDone, runs };
};
module.exports.invariants = invariants; // (1.58) مكشوف للاختبار: suites/sweep-invariants.js
