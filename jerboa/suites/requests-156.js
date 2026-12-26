// طلب 1.56: ردهة لمّة أهدأ (بدون رابط/جمل، الألعاب داخل الإعدادات) + الرئيسية (شارة المطورين، الترتيب، زر البطولة، الجملة) + قفل سين جيم/كود نيمز بالرمز
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const errs = [];
  for (const [W, H] of [[1920, 1080], [1366, 768], [1024, 600]]) {
    const tag = W + '×' + H + ': ';
    const c = await b.newContext({ viewport: { width: W, height: H }, reducedMotion: 'reduce' }); c.setDefaultTimeout(8000);
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(600); await p.click('#go'); await p.waitForTimeout(400);
    // ---- الرئيسية
    const h = await p.evaluate(() => {
      const r = id => { const e = document.getElementById(id); if (!e) return { hid: true, l: 0, r: 0, t: 0, b: 0 }; const q = e.getBoundingClientRect(); return { hid: e.hidden || !q.width, l: q.left, r: q.right, t: q.top, b: q.bottom }; };
      const sub = r('sub'), fam = r('fambtn'), fl = r('freeline'), h1 = document.querySelector('main h1').getBoundingClientRect();
      const order = [].map.call(document.querySelectorAll('a.game'), a => a.dataset.g);
      const bad = s => { const a = document.querySelector('a.game[data-g=' + s + ']'), bd = a.querySelector('.soonbadge'), ar = a.getBoundingClientRect(), br = bd.getBoundingClientRect(); return { inCard: bd.parentElement === a, left: br.left - ar.left, top: br.top - ar.top, txt: bd.textContent }; };
      return { sub, fam, fl, h1b: h1.bottom, order, sj: bad('sj'), cnb: !!document.querySelector('a.game[data-g=cn] .soonbadge'), over: document.documentElement.scrollHeight > innerHeight + 2, famTxt: document.getElementById('fambtn').textContent };
    });
    ok(!h.fam.hid && !h.sub.hid && Math.abs(h.fam.t - h.sub.t) < 4 && Math.abs(h.fam.l - h.sub.r) < 60 || Math.abs(h.sub.l - h.fam.r) < 60, tag + 'زر البطولة ظاهر جنب «اشترك»');
    ok(h.fl.hid, tag + '(1.68) جملة «مجاناً» مشالة');
    const o = h.order, iS = o.indexOf('sj'), iC = o.indexOf('cn'), lastOne = Math.max(o.indexOf('mak'), o.indexOf('kh'), o.indexOf('hf'), o.indexOf('hu'), o.indexOf('sw'));
    ok(iS === lastOne + 1 && iC === iS + 1 && iC < o.indexOf('wsh'), tag + 'سين جيم وكود نيمز آخر ألعاب «شاشة وحدة» (' + o.join() + ')');
    ok(h.sj.inCard && !h.cnb && h.sj.left < 20 && h.sj.top < 20, tag + 'شارة المطورين فوق يسار البطاقة مثل «جديدة»');
    ok(!h.over, tag + 'الرئيسية بدون تمرير');
    // ---- قفل بالرمز
    for (const pg of ['seenjeem.html']) { const q = await c.newPage(); await q.goto('file://' + R + '/' + pg); await q.waitForTimeout(500); ok(/index\.html$/.test(q.url()), tag + pg + ' بدون رمز ← الرئيسية'); await q.close(); }
    for (const pg of ['seenjeem.html?room=12345', 'codenames.html?room=12345']) { const q = await c.newPage(); await q.goto('file://' + R + '/' + pg); await q.waitForTimeout(500); ok(!/index\.html$/.test(q.url()), tag + pg + ' جوال اللاعب يدخل'); await q.close(); }
    const hc = await p.evaluate(() => [].map.call(document.querySelectorAll('a.game[data-dev]'), a => a.classList.contains('locked')));
    ok(hc.length === 2 && hc.every(Boolean), tag + '(1.82) البطاقتين (سين جيم، المافيا) مقفلة بالرئيسية');
    await p.evaluate(() => localStorage.setItem('majlis_dev', '1'));
    for (const pg of ['seenjeem.html', 'codenames.html']) { const q = await c.newPage(); await q.goto('file://' + R + '/' + pg); await q.waitForTimeout(500); ok(!/index\.html$/.test(q.url()), tag + pg + ' بالرمز تنفتح'); await q.close(); }
    await p.evaluate(() => localStorage.removeItem('majlis_dev'));
    // ---- ردهة لمّة
    await p.locator('a.game[href="jawlat.html"]').click(); await p.waitForTimeout(1400); await require('../jwopen.js')(p); const fr = p.frame({ name: 'majlis-play' });
    for (const n of ['فهد', 'نورة', 'جدي', 'ريم']) { await fr.fill('#jw-tvname', n); await fr.click('[data-a=tvadd]'); await fr.waitForTimeout(100); }
    const l = await fr.evaluate(() => {
      const t = document.querySelector('.toast'), tr = t && !t.hidden ? t.getBoundingClientRect() : null, bar = document.querySelector('.lfoot').getBoundingClientRect();
      const kids = [].map.call(document.querySelectorAll('.lfoot .row .btn'), e => e.getBoundingClientRect());
      return { url: !!document.querySelector('.jw-join .url'), how: !!document.querySelector('.jw-join .howjoin'), tip: !!document.querySelector('.jw-lobby .tip'), txt: document.querySelector('.jw-lobby').textContent, gs: !!document.querySelector('[data-a=gamesset]'), inp: document.getElementById('jw-tvname').value, toastBottom: tr && tr.bottom, barTop: bar.top, kids: kids.length, spill: document.documentElement.scrollHeight > innerHeight + 2 || document.documentElement.scrollWidth > innerWidth + 2, sets: !!document.querySelector('[data-a=settings]') };
    });
    ok(!l.url && !l.how && !/file:|http|room=/.test(l.txt), tag + 'ما فيه رابط الغرفة ولا جملة «صوّروا الرمز»');
    ok(!l.tip && !/القائد يرسل جواب/.test(l.txt), tag + 'جملة «القائد يرسل…» انشالت');
    ok(!l.gs && l.sets, tag + 'زر «الألعاب» انشال (داخل الإعدادات)');
    ok(l.inp === '', tag + 'خانة الاسم تفرغ بعد الإضافة');
    ok(l.toastBottom == null || l.toastBottom < l.barTop - 20, tag + 'التنبيه ما يغطي شريط الأزرار');
    ok(!l.spill, tag + 'الردهة بدون تمرير');
    await fr.click('[data-a=settings]'); await fr.waitForTimeout(200);
    const g = await fr.evaluate(() => ({ tabs: [].map.call(document.querySelectorAll('[data-mjtab^="jw:"]'), t => t.dataset.mjtab), games: !!document.querySelector('[data-mjpane="jw:games"], #jw-games, [data-a=content]') }));
    ok(g.tabs.indexOf('jw:games') >= 0, tag + 'تبويب «الألعاب» داخل الإعدادات (' + g.tabs.join() + ')');
    await fr.click('[data-mjtab="jw:games"]'); await fr.waitForTimeout(150);
    ok(await fr.locator('[data-a=content]').count() === 1, tag + 'محتوى تبويب الألعاب يفتح');
    await c.close();
  }
  ok(errs.length === 0, 'بدون أخطاء JS ' + errs.slice(0, 2).join('|'));
  await b.close(); console.log(f ? 'FAILED ' + f : 'ALL OK'); process.exit(f ? 1 : 0);
})();
