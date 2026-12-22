// 1.73 «فوق ولا تحت؟» داخل لمّة — الحالات الخاصة: دخول متأخر، «واثق» ٣ بس، أجوبة قديمة/خربانة/مكررة، نص ثانية سماح، «قرّبها»، المنقطع، الوقت يخلص.
require('../hlkit.js')(async ({ ok, room, run }) => {
  await Promise.all([
    run('الدخول المتأخر', async () => {
      const T = await room(), st = await T.at(0); await T.ans(T.ph[0], st.dir); await T.ans(T.ph[1], st.dir);
      const L = await T.join('ريم'); await L.waitForFunction(() => /تدخل من السؤال الجاي/.test(document.body.innerText)); const id = await T.id('ريم');
      ok(await L.evaluate(() => !document.querySelector('.hlp-b') && JW_PHONE.state().p.wait === 1), 'الداخل وسط السؤال: «تدخل من السؤال الجاي» بدون أزرار'); ok((await T.tv.evaluate(() => JW_HOST.core.hlCount())).join() === '2,3', 'العدّاد ما يحسبه بهالسؤال (٢ من ٣)');
      await L.evaluate(() => JW_PHONE._send({ t: 'ans', q: JW_PHONE.state().p.k, v: 1 })); await T.tv.waitForTimeout(200); ok(!(await T.s()).qa[0][id], 'حتى لو أرسل جواب: ما ينحسب');
      await T.ans(T.ph[2], -st.dir); await T.flash(); ok(!(await T.s()).flash.p[id], 'ما له نقاط بالسؤال اللي ما حضره'); await T.next(); const s1 = await T.at(1); await L.waitForSelector('.hlp-b'); ok(await L.evaluate(() => JW_PHONE.state().me.tscore) === 0, 'يبدأ من صفر');
      for (const p of T.ph) await T.ans(p, s1.dir); await T.flash(); const h = (await T.s()).flash.p; ok(h[id].pts === 10 && h[id].tot === 10 && h[id].run === 1, 'من السؤال الجاي يلعب عادي (+١٠)'); ok(h[await T.id('سعود')].run === 1 && h[await T.id('فهد')].run === 2, 'سلسلة البقية ما تأثرت'); await T.c.close();
    }),
    run('واثق', async () => {
      const T = await room({ names: ['فهد', 'نورة'] }), p = T.ph[0], id = await T.id('فهد'); let tot = 0;
      ok(await p.locator('.hlp-s').innerText().then(t => /باقي 3/.test(t)), 'يبدأ «باقي ٣»');
      for (let q = 0; q < 4; q++) { const st = await T.at(q); await p.waitForFunction(q => JW_PHONE.state().p.i === q && document.querySelector('.hlp-b'), q);
        if (q < 3) await p.click('[data-p=hlsure]'); else ok(await p.locator('.hlp-s').isDisabled() && /خلصت/.test(await p.locator('.hlp-s').innerText()), 'الرابعة: الزر مقفل «خلصت»');
        const good = q !== 1; if (q === 3) await p.evaluate(v => JW_PHONE._send({ t: 'ans', q: JW_PHONE.state().p.k, v, sure: 1 }), st.dir); else await T.ans(p, good ? st.dir : -st.dir); await T.ans(T.ph[1], st.dir); await T.flash();
        const h = (await T.s()).flash.p[id]; if (q === 0) { ok(h.pts === 20, 'واثق وصح: ٢٠'); tot = 20; } if (q === 1) { ok(h.pts === -10 && h.tot === 10, 'واثق وغلط: −١٠ (٢٠ ← ١٠)'); tot = 10; } if (q === 2) ok(h.pts === 20 && h.tot === 30, 'الثالثة: ٢٠'); if (q === 3) ok(h.pts === 10 && !h.sure, 'رسالة «واثق» رابعة من برا الزر: تنحسب ١٠ عادي'); await T.next(); }
      // الرصيد ما ينزل تحت الصفر + التبديل بعد «واثق» + تعطيلها
      await T.c.close(); const Z = await room({ names: ['فهد', 'نورة'] }), s0 = await Z.at(0); await Z.ph[0].click('[data-p=hlsure]'); await Z.ans(Z.ph[0], s0.dir); await Z.ph[0].waitForFunction(() => /وصل/.test(document.querySelector('.hlp').innerText)); ok(await Z.ph[0].locator('.hlp-s').isDisabled(), '«واثق» تنقفل بعد أول جواب'); await Z.ans(Z.ph[0], -s0.dir); await Z.until(d => { const s = JW_HOST.state(), a = Object.values(s.qa[0])[0]; return a && a.v === d && a.sure === 1; }, -s0.dir); ok(true, 'يغيّر جوابه و«واثق» تبقى عليه');
      await Z.ans(Z.ph[1], s0.dir); await Z.flash(); const h = (await Z.s()).flash.p[await Z.id('فهد')]; ok(h.pts === -10 && h.tot === 0, 'غلط وهو على صفر: يبقى صفر'); await Z.c.close();
    }),
    run('الأجوبة الخربانة', async () => {
      const T = await room({ names: ['فهد', 'نورة', 'سعود'] }), st = await T.at(0), p = T.ph[0], id = await T.id('فهد'), key = (await T.s()).item.uid;
      await p.evaluate(k => { [{ q: k + '.1', v: 1 }, { q: 'xx.0', v: 1 }, { v: 1 }, { q: k + '.0', v: 2 }, { q: k + '.0', v: '1' }, { q: k + '.0', x: 5 }, { q: k + '.0' }, { q: k + '.0', v: null }].forEach(m => JW_PHONE._send(Object.assign({ t: 'ans' }, m))); }, key); await T.tv.waitForTimeout(250); ok(!(await T.s()).qa[0][id], 'جواب لسؤال ثاني/قيمة غلط/بدون مفتاح: ينرفض');
      for (let i = 0; i < 6; i++) await p.evaluate(a => JW_PHONE._send({ t: 'ans', q: a[0] + '.0', v: a[1] }), [key, st.dir]); await T.until(() => JW_HOST.core.hlCount()[0] === 1); ok(true, 'نفس الجواب ٦ مرات = جواب واحد (العدّاد ١)');
      await T.ans(T.ph[1], st.dir); await T.ans(T.ph[2], st.dir); await T.flash(); await p.evaluate(a => JW_PHONE._send({ t: 'ans', q: a[0] + '.0', v: -a[1] }), [key, st.dir]); await T.tv.waitForTimeout(150); const s = await T.s(); ok(s.qa[0][id].v === st.dir && s.flash.p[id].pts === 10, 'بعد الكشف ما ينقبل تغيير');
      await T.next(); const s1 = await T.at(1); await T.ans(T.ph[1], s1.dir); await p.waitForFunction(() => JW_PHONE.state().p.i === 1);
      // السماح: الوقت خلص، وجواب يوصل خلال نص ثانية
      await T.tv.evaluate(() => { const t = JW_HOST.core.S().timer; t.endsAt = Date.now(); }); await T.tv.waitForTimeout(150); await p.evaluate(a => JW_PHONE._send({ t: 'ans', q: a[0] + '.1', v: a[1] }), [key, s1.dir]); await T.flash(); const f2 = await T.s(); ok(f2.qa[1][id] && f2.flash.p[id].pts === 10, 'جواب وصل خلال نص ثانية بعد الوقت: ينحسب'); ok(f2.flash.p[await T.id('سعود')].pts === 0 && f2.flash.p[await T.id('سعود')].run === 0, 'اللي ما جاوب: صفر والسلسلة تنقطع'); await T.ph[2].waitForFunction(() => /ما جاوبت/.test(document.body.innerText)); ok(true, 'وجواله يقول «ما جاوبت»');
      // المنقطع ما ننتظره
      await T.next(); const s2 = await T.at(2); await T.ph[2].close(); await T.tv.evaluate(n => { const p = JW_HOST.state().players.find(x => x.name === n); p.online = false; p.seen = 1; }, 'سعود'); await T.ph[0].waitForFunction(() => JW_PHONE.state().p.i === 2); await T.ans(T.ph[0], s2.dir); await T.ans(T.ph[1], s2.dir); const t0 = Date.now(); await T.flash(); ok(Date.now() - t0 < 4000, 'لاعب منقطع: ما ننتظره (' + (Date.now() - t0) + 'ms)'); await T.c.close();
    }),
    run('الشبكة', async () => {
      const T = await room({ names: ['فهد', 'نورة'] }), st = await T.at(0), p = T.ph[0], id = await T.id('فهد');
      await p.evaluate(() => { const pm = BroadcastChannel.prototype.postMessage; window.__lost = 0; BroadcastChannel.prototype.postMessage = function (m) { if (m && m.msg && m.msg.t === 'ans' && window.__lost < 2) { window.__lost++; return; } return pm.call(this, m); }; });
      await T.ans(p, st.dir); await p.waitForTimeout(200); ok(!(await T.s()).qa[0][id], 'رسالة الجواب ضاعت بالشبكة'); await T.until(i => !!JW_HOST.state().qa[0][i], id, 6000); ok(await p.evaluate(() => window.__lost) === 2 && (await T.s()).qa[0][id].v === st.dir, 'الجوال يعيد إرسالها لحاله لين توصل'); await T.c.close();
    }),
    run('تحديث التلفزيون', async () => {
      const T = await room({ names: ['فهد', 'نورة'] }), st = await T.at(0), id = await T.id('فهد'), back = async () => { await T.tv.reload(); await T.tv.waitForFunction(() => window.JW_HOST && window.HL_DATA); if (await T.tv.locator('[data-a=resume]').count()) await T.tv.click('[data-a=resume]'); await T.tv.waitForFunction(() => JW_HOST.state().players.filter(p => p.online).length === 2, null, { timeout: 12000 }); };
      await T.ans(T.ph[0], st.dir); await T.until(i => !!JW_HOST.state().qa[0][i], id); const u = (await T.s()).item.uid; await back(); let s = await T.s(); ok(s.phase === 'play' && s.item.uid === u && s.stage === 0 && s.qa[0][id] && s.qa[0][id].v === st.dir, 'تحديث التلفزيون بنص السؤال: نفس السؤال والجواب محفوظ'); ok(await T.tv.locator('.hl-card').count() === 2, 'والبطاقات رجعت');
      await T.ans(T.ph[1], st.dir); await T.flash(); await back(); s = await T.s(); ok(s.item.uid === u && s.stage <= 1 && s.phase === 'play', 'تحديث بنص الكشف: يكمل'); await T.until(() => { const s = JW_HOST.state(); return s.stage === 1 && !s.flash; }, null, 12000); const s1 = await T.at(1); for (const p of T.ph) { await p.waitForFunction(() => JW_PHONE.state().p.i === 1 && document.querySelector('.hlp-b')); await T.ans(p, s1.dir); } await T.flash(); ok((await T.s()).flash.p[id].tot === 20, 'والنقاط ما انحسبت مرتين (٢٠)'); await T.c.close();
    }),
    run('قرّبها', async () => {
      const T = await room({ names: ['فهد', 'نورة', 'سعود', 'ريم'], }); await T.tv.evaluate(() => { const s = JW_HOST.state(); s.stage = 3; s.flash = { hl: 1, at: Date.now(), p: {} }; }); await T.next(); const st = await T.at(4), p = T.ph[0], mt = (await T.s()).item.mt; await p.waitForSelector('#hlv');
      ok(st.t === 'close' && !(await p.locator('.hlp-s').count()), '«قرّبها» بدون زر «واثق»'); ok(await p.locator('[data-p=hlsend]').isDisabled(), 'فاضي: زر الإرسال مقفل');
      const big = await p.locator('[data-p=hlmul]').count(); if (mt.y) { await p.fill('#hlv', '١٩'); ok(await p.locator('[data-p=hlsend]').isDisabled(), 'السنة لازم ٤ أرقام'); }
      else { await p.fill('#hlv', '٣٫٥'); ok(await p.locator('#hlread').innerText().then(t => /3\.5/.test(t)), 'يقرا ٣٫٥ العربية'); if (big) { ok(big === 3 && await p.locator('[data-p=hlmul]').allInnerTexts().then(t => t.join() === 'ألف,مليون,مليار'), 'أزرار ألف/مليون/مليار'); await p.click('[data-p=hlmul][data-v="1000000"]'); ok(/3\.5 مليون/.test(await p.locator('#hlread').innerText()) && await p.inputValue('#hlv') === '٣٫٥', '٣٫٥ + «مليون» = ' + await p.locator('#hlread').innerText()); await p.click('[data-p=hlmul][data-v="1000000"]'); ok(!/مليون/.test(await p.locator('#hlread').innerText()), 'ضغطة ثانية تشيل المليون'); } }
      const v = st.b.v, G = mt.y ? [v + 2, v - 2, v + 9, 1200] : [v * 1.1, v * .9, v * 3, v * 9].map(x => +x.toPrecision(12)); await p.fill('#hlv', String(mt.y ? 1111 : 1)); await p.click('[data-p=hlsend]'); await p.waitForSelector('[data-p=hledit]'); await p.click('[data-p=hledit]'); await p.fill('#hlv', String(G[0])); await p.click('[data-p=hlsend]'); await T.until(x => Object.values(JW_HOST.state().qa[4]).some(a => a.x === x), G[0]); ok(true, '«عدّل» يغيّر التخمين');
      for (let i = 1; i < 4; i++) { await T.ph[i].fill('#hlv', String(G[i])); await T.ph[i].click('[data-p=hlsend]'); } await T.flash(); const s = await T.s(), h = await Promise.all(['فهد', 'نورة', 'سعود', 'ريم'].map(async n => s.flash.p[await T.id(n)].pts)); const e = G.map(x => Math.abs(x - v)); ok(h[0] === 30 && h[3] === 0 && (mt.y || Math.abs(e[0] - e[1]) < 1e-9 * v ? h[1] === 30 && h[2] === 10 : h[1] === 20 || h[1] === 30), 'النقاط ٣٠/٣٠ تعادل ثم ١٠ والرابع صفر: ' + h.join('/')); await T.c.close();
    })
  ]);
}, 'requests-173');
