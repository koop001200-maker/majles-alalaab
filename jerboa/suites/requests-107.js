// طلب نسخة 1.07: «شيخ المجلس اذا ضغطته ابي يطلع لي الشيخ وتنسيق ونافذة حلوه وشيل اي شي ثاني حطه في زر اسمه احصائيات داخل الزر صغير وتحت»
// و1.08: «خل فيها خلفية جو مجلس نجدي ارضي» — جدار طين ونقشة مثلثات وفوانيس ومساند وزولية ودلة ومبخرة، بدون ما تغطي النص أو تطوّل النافذة
// و1.09: «حط دريشتين ويظهر فيها نخيل بعيد وحط دله صدقيه وبياله شاهي بادريق فيها شاهي وبخار حراره يطلع»
// + «وشيل التصفيق بعد كل لعبه في البطوله ماله داعي ويقلل الحماس تجاه التصفيق»
// ① نتيجة كل لعبة بالبطولة: بدون تصفيق (لا صوت ولا زر) — التصفيق للتتويج بس، مرة وحدة
// ② «👑 شيخ المجلس»: الشيخ بس بنافذة ملكية، و«📊 إحصائيات» زر صغير تحت فيه الباقي
// الطريق الحقيقي: شاشة البداية ← «🏆 بطولة المجلس» ← ألعاب ← التتويج ← «تم» ← الرئيسية ← «👑 شيخ المجلس» (بدون majlis_started)
const R = process.env.JROOT || '/home/user/-.';
const W = require('../famwiz.js');
const S = process.env.S || '/tmp';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const fresh = async (w, h, o) => {
    o = o || {};
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: o.reduce ? 'reduce' : 'no-preference' });
    if (o.dark) await c.addInitScript(() => { try { localStorage.setItem('majlis_dark', '1'); } catch (e) {} });
    await c.addInitScript(() => { window.__starts = []; [window.AudioScheduledSourceNode, window.AudioBufferSourceNode].forEach(N => { if (!N || !Object.prototype.hasOwnProperty.call(N.prototype, 'start')) return; const st = N.prototype.start; N.prototype.start = function (when) { try { const bf = this.buffer; window.__starts.push({ k: this.constructor.name, ch: bf ? bf.numberOfChannels : 0, dur: bf ? bf.duration : 0, at: (when || 0) - this.context.currentTime }); } catch (e) {} return st.apply(this, arguments); }; }); });
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(700);
    return [c, p];
  };
  const playBack = async p => { await p.click('[data-f=play]'); await p.waitForTimeout(800); await p.goBack(); await p.waitForTimeout(700); };
  const rank = async (p, order) => { for (const i of order) { await p.click('[data-fw="' + i + '"]'); await p.waitForTimeout(50); } };
  const nx = async p => { for (let i = 0; i < 3; i++) { const n = p.locator('#fambox [data-f=next]'); if (!(await n.count())) break; await n.click(); await p.waitForTimeout(120); } };
  const applause = p => p.evaluate(() => window.__starts.filter(s => s.ch === 2 && s.dur > 1).length);
  const tourney = async (p, names, ords, watch) => {
    await p.keyboard.press('Enter'); await p.waitForTimeout(500); // شاشة البداية: «🏆 بطولة المجلس» عليه التركيز
    await p.click('[data-f-kind=players]');
    for (let i = 0; i < names.length; i++) { if (i >= 2) await p.click('[data-f=addteam]'); await p.fill('[data-ft="' + i + '"]', names[i]); }
    await W.step(p, 3); await p.uncheck('[data-f-ev]'); await W.games(p, 2); await p.waitForTimeout(80);
    await W.begin(p); await p.waitForTimeout(300);
    for (let k = 0; k < ords.length; k++) {
      await playBack(p); await rank(p, ords[k]);
      await p.evaluate(() => { window.__starts = []; });
      await p.click('[data-f=famok]');
      if (watch && k === 0) await watch(p);
      await p.waitForTimeout(150); await nx(p);
    }
  };
  // نافذة الشيخ: داخل الشاشة، بدون تمرير، والزر الصغير آخر شي وتحت «تم»
  const win = p => p.evaluate(() => {
    const bx = document.getElementById('honorbox'), r = bx.getBoundingClientRect(), st = bx.querySelector('[data-h=stats]'), go = bx.querySelector('[data-h=close]');
    const s = st && st.getBoundingClientRect(), g = go.getBoundingClientRect(), last = [...bx.querySelectorAll('button')].pop();
    return { main: bx.classList.contains('h-main'), inView: r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1, noScroll: bx.scrollHeight <= bx.clientHeight + 1, narrow: r.width < innerWidth - 20 || innerWidth < 500,
      small: !!s && s.height < g.height && s.width < g.width, under: !!s && s.top >= g.bottom, last: last === st, bg: getComputedStyle(bx).backgroundImage.includes('radial-gradient'), crown: !!bx.querySelector('.h-crown'), name: (bx.querySelector('.f-big') || {}).textContent || '', h2: bx.querySelectorAll('.f-board, [data-hk], [data-h=new]').length,
      // 1.08 جو المجلس النجدي: نقشة المثلثات + فانوسين + مساند ومطارح + زولية + دلة ومبخرة، وما تغطي أي نص أو زر
      najdi: ['.h-frieze', '.h-lamp', '.h-lamp.h-l2', '.h-win', '.h-win.h-w2', '.h-floor', '.h-dallah', '.h-tea'].every(q => { const e = bx.querySelector(q); return e && getComputedStyle(e).backgroundImage.includes('svg') && e.getBoundingClientRect().width > 8; }) && /svg/.test(getComputedStyle(bx.querySelector('.h-ground'), '::before').backgroundImage),
      hit: (() => { const R = e => e.getBoundingClientRect(), out = []; const txt = [...bx.querySelectorAll('.h-kick, .h-crown, .h-name, .h-sub, .h-also, button')]; [...bx.querySelectorAll('.h-lamp, .h-win, .h-dallah, .h-tea, .h-bakh')].filter(d => getComputedStyle(d).display !== 'none').forEach(d => { const a = R(d); if (a.left < r.left - 1 || a.right > r.right + 1 || a.bottom > r.bottom + 1) out.push(d.className + ' outside'); txt.forEach(t => { const c = R(t); if (a.left < c.right && a.right > c.left && a.top < c.bottom && a.bottom > c.top) out.push(d.className + ' ~ ' + t.className); }); }); return out; })() };
  });

  // ===== 1) التلفزيون: بدون تصفيق بعد كل لعبة، وتصفيق واحد بالتتويج، ثم نافذة الشيخ =====
  {
    const [c, p] = await fresh(1920, 1080);
    await tourney(p, ['سعود', 'فهد', 'نورة'], [[2, 0, 1], [0, 1, 2]], async p => {
      await p.waitForTimeout(4500); // منصة نتيجة اللعبة كاملة (الأول ينكشف ~2.7 ث)
      ok(await p.locator('#fambox .f-main .f-podium').count() === 1 && (await p.textContent('#fambox')).includes('نورة فاز'), 'game 1 result: podium revealed (نورة فاز)');
      ok(await applause(p) === 0, 'game result: NO applause (no recording, no synthesized claps)');
      ok(await p.evaluate(() => window.__starts.some(s => s.k === 'OscillatorNode')), '…the drum/dings/fanfare still play');
      ok(await p.locator('#fambox [data-f=clap]').count() === 0, '…and no «👏 صفّقوا» button on the game result');
      await p.click('#fambox [data-f=next]'); await p.waitForTimeout(1800);
      ok(await applause(p) === 0, 'tournament standings: no applause either');
    });
    await p.waitForTimeout(8500); // المسرح: البطل عند 7.2 ث
    const st = await p.evaluate(() => window.__starts.filter(s => s.ch === 2 && s.dur > 1).map(s => +s.dur.toFixed(1)));
    ok(st.length === 2 && st.every(d => d > 18), 'crowning: the real applause plays once (its start + natural ending) ' + JSON.stringify(st));
    ok((await p.textContent('#fambox .f-st-champ')).includes('سعود'), 'champion سعود');
    await p.click('#fambox [data-f=done]'); await p.waitForTimeout(400);
    ok(await p.locator('#famdlg').isHidden(), '«تم» closes the tournament');
    // الرئيسية ← «👑 شيخ المجلس» بالريموت
    await p.focus('#honorbtn'); await p.keyboard.press('Enter'); await p.waitForTimeout(1300);
    let w = await win(p);
    ok(w.main && w.crown && w.bg && w.name === 'سعود', 'opens on the sheikh only: crown + سعود in a royal window ' + JSON.stringify({ name: w.name, bg: w.bg }));
    ok(/🏆 بطل بطولة المجلس/.test(await p.textContent('#honorbox')), 'one line under the name: «🏆 بطل بطولة المجلس»');
    ok(w.h2 === 0 && !/الترتيب|آخر الفايزين|هذي الجلسة|بطولات المجلس بهالجلسة/.test(await p.textContent('#honorbox')), 'nothing else on the front (no tabs, rankings, lists, session info)');
    ok(w.small && w.under && w.last, '«📊 إحصائيات» is small, under «تم», the last thing in the window');
    ok(w.inView && w.noScroll && w.narrow, 'a centred window that fits the TV without scrolling ' + JSON.stringify(w));
    ok(w.najdi && !w.hit.length, 'a Najdi floor-majlis scene (triangle frieze, lanterns, cushions, carpet, dallah, incense) that covers no text or button ' + JSON.stringify(w.hit));
    ok(await p.evaluate(() => { const c = document.querySelector('#honorbox .h-crown').getBoundingClientRect(), w = [...document.querySelectorAll('#honorbox .h-win')].map(e => e.getBoundingClientRect()); return w.length === 2 && w.every(r => Math.abs((r.top + r.bottom) / 2 - (c.top + c.bottom) / 2) < c.height / 2) && w[0].left > c.right - 1 !== w[1].left > c.right - 1 && document.querySelectorAll('#honorbox .h-tea .h-st').length === 3 && !!document.querySelector('#honorbox .h-dallah .h-st'); }), 'two windows flank the crown; steam rises from the tea glass, teapot and dallah');
    ok(await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-h') === 'close'), 'remote: focus on «تم»');
    await p.screenshot({ path: S + '/r107_sheikh_1920.png' });
    await p.keyboard.press('Tab'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !document.getElementById('honorbox').classList.contains('h-main') && document.activeElement.getAttribute('data-h') === 'main'), 'remote: next → OK on «📊 إحصائيات» opens the stats');
    const t = await p.textContent('#honorbox');
    ok(/📊 إحصائيات الجلسة/.test(t) && /بطولات المجلس بهالجلسة/.test(t) && /سعود/.test(t) && await p.locator('#honorbox [data-hk]').count() === 2 && await p.locator('#honorbox [data-h=new]').count() === 1, 'stats hold the rest: session, teams/players, tournaments, «🆕 جلسة جديدة»');
    await p.screenshot({ path: S + '/r107_stats_1920.png' });
    await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => document.getElementById('honorbox').classList.contains('h-main') && document.activeElement.getAttribute('data-h') === 'stats'), '«👑 رجوع للشيخ» → back to the sheikh, focus on «📊 إحصائيات»');
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    ok(await p.locator('#honordlg').isHidden(), 'Esc closes it');
    await p.click('#honorbtn'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => document.getElementById('honorbox').classList.contains('h-main')), 'opening again always starts on the sheikh');
    await c.close();
  }

  // ===== 2) الجوال (ليلي) + بالعرض + حركة أقل: النافذة حلوة وما تحتاج تمرير =====
  for (const [w0, h0, o] of [[390, 844, { dark: true }], [844, 390, {}], [667, 375, {}], [1366, 768, { reduce: true }]]) {
    const [c, p] = await fresh(w0, h0, o);
    const tag = w0 + 'x' + h0 + (o.dark ? ' dark' : '') + (o.reduce ? ' reduce' : '');
    await tourney(p, ['سعود', 'عبدالرحمن'], [[0, 1], [0, 1]]);
    await p.waitForTimeout(o.reduce ? 300 : 7000);
    await p.click('#fambox [data-f=done]'); await p.waitForTimeout(400);
    await p.click('#honorbtn'); await p.waitForTimeout(1300);
    const w = await win(p);
    ok(w.main && w.name === 'سعود' && w.inView && w.noScroll && w.small && w.under && w.last, tag + ': sheikh window fits, «📊 إحصائيات» small at the bottom ' + JSON.stringify(w));
    const dk = await p.evaluate(() => [...document.querySelectorAll('#honorbox.h-main div')].map(d => getComputedStyle(d).backgroundColor).filter(x => x !== 'rgba(0, 0, 0, 0)').length);
    ok(dk === 0, tag + ': no stray boxes behind the crown/name/buttons (' + dk + ')');
    ok(w.najdi && !w.hit.length, tag + ': Najdi majlis scene in place, covering no text or button ' + JSON.stringify(w.hit));
    if (o.reduce) ok(await p.evaluate(() => ['.h-crown', '.h-lamp'].every(q => getComputedStyle(document.querySelector('#honorbox ' + q)).animationName === 'none') && [...document.querySelectorAll('#honorbox .h-bakh b, #honorbox .h-st')].every(e => getComputedStyle(e).display === 'none')), tag + ': crown and lanterns still, no smoke or steam (reduced motion)');
    await p.screenshot({ path: S + '/r107_sheikh_' + w0 + '.png' });
    await p.click('#honorbox [data-h=stats]'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => { const r = document.getElementById('honorbox').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1; }), tag + ': stats view inside the screen');
    await c.close();
  }

  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await b.close();
  console.log(f ? 'FAILS ' + f : 'all passed'); process.exit(f ? 1 : 0);
})();
