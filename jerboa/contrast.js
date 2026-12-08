/* تباين الألوان (فاتح وداكن) على كل صفحة وبعد المشي الأول + ١٢ ضغطة عشوائية: نص تباينه أقل من 2.5:1 فوق خلفية معروفة. تحذير (قد يوجد إيجابيات كاذبة مع التدرجات) */
const { chromium, QUICK, warn, pages, url, open, rnd } = require('./lib');
const SCAN = () => {
  const parse = c => { if (/^color\(/.test(c)) { const m = c.match(/-?[\d.]+/g).map(Number); return { r: m[0] * 255, g: m[1] * 255, b: m[2] * 255, a: m[3] == null ? 1 : m[3] }; } /* color-mix/color(srgb 0–1) كانت تنقرى كأنها سوداء */ const m = c.match(/[\d.]+/g); if (!m) return null; const [r, g, b, a = 1] = m.map(Number); return { r, g, b, a }; };
  const lum = ({ r, g, b }) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
  const over = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
  const bgOf = el => { let stack = []; for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.backgroundImage !== 'none') return null; const c = parse(cs.backgroundColor); if (c && c.a > 0) { stack.push(c); if (c.a >= .98) break; } } let base = { r: 255, g: 255, b: 255, a: 1 }; if (!stack.length || stack[stack.length - 1].a < .98) { const rb = parse(getComputedStyle(document.documentElement).backgroundColor); if (rb && rb.a > 0) base = rb; } for (let i = stack.length - 1; i >= 0; i--) base = stack[i].a >= .98 ? stack[i] : over(stack[i], base); return base; };
  const out = {};
  document.querySelectorAll('body *').forEach(e => {
    if (e.closest('.hexgrid, .hexes, .tiles, .qmark, .emo') || !e.childNodes.length || ![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return;
    if (/^[\p{Extended_Pictographic}\p{Emoji_Component}\uFE0F\u200D\s]+$/u.test(e.textContent.trim()) && !/[0-9#*]/.test(e.textContent)) return; // رمز تعبيري بس (لونه من الخط نفسه مو من CSS)
    const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < .3 || e.closest('[hidden],[inert]') || e.closest(':disabled')) return; /* المعطّل باهت عمداً */
    const bg = bgOf(e); if (!bg) return; const fg = parse(cs.color); if (!fg) return; const f = over(fg, bg); const L1 = lum(f), L2 = lum(bg); const ratio = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05);
    if (ratio < 2.5) { const k = e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/)[0] : ''); out[k] = out[k] || { n: 0, ratio: ratio.toFixed(2), t: e.textContent.trim().slice(0, 18) }; out[k].n++; }
  });
  return out;
};
module.exports = async function () {
  const b = await chromium.launch(); let scans = 0;
  for (const file of pages()) for (const dark of [false, true]) for (const vp of QUICK ? [[1366, 768]] : [[1366, 768], [390, 844]]) {
    const p = await open(b, vp, { sub: true, dark }); await p.goto(url(file)); await p.waitForTimeout(350);
    for (let step = 0; step < 3; step++) {
      scans++; const r = await p.evaluate(SCAN).catch(() => ({}));
      Object.entries(r).forEach(([k, v]) => warn('contrast', `${file.replace('.html', '')} ${dark ? 'داكن' : 'فاتح'} ${vp[0]}`, `${k} ×${v.n} تباين ${v.ratio} («${v.t}»)`));
      for (const q of ['[data-a=start]', '[data-a=go]', '[data-a=brief-go]', '[data-a=ui-setup]', '.btn.go', '.start']) { const e = await p.$(q).catch(() => null); if (e && await e.isVisible().catch(() => false)) { await e.click({ timeout: 500, noWaitAfter: true }).catch(() => {}); break; } }
      await p.waitForTimeout(300);
    }
    // مشي أعمق: ضغطات عشوائية (بالبذرة) على أزرار الشاشة + فحص بعد كل وحدة — يوصل لشاشات اللعب والنتائج والنوافذ
    if (vp[0] === 1366) for (let i = 0; i < (QUICK ? 4 : 12); i++) {
      if (!p.url().startsWith(url(file))) { await p.goto(url(file)); await p.waitForTimeout(300); }
      const n = await p.evaluate(() => { window.__cc = [...document.querySelectorAll('button:not([disabled]),[data-a],[data-act],[data-ui],summary')].filter(el => { const r = el.getBoundingClientRect(); return r.width > 3 && r.height > 3 && r.bottom > 0 && r.top < innerHeight && getComputedStyle(el).visibility !== 'hidden' && !el.closest('a[href]') && !/رجوع|الرئيسية/.test(el.textContent) && !/^(home|back)$/.test(el.dataset.a || ''); }); return window.__cc.length; }).catch(() => 0);
      if (!n) break;
      await p.evaluate(k => { try { window.__cc[k].click(); } catch (e) {} }, Math.floor(rnd() * n)).catch(() => {}); await p.waitForTimeout(250);
      scans++; const r = await p.evaluate(SCAN).catch(() => ({}));
      Object.entries(r).forEach(([k, v]) => warn('contrast', `${file.replace('.html', '')} ${dark ? 'داكن' : 'فاتح'} ${vp[0]}`, `${k} ×${v.n} تباين ${v.ratio} («${v.t}»)`));
    }
    await p.context().close();
  }
  await b.close(); return { scans };
};
