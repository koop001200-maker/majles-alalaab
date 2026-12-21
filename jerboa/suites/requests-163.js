// 1.64: أول ٣ مجموعات تنتقل لآخر القائمة (الرابعة تصير الأولى)، وخلفية الرئيسية = خلفية برا السالفة (العلا)، وقفل الإعدادات.
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const c = await b.newContext({ viewport: { width: 1366, height: 768 } }); await c.addInitScript('try{sessionStorage.setItem("majlis_started","1")}catch(e){}'); c.setDefaultTimeout(8000);
  const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + R + '/khammen.html'); await p.waitForTimeout(800);
  const keyName = require('fs').readFileSync(R + '/js/majlis-pass.js', 'utf8').match(/PICK_KEY\s*=\s*"([^"]+)"/)[1];
  const t = await p.evaluate(k => {
    MAJLIS_PASS.subscribe('month', 'x'); const ids = []; for (let i = 0; i < 600; i++) ids.push('q' + i);
    const res = {}; [0, 1, 46, 47, 49].forEach(n => { localStorage.setItem(k, JSON.stringify({ kh: { k: n, at: Date.now() } })); const s = MAJLIS_PASS.takeScope('kh', ids); res[n] = s ? s[0] + '..' + s[s.length - 1] + ':' + s.length : null; });
    return res;
  }, keyName);
  ok(t[0] === 'q36..q47:12', 'المجموعة الأولى = الرابعة بالأصل (' + t[0] + ')');
  ok(t[1] === 'q48..q59:12', 'الثانية = الخامسة بالأصل (' + t[1] + ')');
  ok(t[47] === 'q0..q11:12' && t[49] === 'q24..q35:12', 'آخر ٣ مجموعات = أول ٣ بالأصل (' + t[47] + ' / ' + t[49] + ')');
  const pi = await c.newPage(); await pi.goto('file://' + R + '/index.html'); await pi.waitForTimeout(600);
  ok(await pi.evaluate(() => document.documentElement.getAttribute('data-pat') === 'ula' && /width='90' height='66'/.test(getComputedStyle(document.body).backgroundImage)), 'خلفية الرئيسية = خلفية برا السالفة');
  { const c2 = await b.newContext({ viewport: { width: 1366, height: 768 } }); const q = await c2.newPage(); await q.goto('file://' + R + '/index.html'); await q.waitForTimeout(600);
    ok(await q.evaluate(() => { const s = document.getElementById('splash'); return !!s && !s.hidden && /width='90' height='66'/.test(getComputedStyle(s).backgroundImage); }), '(1.66) الشاشة الافتتاحية (بطولة/لعب حر) بنفس زخرفة الرئيسية'); await c2.close(); }
  ok(errs.length === 0, 'بدون أخطاء ' + errs.join('|'));
  await b.close(); console.log(f ? 'FAILS ' + f : 'ALL OK'); process.exit(f ? 1 : 0);
})();
