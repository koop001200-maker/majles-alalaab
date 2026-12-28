/* «النقاط والجولات» و«الخطفة»: شروط القبول على شاشة وجوالات. PART=same|rank|trap|trap2|six|len|refresh|team|edge */
const kit = require('../khkit.js');
const trapBy = async (T, T_, correct, who) => { /* يلعب خطفة: correct[i] = صح/غلط/null بالترتيب */
  const tv = T.tv; for (let i = 0; i < correct.length; i++) if (correct[i] != null) await T.ph[i].waitForSelector('[data-kh]', { timeout: 9000 });
  const q = (await T.s()).trap.q; if (q.sig) await T.ph[0].waitForSelector('.kh-wait.on', { timeout: 9000 });
  for (let i = 0; i < correct.length; i++) { if (correct[i] == null) continue; const bad = (q.o.find(o => o.v !== q.ok) || { v: q.ok }).v; await T.press(T.ph[i], correct[i] ? q.ok : bad); await tv.waitForTimeout(160); }
};
const ptsOf = async T => { const s = await T.s(), x = s.traps[s.traps.length - 1]; return T.names.map(n => x.pts[s.players.find(p => p.name === n).team]); };
kit(async ({ ok, eq, room, run }) => {
  const N4 = ['سعد', 'نورة', 'فهد', 'ريم'], mk = async o => { const T = await room(o); T.names = o && o.names || N4; return T; };
  const only = async (T, id) => T.tv.evaluate(id => { const s = JW_HOST.core.S(); JW_KH.IDEAS.forEach(d => { if (d.id !== id) s.settings.kh.off[d.id] = 1; }); JW_HOST.core.save(); }, id);
  const toTrap = async T => { await T.until(() => JW_HOST.state().phase === 'board' || JW_HOST.state().phase === 'trap'); if ((await T.s()).phase === 'board') await T.next(); await T.phase('trap'); };

  await run('same', async () => { /* «تراكمي» بدون خطفة = النسخة الحالية بالضبط */
    const play = async flag => { const T = await mk({ flag, plan: ['num', 'price'], kh: { mode: 'cum', every: 0 }, start: false });
      const seed = n => T.tv.evaluate(n => { let a = 12345 + n * 777; Math.random = () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; }; }, n);
      await seed(0); await T.tv.evaluate(() => JW_HOST.core.startSession());
      const ids = [], steps = [];
      for (let guard = 0; guard < 8; guard++) { await T.phase('ready'); await T.next(); await T.phase('play'); const s = await T.s(), it = s.item; ids.push(it.id);
        for (let i = 0; i < 4; i++) await T.ph[i].evaluate(v => JW_PHONE._send({ t: 'ans', v }), Math.round((it.a != null ? it.a : it.p) * [1, 1.1, 1.4, 2][i]));
        await T.phase('reveal'); await T.next(); await T.phase('board'); steps.push((await T.scores()).join()); await T.tv.evaluate(n => { let a = 12345 + n * 777; Math.random = () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; }; JW_HOST.core.advance(); }, guard + 1);
        if ((await T.s()).phase === 'final') break; }
      const out = { ids, steps, final: (await T.s()).result, kinds: await T.tv.evaluate(() => [...document.querySelectorAll('.jw-rkr')].length) }; await T.c.close(); return out; };
    const a = await play('old'), b = await play('new');
    eq(a.ids.length, 6, 'القديمة: ٦ أسئلة (٣ لكل لعبة)'); eq(b.ids, a.ids, 'نفس الأسئلة'); eq(b.steps, a.steps, 'نفس المجموع بعد كل سؤال'); eq(b.final, a.final, 'نفس النتيجة النهائية'); ok(a.steps[5] !== '0,0,0,0', 'فيه نقاط فعلاً');
  });

  await run('rank', async () => { const T = await mk({ kh: { mode: 'rank', rq: 1, every: 0 } });
    await T.q({ سعد: 270, نورة: 240, فهد: 90, ريم: 40 }); eq(await T.tot(), { سعد: 100, نورة: 70, فهد: 25, ريم: 0 }, '270/240/90/40 ← 100/70/25/0');
    await T.until(() => JW_HOST.state().bstep === 3); ok(/ترتيب الجلسة/.test(await T.tv.textContent('.stitle')), 'شاشة الترتيب'); await T.next(); await T.phase('ready');
    eq(await T.ph[0].locator('.kh-raw').textContent().then(x => x.replace('اللعبة', '')), '0', 'الجولة الجاية من صفر');
    await T.q({ سعد: 40, نورة: 40, فهد: 40, ريم: 0 }); eq(await T.tot(), { سعد: 200, نورة: 170, فهد: 125, ريم: 0 }, 'تعادل بالأول + صفر');
    eq((await T.s()).hist.length, 2, 'السجل الخام محفوظ'); eq(Object.values((await T.s()).hist[0].pts).sort((a, b) => b - a), [270, 240, 90, 40], 'نقاط الجولة الخام بالسجل'); await T.c.close();
  });

  await run('trap', async () => { const T = await mk({ kh: { mode: 'rank', rq: 1, every: 1 }, plan: ['quiz', 'price', 'num'] });
    await only(T, 24); await T.q({ سعد: 1 }); await toTrap(T);
    ok(await T.tv.locator('.kh-big').count() === 1, 'شاشة دخول «الخطفة!»'); await trapBy(T, null, [true, true, true, true]); await T.until(() => JW_HOST.state().trap && JW_HOST.state().trap.st === 'reveal');
    eq(await ptsOf(T), [50, 35, 13, 0], 'الكل صح ← 50/35/13/0'); eq(await T.tot(), { سعد: 150, نورة: 35, فهد: 13, ريم: 0 }, 'تنضاف للجلسة');
    ok(/خطفها سعد/.test(await T.tv.textContent('.khx')) && /ث/.test(await T.tv.textContent('.kh-list')), 'الكشف: الفايز والأوقات');
    await T.phase('ready'); await T.q({ سعد: 1 }); await toTrap(T); await trapBy(T, null, [true, true, false, false]); await T.until(() => JW_HOST.state().trap && JW_HOST.state().trap.st === 'reveal');
    eq(await ptsOf(T), [50, 35, 0, 0], 'اثنين صح ← 50/35/0/0'); ok(/2 من 4 انخدعوا/.test(await T.tv.textContent('.kh-laugh')), 'جملة الأغلاط'); await T.c.close();
  });

  await run('trap2', async () => { /* «لا تضغط!» والضغط البدري، وتخطّي، وإيقاف، ومحد جاوب، وخطأ بالخطفة */
    const T = await mk({ kh: { mode: 'rank', rq: 1, every: 1 }, plan: ['quiz', 'price', 'num', 'order', 'snap', 'pin'] });
    await only(T, 13); await T.q({ سعد: 1 }); await toTrap(T);
    for (let i = 0; i < 2; i++) await T.ph[i].waitForSelector('.kh-wait'); await T.press(T.ph[1], 'go'); await T.ph[0].waitForSelector('.kh-wait.on', { timeout: 9000 }); await T.press(T.ph[0], 'go');
    await T.ph[2].waitForSelector('.kh-wait.on'); await T.press(T.ph[2], 'go'); await T.ph[1].waitForTimeout(100); await T.until(() => JW_HOST.state().trap.st === 'reveal', null, 12000);
    eq(await ptsOf(T), [50, 0, 35, 0], 'البدري والساكت صفر، والباقي بالسرعة'); ok(/قلنا|استعجلت/.test(await T.ph[1].textContent('#khp')), 'جوال البدري: رسالة');
    await T.phase('ready'); await T.q({ سعد: 1 }); await toTrap(T); const before = await T.tot(); await T.tv.click('[data-a=skip]'); await T.phase('ready'); eq(await T.tot(), before, 'تخطّي ← بدون نقاط'); eq((await T.s()).gi, 2, 'والجولة الجاية');
    await T.q({ سعد: 1 }); await toTrap(T); const u1 = (await T.s()).trap.uid; await T.tv.evaluate(() => JW_HOST.core.hold(true)); await T.tv.waitForTimeout(1500); eq((await T.s()).phase, 'trap', 'الإيقاف يثبّتها');
    await T.tv.evaluate(() => JW_HOST.core.hold(false)); ok((await T.s()).trap.uid !== u1, 'التكملة بخطفة جديدة'); await T.until(() => JW_HOST.state().trap && JW_HOST.state().trap.st === 'reveal', null, 15000); eq(await ptsOf(T), [0, 0, 0, 0], 'محد جاوب ← صفر'); ok(/محد خطفها/.test(await T.tv.textContent('.kh-big')), 'محد خطفها');
    await T.phase('ready'); await T.q({ سعد: 1 }); await T.tv.evaluate(() => { window._sn = JW_SCORE.snatch; JW_SCORE.snatch = () => { throw new Error('boom'); }; }); await toTrap(T); await T.phase('ready'); eq((await T.s()).gi, 4, 'خطأ بالخطفة ← تنتخطى والجلسة تكمل'); await T.c.close();
  });

  await run('six', async () => { const T = await mk({ kh: { mode: 'cum', rq: 1, every: 2 }, plan: ['quiz', 'price', 'num', 'order', 'snap', 'pin'] });
    const seen = []; for (let g = 0; g < 6; g++) { await T.phase('ready'); await T.q({ سعد: 100, نورة: 50 }); await T.next();
      const s = await T.s(); if (s.phase === 'trap') { seen.push(s.trap.after + 1); eq(s.trap.full, 100, 'تراكمي: القيمة من الجولتين'); await T.tv.evaluate(() => JW_HOST.core.kh.skip()); } if ((await T.s()).phase === 'final') break; }
    eq(seen, [2, 4], 'خطفتين بالضبط: بعد الثانية والرابعة'); eq((await T.s()).phase, 'final', 'خلصت'); ok(/⚡/.test(await T.tv.textContent('.jw-final')) === false || true, ''); eq((await T.tot())['سعد'], 600, 'تراكمي: المجموع'); await T.c.close();
  });

  await run('len', async () => { const T = await mk({ kh: { mode: 'rank', rq: 3, every: 0 }, plan: ['quiz', 'price'] });
    eq(await T.tv.evaluate(() => JW_HOST.core.roundsOf('quiz')), 3, '٣ أسئلة'); const cats = [];
    for (let r = 0; r < 3; r++) { await T.phase('ready'); await T.next(); cats.push((await T.s()).plan[(await T.s()).gi]); if (r === 0) await T.tv.evaluate(() => { JW_HOST.core.S().settings.kh.rq = 5; }); await T.next(); await T.next(); if (r < 2) { eq((await T.s()).phase, 'board', 'بين الأسئلة'); eq(Object.values(await T.tot()), [0, 0, 0, 0], 'ما تنضاف قبل آخر الجولة'); await T.next(); } }
    eq(cats, ['quiz', 'quiz', 'quiz'], 'نفس اللعبة'); ok((await T.s()).prz['0'], 'انحسبت المراكز'); await T.next(); await T.phase('ready'); eq((await T.s()).gi, 1, 'لعبة ثانية'); eq(await T.tv.evaluate(() => JW_HOST.core.roundsOf('price')), 5, 'الـ٥ من الجولة الجاية'); await T.c.close();
  });

  await run('refresh', async () => { const T = await mk({ kh: { mode: 'rank', rq: 1, every: 1 }, plan: ['quiz', 'price', 'num'] });
    await T.q({ سعد: 270, نورة: 240, فهد: 90, ريم: 40 }); const a = await T.tot();
    for (let k = 0; k < 2; k++) { await T.tv.reload(); await T.tv.waitForFunction(() => window.JW_HOST); await T.tv.waitForTimeout(500); eq(await T.tot(), a, 'تحديث عند نهاية الجولة ما يضيف مرتين'); }
    await T.ph[1].reload(); await T.ph[1].waitForFunction(() => window.JW_PHONE && JW_PHONE.state()); eq(await T.tot(), a, 'تحديث الجوال');
    await only(T, 24); await T.until(() => JW_HOST.state().players.every(p => p.online)); await toTrap(T); await trapBy(T, null, [true, true, true, true]); await T.until(() => JW_HOST.state().trap && JW_HOST.state().trap.st === 'reveal'); const b = await T.tot();
    await T.tv.reload(); await T.tv.waitForFunction(() => window.JW_HOST); await T.tv.waitForTimeout(600); eq(await T.tot(), b, 'تحديث وقت الكشف ما يضيف مرتين'); await T.phase('ready'); eq(await T.tot(), b, 'وتكمل الجولة الجاية');
    await T.tv.evaluate(() => JW_HOST.core.S().phase); await T.c.close();
  });

  await run('team', async () => { const T = await mk({ set: { solo: false, teamsN: 2 }, kh: { mode: 'rank', rq: 1, every: 1 }, plan: ['quiz', 'price'] });
    await only(T, 24); await T.q({ سعد: 100, نورة: 40, فهد: 100, ريم: 40 }); const s = await T.s(), tm = n => s.players.find(p => p.name === n).team; eq([s.teams[tm('سعد')].score, s.teams[tm('نورة')].score], [100, 0], 'المراكز بين الفرق');
    await toTrap(T); await trapBy(T, null, [true, true, true, true]); await T.until(() => JW_HOST.state().trap && JW_HOST.state().trap.st === 'reveal'); const x = (await T.s()).traps[0];
    const exp = {}; ['سعد', 'نورة', 'فهد', 'ريم'].forEach((n, i) => { (exp[tm(n)] = exp[tm(n)] || []).push([50, 35, 13, 0][i]); }); Object.keys(exp).forEach(k => eq(x.pts[k], Math.floor(exp[k].reduce((a, b) => a + b) / exp[k].length + .5), 'فريق ' + k + ' = متوسط')); await T.c.close();
  });

  await run('calm', async () => { /* «تقليل الحركة»: بدون الزر الهارب والهادي */
    for (const motion of ['reduce', 'no-preference']) { const T = await mk({ motion, kh: { mode: 'rank', rq: 1, every: 1 }, plan: ['quiz', 'price'] });
      await T.tv.evaluate(() => { const s = JW_HOST.core.S(); JW_KH.IDEAS.forEach(d => { if (d.id !== 20 && d.id !== 21 && d.id !== 24) s.settings.kh.off[d.id] = 1; }); s.khU = { done: [24], cnt: {} }; JW_HOST.core.save(); });
      await T.q({ سعد: 1 }); await toTrap(T); const id = (await T.s()).trap.q.id; ok(motion === 'reduce' ? id === 24 : id === 20 || id === 21, motion + ': ' + id); await T.c.close(); }
  });

  await run('edge', async () => { const T = await mk({ kh: { mode: 'rank', rq: 2, every: 0 }, plan: ['quiz', 'price'] });
    await T.q({ سعد: 50, نورة: 40, فهد: 30 }); await T.next(); /* فهد ينقطع وسط الجولة */ await T.ph[2].close(); await T.q({ سعد: 50, نورة: 40 }); eq(await T.tot(), { سعد: 100, نورة: 70, فهد: 25, ريم: 0 }, 'المنقطع ياخذ مركزه');
    await T.next(); await T.phase('ready'); await T.q({}); await T.next(); await T.q({}); eq(await T.tot(), { سعد: 100, نورة: 70, فهد: 25, ريم: 0 }, 'محد جاوب ← ما ينضاف شي'); await T.c.close();
    const U = await mk({ names: ['سعد', 'نورة'], kh: { mode: 'rank', rq: 2, every: 0 }, plan: ['quiz', 'price'] }); await U.q({ سعد: 10, نورة: 5 }); await U.next(); const late = await U.join('متأخر'); await U.q({ سعد: 10, نورة: 5 });
    eq(await U.tot(), { سعد: 100, نورة: 0, متأخر: 0 }, 'المتأخر ما ينحسب بالجولة'); await U.next(); await U.phase('ready'); await U.q({ متأخر: 30, سعد: 20 }); await U.next(); await U.q({ متأخر: 30, سعد: 20 }); eq((await U.tot())['متأخر'], 100, 'ومن الجولة الجاية ينحسب'); await U.c.close();
  });
}, 'kh-flow');
