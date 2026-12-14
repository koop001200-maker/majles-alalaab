// مكرك (1.36): صفحة خارجية — ٨ ألعاب بدون حكم، رصيد لمّة، كرت المضاعفة، الجولة الحاسمة ×٢، حسم التعادل، ما فيه تمرير بالمقاسات
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const errs = [];
  for (const [w, h, n] of [[1920, 1080, 6], [1366, 768, 6], [1280, 720, 3]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/makrak.html');
    await p.click('[data-a=tosetup]'); for (let i = 3; i < n; i++) await p.click('[data-a=cnt][data-v="1"]');
    await p.click('[data-a=tolib]');
    ok(await p.evaluate(() => document.documentElement.scrollHeight <= document.documentElement.clientHeight + 2), w + ': شاشة الألعاب بدون تمرير');
    await p.evaluate(() => { MAKRAK.S.sel = MAKRAK.KEYS.slice(); MAKRAK.render(); }); await p.click('[data-a=begin]');
    let over = 0, steps = 0, scr;
    for (; steps < 700; steps++) {
      const r = await p.evaluate(() => {
        const q = s => document.querySelector(s), clk = s => { const e = q(s); if (e && !e.disabled) { e.click(); return 1; } return 0; };
        const S = MAKRAK.S, g = S.g; if (S.scr === 'end') return q('[data-a=tiebreak]') ? (clk('[data-a=tiebreak]'), 1) : 'end';
        const sc = document.documentElement; const ov = sc.scrollHeight > sc.clientHeight + 2 ? 1 : 0;
        if (S.scr === 'intro') return clk('[data-a=go]') ? 'o' + ov : 0; if (S.scr === 'board') return clk('[data-a=bnxt]') ? 'o' + ov : 0;
        if (g.over) return clk('[data-a=gdone]') ? 'o' + ov : 0;
        let a = 0;
        if (g.kind === 'mc') a = g.ph === 'ask' ? clk('[data-a=mc][data-v="' + (Math.random() * 4 | 0) + '"]') : g.ph === 'fb' ? clk('[data-a=mcnext]') : 0;
        else if (g.kind === 'buzz') a = g.ph === 'wait' ? clk('[data-a=buzz]:not([disabled])') : g.ph === 'ans' ? clk('[data-a=bans][data-v="' + (Math.random() * 4 | 0) + '"]') : clk('[data-a=bnext]');
        else if (g.kind === 'order') a = g.ph === 'ask' ? clk('[data-a=oc]:not([disabled])') : clk('[data-a=onext]');
        else if (g.kind === 'est') { if (g.ph === 'in') { q('#mkval').value = String(Math.random() * 900 | 0); a = clk('[data-a=esend]'); } else a = clk('[data-a=eready]') || clk('[data-a=eend]'); }
        else if (g.kind === 'knows') { const m = { pass: 'kpass', gcover: 'kgo', rev: 'knext' }; a = m[g.ph] ? clk('[data-a=' + m[g.ph] + ']') : g.ph === 'pick' ? clk('[data-a=kpick][data-v="1"]') : clk('[data-a=kguess][data-v="2"]'); }
        return a ? 'o' + ov : 0;
      });
      if (r === 'end') break; if (typeof r === 'string' && r[1] === '1') over++; if (!r) await p.waitForTimeout(250);
    }
    ok(steps < 700 && await p.evaluate(() => MAKRAK.S.scr) === 'end', w + 'x' + n + ': كل الألعاب الثمان تمشي لين النهاية (' + steps + ' خطوة)');
    ok(over === 0, w + 'x' + h + ': ما فيه تمرير بأي شاشة لعب (' + over + ')');
    ok(/بطل مكرك/.test(await p.textContent('body')), w + ': شاشة البطل');
    await p.close();
  }
  // كرت المضاعفة + الحاسمة ×٢ + الحسم
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } }); p.on('pageerror', e => errs.push(e.message)); await p.goto('file://' + R + '/makrak.html');
  await p.click('[data-a=tosetup]'); await p.click('[data-a=tolib]'); await p.evaluate(() => { MAKRAK.S.sel = ['liar', 'puzzle', 'memory']; MAKRAK.render(); }); await p.click('[data-a=begin]');
  await p.click('[data-a=arm][data-v="0"]');
  const sc = [];
  for (let g = 0; g < 3; g++) {
    await p.click('[data-a=go]');
    for (let k = 0; k < 300; k++) {
      const s = await p.evaluate(() => { const S = MAKRAK.S, g = S.g; if (g.over) return 'over'; if (g.ph === 'ask') { const it = g.items[g.i], ei = g.i % S.ents.length, v = ei === 0 ? it.ans : (it.ans + 1) % it.opts.length; document.querySelector('[data-a=mc][data-v="' + v + '"]').click(); return 'a'; } if (g.ph === 'fb') { document.querySelector('[data-a=mcnext]').click(); return 'n'; } return 'w'; });
      if (s === 'over') break; if (s === 'w') await p.waitForTimeout(250);
    }
    sc.push(await p.evaluate(() => { document.querySelector('[data-a=gdone]').click(); return MAKRAK.S.ents[0].score; })); await p.click('[data-a=bnxt]');
  }
  ok(sc[0] === 300, 'كرت المضاعفة: الأعلى ١٥٠ ← ٣٠٠ (' + sc[0] + ')'); ok(sc[1] - sc[0] >= 100 && sc[1] - sc[0] <= 120, 'بدون كرت: +١٠٠ إلى ١٢٠ (' + (sc[1] - sc[0]) + ')'); ok(sc[2] - sc[1] === 240, 'الجولة الحاسمة ×٢: +٢٤٠ (' + (sc[2] - sc[1]) + ')');
  ok(await p.evaluate(() => MAKRAK.S.ents[1].score) === 0, 'الغلط = صفر');
  await p.evaluate(() => { MAKRAK.S.ents.forEach(e => e.score = 500); MAKRAK.render(); });
  ok(await p.locator('[data-a=tiebreak]').count() === 1, 'التعادل ← سؤال حسم');
  await p.click('[data-a=tiebreak]');
  for (let r = 0; r < 8 && await p.evaluate(() => MAKRAK.S.scr) !== 'end'; r++) for (let i = 0; i < 30; i++) { const d = await p.evaluate(() => { const g = MAKRAK.S.g, q = s => document.querySelector(s); if (g.ph === 'cover') { q('[data-a=eready]').click(); return 1; } if (g.ph === 'in') { q('#mkval').value = String(Math.random() * 5000 | 0); q('[data-a=esend]').click(); return 1; } if (g.ph === 'rev') { q('[data-a=eend]').click(); return 2; } return 0; }); if (d === 2) break; }
  ok(await p.evaluate(() => MAKRAK.S.scr) === 'end' && /بطل مكرك/.test(await p.textContent('body')), 'الحسم ينتهي ببطل');
  ok(errs.length === 0, 'بدون أخطاء JS ' + errs.slice(0, 3));
  await b.close(); process.exit(f ? 1 : 0);
})();
