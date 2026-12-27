// طلب نسخة 1.42 — خمّن وش هو:
// ١) ربط الكلمة بموضوعها: عناصر الفئة الغلط تنتقل (KH_RECAT) بنفس الـid، والبنك المحفوظ يترقّى (kh_bank_ver 6) بدون ما يلمس اللي غيّرته العائلة
// ٢) التلميح الثاني (🎯 ٦ خيارات): الخيارات الخمسة الغلط من نفس الفئة وأغلبها من مجموعة الجواب المتشابهة (KH_SIM)، وما فيها شي يطابق الجواب
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
const sub = () => { try { localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1', JSON.stringify({ plan: 'month', at: Date.now(), until: Date.now() + 9e11, name: '' })); localStorage.setItem('majlis_fam_snd', '0'); } catch (e) {} };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const errs = [];
  // ===== ١) البيانات =====
  {
    const c0 = await b.newContext(); await c0.addInitScript(sub); const p = await c0.newPage(); p.on('pageerror', e => errs.push('data: ' + e.message));
    await p.goto('file://' + R + '/khammen.html'); await p.waitForTimeout(400);
    const d = await p.evaluate(() => {
      const bank = KH_TEST.bank(), byN = {}; bank.forEach(it => byN[it.name] = it);
      const miss = [], mixed = [], cnt = {};
      KH_SIM.forEach((g, i) => { const cs = new Set(); g.forEach(n => { if (!byN[n]) miss.push(n); else cs.add(byN[n].cat); cnt[n] = cnt[n] || new Set(); g.forEach(m => m !== n && cnt[n].add(m)); }); if (cs.size > 1) mixed.push(i + ':' + [...cs].join('/')); });
      const unc = bank.filter(it => !cnt[it.name] || cnt[it.name].size < 5).map(it => it.name);
      const rc = Object.keys(KH_RECAT).filter(n => !byN[n] || byN[n].cat !== KH_RECAT[n]);
      const oid = {}; Object.keys(KH_RAW).forEach(c => KH_RAW[c].forEach((r, i) => oid[r[0]] = c + '-' + (i + 1)));
      const ids = Object.keys(KH_RECAT).filter(n => !byN[n] || byN[n].id !== oid[n]);
      // كل العناصر: الخيارات الخمسة
      let bad = [], weak = [], clash = [];
      bank.forEach(it => {
        const o = KH_TEST.pool(it).slice(0, 5);
        if (o.length < 5 || o.some(x => x.cat !== it.cat)) bad.push(it.name);
        const simN = o.filter(x => KH_SIM.some(g => g.includes(it.name) && g.includes(x.name))).length;
        if (simN < 4) weak.push(it.name + simN);
        if (o.some(x => KH_MATCH(x.name, it) || KH_MATCH(it.name, x))) clash.push(it.name);
      });
      return { n: bank.length, miss, mixed, unc, rc, ids, bad, weak, clash };
    });
    ok(d.n === 1051, 'البنك ١٠٥١ عنصر — ٩٧٨ + ٧٣ من فئات 1.44 (' + d.n + ')');
    ok(!d.miss.length && !d.mixed.length, 'كل أسماء المجموعات موجودة وكل مجموعة من فئة وحدة ' + d.miss.concat(d.mixed).join('،'));
    ok(!d.unc.length, 'كل كلمة لها ٥ متشابهات أو أكثر ' + d.unc.join('،'));
    ok(!d.rc.length, 'العناصر المنقولة صارت بفئتها الصح ' + d.rc.join('،'));
    ok(!d.ids.length, 'المنقول يحتفظ بـ id الأصلي (الصور والسجل) ' + d.ids.join(','));
    ok(!d.bad.length, 'لكل الـ٩٧٨: الخيارات الخمسة من نفس فئة الجواب ' + d.bad.slice(0, 8).join('،'));
    ok(!d.weak.length, 'لكل الـ٩٧٨: ٤ من ٥ على الأقل من مجموعة الجواب المتشابهة ' + d.weak.slice(0, 12).join('،'));
    ok(!d.clash.length, 'ولا خيار يطابق الجواب (ما فيه جوابين صح) ' + d.clash.slice(0, 8).join('،'));
    await c0.close();
  }
  // ===== ٢) ترقية البنك المحفوظ =====
  {
    const c = await b.newContext(); await c.addInitScript(sub); const p = await c.newPage(); p.on('pageerror', e => errs.push('mig: ' + e.message));
    await p.goto('file://' + R + '/khammen.html'); await p.waitForTimeout(300);
    await p.evaluate(() => {
      const old = KH_TEST.bank().map(it => Object.assign({}, it));
      const orig = {}; Object.keys(KH_RAW).forEach(c => KH_RAW[c].forEach(r => orig[r[0]] = c));
      old.forEach(it => { if (orig[it.name]) it.cat = orig[it.name]; });
      old.find(it => it.name === 'معداد').cat = 'tools'; // العائلة غيّرتها بنفسها
      localStorage.setItem('kh_bank_v1', JSON.stringify(old)); localStorage.setItem('kh_bank_ver', '5');
    });
    await p.reload(); await p.waitForTimeout(400);
    const m = await p.evaluate(() => { const B = {}; KH_TEST.bank().forEach(it => B[it.name] = it.cat); return { a: B['قدر الضغط'], b: B['كورة'], c: B['معداد'], v: localStorage.getItem('kh_bank_ver'), saved: JSON.parse(localStorage.getItem('kh_bank_v1')).find(it => it.name === 'طاسة').cat }; });
    ok(m.a === 'kitchen' && m.b === 'games' && m.saved === 'kitchen' && m.v === '7', 'بنك محفوظ قديم: العناصر تنتقل وتنحفظ (قدر الضغط→المطبخ، كورة→الألعاب)');
    ok(m.c === 'tools', 'اللي غيّرت العائلة فئته يبقى مثل ما هو');
    await c.close();
  }
  // ===== ٣) من طريق المستخدم: الرئيسية ← لعب حر ← خمّن ← التلميح الثاني =====
  for (const [w, h] of [[1920, 1080], [1366, 768], [390, 844]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); await c.addInitScript(sub);
    const p = await c.newPage(); p.on('pageerror', e => errs.push(w + ': ' + e.message)); const tag = w + 'x' + h + ': ';
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(700);
    await p.click('#go').then(() => p.click('#whoskip')); await p.waitForTimeout(400);
    await p.locator('a.game[href="khammen.html"]').click(); await p.waitForTimeout(1500);
    const fr = p.frame({ name: 'majlis-play' });
    ok(!!fr && /khammen/.test(fr.url()), tag + 'البطاقة تفتح خمّن');
    await fr.click('[data-ui=setup]'); await fr.waitForTimeout(250); await fr.click('.setup-foot [data-ui=start]'); await fr.waitForTimeout(300);
    for (const a of ['peek', 'memdone', 'start']) { await fr.click('[data-act=' + a + ']'); await fr.waitForTimeout(200); }
    await fr.click('[data-act=hint]'); await fr.waitForTimeout(200); await fr.click('[data-act=hint]'); await fr.waitForTimeout(300);
    const r = await fr.evaluate(() => {
      const g = JSON.parse(localStorage.getItem('kh_game_v1')), it = KH_TEST.bank().find(x => x.id === g.cur.itemId);
      const opts = [...document.querySelectorAll('[data-act=pickopt]')].map(x => x.getAttribute('data-v'));
      const by = {}; KH_TEST.bank().forEach(x => by[x.name] = x);
      const others = opts.filter(n => n !== it.name);
      const sim = others.filter(n => KH_SIM.some(gp => gp.includes(it.name) && gp.includes(n))).length;
      const fit = [...document.querySelectorAll('[data-act=pickopt]')].every(x => { const q = x.getBoundingClientRect(); return q.bottom <= innerHeight + 1 && q.top >= 0 && q.left >= 0 && q.right <= innerWidth + 1; });
      return { name: it.name, cat: it.cat, opts, same: others.every(n => by[n] && by[n].cat === it.cat), sim, txt: document.querySelector('.hint-row:last-of-type, .hint-opts') ? document.body.innerText : '', catName: KH_CATS.find(c => c.id === it.cat).name, fit };
    });
    ok(r.opts.length === 6 && r.opts.includes(r.name), tag + '٦ خيارات وفيها الجواب «' + r.name + '»: ' + r.opts.join('، '));
    ok(r.same && r.sim >= 4, tag + 'الخمسة الغلط من نفس الفئة و' + r.sim + ' منها من مجموعة الجواب المتشابهة');
    ok(r.txt.includes('كلها قريبة من الجواب') && r.txt.includes(r.catName), tag + 'التلميح يذكر الفئة «' + r.catName + '»');
    ok(r.fit, tag + 'الخيارات كلها داخل الشاشة');
    if (w === 1920) await p.screenshot({ path: '/tmp/jerboa-142-hint.png' });
    await c.close();
  }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(f ? f + ' FAIL' : 'ALL OK'); process.exit(f ? 1 : 0);
})();
