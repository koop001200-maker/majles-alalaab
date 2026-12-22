/* «سين جيم» الجديدة (خلف المفتاح): من الرئيسية للفايز، ٣ ضغطات للسؤال، الضغطة المزدوجة، التراجع، التحديث بكل شاشة، والرجوع للقديمة */
const { chromium } = require('playwright'); const R = process.env.JROOT || '/home/user/-.', U = 'file://' + R + '/seenjeem.html', part = process.env.PART || '';
let f = 0, n = 0; const ok = (c, m) => { n++; if (!c) { f++; console.log('FAIL', m); } else if (process.env.V) console.log('ok', m); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const mk = async (w, h, o = {}) => { const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: o.move ? 'no-preference' : 'reduce', hasTouch: !!o.touch }); await c.addInitScript(o.raw ? '1' : () => { try { localStorage.setItem('majlis_dev', '1'); localStorage.setItem('majlis_dev_mig', '1'); sessionStorage.setItem('majlis_started', '1'); } catch (e) {} }); const p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message)); return p; };
  const ph = p => p.evaluate(() => document.documentElement.getAttribute('data-s2')), S = (p, fn) => p.evaluate(fn || 'JSON.parse(JSON.stringify(SJ2.G.S))');
  const want = k => !part || part === k;

  if (want('a')) { // 1) المفتاح: مطفي = القديمة، ?sj=new، ?sj=old
    const p = await mk(1366, 768); await p.goto(U); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !document.getElementById('sj2') && !!window.SJ_TV && !!document.querySelector('.home .stack')), 'المفتاح مطفي → القديمة');
    await p.evaluate(() => SJ_TV.startNew()); ok(await p.locator('.board .cell').count() === 36, 'القديمة تلعب عادي'); const oldSave = await p.evaluate(() => localStorage.getItem('sj_match_v1'));
    await p.goto(U + '?sj=new'); await p.waitForTimeout(300); ok(await p.evaluate(() => !!document.getElementById('sj2') && !window.SJ_TV), '?sj=new → الجديدة'); await p.goto(U); ok(await p.evaluate(() => !!document.getElementById('sj2')), 'ينحفظ على الجهاز');
    await p.click('[data-a=start]'); await p.click('.s2-b.g20'); const id = await S(p, () => SJ2.G.cell().id);
    ok(await p.evaluate(id => +JSON.parse(localStorage.getItem('sj_used_v1'))[id] > 1e12, id), 'السؤال انحسب مشاهد من فتحته'); ok(await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('sj_used_v1'))).length) === 1, 'بقية اللوحة ما انحسبت');
    ok(await p.evaluate(o => localStorage.getItem('sj_match_v1') === o, oldSave), 'حفظ القديمة ما انلمس'); ok(await p.evaluate(() => !!JSON.parse(localStorage.getItem('sj2_backup_v1')).at), 'نسخة احتياطية من بيانات الجهاز');
    await p.goto(U + '?sj=old'); await p.waitForTimeout(300); ok(await p.evaluate(() => !document.getElementById('sj2')) && await p.locator('[data-a=resume]').count() === 1, '?sj=old → القديمة ومباراتها المحفوظة باقية');
    await p.evaluate(() => SJ_TV.startNew()); ok(!(await p.evaluate(id => SJ_TV.G.state.cells.some(c => c.id === id), id)), 'القديمة تحترم اللي انشاف بالجديدة'); await p.context().close();
  }
  for (const [len, w, h, pt] of [[18, 1366, 768, 'b1'], [36, 1920, 1080, 'b2'], [18, 360, 740, 'b3']]) if (want(pt)) { // 2) لعبة كاملة من الرئيسية بالضغط، ٣ ضغطات للسؤال
    const p = await mk(w, h, { touch: w < 500 }); await p.goto(U + '?sj=new'); await p.evaluate(l => localStorage.setItem('sj2_settings_v1', JSON.stringify({ len: l })), len);
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(500); await p.click('a.game[data-g=sj]'); await p.waitForTimeout(700);
    let P = p; const fr = p.frames().find(x => /seenjeem\.html$/.test(x.url()) && !/index/.test(x.url())); if (fr) P = fr; ok(await P.evaluate(() => !!document.getElementById('sj2')), 'انفتحت من الرئيسية ' + w); await P.click('[data-a=start]');
    let turn = 0, sc = [0, 0], slow = 0, k = 0, leak = 0;
    while (await P.evaluate(() => SJ2.G.S.phase) === 'board' && k < 40) {
      const st = await P.evaluate(() => ({ t: SJ2.G.S.turn, on: [...document.querySelectorAll('.s2-tm')].findIndex(x => x.classList.contains('on')), line: document.querySelector('.s2-line p b').textContent, nm: SJ2.G.S.teams[SJ2.G.S.turn].name, sc: SJ2.G.S.teams.map(t => t.score), left: +document.querySelector('.s2-count b').textContent, btn: document.querySelectorAll('.s2-b:not([disabled])').length, len: document.querySelectorAll('.s2-b').length }));
      ok(st.t === turn && st.on === turn && st.line === st.nm, 'الدور ' + k); ok(st.sc.join() === sc.join(), 'النقاط ' + st.sc + ' ≠ ' + sc); ok(st.left === len - k && st.btn === len - k && st.len === len, 'العدّاد');
      const cells = P.locator('.s2-b:not([disabled])'), pick = cells.nth((k * 7) % (len - k)), pts = +(await pick.locator('b').textContent()); await pick.click();                       // ضغطة ١
      const q = await P.evaluate(() => ({ ph: SJ2.G.S.phase, a: SJ2.G.cell().a, q: SJ2.G.cell().q, txt: document.getElementById('sj2').innerHTML, qt: document.querySelector('.s2-qt').textContent, who: document.querySelector('.s2-who').textContent })); ok(q.ph === 'q' && q.qt === q.q && q.who.includes(st.nm), 'السؤال'); if (/class="s2-ans"/.test(q.txt)) leak++;
      const near = await P.evaluate(() => document.documentElement.getAttribute('data-s2')); if (near !== 'q') ok(false, 'ما انفتح'); await P.click('.s2-cta'); if (await P.evaluate(() => SJ2.G.S.phase) === 'q') { await p.waitForTimeout(360); await P.click('.s2-cta'); } // نفس مكان الخانة بأقل من ٣٥٠ms = تنحسب ضغطة مزدوجة
      ok(await P.evaluate(() => document.querySelector('.s2-ans span').textContent === SJ2.G.cell().a && document.querySelector('.s2-qt').textContent === SJ2.G.cell().q), 'الإجابة والسؤال فوقها'); // ٢
      const win = [turn, 1 - turn, -1, turn][k % 4]; await p.waitForTimeout(w < 500 ? 360 : 20); const ms = await P.evaluate(v => { const t = performance.now(); document.querySelector('.s2-tb[data-v="' + v + '"]').click(); document.body.offsetHeight; return performance.now() - t; }, win); slow = Math.max(slow, ms); // ٣
      if (win >= 0) sc[win] += pts; turn = 1 - turn; k++;
    }
    ok(k === len, 'انلعبت ' + k + ' من ' + len); ok(!leak, 'الإجابة ما تنكتب بالصفحة قبل الكشف'); ok(slow < 100, 'الرجوع للّوحة ' + slow.toFixed(0) + 'ms');
    if (sc[0] === sc[1]) { ok(await P.evaluate(() => SJ2.G.S.phase) === 'tie', 'تعادل → فاصل'); await P.click('.s2-cta'); await p.waitForTimeout(360); await P.click('.s2-tb[data-v="0"]'); sc[0]++; }
    const e = await P.evaluate(() => ({ ph: SJ2.G.S.phase, h: document.querySelector('.s2-win h2').textContent, nm: SJ2.G.S.teams.map(t => t.name), hon: (JSON.parse(localStorage.getItem('majlis_honor') || '[]')).filter(x => x.game === 'sj').length })); ok(e.ph === 'end' && e.h.includes(e.nm[sc[0] > sc[1] ? 0 : 1]), 'الفايز ' + e.h + ' ' + sc); ok(e.hon === 1, 'انحسبت بشيخ المجلس مرة وحدة ' + e.hon);
    await p.context().close();
  }
  if (want('c')) { // 3) ضغطة مزدوجة، تراجع، تبديل، وسائل، كيبورد
    const p = await mk(1366, 768, { move: true }); await p.goto(U + '?sj=new'); await p.click('[data-a=start]'); await p.waitForTimeout(400);
    let bx = await p.locator('.s2-b.g40').first().boundingBox(); await p.mouse.dblclick(bx.x + 20, bx.y + 20); await p.waitForTimeout(300); ok(await ph(p) === 'q', 'ضغطتين على الخانة تفتح السؤال بس');
    await p.waitForTimeout(400); bx = await p.locator('.s2-cta').boundingBox(); await p.evaluate(() => { const c = document.querySelector('.s2-cta'); window.__pt = c.getBoundingClientRect(); }); await p.mouse.dblclick(bx.x + bx.width / 2, bx.y + bx.height / 2); await p.waitForTimeout(100); ok(await ph(p) === 'a', 'ضغطتين على «اكشف» تكشف بس (' + await ph(p) + ')');
    await p.waitForTimeout(400); bx = await p.locator('.s2-tb').first().boundingBox(); await p.mouse.dblclick(bx.x + 40, bx.y + 20); await p.waitForTimeout(700); let s = await S(p); ok(s.teams[0].score === 40 && s.log.length === 1, 'ضغطتين على الفريق تنحسب مرة'); ok(await p.locator('[data-sc="0"]').textContent() === '40', 'العدّاد وصل 40');
    // تراجع خلال ٥ ثواني
    ok(await p.locator('.s2-undo').count() === 1, 'زر التراجع ظاهر'); await p.click('.s2-undo'); s = await S(p); ok(s.phase === 'a' && s.teams[0].score === 0 && s.turn === 0, 'التراجع يرجّع الإجابة والدور والنقاط'); await p.waitForTimeout(400); await p.click('.s2-tb[data-v="1"]'); s = await S(p); ok(s.teams[1].score === 40 && s.turn === 1, 'التصحيح');
    await p.waitForTimeout(5300); ok(await p.locator('.s2-undo').count() === 0, 'التراجع يختفي بعد ٥ ثواني'); await p.click('[data-a=menu]'); ok(await p.locator('.s2-box [data-a=undo]').count() === 1, 'وباقي بالقائمة');
    await p.click('[data-a=adj][data-t="0"][data-v="10"]'); await p.click('[data-a=adj][data-t="0"][data-v="10"]'); ok((await S(p)).teams[0].score === 20, 'تعديل النقاط من القائمة'); await p.click('.s2-box [data-a=close]');
    // دبل + تبديل
    await p.waitForTimeout(400); await p.click('.s2-b.g60:not([disabled])'); await p.waitForTimeout(400); const q0 = await p.locator('.s2-qt').textContent(); await p.click('[data-a=swap]'); ok(await p.locator('.s2-qt').textContent() !== q0, 'بدّل السؤال'); ok(await p.locator('[data-a=closeq]').count() === 0, 'بعد التبديل ما فيه رجوع للّوحة'); await p.waitForTimeout(400); await p.click('[data-a=swap]'); await p.waitForTimeout(100); ok(await p.locator('[data-a=swap]').isDisabled(), 'مرتين باللعبة بس');
    await p.click('[data-a=help][data-v=dbl]'); ok(await p.locator('.s2-x2').count() === 1 && await p.locator('.s2-tm.on .s2-nm i.off').count() === 1, 'الدبل شغّال وبهت'); await p.keyboard.press('Space'); ok(await ph(p) === 'a', 'المسافة تكشف'); await p.keyboard.press('Space'); await p.waitForTimeout(50); ok(await ph(p) === 'a', 'مسافة ثانية ما تعطي نقاط'); await p.keyboard.press('2'); s = await S(p); ok(s.teams[1].score === 160, 'مفتاح 2 والدبل 120: ' + s.teams[1].score);
    // جاوب جوابين
    await p.waitForTimeout(400); await p.keyboard.press('Enter'); await p.waitForTimeout(400); ok(await ph(p) === 'q', 'OK يفتح الخانة اللي عليها التركيز'); await p.click('[data-a=help][data-v=two]'); await p.click('[data-a=wrong]'); ok(/المحاولة 2/.test(await p.locator('.s2-q header').textContent()), 'المحاولة الثانية');
    await p.keyboard.press('Space'); await p.keyboard.press('0'); s = await S(p); ok(s.log[s.log.length - 1].t === -1 && s.turn === 1, 'مفتاح 0 محد جاوب');
    // رجوع للّوحة بالغلط
    await p.waitForTimeout(400); await p.click('.s2-b.g20:not([disabled])'); await p.waitForTimeout(400); await p.click('[data-a=closeq]'); s = await S(p); ok(s.phase === 'board' && s.turn === 1, 'رجوع للّوحة');
    // الريموت: أسهم + OK بس لين النقاط
    await p.waitForTimeout(300); const f0 = await p.evaluate(() => document.activeElement.dataset.v); await p.keyboard.press('ArrowLeft'); ok(await p.evaluate(v => document.activeElement.matches('.s2-b') && document.activeElement.dataset.v !== v, f0), 'السهم ينقل بين الخانات'); await p.waitForTimeout(100); await p.keyboard.press('Enter'); await p.waitForTimeout(400); ok(await p.evaluate(() => document.activeElement.matches('.s2-cta')), 'التركيز على «اكشف»'); await p.keyboard.press('Enter'); await p.waitForTimeout(400); ok(await p.evaluate(() => document.activeElement.matches('.s2-tb[data-v="1"]')), 'التركيز على صاحب الدور'); await p.keyboard.press('Enter'); ok(await ph(p) === 'board', '٣ ضغطات OK');
    // الوقت: ينبّه وما يكشف
    await p.waitForTimeout(400); await p.click('.s2-b:not([disabled])'); await p.evaluate(() => { SJ2.T.left = 300; }); await p.waitForTimeout(900); ok(await ph(p) === 'q' && await p.locator('.s2-time.out').count() === 1, 'خلص الوقت: تنبيه بدون كشف');
    await p.click('.mj-back'); await p.waitForTimeout(200); ok(await ph(p) === 'home' && await p.locator('[data-a=resume]').count() === 1, '«رجوع» يحفظ'); await p.click('[data-a=resume]'); ok(await ph(p) === 'q', '«نكمل اللعبة؟» يرجع لنفس السؤال'); await p.context().close();
  }
  if (want('d')) { // 4) تحديث الصفحة بكل شاشة + القفل ينحسب مرة
    const p = await mk(1366, 768); await p.goto(U + '?sj=new'); await p.click('[data-a=start]'); const cmp = () => S(p, () => { const s = SJ2.G.S; return JSON.stringify([s.phase, s.turn, s.teams, s.cells, s.cur, s.tie, s.win, s.swaps]); });
    const re = async nm => { const a = await cmp(); await p.reload(); await p.waitForTimeout(250); if (await p.locator('[data-a=resume]').count()) { await p.click('[data-a=resume]'); } const z = await cmp(); ok(a === z, 'تحديث على ' + nm); };
    await re('اللوحة'); await p.click('.s2-b.g60'); await p.click('[data-a=help][data-v=dbl]'); await re('السؤال'); await p.click('.s2-cta'); await re('الإجابة'); await p.waitForTimeout(360); await p.click('.s2-tb'); await re('اللوحة بعد النقاط');
    await p.evaluate(() => { const G = SJ2.G; G.S.teams[0].score = 0; while (G.left()) { const i = G.S.cells.findIndex(c => !c.st); G.open(i); G.reveal(); G.award(-1); } SJ2.paint(); }); ok(await ph(p) === 'tie', 'تعادل → سؤال حسم'); await p.click('.s2-cta'); await re('سؤال الحسم'); const t1 = await S(p, () => SJ2.G.S.tie.id); await p.waitForTimeout(360); await p.click('.s2-tb.no'); ok(await S(p, () => SJ2.G.S.tie.id) !== t1 && await ph(p) === 'tie', 'محد جاوب → سؤال ثاني'); await p.click('.s2-cta'); await p.waitForTimeout(360); await p.click('.s2-tb[data-v="1"]'); ok(await ph(p) === 'end' && (await S(p)).win === 1, 'أول صح يفوز'); await re('النتيجة');
    await p.click('.s2-end [data-a=start]'); ok(await ph(p) === 'board' && (await S(p)).log.length === 0, 'جولة ثانية'); await p.context().close();
    const g = await mk(1366, 768, { raw: true }); await g.goto(U + '?sj=new'); await g.waitForTimeout(700); ok(/index\.html/.test(g.url()), 'بدون رمز الإعدادات: مقفلة مثل قبل'); await g.context().close();
  }
  if (want('e')) { // 5) المقاسات مع أطول سؤال وأطول جواب
    for (const [w, h] of [[1920, 1080], [1366, 768], [1180, 820], [820, 1180], [360, 740], [360, 640], [740, 360], [844, 390]]) for (const len of [18, 36]) {
      const p = await mk(w, h); await p.goto(U + '?sj=new'); await p.evaluate(l => { SJ2.set.len = l; SJ2.set.names = ['فريق عيال إبراهيم ١', 'فريق عيال عبدالله ٢']; SJ2.start(); }, len); await p.waitForTimeout(150);
      const look = nm => p.evaluate(([nm, port]) => { const o = []; const bd = document.getElementById('s2-board'), vis = e => e.getClientRects().length; document.querySelectorAll('#sj2 button, #sj2 .s2-qt span, #sj2 .s2-ans span, #sj2 h3 span, #sj2 .s2-from, #sj2 .s2-who').forEach(e => { if (!vis(e)) return; const r = e.getBoundingClientRect(), t = e.textContent.trim().slice(0, 14), sc = port && bd.contains(e); if (!sc && (r.bottom > innerHeight + 1 || r.top < 0)) o.push(nm + ' برا الشاشة: ' + t); if (r.right > innerWidth + 1 || r.left < -1) o.push(nm + ' عرض: ' + t); if (e.tagName !== 'BUTTON' && getComputedStyle(e).overflow !== 'visible' && e.scrollWidth > e.clientWidth + 1) o.push(nm + ' مقصوص: ' + t); const bx = e.closest('.s2-qt,.s2-ans'); if (bx) { const q = bx.getBoundingClientRect(); if (r.bottom > q.bottom + 3 || r.top < q.top - 3) o.push(nm + ' طالع من مكانه: ' + t); } }); if (!port && !bd.hidden && bd.scrollHeight > bd.clientHeight + 1) o.push(nm + ' اللوحة تحتاج نزول'); if (document.documentElement.scrollWidth > innerWidth) o.push(nm + ' تمرير عرضي'); return o; }, [nm, w < 700 && h > w]);
      const all = await look('لوحة'); await p.evaluate(() => { const L = SJ_DATA.questions, lq = L.slice().sort((a, b) => b.q.length - a.q.length)[0], la = L.slice().sort((a, b) => b.a.length - a.a.length)[0], G = SJ2.G; G.S.cells[0].q = lq.q; G.S.cells[0].a = la.a; G.open(0); SJ2.paint(); }); all.push(...await look('سؤال')); await p.click('.s2-cta'); await p.waitForTimeout(120); all.push(...await look('إجابة')); ok(!all.length, w + '×' + h + '/' + len + ' ' + all.join(' · ')); await p.context().close();
    }
  }
  ok(!errs.length, 'أخطاء كونسول: ' + errs.slice(0, 3).join(' | ')); await b.close(); console.log(f ? 'FAILS ' + f + '/' + n : 'ALL OK ' + n); process.exit(f ? 1 : 0);
})();
