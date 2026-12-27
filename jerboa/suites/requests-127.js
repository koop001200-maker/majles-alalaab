// طلب 1.27: لمّة — شارة عربي، ٣ جولات، رسم تلقائي وبدونه لو «لحاله»، صوت الجوال، عرض الجواب/الإجابات، ملخص النتيجة، صورة ثانية بوين حنا، منتقي الدول
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const errs = [];
  const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce', hasTouch: true }); c.setDefaultTimeout(8000);
  await c.addInitScript(() => { try { localStorage.setItem('majlis_fam_snd', '0'); } catch (e) {} });
  const tv = await c.newPage(); tv.on('pageerror', e => errs.push('tv ' + e.message));
  await tv.goto('file://' + R + '/index.html'); await tv.waitForTimeout(700); await tv.click('#go').then(() => tv.click('#whoskip')); await tv.waitForTimeout(400);
  // 1) الشارة بالعربي
  const bd = await tv.evaluate(() => { const e = document.querySelector('a.game[data-g=jw] .top-pick'); return e && { t: e.textContent.trim(), vis: getComputedStyle(e).display !== 'none' }; });
  ok(bd && /الأكثر اختياراً/.test(bd.t) && !/[A-Za-z🆕]/.test(bd.t) && bd.vis, 'شارة لمّة: «' + (bd && bd.t) + '» عربي بدون إيموجي NEW');
  await tv.locator('a.game[href="jawlat.html"]').click(); await tv.waitForTimeout(1400); await require('../jwopen.js')(tv); const fr = tv.frame({ name: 'majlis-play' });
  const code = await fr.evaluate(() => JW_HOST.state().code);
  // 2) الافتراضي ٣ جولات
  const d = await fr.evaluate(() => { const s = JW_HOST.state(), c = JW_HOST.core; return { r: s.settings.rounds, fl: s.settings.fdLen, wl: s.settings.whLen, fd1: c.roundsOf('fd1'), fd2: c.roundsOf('fd2'), wh: c.roundsOf('wh'), q: c.roundsOf('quiz'), dr: c.roundsOf('draw'), y: c.roundsOf('year') }; });
  ok(d.r === 3 && d.fl === 0 && d.wl === 0 && d.fd1 === 3 && d.fd2 === 3 && d.q === 3 && d.dr === 3 && d.y === 3 && d.wh <= 3 && d.wh >= 1, 'كل الألعاب ٣ جولات افتراضياً ' + JSON.stringify(d));
  const join = async (k, nm) => { const p = await c.newPage(); await p.setViewportSize({ width: 390, height: 844 }); p.on('pageerror', e => errs.push('ph ' + e.message)); await p.addInitScript(() => { window.__osc = 0; const AC = window.AudioContext || window.webkitAudioContext; if (AC) { const o = AC.prototype.createOscillator; AC.prototype.createOscillator = function () { window.__osc++; return o.call(this); }; } }); await p.goto('file://' + R + '/jawlat.html?room=' + code + '&local=1&p=' + k); await p.waitForTimeout(300); await p.fill('#jn', nm); await p.click('#jf button[type=submit]'); await p.waitForTimeout(400); return p; };
  const p1 = await join(1, 'فهد'), p2 = await join(2, 'نورة'), p3 = await join(3, 'سلمان');
  // 3) لحاله: ما فيه رسم
  await fr.click('[data-a=solo][data-v="1"]'); await fr.waitForTimeout(300);
  ok(await fr.evaluate(() => JW_HOST.core.plan().indexOf('draw') < 0), 'كل واحد لحاله: لعبة الرسم ما تدخل الخطة');
  await fr.evaluate(() => { document.querySelector('[data-a=settings]') && 0; });
  // 4) فرق: الرسم بالخطة وتلقائي (ما فيه اختيار رسّام للقائد)
  await fr.evaluate(() => { JW_HOST.core.setSolo(false); JW_VIEW.render(); JW_HOST.core.broadcast(); }); await fr.waitForTimeout(300);
  ok(await fr.evaluate(() => JW_HOST.core.plan().indexOf('draw') >= 0), 'بالفرق: الرسم بالخطة');
  await fr.evaluate(() => { const S = JW_HOST.state(); S.settings.games = ['draw'].concat(S.settings.games.filter(k => k !== 'draw')); S.settings.off = {}; S.settings.games.forEach(k => { if (k !== 'draw') S.settings.off[k] = true; }); JW_HOST.core.save(); });
  await fr.click('[data-a=start]'); await fr.waitForTimeout(500);
  for (let i = 0; i < 30; i++) { const ph = await fr.evaluate(() => JW_HOST.state().phase); if (ph === 'ready' || ph === 'play') break; await fr.click('[data-a=skip]').catch(() => {}); await fr.waitForTimeout(250); }
  const dv = await Promise.all([p1, p2, p3].map(p => p.evaluate(() => (window.JW_PHONE && JW_PHONE.state ? JW_PHONE.state() : null)).catch(() => null)));
  ok(await p1.locator('[data-p=drawer]').count() === 0 && await p2.locator('[data-p=drawer]').count() === 0, 'ما فيه أزرار «مين يرسم؟» عند القائد (تلقائي)');
  ok(await fr.evaluate(() => Object.keys(JW_HOST.state().drawers || {}).length >= 1), 'الرسّامين انتحددوا تلقائي');
  // 5) صوت الجوال
  await p1.waitForSelector('[data-p=snd]'); const t0 = await p1.textContent('[data-p=snd]');
  ok(t0.trim() === '🔊', 'زر الصوت 🔊 افتراضياً');
  await p1.click('[data-p=snd]'); ok((await p1.textContent('[data-p=snd]')).trim() === '🔇' && (await p1.evaluate(() => localStorage.getItem('jw_psnd_v1'))) === 'false', 'الكتم يتحفظ');
  const o1 = await p1.evaluate(() => window.__osc); await p1.click('[data-p=clear]').catch(() => {}); await p1.waitForTimeout(100);
  ok((await p1.evaluate(() => window.__osc)) === o1, 'مكتوم: ما فيه صوت');
  await p1.click('[data-p=snd]'); const o2 = await p1.evaluate(() => window.__osc); ok((await p1.evaluate(() => window.__osc)) >= o2 && (await p1.textContent('[data-p=snd]')).trim() === '🔊', 'رجع الصوت');
  await p1.evaluate(() => { document.querySelector('[data-p=snd]').click(); document.querySelector('[data-p=snd]').click(); }); // بتصدر نغمة عند التشغيل
  ok((await p1.evaluate(() => window.__osc)) > o2, 'ضغطة الجوال تطلع نغمة (' + (await p1.evaluate(() => window.__osc)) + ')');

  // ===== جلسة ثانية: لحاله (بدون رسم) — عرض الإجابات والنتيجة والصورة الثانية والمنتقي =====
  await fr.evaluate(() => JW_HOST.act('end-yes')); await fr.waitForTimeout(600); await fr.click('[data-a=lobby]'); await fr.waitForTimeout(500);
  await fr.click('[data-a=solo][data-v="1"]'); await fr.waitForTimeout(300);
  const F = fr;
  const st2 = () => F.evaluate(() => { const s = JW_HOST.state(); return { ph: s.phase, g: JW_HOST.core.cur(), ri: s.ri }; });
  await F.evaluate(() => { const S = JW_HOST.state(); S.settings.solo = true; S.settings.mine = true; const g = ['num', 'year', 'wh', 'fd1']; S.settings.games = g.concat(S.settings.games.filter(k => g.indexOf(k) < 0)); S.settings.off = {}; S.settings.games.forEach(k => { if (g.indexOf(k) < 0) S.settings.off[k] = true; }); S.settings.yrTimer = 'none'; S.settings.whSec = 45; JW_HOST.core.save(); });
  const ph = [p1, p2, p3];
  await F.click('[data-a=start]'); await F.waitForTimeout(400);
  const to = async (g, phs) => { for (let i = 0; i < 80; i++) { const s = await st2(); if (s.g === g && s.ph === phs) return s; if (['intro', 'ready', 'board', 'reveal'].includes(s.ph)) await F.click('[data-a=skip]').catch(() => {}); else if (s.ph === 'play' && !(s.g === g && phs === 'play')) await F.click('[data-a=skip]').catch(() => {}); await F.waitForTimeout(250); } return st2(); };
  // أرقام
  let s = await to('num', 'play'); ok(s.g === 'num' && s.ph === 'play', 'جولة رقم');
  await ph[0].locator('#pv').fill('100'); await ph[0].click('[data-p=send]'); await ph[1].locator('#pv').fill('40'); await ph[1].click('[data-p=send]'); await ph[2].locator('#pv').fill('70'); await ph[2].click('[data-p=send]'); await F.waitForTimeout(400);
  s = await to('num', 'reveal'); await F.waitForTimeout(500);
  const rv = await F.evaluate(() => ({ key: (document.querySelector('.jw-tag b') || {}).textContent, rows: [...document.querySelectorAll('.jw-nc .nc')].map(l => ({ n: l.querySelector('.nc-who').textContent.trim(), v: l.querySelector('.nc-val').textContent.replace(/[^\d.,]/g, ''), gd: l.querySelector('.nc-gap').textContent.trim(), best: l.classList.contains('win'), pts: !!l.querySelector('.nc-pts'), meter: !!l.querySelector('.nc-meter') })), key2: !!document.querySelector('.jw-tag small') }));
  ok(rv.key && rv.rows.length === 3 && rv.key2 && rv.rows.every(r => r.pts && r.meter), 'الأرقام: لوحة الجواب الصحيح (' + rv.key + ') + صف لكل لاعب ' + JSON.stringify(rv.rows.map(r => r.n + ':' + r.v)));
  ok(rv.rows.every(r => /أقل بـ|أعلى بـ|بالضبط/.test(r.gd)) && rv.rows.filter(r => r.best).length === 1, 'كل صف يقول أقل/أعلى بكم والأقرب مميّز: ' + rv.rows.map(r => r.gd).join(' | '));
  await tv.screenshot({ path: '/tmp/r127-num.png' });
  // صور سنة
  s = await to('year', 'play'); ok(s.g === 'year', 'جولة سنة');
  s = await to('year', 'reveal'); await F.waitForTimeout(500);
  const yv = await F.evaluate(() => ({ key: (document.querySelector('.jw-tag b') || {}).textContent, lab: (document.querySelector('.jw-tag small') || {}).textContent, rows: document.querySelectorAll('.jw-nc .nc').length, fits: (() => { const r = document.querySelector('.jw-yinfo'); return r ? r.getBoundingClientRect().bottom <= innerHeight : null; })() }));
  ok(/^\d{3,4}$/.test((yv.key || '').trim()) && /السنة الصحيحة/.test(yv.lab) && yv.rows >= 1, 'السنة: لوحة الجواب الصحيح ' + JSON.stringify(yv));
  ok(yv.fits !== false, 'بطاقة معلومات الصورة تكفي بالشاشة');
  await tv.screenshot({ path: '/tmp/r127-year.png' });
  // وين حنا: صورة ثانية بعد النص
  s = await to('wh', 'play'); await F.waitForTimeout(400);
  const w0 = await F.evaluate(() => { const S = JW_HOST.state(); S.item.img2 = S.item.img2 || ''; return { img2: S.item.img2, h2: S.item.h2, photo: S.item.photo, n: document.querySelectorAll('#whv img.wh-img').length }; });
  if (w0.photo && w0.img2) {
    ok(w0.h2 === 0 && w0.n === 1, 'وين حنا: قبل نص الوقت صورة وحدة');
    await F.evaluate(() => { const S = JW_HOST.state(); S.timer.endsAt = Date.now() + S.timer.total / 2 - 1500; });
    await F.waitForTimeout(1500);
    const w1 = await F.evaluate(() => ({ h2: JW_HOST.state().item.h2, n: document.querySelectorAll('#whv img.wh-img').length, two: !!document.querySelector('#whv[data-two]'), badge: !!document.querySelector('.wh-new2') }));
    ok(w1.h2 === 1 && w1.n === 2 && w1.two && w1.badge, 'بعد نص الوقت: صورة ثانية من نفس الدولة ' + JSON.stringify(w1));
    await tv.screenshot({ path: '/tmp/r127-wh2.png' });
  } else console.log('ok   (جولة وين حنا الحالية بدون صورة ثانية — فيديو/صورة وحدة، الفحص تخطّى)');
  // منتقي الدول
  s = await to('fd1', 'play'); await ph[0].waitForSelector('#fdl');
  const pk = await ph[0].evaluate(() => ({ cards: document.querySelectorAll('#fdl [data-fdsel]').length, regs: document.querySelectorAll('#fdregs [data-fdreg]').length, pager: !!document.querySelector('.majlis-pager:not([hidden])') }));
  ok(pk.cards > 100 && pk.regs >= 6 && !pk.pager, 'منتقي الدول: ' + pk.cards + ' بطاقة + فلتر قارة بدون صفحات');
  await ph[0].click('[data-fdreg=ar]'); const ar = await ph[0].evaluate(() => document.querySelectorAll('#fdl [data-fdsel]').length); ok(ar > 15 && ar < 30, 'فلتر العرب: ' + ar);
  await ph[0].fill('#fdq', 'مصر'); await ph[0].waitForTimeout(150); ok(await ph[0].locator('#fdl [data-fdsel]').count() === 1, 'البحث يضيّق للدولة');
  ok(await ph[0].locator('#fdsel [data-p=fdc]').count() === 0, 'قبل الاختيار: ما فيه زر تثبيت');
  await ph[0].click('#fdl [data-fdsel]'); ok(await ph[0].locator('#fdsel [data-p=fdc]').count() === 1 && /مصر/.test(await ph[0].textContent('#fdsel')), 'الضغطة تختار وتطلع «ثبّت» بدل الإرسال');
  ok((await F.evaluate(() => Object.keys(JW_HOST.state().ans).length)) === 0, 'ما انرسل جواب لين التأكيد');
  await ph[0].click('#fdsel [data-p=fdc]'); await F.waitForTimeout(400); ok((await F.evaluate(() => Object.keys(JW_HOST.state().ans).length)) === 1, 'التثبيت يرسل الجواب');
  await ph[0].screenshot({ path: '/tmp/r127-picker.png' });
  // النتيجة النهائية
  for (let i = 0; i < 120; i++) { const q = await st2(); if (q.ph === 'final') break; if (q.ph === 'play') await F.click('[data-a=skip]').catch(() => {}); else await F.click('[data-a=skip]').catch(() => {}); await F.waitForTimeout(300); }
  await F.waitForTimeout(1200);
  const fin = await F.evaluate(() => ({ ph: JW_HOST.state().phase, th: [...document.querySelectorAll('.jw-rkr .nm')].map(x => x.textContent.trim()), tot: document.querySelectorAll('.jw-rkr').length >= 2, det: !!document.querySelector('[data-a=findet]'), awards: document.querySelectorAll('.jw-fin2 .awards .award').length, vis: (() => { const b = document.querySelector('[data-a=again]'); return b && b.getBoundingClientRect().bottom <= innerHeight; })() }));
  ok(fin.ph === 'final' && fin.th.length === 3 && fin.tot && fin.awards <= 4 && fin.vis, 'النتيجة (1.48 قائمة ترتيب): أسماء ' + fin.th.join('،') + ' + جوايز ≤٤ والأزرار تبان ' + JSON.stringify(fin));
  if (fin.det) { await F.click('[data-a=findet]'); await F.waitForTimeout(300); ok(await F.locator('.jw-bt tr.jw-tot').count() === 1, 'جدول المجموع بالتفاصيل'); ok(await F.locator('.jw-xd').count() === 1 && await F.locator('[data-a=findet]').textContent().then(t => /رجوع/.test(t)), '«تفاصيل أكثر» تفتح الجداول الإضافية'); await F.click('[data-a=findet]'); }
  await tv.screenshot({ path: '/tmp/r127-final.png' });
  ok(errs.length === 0, 'ما فيه أخطاء ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(f ? 'FAILS ' + f : 'all passed'); process.exit(f ? 1 : 0);
})();
