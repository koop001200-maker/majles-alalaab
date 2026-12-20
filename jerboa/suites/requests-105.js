// طلب نسخة 1.05: «صوت التصفيق اسمعه تراه غلط + شيل النقاط الي زادت او نقصت خلال الجولة لانه تضيع الا اذا عندك فكره احسن + المسرح يبيله تحسين
// بحيث الاضاءه تمشي بشكل سينمائي للثالث بعد الثاني بعده يطفى النورين حقت الثالث والثاني ويطلع 3 انوار من فوق وسط ويمين ويسار وتمشي للمركز الاول
// قبل الاضاءه الاسماء موجودة بس ماتبان وخل الاضاءه برونزي فضي و ذهبي + اضف زر في نهاية الالعاب للرجوع الى البطولة»
// ① المسرح: نوقف كل الحركات ونقدّمها لأوقات محددة (currentTime) فنتأكد من كل لحظة بدون ما نعتمد على سرعة الجهاز
// ② الترتيب: بدون +٣ و(−٢) و▲١ جنب الأسماء، ونقاط اللعبة باقية على منصة نتيجتها
// ③ التصفيق: نرندر صوت زر «👏 صفّقوا للبطل» الحقيقي (OfflineAudioContext) ونحلله: ستيريو، طيف كف، إيقاع، بدون تشويش
// ④ نهاية كل لعبة: «الكلمات المشفّرة» و«صور وألغاز» صار يطلع لهم شريط الرجوع، و«خلّونا هنا» يخلّي زر «🏆 رجوع للبطولة»
// 1.06: «ابي صوت تصفيق صدقي ما ابيك تكرر التصفيق… ابيه مريح + ابي اتحكم بالاضاءه في المسرح للمركز الثلاثه اطفيها واشغلها»
// ⑤ التصفيق صار تسجيل حقيقي (CC0) مرة وحدة للبطل بس، دافي؛ ⑥ أزرار 💡 لكل مركز تطفي وتشغّل ضوءه
// الطريق الحقيقي: الرئيسية ← شاشة البداية ← «🏆 بطولة المجلس» (بدون majlis_started)
const R = process.env.JROOT || '/home/user/-.';
const S = process.env.S || '/tmp';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const fresh = async (w, h, o) => {
    o = o || {};
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: o.reduce ? 'reduce' : 'no-preference' });
    if (o.dark) await c.addInitScript(() => { try { localStorage.setItem('majlis_dark', '1'); } catch (e) {} });
    if (o.sub) await c.addInitScript(() => { try { localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1', JSON.stringify({ plan: 'month', at: Date.now(), until: Date.now() + 9e11, name: '' })); } catch (e) {} }); // مشترك: «صور وألغاز» للمشتركين
    if (o.mute) await c.addInitScript(() => { try { if (!sessionStorage.getItem('__m')) { sessionStorage.setItem('__m', '1'); localStorage.setItem('majlis_fam_snd', '0'); } } catch (e) {} });
    if (o.offline) await c.addInitScript(() => { const O = window.OfflineAudioContext; window.AudioContext = function () { const x = new O(2, 44100 * 12, 44100); x.resume = () => Promise.resolve(); window.__oac = x; return x; }; });
    // نسجّل كل صوت ينجدول: نوعه، قنواته، طوله، وبعد كم ثانية يشتغل
    await c.addInitScript(() => { window.__starts = []; [window.AudioScheduledSourceNode, window.AudioBufferSourceNode].forEach(N => { if (!N || !Object.prototype.hasOwnProperty.call(N.prototype, 'start')) return; const st = N.prototype.start; N.prototype.start = function (when) { try { const bf = this.buffer; window.__starts.push({ k: this.constructor.name, ch: bf ? bf.numberOfChannels : 0, dur: bf ? bf.duration : 0, at: (when || 0) - this.context.currentTime }); } catch (e) {} return st.apply(this, arguments); }; }); });
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(700);
    return [c, p];
  };
  const T = p => p.textContent('#fambox');
  const playBack = async p => { await p.click('[data-f=play]'); await p.waitForTimeout(800); await p.goBack(); await p.waitForTimeout(700); };
  const rank = async (p, order) => { for (const i of order) { await p.click('[data-fw="' + i + '"]'); await p.waitForTimeout(50); } };
  const nx = async p => { for (let i = 0; i < 3; i++) { const n = p.locator('#fambox [data-f=next]'); if (!(await n.count())) break; await n.click(); await p.waitForTimeout(120); } };
  const setup = async (p, names) => {
    await p.keyboard.press('Enter'); await p.waitForTimeout(500);
    await p.click('[data-f-kind=players]');
    for (let i = 0; i < names.length; i++) { if (i >= 2) await p.click('[data-f=addteam]'); await p.fill('[data-ft="' + i + '"]', names[i]); }
    await p.uncheck('[data-f-ev]'); await p.click('#fambox [data-fn="2"]'); await p.waitForTimeout(80);
  };
  const layout = p => p.evaluate(() => {
    const W = innerWidth, H = innerHeight;
    const clip = el => { let r = el.getBoundingClientRect(), o = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
      for (let a = el.parentElement; a; a = a.parentElement) { const cs = getComputedStyle(a); if (cs.overflowY !== 'visible' || cs.overflowX !== 'visible') { const q = a.getBoundingClientRect(); o = { left: Math.max(o.left, q.left), top: Math.max(o.top, q.top), right: Math.min(o.right, q.right), bottom: Math.min(o.bottom, q.bottom) }; } }
      return o; };
    const vis = el => { const r = clip(el); return r.right - r.left > 0 && r.bottom - r.top > 0; };
    const els = [...document.querySelectorAll('#fambox button')].filter(vis), clash = [];
    for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
      const a = clip(els[i]), c = clip(els[j]);
      if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > 3 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 3) clash.push((els[i].textContent || '').trim().slice(0, 14) + ' × ' + (els[j].textContent || '').trim().slice(0, 14));
    }
    const foot = [...document.querySelectorAll('#fambox .f-foot button')].filter(vis).map(el => el.getBoundingClientRect());
    return { hscroll: document.documentElement.scrollWidth > W + 1 || document.getElementById('fambox').scrollWidth > W + 1, clash, footIn: foot.length > 0 && foot.every(r => r.top >= 0 && r.bottom <= H + 1 && r.left >= -1 && r.right <= W + 1) };
  });
  const checkLayout = async (p, tag) => { const L = await layout(p); ok(!L.hscroll && !L.clash.length && L.footIn, tag + ' layout ok ' + JSON.stringify(L)); };
  // لقطة من المسرح عند الوقت t (ملي ثانية من بداية التتويج): كل الحركات توقف وتتقدّم لـt
  const snap = (p, t) => p.evaluate(t => {
    document.getAnimations().forEach(a => { try { a.pause(); a.currentTime = t; } catch (e) {} });
    const q = s => document.querySelector('#fambox ' + s), o = e => e ? Math.round(+getComputedStyle(e).opacity * 100) / 100 : -1, cp = e => e ? getComputedStyle(e, '::before').clipPath : '';
    const col = n => q('.f-podium > div.p' + n), g = [...document.querySelectorAll('#fambox .f-ray.f-g')];
    return { dk: [1, 2, 3].map(n => o(col(n).querySelector('u.f-dk'))), r3: o(q('.f-ray.f-bz')), r2: o(q('.f-ray.f-sv')), g: g.map(o), c3: cp(q('.f-ray.f-bz')), c2: cp(q('.f-ray.f-sv')), cg: g.map(cp), champ: o(q('.f-st-champ')), crown: o(q('.f-crown')) };
  }, t);
  const landed = s => /64% 100%, 36% 100%\)$/.test(s);
  const resume = p => p.evaluate(() => document.getAnimations().forEach(a => { try { if (a.effect.getComputedTiming().endTime === Infinity) a.play(); else a.finish(); } catch (e) {} })); // play() على حركة خلصت يعيدها من أولها

  // ===== 1) التلفزيون: الترتيب بدون +/−، ثم المسرح لحظة بلحظة، وأصواته =====
  {
    const [c, p] = await fresh(1920, 1080);
    await setup(p, ['سعود', 'فهد', 'نورة']);
    await p.click('[data-f=start]'); await p.waitForTimeout(300);
    await playBack(p); await rank(p, [2, 0, 1]); await p.click('[data-f=famok]'); await p.waitForTimeout(200);
    const lab = await p.$$eval('#fambox .f-podium b', l => l.map(x => x.textContent));
    ok(lab.some(x => x.includes('+3')), 'game result podium still shows the points of this game ' + JSON.stringify(lab));
    await p.click('#fambox [data-f=next]'); await p.waitForTimeout(1800); // ترتيب البطولة (بعد ما تخلص حركة الصفوف)
    const rows = await p.$$eval('#fambox .f-main .f-board > div', l => l.map(x => x.textContent.replace(/\s+/g, ' ').trim()));
    ok(rows.length === 3 && rows.every(r => !/[+−▲▼(]/.test(r)), 'standings: just medal + name + total, no +/−/▲▼ ' + JSON.stringify(rows));
    ok(/^🥇 نورة ?3$/.test(rows[0]) && /^🥈 سعود ?1$/.test(rows[1]) && /^🥉 فهد ?0$/.test(rows[2]), 'totals are right ' + JSON.stringify(rows));
    ok(await p.locator('#fambox .f-up, #fambox .f-down').count() === 0, 'no rank arrows anywhere on the board');
    await p.click('#fambox [data-f=next]'); await p.waitForTimeout(300); // اللعبة الثانية: الترتيب على الجنب كذلك
    const side = await p.$$eval('#fambox .f-side .f-board > div', l => l.map(x => x.textContent.replace(/\s+/g, ' ').trim()));
    ok(side.length === 3 && side.every(r => !/[+−▲▼(]/.test(r)), 'next game screen: side standings clean too ' + JSON.stringify(side));
    await playBack(p); await rank(p, [0, 1]);
    await p.click('[data-f=famok]'); await p.waitForTimeout(150);
    await p.evaluate(() => { window.__starts = []; }); // أصوات منصة نتيجة اللعبة تنقطع لما ننتقل — نسجّل من التتويج بس
    await nx(p); // نتيجة آخر لعبة ← التتويج
    await p.waitForTimeout(120);
    ok(await p.locator('#fambox .f-theater.f-live').count() === 1, 'the ceremony plays live');
    const sty = await p.$eval('#fambox .f-theater', e => e.getAttribute('style'));
    ok(/--t1:7200ms/.test(sty) && /--off:5500ms/.test(sty) && /--back:9000ms/.test(sty), 'timeline: 3rd 2.7s → 2nd 4.4s → lights off 5.5s → champion 7.2s → soft light 9s (' + sty + ')');
    ok(await p.locator('#fambox .f-ray.f-bz').count() === 1 && await p.locator('#fambox .f-ray.f-sv').count() === 1 && await p.locator('#fambox .f-ray.f-g').count() === 3, 'lights: one bronze (3rd), one silver (2nd), three gold (1st)');
    ok(await p.locator('#fambox .f-beam').count() === 0, 'the old sweeping searchlights are gone');
    // الأصوات: كلها انجدولت من البداية بأوقاتها
    const st = await p.evaluate(() => window.__starts);
    const near = (x, y) => Math.abs(x - y) < .12;
    const claps = st.filter(s => s.ch === 2 && s.dur > 10).map(s => s.at), synth = st.filter(s => s.ch === 2 && s.dur > 1 && s.dur < 10), lamps = st.filter(s => s.ch === 1 && s.dur > .03 && s.dur < .05).map(s => s.at).sort((a, b) => a - b);
    ok(await p.locator('#famdlg[data-ap=ok]').count() === 1, '1.06: the real applause recording loaded and decoded');
    ok(claps.length === 2 && near(claps[0], 7.2) && claps[1] > 10 && claps[1] < 12.6 && !synth.length, '1.06: applause ONCE — for the champion only (real recording: its start, then its natural ending) ' + JSON.stringify(claps.map(x => +x.toFixed(2))));
    ok(lamps.length === 6 && [1.6, 3.3, 5.5, 5.9, 6.05, 6.2].every((x, i) => near(lamps[i], x)), 'a spotlight «clack» when each light switches on/off ' + JSON.stringify(lamps.map(x => +x.toFixed(2))));
    ok(st.some(s => s.k === 'OscillatorNode' && near(s.at, 7.22)), 'fanfare at the champion');
    // اللقطات
    let s = await snap(p, 1000);
    ok(s.dk.every(x => x >= .99) && s.r3 === 0 && s.r2 === 0 && s.g.every(x => x === 0) && s.champ < .1, '1.0s: names on the podium but in darkness, no light yet ' + JSON.stringify(s.dk));
    ok((await p.textContent('#fambox .f-podium')).includes('فهد'), '…the names are there (just not visible)');
    s = await snap(p, 2100);
    ok(s.r3 > .9 && !landed(s.c3) && s.dk[2] >= .99, '2.1s: bronze light sweeping across the stage toward 3rd ' + s.c3);
    s = await snap(p, 3300);
    ok(landed(s.c3) && s.dk[2] < .05 && s.dk[1] >= .99 && s.dk[0] >= .99, '3.3s: bronze light settled on 3rd, its name shows; 2nd and 1st still dark');
    s = await snap(p, 4000);
    ok(s.r2 > .9 && !landed(s.c2) && s.dk[1] >= .99, '4.0s: silver light sweeping toward 2nd ' + s.c2);
    s = await snap(p, 4900);
    ok(landed(s.c2) && s.dk[1] < .05 && s.dk[2] < .05 && s.dk[0] >= .99, '4.9s: 2nd under silver, 3rd still under bronze, 1st dark');
    s = await snap(p, 5850);
    ok(s.r3 < .05 && s.r2 < .05 && s.dk[1] > .95 && s.dk[2] > .95 && s.g.every(x => x < .05) && s.champ < .1, '5.85s: both lights switched off — whole stage dark again');
    s = await snap(p, 6500);
    ok(s.g.every(x => x > .9) && s.cg.every(x => !landed(x)) && s.dk[0] >= .99, '6.5s: three gold lights on, travelling');
    ok(/^polygon\(4% 0px, 7% 0px/.test(s.cg[0]) && /^polygon\(48\.5% 0px, 51\.5% 0px/.test(s.cg[1]) && /^polygon\(93% 0px, 96% 0px/.test(s.cg[2]), '…coming from the top: left, centre and right ' + JSON.stringify(s.cg.map(x => x.slice(0, 28))));
    s = await snap(p, 7250);
    ok(s.cg.every(landed), '7.25s: the three gold lights meet on 1st');
    s = await snap(p, 7900);
    ok(s.dk[0] < .05 && s.champ > .9 && s.crown > .9 && s.dk[1] > .95, '7.9s: champion lit in gold + name + crown (2nd/3rd still dark)');
    ok((await p.textContent('#fambox .f-st-champ')).includes('سعود'), 'champion is سعود (1+3 = 4)');
    s = await snap(p, 10500);
    ok(Math.abs(s.dk[1] - .3) < .05 && Math.abs(s.dk[2] - .3) < .05 && Math.abs(s.r2 - .35) < .05 && Math.abs(s.r3 - .35) < .05 && s.g.every(x => x > .9) && s.dk[0] < .05, '10.5s: 2nd/3rd get a soft light back, champion stays in full gold');
    // الألوان والهندسة
    const geo = await p.evaluate(() => {
      const q = s => document.querySelector('#fambox ' + s), bg = (e, ps) => getComputedStyle(e, ps).backgroundImage;
      const th = q('.f-theater').getBoundingClientRect(), p1 = q('.f-podium > div.p1').getBoundingClientRect(), fs = parseFloat(getComputedStyle(q('.f-podium > div.p1')).fontSize);
      const rays = [...document.querySelectorAll('#fambox .f-ray')].map(r => { const x = r.getBoundingClientRect(), col = r.parentElement.getBoundingClientRect(); return { top: x.top - th.top, foot: x.bottom - (col.top + r.parentElement.clientTop + .4 * fs) }; });
      const g = [...document.querySelectorAll('#fambox .f-ray.f-g')].map(r => r.getBoundingClientRect()), ax = [.055, .5, .945].map((k, i) => g[i].left + k * g[i].width);
      return { bz: bg(q('.f-ray.f-bz'), '::before'), sv: bg(q('.f-ray.f-sv'), '::before'), gd: bg(q('.f-ray.f-g'), '::before'), pool: [3, 2, 1].map(n => bg(q('.f-podium > div.p' + n), '::after')), rays, ax, p1: [p1.left, p1.right, (p1.left + p1.right) / 2] };
    });
    ok(geo.bz.includes('rgb(240, 150, 74') || geo.bz.includes('rgba(240, 150, 74'), 'bronze light colour');
    ok(geo.sv.includes('rgba(214, 228, 250'), 'silver light colour');
    ok(geo.gd.includes('rgba(255, 214, 104'), 'gold light colour');
    ok(geo.pool[0].includes('236, 146, 72') && geo.pool[1].includes('214, 228, 250') && geo.pool[2].includes('255, 214, 102'), 'light pools on the podium: bronze, silver, gold');
    ok(geo.rays.every(r => Math.abs(r.top) <= 1 && Math.abs(r.foot) <= 1), 'every light hangs from the stage ceiling and ends on its column ' + JSON.stringify(geo.rays.map(r => [Math.round(r.top), Math.round(r.foot)])));
    ok(geo.ax[0] < geo.p1[0] && geo.ax[2] > geo.p1[1] && Math.abs(geo.ax[1] - geo.p1[2]) < 3, 'gold sources: one left of the champion, one above, one right');
    await resume(p);
    await p.screenshot({ path: S + '/r105_stage_1920.png' });
    await checkLayout(p, 'stage 1920');
    // 🎬 أعد التتويج: نفس المشهد من أوله (الأسماء ترجع للظلام)
    await p.click('#fambox [data-f=recrown]'); await p.waitForTimeout(150);
    s = await snap(p, 1000);
    ok(s.dk.every(x => x >= .99) && s.g.every(x => x === 0), '«🎬 أعد التتويج»: back to darkness, the lights play again');
    await resume(p);
    // 🎭 رجوع للمسرح من النتائج: ثابت (آخر لقطة)
    await p.click('#fambox [data-f=results]'); await p.waitForTimeout(700); await p.click('#fambox [data-f=stage]'); await p.waitForTimeout(300);
    const stat = await p.evaluate(() => { const o = e => +getComputedStyle(e).opacity; return { live: !!document.querySelector('#fambox .f-theater.f-live'), anim: document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('.f-podium')).length, dk1: o(document.querySelector('#fambox .p1 u.f-dk')), dk2: o(document.querySelector('#fambox .p2 u.f-dk')), g: o(document.querySelector('#fambox .f-ray.f-g')), r2: o(document.querySelector('#fambox .f-ray.f-sv')) }; });
    ok(!stat.live && stat.dk1 === 0 && Math.abs(stat.dk2 - .3) < .02 && stat.g === 1 && Math.abs(stat.r2 - .35) < .02, '«🎭 رجوع للمسرح»: the final lit scene, no replay ' + JSON.stringify(stat));
    await c.close();
  }

  // ===== 2) الجوال (ليلي) + بالعرض + حركة أقل: الأضواء من سقف المسرح لراس العمود، والشاشة مرتبة =====
  for (const [w, h, o] of [[390, 844, { dark: true }], [844, 390, {}], [1366, 768, { reduce: true }]]) {
    const [c, p] = await fresh(w, h, o);
    await setup(p, ['سعود', 'فهد', 'نورة']);
    await p.click('[data-f=start]'); await p.waitForTimeout(300);
    for (const ord of [[2, 0, 1], [0, 1, 2]]) { await playBack(p); await rank(p, ord); await p.click('[data-f=famok]'); await p.waitForTimeout(150); await nx(p); }
    await p.waitForTimeout(150);
    const tag = w + 'x' + h + (o.dark ? ' dark' : '') + (o.reduce ? ' reduce' : '');
    if (!o.reduce) { const s = await snap(p, 1000); ok(s.dk.every(x => x >= .99), tag + ': names start in darkness'); await snap(p, 10500); }
    else ok(await p.locator('#fambox .f-theater.f-live').count() === 0 && await p.evaluate(() => +getComputedStyle(document.querySelector('#fambox .p1 u.f-dk')).opacity) === 0, tag + ': still stage (no animation), champion lit');
    const g = await p.evaluate(() => { const th = document.querySelector('#fambox .f-theater').getBoundingClientRect(); return [...document.querySelectorAll('#fambox .f-ray')].map(r => Math.round(r.getBoundingClientRect().top - th.top)); });
    ok(g.length === 5 && g.every(x => Math.abs(x) <= 1), tag + ': lights start at the stage ceiling ' + JSON.stringify(g));
    await resume(p);
    await p.screenshot({ path: S + '/r105_stage_' + w + '.png' });
    await checkLayout(p, 'stage ' + tag);
    // تغيير حجم الشاشة (لف الجوال): الأضواء تنحسب من جديد
    if (w === 390) { await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(400); const g2 = await p.evaluate(() => { const th = document.querySelector('#fambox .f-theater').getBoundingClientRect(); return [...document.querySelectorAll('#fambox .f-ray')].map(r => Math.round(r.getBoundingClientRect().top - th.top)); }); ok(g2.every(x => Math.abs(x) <= 1), 'rotate the phone: lights re-fit ' + JSON.stringify(g2)); }
    await c.close();
  }

  // ===== 3) صوت التصفيق (1.06): تسجيل حقيقي — نرندر زر «👏 صفّقوا للبطل» الحقيقي ونحلله =====
  {
    const [c, p] = await fresh(1366, 768, { reduce: true, mute: true, offline: true });
    await setup(p, ['سعود', 'فهد', 'نورة']);
    await p.click('[data-f=start]'); await p.waitForTimeout(300);
    for (const ord of [[2, 0, 1], [0, 1, 2]]) { await playBack(p); await rank(p, ord); await p.click('[data-f=famok]'); await p.waitForTimeout(150); await nx(p); }
    ok(await p.evaluate(() => !window.__oac && !window.MAJLIS_APPLAUSE), 'sound off: nothing played, recording not even loaded');
    await p.evaluate(() => { localStorage.setItem('majlis_fam_snd', '1'); window.__starts = []; });
    await p.click('#fambox [data-f=clap]');
    await p.waitForSelector('#famdlg[data-ap=ok]', { state: 'attached', timeout: 5000 }).catch(() => {}); await p.waitForTimeout(150);
    const ap = await p.evaluate(() => window.__starts.filter(s => s.ch === 2));
    ok(ap.length === 2 && ap.every(s => s.dur > 18 && s.dur < 19), 'the button plays the real recording (applause start + its natural ending), not the synthesized one ' + JSON.stringify(ap.map(s => +s.dur.toFixed(1))));
    const a = await p.evaluate(async () => {
      const buf = await window.__oac.startRendering(), sr = buf.sampleRate, L = buf.getChannelData(0), R = buf.getChannelData(1), n = L.length;
      let pk = 0, lr = 0, ll = 0, rr = 0; for (let i = 0; i < n; i++) { pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); lr += L[i] * R[i]; ll += L[i] * L[i]; rr += R[i] * R[i]; }
      const W = 1024; let cent = 0, tot = 0, hi = 0; for (let s = Math.floor(sr * .5); s + W < sr * 3; s += W * 3) for (let k = 2; k < W / 2; k += 3) { let re = 0, im = 0; for (let j = 0; j < W; j++) { const v = (L[s + j] + R[s + j]) * (.5 - .5 * Math.cos(2 * Math.PI * j / W)); re += v * Math.cos(2 * Math.PI * k * j / W); im -= v * Math.sin(2 * Math.PI * k * j / W); } const e = re * re + im * im, fq = k * sr / W; cent += fq * e; tot += e; if (fq > 4000) hi += e; }
      const rms = (a, b2) => { let x = 0; for (let i = Math.floor(a * sr); i < Math.floor(b2 * sr); i++) x += L[i] * L[i]; return Math.sqrt(x / ((b2 - a) * sr)); };
      const last = (() => { for (let i = n - 1; i > 0; i--) if (Math.abs(L[i]) > 1e-3) return i / sr; return 0; })();
      return { pk, corr: lr / Math.sqrt(ll * rr), cent: cent / tot, hi: hi / tot, full: rms(.6, 2.4), tail: rms(last - .8, last - .2), last };
    });
    ok(a.pk > .2 && a.pk < 1, 'applause is audible and never clips (peak ' + a.pk.toFixed(2) + ')');
    ok(a.corr < .95, 'stereo: a real room full of people (L/R correlation ' + a.corr.toFixed(2) + ')');
    ok(a.cent > 700 && a.cent < 1800, 'warm, not harsh: energy centred at ' + Math.round(a.cent) + ' Hz (1.05 synth was ≈2300 Hz)');
    ok(a.hi < .03, 'nothing sharp: only ' + (a.hi * 100).toFixed(1) + '% of the energy above 4 kHz (1.05 synth ≈13%)');
    ok(a.last > 7 && a.last < 11, 'one applause of ~' + a.last.toFixed(1) + ' s that ends by itself (no looping/repeat)');
    ok(a.tail < a.full * .25, 'it fades out naturally like a real audience (end ' + (20 * Math.log10(a.tail / a.full)).toFixed(0) + ' dB)');
    await c.close();
  }

  // ===== 4) نهاية اللعبة: «الكلمات المشفّرة» و«صور وألغاز» + زر «🏆 رجوع للبطولة» =====
  {
    const [c, p] = await fresh(1366, 768, { reduce: true, sub: true });
    await setup(p, ['سعود', 'فهد']);
    for (const h of await p.$$eval('#fambox [data-fg][aria-pressed="true"]', l => l.map(x => x.getAttribute('data-fg')))) await p.click('#fambox [data-fg="' + h + '"]');
    await p.click('#fambox [data-fg="codenames.html"]'); await p.click('#fambox [data-fg="suwar.html"]');
    await p.click('[data-f=start]'); await p.waitForTimeout(300);
    ok(JSON.stringify((await p.evaluate(() => JSON.parse(localStorage.getItem('majlis_fam')))).games) === '["codenames.html","suwar.html"]', 'tournament picked the two games from the setup');
    await p.click('[data-f=play]'); await p.waitForTimeout(2300);
    let g = p.frames().find(x => x !== p.mainFrame() && /codenames\.html/.test(x.url()));
    ok(!!g, 'codenames opened inside the tournament');
    ok(await g.locator('.mj-famback').count() === 0, 'no return bar while the game is still going');
    await g.evaluate(() => { const o = JSON.parse(localStorage.getItem('cn_game_v1') || '{}'); o.phase = 'over'; o.winner = 'red'; localStorage.setItem('cn_game_v1', JSON.stringify(o)); });
    await g.locator('.mj-famback').waitFor({ timeout: 6000 }).catch(() => {}); // الفحص كل ثانية — ننتظره بدل وقت ثابت
    ok(await g.locator('.mj-famback [data-mj-famback]').count() === 1, 'codenames end → «خلصت اللعبة!» with «📊 النتيجة الحين»');
    await g.click('.mj-famback [data-mj-famback]'); await p.waitForTimeout(600);
    ok(await p.locator('#famdlg').isVisible() && await p.locator('#fambox [data-f=famok]').count() === 1, '→ back in the tournament to rank the game');
    await rank(p, [1]); await p.click('[data-f=famok]'); await p.waitForTimeout(200); await nx(p);
    await p.click('[data-f=play]'); await p.waitForTimeout(2300);
    g = p.frames().find(x => x !== p.mainFrame() && /suwar\.html/.test(x.url()));
    ok(!!g, 'suwar opened inside the tournament');
    await g.evaluate(() => { const o = JSON.parse(localStorage.getItem('sw_host_v1') || '{}'); o.phase = 'final'; localStorage.setItem('sw_host_v1', JSON.stringify(o)); });
    await g.locator('.mj-famback').waitFor({ timeout: 6000 }).catch(() => {});
    ok(await g.locator('.mj-famback').count() === 1, 'suwar end → return bar shows');
    await g.click('.mj-famback button:not([data-mj-famback])'); await p.waitForTimeout(300); // «خلّونا هنا»
    ok(await g.locator('.mj-famback').count() === 0, '«خلّونا هنا» hides the bar…');
    const pill = await g.evaluate(() => { const e = document.querySelector('.mj-fampill'); if (!e) return null; const r = e.getBoundingClientRect(); return { t: e.textContent, tag: e.tagName, in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, top: document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === e }; });
    ok(pill && pill.t === '🏆 رجوع للبطولة' && pill.tag === 'BUTTON' && pill.in && pill.top, '…but leaves a «🏆 رجوع للبطولة» button on screen ' + JSON.stringify(pill));
    await g.focus('.mj-fampill'); await g.press('.mj-fampill', 'Enter'); await p.waitForTimeout(600);
    ok(await p.locator('#famdlg').isVisible() && await p.locator('#fambox [data-f=famok]').count() === 1, 'remote OK on it → back to the tournament to rank the last game');
    await c.close();
  }

  // ===== 5) 💡 (1.06) أزرار الإضاءة: لكل مركز زر يطفي ويشغّل ضوءه (من الطريق الحقيقي، بالماوس والريموت) =====
  {
    const [c, p] = await fresh(1920, 1080);
    await setup(p, ['سعود', 'فهد', 'نورة']);
    await p.click('[data-f=start]'); await p.waitForTimeout(300);
    for (const ord of [[2, 0, 1], [0, 1, 2]]) { await playBack(p); await rank(p, ord); await p.click('[data-f=famok]'); await p.waitForTimeout(150); await nx(p); }
    await p.waitForTimeout(150);
    const aria = () => p.$$eval('#fambox [data-f=light]', l => l.map(b => b.dataset.v + ':' + b.getAttribute('aria-pressed')).join(' '));
    const L = (v) => '#fambox [data-f=light][data-v="' + v + '"]';
    ok(await aria() === '3:false 2:false 1:false', 'stage has a light switch for each place 🥉🥈🥇, all off while the show starts in the dark (' + await aria() + ')');
    ok(JSON.stringify(await p.$$eval('#fambox [data-f=light]', l => l.map(b => b.getAttribute('aria-label')))) === '["ضوء المركز الثالث","ضوء المركز الثاني","ضوء المركز الأول"]' && (await p.textContent('#fambox .f-lights')).includes('💡 الأضواء'), 'switches are labelled «💡 الأضواء» with a name for each place');
    await p.waitForTimeout(3300); // الثالث انكشف (2.7 ث) بالعرض التلقائي
    ok(await aria() === '3:true 2:false 1:false', 'the switches follow the automatic show (3rd lit at 2.7 s) ' + await aria());
    // نشغّل الأول بنفسنا وسط العرض: العرض التلقائي يوقف، والكشافات الذهبية تمشي قبل ما يبين الاسم
    await p.evaluate(() => { window.__starts = []; });
    await p.click(L(1));
    ok(await p.locator('#fambox .f-theater.f-man:not(.f-live)').count() === 1, 'first press takes over: the automatic show stops (manual mode)');
    ok(await aria() === '3:true 2:false 1:true', 'what was on stays on (3rd), 1st switched on ' + await aria());
    let s = await snap(p, 500);
    ok(s.dk[0] >= .99 && s.g[0] > .9 && !landed(s.cg[0]) && s.champ < .1, '0.5 s: three gold lights travelling to 1st, name still dark, champion not announced yet');
    s = await snap(p, 2100);
    ok(s.dk[0] < .05 && s.cg.every(landed) && s.champ > .9 && s.crown > .9 && s.dk[1] >= .99 && s.dk[2] < .05, '2.1 s: gold lights on 1st, crown + champion name; 2nd stays dark; 3rd stays lit');
    await resume(p); await p.waitForTimeout(1500);
    const st = await p.evaluate(() => window.__starts);
    ok(st.filter(x => x.ch === 2 && x.dur > 10).length === 2 && st.some(x => x.k === 'OscillatorNode'), 'switching the champion on plays the fanfare and the applause (once)');
    ok(await p.locator('#fambox .f-podium em, #fambox .f-drum').count() === 0, 'no leftover auto-show bits (👏 marks, drum line)');
    // نطفي الأول
    await p.click(L(1)); s = await snap(p, 800);
    ok(s.dk[0] >= .99 && s.g.every(x => x < .05) && s.champ < .05 && s.dk[2] < .05, 'switch 1st off: its column goes dark, gold lights off, champion name hidden; 3rd untouched');
    ok(await aria() === '3:true 2:false 1:false', 'switch state ' + await aria());
    await resume(p);
    // الريموت: تركيز على 🥈 + OK
    await p.focus(L(2)); await p.keyboard.press('Enter'); s = await snap(p, 400);
    ok(s.r2 > .9 && !landed(s.c2) && s.dk[1] >= .99, 'remote OK on 🥈: silver light sweeps in first…');
    s = await snap(p, 1800);
    ok(landed(s.c2) && s.dk[1] < .05 && s.r2 > .9, '…then lands on 2nd and its name shows (full light)');
    await resume(p);
    // نطفي كل شي
    await p.click(L(2)); await p.click(L(3)); s = await snap(p, 800);
    ok(s.dk.every(x => x >= .99) && s.r2 < .05 && s.r3 < .05 && s.g.every(x => x < .05), 'all three off: whole stage dark');
    ok((await p.textContent('#fambox .f-podium')).includes('سعود'), '…names still there, just not visible');
    await resume(p);
    await checkLayout(p, 'stage with light switches 1920');
    await p.screenshot({ path: S + '/r105_lights_1920.png' });
    // 🎬 أعد التتويج يرجع العرض التلقائي
    await p.click('#fambox [data-f=recrown]'); await p.waitForTimeout(150);
    ok(await p.locator('#fambox .f-theater.f-live').count() === 1 && await aria() === '3:false 2:false 1:false', '«🎬 أعد التتويج» brings back the automatic show, switches reset');
    await c.close();
  }
  // حركة أقل: المسرح ثابت ومضوي، والأزرار تطفي وتشغّل على طول
  {
    const [c, p] = await fresh(844, 390, { reduce: true });
    await setup(p, ['سعود', 'فهد']);
    await p.click('[data-f=start]'); await p.waitForTimeout(300);
    for (const ord of [[1, 0], [0, 1]]) { await playBack(p); await rank(p, ord); await p.click('[data-f=famok]'); await p.waitForTimeout(150); await nx(p); }
    await p.waitForTimeout(150);
    const aria = () => p.$$eval('#fambox [data-f=light]', l => l.map(b => b.dataset.v + ':' + b.getAttribute('aria-pressed')).join(' '));
    ok(await aria() === '2:true 1:true', 'two players: only 🥈🥇 switches, both on (still stage) ' + await aria());
    await p.click('#fambox [data-f=light][data-v="1"]'); await p.waitForTimeout(700);
    const o = await p.evaluate(() => ({ dk: +getComputedStyle(document.querySelector('#fambox .p1 u.f-dk')).opacity, ch: getComputedStyle(document.querySelector('#fambox .f-st-champ')).visibility }));
    ok(o.dk > .99 && o.ch === 'hidden', 'reduced motion: 1st off right away ' + JSON.stringify(o));
    await checkLayout(p, 'stage switches 844x390 reduce');
    await c.close();
  }

  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await b.close();
  console.log(f ? 'FAILS ' + f : 'all passed'); process.exit(f ? 1 : 0);
})();
