// وش الصح؟ وتحدي الصور: لعب حقيقي بتلفزيون + ٣ جوالات (+ جوال المقدّم بتحدي الصور) على نفس المتصفح (local=1)،
// بالداكن والفاتح، ونفحص تباين كل نص بكل شاشة بكل خطوة لين شاشة البطل. فحص التباين العادي ما يوصل هذي الشاشات
// لأنها تحتاج جوالات منضمّة (نسخة 0.85: صناديق بيضاء بالداكن، شارة «الجولة النهائية»، رقم المنصة فوق ألوان اللاعبين الفاتحة)
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
const SCAN = () => {
  const parse = c => { const m = c.match(/-?[\d.]+/g); if (!m) return null; if (/^color\(/.test(c)) return { r: m[0] * 255, g: m[1] * 255, b: m[2] * 255, a: m[3] == null ? 1 : +m[3] }; const [r, g, b, a = 1] = m.map(Number); return { r, g, b, a }; };
  const lum = ({ r, g, b }) => { const q = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * q(r) + .7152 * q(g) + .0722 * q(b); };
  const over = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
  const bgOf = el => { const st = []; for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.backgroundImage !== 'none') return null; const c = parse(s.backgroundColor); if (c && c.a > 0) { st.push(c); if (c.a >= .98) break; } } let base = parse(getComputedStyle(document.documentElement).backgroundColor); if (!base || base.a < .98) base = { r: 255, g: 255, b: 255, a: 1 }; for (let i = st.length - 1; i >= 0; i--) base = st[i].a >= .98 ? st[i] : over(st[i], base); return base; };
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    if (!el.getClientRects().length || el.closest(':disabled,[aria-hidden="true"]')) continue;
    const s = getComputedStyle(el); if (s.visibility === 'hidden' || +s.opacity < .2) continue;
    const t = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim(); if (!t || !/[\p{L}\p{N}]/u.test(t)) continue;
    const bg = bgOf(el); if (!bg) continue; const fg = over(parse(s.color), bg); const a = lum(fg), b = lum(bg); const r = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    if (r < 2.5) out.push(r.toFixed(2) + ' ' + el.tagName.toLowerCase() + '.' + [...el.classList].join('.') + ' «' + t.slice(0, 24) + '»');
  }
  return out;
};
const NAMES = ['فهد', 'نورة', 'سعد'], LIES = ['جمل', 'مكة', 'سبعة', 'الرياض', 'نخلة', 'قهوة'];
const DENY = /^(tohome|ui-home|kick|newcode|end|end-yes|fs|lobby|sound|close-back|reset-used|howto|settings|team|redo|redo-yes|pause|mode|more|bank)$/; // bank: محرر الألغاز ما له دخل باللعب بالجوالات (0.96: ترتيب الصفحة الأولى تغيّر فكان الضغط العشوائي يعلق فيه)
(async () => {
  const b = await chromium.launch(); let seed = 7; const rnd = n => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
  for (const dark of [1, 0]) for (const g of ['wsh', 'suwar']) {
    const tag = g + (dark ? ' dark' : ' light'), STEPS = dark ? 22 : 10, bad = new Set(), errs = [], seen = {};
    const ctx = await b.newContext({ reducedMotion: 'reduce' });
    await ctx.addInitScript(d => { try { sessionStorage.setItem('majlis_started', '1'); localStorage.setItem('majlis_dev', '1'); localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1', JSON.stringify({ plan: 'year', at: Date.now(), until: Date.now() + 9e11, name: '' })); localStorage.setItem('majlis_dark', d ? '1' : '0'); window.__SW_CD = 0; window.__SW_NEXT_MS = 0; } catch (e) {} }, dark);
    const mk = async (w, h, url) => { const p = await ctx.newPage(); await p.setViewportSize({ width: w, height: h }); p.on('pageerror', e => errs.push(e.message)); await p.goto(url); return p; };
    const base = 'file://' + R + '/' + g + '.html';
    const tv = await mk(1366, 768, base + '?local=1'); await tv.waitForTimeout(900);
    if (g === 'suwar') { await tv.evaluate(() => { SW_HOST.state().settings.play = 'phones'; }); await tv.click('[data-a=go]'); await tv.waitForTimeout(500); }
    const code = g === 'suwar' ? await tv.evaluate(() => SW_HOST.state().code) : await tv.evaluate(() => { const c = [...document.querySelectorAll('.codebig i')].map(e => e.textContent).join(''); return c || null; });
    ok(/^\d{5}$/.test(code || ''), tag + ': room code on the TV');
    const pages = [['tv', tv]];
    for (let n = 1; n <= 3; n++) { const p = await mk(390, 844, `${base}?room=${code}&local=1&p=${n}`); await p.waitForTimeout(400); await p.fill('#jn', NAMES[n - 1]); await p.click('#jf button[type=submit]'); await p.waitForTimeout(350); const t = await p.$(`[data-team="${n % 2}"]`); if (t) { await t.click(); await p.waitForTimeout(200); } pages.push(['phone' + n, p]); }
    if (g === 'suwar') { const key = await tv.evaluate(() => SW_HOST.state().hostKey); const h = await mk(390, 844, `${base}?room=${code}&host=${key}&local=1&p=h`); await h.waitForTimeout(600); pages.push(['host', h]); }
    const scan = async () => { for (const [nm, p] of pages) for (const x of await p.evaluate(SCAN).catch(() => [])) bad.add(nm + ' ' + x); };
    for (let i = 0; i < STEPS; i++) {
      await scan();
      for (const [, p] of pages.slice(1)) {
        const did = await p.evaluate(([lie, k]) => {
          const li = document.getElementById('lie'); if (li && !li.disabled) { li.value = lie; li.dispatchEvent(new Event('input', { bubbles: true })); const fm = document.getElementById('lf'); fm && fm.requestSubmit(); return 'lie'; }
          const o = [...document.querySelectorAll('[data-opt]:not([disabled])')]; if (o.length) { o[k % o.length].click(); setTimeout(() => { const c = document.getElementById('confirm'); c && !c.disabled && c.click(); }, 120); return 'vote'; }
          const bz = document.getElementById('buzz'); if (bz && !bz.disabled && k % 3 === 0) { bz.click(); return 'buzz'; }
          const hc = [...document.querySelectorAll('[data-c]:not([disabled])')]; if (hc.length && k % 2 === 0) { hc[k % hc.length].click(); return 'judge'; }
          return '';
        }, [LIES[rnd(LIES.length)], rnd(97)]).catch(() => ''); if (did) seen[did] = 1;
      }
      await tv.waitForTimeout(350);
      await tv.evaluate(([k, deny]) => { const re = new RegExp(deny); const bs = [...document.querySelectorAll('#app button:not([disabled]), .modal button:not([disabled])')].filter(e => e.getClientRects().length && !re.test(e.dataset.a || '')); if (!bs.length) return; const go = bs.filter(e => e.matches('.go,[data-a=start],[data-a=next]')); const pool = go.length && k % 3 ? go : bs; pool[k % pool.length].click(); }, [rnd(997), DENY.source]).catch(() => {});
      await tv.waitForTimeout(450);
    }
    // نهاية المباراة عشان شاشة البطل والمنصة تنفحص
    if (g === 'suwar') await tv.evaluate(() => { if (SW_HOST.state().phase !== 'final') SW_HOST.exec('end'); });
    else for (const a of ['end', 'end-yes']) { await tv.evaluate(a => { const x = document.querySelector('[data-a="' + a + '"]'); x && x.click(); }, a); await tv.waitForTimeout(500); }
    await tv.waitForTimeout(1500); await scan();
    const fin = g === 'suwar' ? await tv.evaluate(() => SW_HOST.state().phase === 'final') : await tv.evaluate(() => WSH_HOST.state().phase === 'final' && !!document.querySelector('.podium')); // بالمرحلة مو بالنص: التعادل عنوانه «⚔️ تعادل!» بدون «البطل» (كان يفشل متقطّع)
    ok(fin, tag + ': reached the final screen');
    ok(g === 'wsh' ? seen.lie && seen.vote : seen.buzz && seen.judge, tag + ': phones actually played (' + Object.keys(seen).join(',') + ')');
    ok(!bad.size, tag + ': every text readable on TV and phones (≥2.5) ' + [...bad].slice(0, 6).join(' | '));
    ok(!errs.length, tag + ': no page errors ' + errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  await b.close(); console.log(f ? 'FAILS ' + f : 'ALL OK'); process.exit(f ? 1 : 0);
})();
