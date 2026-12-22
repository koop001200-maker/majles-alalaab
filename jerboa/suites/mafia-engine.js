// «المافيا» — منطق اللعبة بدون متصفح: التوزيع، ترتيب الليل، التصويت، الفوز، الصلاحيات، وتسريب الأدوار.
const R = process.env.JROOT || require('path').resolve(__dirname, '../..');
const E = require(R + '/js/mafia-engine.js');
let f = 0, n = 0; const ok = (c, m) => { n++; if (!c) { f++; console.log('FAIL', m); } }; const sec = t => console.log('-- ' + t);
const mk = (roles, set = {}) => { const S = E.create(0); roles.forEach((r, i) => E.join(S, 'لاعب' + (i + 1), '🦊', 0)); Object.assign(S.set, { quiet: false }, set); E.start(S, 0); S.players.forEach((p, i) => { p.role = roles[i]; p.shots = roles[i] === 'sniper' ? 1 : 0; }); return S; };
let now = 0; const fin = S => { now = S.ends; E.tick(S, now); };
const to = (S, ph) => { for (let i = 0; i < 40 && S.phase !== ph; i++) fin(S); if (S.phase !== ph) throw Error('ما وصل ' + ph + ' وقف عند ' + S.phase); };
const pick = (S, i, t) => E.act(S, 'p' + i, { a: 'pick', to: t === 'none' ? t : 'p' + t, pn: S.pn }, now);
const vote = (S, i, t) => E.act(S, 'p' + i, { a: 'vote', to: t === 'none' ? t : 'p' + t, pn: S.pn }, now);
const al = (S, i) => S.players[i - 1].alive;
const M = 'mafia', D = 'doctor', H = 'sheikh', C = 'citizen', SN = 'sniper', FO = 'forger', MY = 'mayor', J = 'jester';

sec('التوزيع');
for (let k = 5; k <= 16; k++) { const S = E.create(0); for (let i = 0; i < k; i++) E.join(S, 'ل' + i, '', 0); ok(E.start(S, 0) === 'ok', 'يبدأ بـ' + k); const c = {}; S.players.forEach(p => c[p.role] = (c[p.role] || 0) + 1); ok(c.mafia === (k < 9 ? 1 : k < 15 ? 2 : 3) && c.doctor === 1 && c.sheikh === 1 && c.citizen === k - 2 - c.mafia, k + ' ' + JSON.stringify(c)); }
{ const S = E.create(0); for (let i = 0; i < 4; i++) E.join(S, 'ل' + i, '', 0); ok(E.start(S, 0) !== 'ok' && S.phase === 'LOBBY', '٤ ما يبدأ'); ok(!!E.join(S, ' ل1 ', '', 0).err, 'اسم مكرر ممنوع'); E.join(S, 'أحمد', '', 0); ok(!!E.join(S, 'احمد', '', 0).err, 'أحمد = احمد'); }
{ const S = E.create(0); for (let i = 0; i < 16; i++) E.join(S, 'ل' + i, '', 0); ok(!!E.join(S, 'زيادة', '', 0).err, 'الحد ١٦'); ok(!E.act(S, 'p1', { a: 'set', k: 'killers', v: 6 }) && E.act(S, 'p1', { a: 'set', k: 'killers', v: 5 }), 'القتلة ≤ الثلث'); ok(!E.act(S, 'p2', { a: 'set', k: 'killers', v: 1 }), 'غير المضيف ما يغيّر'); }
{ const cnt = {}; for (let i = 0; i < 6000; i++) { const S = E.create(0); for (let j = 0; j < 6; j++) E.join(S, 'ل' + j, '', 0); E.start(S, 0); const k = S.players.findIndex(p => p.role === M); cnt[k] = (cnt[k] || 0) + 1; } ok(Object.keys(cnt).length === 6 && Object.values(cnt).every(x => x > 850 && x < 1150), 'توزيع عادل ' + JSON.stringify(cnt)); }

sec('الأدوار الإضافية بالإعدادات');
{ const S = E.create(0); for (let i = 0; i < 8; i++) E.join(S, 'ل' + i, '', 0); const s = v => E.act(S, 'p1', { a: 'set', k: 'extra', v }, 0); ok(!s(FO), 'المزوّر يحتاج ٩'); ok(s(SN) && s(MY) && !s(J), 'دورين بالكثير'); s(MY); ok(s(J), 'تشيل وتضيف'); E.start(S, 0); const r = S.players.map(p => p.role); ok(r.includes(SN) && r.includes(J) && r.filter(x => x === C).length === 3, 'تحل محل مواطن ' + r); }
{ const S = E.create(0); for (let i = 0; i < 9; i++) E.join(S, 'ل' + i, '', 0); ok(E.act(S, 'p1', { a: 'set', k: 'extra', v: FO }, 0), 'المزوّر من ٩'); E.act(S, 'p1', { a: 'kick', id: 'p9' }, 0); E.start(S, 0); ok(!S.players.some(p => p.role === FO), 'نقص العدد: المزوّر يسقط'); }
{ const S = E.create(0); for (let i = 0; i < 9; i++) E.join(S, 'ل' + i, '', 0); E.act(S, 'p1', { a: 'set', k: 'extra', v: FO }, 0); E.start(S, 0); const r = S.players.map(p => p.role); ok(r.filter(x => x === M).length === 1 && r.filter(x => x === FO).length === 1, 'المزوّر بدل قاتل'); }

sec('الوقفة (1.72)');
{ now = 0; const S = mk([M, D, H, C, C]); to(S, 'NIGHT'); const e = S.ends, t0 = now; now += 5000; const act = (id, a, x) => E.act(S, id, Object.assign({ a, pn: S.pn }, x), now), h = E.pub(S, now).host || 'p1', o = h === 'p2' ? 'p3' : 'p2';
  ok(!act(o, 'pause') && !S.paused, 'لاعب عادي ما يوقف'); ok(act('@tv', 'pause') && S.paused === now, 'الشاشة توقف'); const l = E.pub(S, now).left; ok(!act('@tv', 'pause'), 'ما توقف مرتين');
  now += 9e5; E.tick(S, now); ok(S.phase === 'NIGHT' && E.pub(S, now).left === l && E.pub(S, now).paused === 1, 'ربع ساعة واقفة: الوقت مكانه'); ok(!pick(S, 1, 4) && !Object.keys(S.picks).length, 'ولا اختيار ينحسب'); ok(!act(o, 'resume'), 'لاعب عادي ما يكمّل');
  const vs = S.players.map(p => { const v = E.view(S, p.id, now); return JSON.stringify([v.phase, v.paused, v.left]); }); ok(vs.every(x => x === vs[0]), 'الكل يشوف نفس الشي');
  ok(act(h, 'resume') && !S.paused && S.ends === e + 9e5 && E.pub(S, now).left === l, 'المضيف يكمّل من نفس الثانية'); ok(pick(S, 1, 4) && S.picks.p1 === 'p4', 'والاختيار يرجع يشتغل'); act('@tv', 'pause'); ok(act('@tv', 'abort') && S.phase !== 'NIGHT', 'الإنهاء يشتغل وهي واقفة'); now = 0; }
{ const S = E.create(0); ok(!E.act(S, '@tv', { a: 'pause' }, 0) && !S.paused, 'بالغرفة ما فيه وقفة'); E.useSet(S, { killers: 99, night: 'x', talk: -5, extras: ['nope', SN, SN, MY, J], role: 1 }); ok(S.set.extras.join() === [SN, MY].join() && typeof S.set.night === 'number' && S.set.talk > 0 && !('role' in S.set), 'إعدادات محفوظة خربانة ما تدخل'); }

sec('الليل');
{ const S = mk([M, D, H, C, C]); to(S, 'NIGHT'); pick(S, 1, 4); pick(S, 2, 5); pick(S, 3, 1); fin(S); ok(S.phase === 'DAWN' && !al(S, 4) && S.dawn.out.join() === 'p4', 'قتل'); ok(S.players[2].res[0].maf === true, 'الشايب عرف'); }
{ const S = mk([M, D, H, C, C]); to(S, 'NIGHT'); pick(S, 1, 4); pick(S, 2, 4); fin(S); ok(al(S, 4) && !S.dawn.out.length, 'الدكتور أنقذه'); const v = JSON.stringify(E.pub(S, now)); ok(!/killSaved|protect/.test(v), 'ما ينذكر سبب النجاة'); to(S, 'NIGHT'); ok(pick(S, 2, 4) && !S.picks.p2 && S.notes.p2, 'ما يحمي نفس الشخص ليلتين'); pick(S, 2, 2); fin(S); to(S, 'NIGHT'); ok(pick(S, 2, 4) && S.picks.p2 === 'p4', 'بعد ليلة يقدر'); }
{ const S = mk([M, D, H, C, C]); to(S, 'NIGHT'); pick(S, 2, 4); fin(S); to(S, 'NIGHT'); fin(S); to(S, 'NIGHT'); ok(pick(S, 2, 4) && S.picks.p2 === 'p4', 'ليلة بدون اختيار تفك المنع'); }
{ const S = mk([M, D, H, C, C]); to(S, 'NIGHT'); fin(S); ok(S.phase === 'DAWN' && S.players.every(p => p.alive), 'انتهى الوقت بدون اختيار: ما يموت أحد'); }
{ const S = mk([M, D, H, C, C]); to(S, 'NIGHT'); pick(S, 1, 3); pick(S, 3, 1); fin(S); ok(!al(S, 3) && E.view(S, 'p3', now).me.res[0].maf, 'الشايب انقتل ووصلته النتيجة'); }
{ const S = mk([M, D, H, C, C]); to(S, 'NIGHT'); pick(S, 1, 1); ok(!S.picks.p1, 'القاتل ما يختار نفسه'); pick(S, 2, 2); ok(S.picks.p2 === 'p2', 'الدكتور يحمي نفسه'); }
{ let a = 0, b = 0; for (let i = 0; i < 300; i++) { const S = mk([M, M, D, H, C, C, C, C, C]); to(S, 'NIGHT'); pick(S, 1, 5); pick(S, 2, 6); fin(S); if (!al(S, 5)) a++; if (!al(S, 6)) b++; } ok(a + b === 300 && a > 100 && b > 100, 'اختلفوا القتلة: عشوائي من اختياراتهم ' + a + '/' + b); }
{ const S = mk([M, M, M, D, H, ...Array(10).fill(C)]); to(S, 'NIGHT'); pick(S, 1, 6); pick(S, 2, 7); pick(S, 3, 7); fin(S); ok(!al(S, 7) && al(S, 6), 'الأكثر اختيار بين القتلة'); }
{ const S = mk([M, D, H, C, C], { quiet: true }); to(S, 'NIGHT'); ok(E.task(S, S.players[0]) === 'suspect' && E.task(S, S.players[1]) === 'suspect' && E.task(S, S.players[2]) === 'ask', 'ليلة هادية: أسئلة المواطن'); pick(S, 1, 4); pick(S, 3, 1); fin(S); ok(S.players.every(p => p.alive) && S.players[2].res.length === 1, 'ليلة هادية: ما يطيح أحد والشايب يسأل'); to(S, 'NIGHT'); ok(E.task(S, S.players[0]) === 'kill', 'الليلة الثانية قتل'); }
{ const S = mk([M, D, H, C, C]); to(S, 'NIGHT'); const t = S.at; [1, 2, 3, 4, 5].forEach(i => pick(S, i, i === 1 ? 4 : i === 4 ? 1 : i === 2 ? 2 : 4)); now = t + 14900; E.tick(S, now); ok(S.phase === 'NIGHT', 'ما ينتهي قبل ١٥ ثانية'); now = t + 15000; E.tick(S, now); ok(S.phase === 'DAWN', 'ينتهي بعد ١٥ لو اختاروا كلهم'); }
{ const S = mk([M, D, H, C, C]); to(S, 'NIGHT'); [1, 2, 3, 4].forEach(i => pick(S, i, 'none')); now = S.at + 16000; E.tick(S, now); ok(S.phase === 'NIGHT', 'واحد ما اختار: يستمر'); E.setOnline(S, 'p5', false, now); E.tick(S, now); ok(S.phase === 'DAWN', 'والمنقطع ما يوقفهم'); }

sec('القنّاص والمزوّر والعمدة والمهبول');
{ const S = mk([M, D, H, SN, C, C, C, C]); to(S, 'NIGHT'); pick(S, 4, 1); fin(S); ok(!al(S, 1) && al(S, 4) && S.win.team === 'town', 'أصاب القاتل'); fin(S); ok(S.phase === 'GAME_OVER', 'وتنتهي'); }
{ const S = mk([M, D, H, SN, C, C, C, C]); to(S, 'NIGHT'); pick(S, 4, 5); fin(S); ok(!al(S, 5) && !al(S, 4), 'أصاب مواطن: يطلع معه'); }
{ const S = mk([M, D, H, SN, C, C, C, C]); to(S, 'NIGHT'); pick(S, 4, 5); pick(S, 2, 5); pick(S, 1, 5); fin(S); ok(al(S, 5) && al(S, 4) && S.players[3].shots === 0, 'الدكتور أنقذه من القتل والطلقة، والطلقة راحت'); to(S, 'NIGHT'); ok(E.task(S, S.players[3]) === 'suspect', 'طلقة وحدة بس'); }
{ const S = mk([M, D, H, SN, J, C, C, C]); to(S, 'NIGHT'); pick(S, 4, 5); fin(S); ok(!al(S, 5) && al(S, 4) && !S.win, 'أصاب المهبول: القنّاص يبقى والمهبول ما يفوز'); }
{ const S = mk([M, D, H, SN, C, C, C, C]); to(S, 'NIGHT'); pick(S, 1, 4); pick(S, 4, 1); fin(S); ok(!al(S, 4) && !al(S, 1) && S.win.team === 'town', 'انقتل القنّاص وطلقته تنحسب'); }
{ const S = mk([FO, M, D, H, J, C, C, C, C]); to(S, 'NIGHT'); pick(S, 4, 1); fin(S); ok(S.players[3].res[0].maf === false, 'المزوّر يطلع «ليس مافيا»'); to(S, 'NIGHT'); pick(S, 4, 5); fin(S); ok(S.players[3].res[1].maf === false, 'المهبول «ليس مافيا»'); }
{ const S = mk([M, D, H, MY, C, C, C, C]); to(S, 'DISCUSSION'); ok(E.act(S, 'p5', { a: 'mayor' }, now) && !S.players[4].openMayor && S.notes.p5, 'غير العمدة ما ينكشف'); ok(E.act(S, 'p4', { a: 'mayor' }, now) && !E.act(S, 'p4', { a: 'mayor' }, now), 'العمدة مرة وحدة'); ok(E.pub(S, now).players[3].mayor === 1, 'وينعلن'); to(S, 'VOTING'); vote(S, 4, 1); vote(S, 1, 5); fin(S); ok(!al(S, 1), 'صوته بصوتين'); }
{ const S = mk([M, D, H, J, C, C, C, C]); to(S, 'VOTING'); vote(S, 1, 4); fin(S); ok(S.win.team === 'jester' && S.phase === 'VOTE_RESULT', 'المهبول فاز'); to(S, 'GAME_OVER'); }
{ const S = mk([M, D, H, J, C, C, C, C]); to(S, 'NIGHT'); pick(S, 1, 4); fin(S); ok(!S.win && !al(S, 4), 'المهبول انقتل بالليل: ما يفوز'); }

sec('التصويت');
{ const S = mk([M, D, H, C, C]); to(S, 'VOTING'); vote(S, 2, 1); vote(S, 3, 1); vote(S, 1, 2); fin(S); ok(!al(S, 1) && S.stage === 'word', 'الأعلى يطلع'); ok(!E.pub(S, now).players[0].role, 'دوره مخفي وقت الكلمة الأخيرة'); fin(S); ok(E.pub(S, now).players[0].role === M && S.stage === 'role', 'ثم ينكشف'); fin(S); ok(S.phase === 'GAME_OVER' && S.win.team === 'town', 'وفازوا المواطنين'); }
{ const S = mk([M, D, H, C, C], { reveal: false }); to(S, 'VOTING'); vote(S, 2, 4); fin(S); fin(S); ok(S.phase === 'NIGHT' && !E.pub(S, now).players[3].role, 'كشف الدور مقفل'); }
{ const S = mk([M, D, H, C, C]); to(S, 'VOTING'); vote(S, 1, 2); vote(S, 2, 1); fin(S); ok(S.phase === 'RUNOFF' && S.cands.join() === 'p1,p2', 'تعادل ← إعادة'); ok(!vote(S, 3, 4), 'الإعادة بين المتعادلين بس'); vote(S, 1, 2); vote(S, 2, 1); fin(S); ok(S.phase === 'VOTE_RESULT' && !S.lastVote.out && S.players.every(p => p.alive), 'تعادل ثاني: ما يطلع أحد'); }
{ const S = mk([M, D, H, C, C]); to(S, 'VOTING'); vote(S, 1, 2); vote(S, 2, 'none'); fin(S); ok(S.phase === 'VOTE_RESULT' && !S.lastVote.out, '«ما أصوّت» متعادل: ما يطلع أحد'); }
{ const S = mk([M, D, H, C, C]); to(S, 'VOTING'); fin(S); ok(S.stage === 'none' && !S.lastVote.out, 'ما صوّت أحد'); }
{ const S = mk([M, D, H, C, C]); to(S, 'VOTING'); ok(!vote(S, 1, 1), 'ما يصوّت على نفسه'); vote(S, 1, 2); vote(S, 1, 3); ok(S.votes.p1 === 'p3', 'يغيّر صوته'); ok(!JSON.stringify(E.view(S, 'p2', now)).includes('"p1":"p3"'), 'الأصوات سرية'); }

sec('الفوز');
{ const S = mk([M, D, H, C, C]); S.players[3].alive = false; S.players[4].alive = false; ok(!E.winner(S), '١ ضد ٢: تستمر'); S.players[2].alive = false; ok(E.winner(S).team === M, '١ ضد ١: مافيا'); S.players[0].alive = false; ok(E.winner(S).team === 'town', 'بدون قاتل: المواطنين'); }
{ const S = mk([M, D, H, C, C]); to(S, 'NIGHT'); pick(S, 1, 2); fin(S); to(S, 'NIGHT'); fin(S); to(S, 'VOTING'); S.players[4].alive = false; vote(S, 1, 3); fin(S); ok(S.win && S.win.team === M, 'الخروج بالتصويت يفوّز المافيا'); }

sec('الصلاحيات والتكرار');
{ const S = mk([M, D, H, C, C]); ok(!E.act(S, 'p1', { a: 'pick', to: 'p2', pn: S.pn }, 0), 'اختيار قبل الليل'); to(S, 'NIGHT'); const pn = S.pn; ok(!E.act(S, 'p1', { a: 'pick', to: 'p2' }, now) && !E.act(S, 'p1', { a: 'pick', to: 'p2', pn: pn - 1 }, now), 'رسالة مرحلة قديمة'); ok(!E.act(S, 'p99', { a: 'pick', to: 'p2', pn }, now), 'مجهول'); ok(pick(S, 1, 4) && !pick(S, 1, 4), 'التكرار ما ينفّذ مرتين'); pick(S, 1, 99); ok(S.picks.p1 === 'p4', 'هدف غير موجود'); fin(S); ok(!vote(S, 4, 1) && !E.act(S, 'p2', { a: 'endtalk', pn: S.pn }, now), 'ميت/غير مضيف'); to(S, 'DISCUSSION'); const e = S.ends; E.act(S, 'p1', { a: 'extend' }, now); E.act(S, 'p1', { a: 'extend' }, now + 50); ok(S.ends === e + 60000, 'تمديد مكرر = مرة'); to(S, 'VOTING'); ok(!vote(S, 4, 1), 'الشبح ما يصوّت'); }
{ const S = mk([M, D, H, C, C]); to(S, 'NIGHT'); pick(S, 1, 4); fin(S); to(S, 'NIGHT'); ok(E.task(S, S.players[3]) === 'ghost' && pick(S, 4, 1), 'الشبح يتوقع'); const gv = E.view(S, 'p4', now); ok(!gv.players.some(p => p.role && p.id !== 'p4'), 'وما تنكشف له أدوار'); fin(S); ok(S.players[3].gp === 1, 'وياخذ نقطة'); }

sec('الانقطاع');
{ const S = mk([M, D, H, C, C]); to(S, 'NIGHT'); E.setOnline(S, 'p4', false, now); ok(!E.pub(S, now).players[3].off, 'بالليل ما ينعلن انقطاعه'); to(S, 'DISCUSSION'); ok(E.pub(S, now).players[3].off && !E.act(S, 'p1', { a: 'evict', id: 'p4' }, now), 'مرحلة وحدة ما تكفي'); fin(S); ok(E.act(S, 'p1', { a: 'evict', id: 'p4' }, now) && !al(S, 4), 'بعد مرحلتين كاملتين يخرج'); ok(!E.act(S, 'p1', { a: 'evict', id: 'p5' }, now), 'المتصل ما ينطرد'); }
{ const S = mk([M, D, H, C, C]); to(S, 'NIGHT'); E.setOnline(S, 'p1', false, now); to(S, 'VOTING'); ok(S.host !== 'p1', 'المضيف انتقل ' + S.host); E.act(S, S.host, { a: 'evict', id: 'p1' }, now); ok(S.phase === 'GAME_OVER' && S.win.team === 'town', 'إخراج القاتل المنقطع يفحص الفوز'); }
{ const S = E.create(0); for (let i = 0; i < 5; i++) E.join(S, 'ل' + i, '', 0); E.setOnline(S, 'p1', false, 1000); E.tick(S, 30000); ok(S.host === 'p1', 'قبل ٣٠ ثانية'); E.tick(S, 31001); ok(S.host === 'p2', 'بعد ٣٠ ثانية للأقدم'); }

sec('جولة ثانية والمنتظرين');
{ const S = mk([M, D, H, C, C]); const j = E.join(S, 'متأخر', '', 0); ok(j.wait && E.view(S, j.id, 0).me.wait && !E.view(S, j.id, 0).me.role, 'الداخل متأخر ينتظر'); to(S, 'VOTING'); vote(S, 2, 1); vote(S, 3, 1); vote(S, 1, 4); fin(S); to(S, 'GAME_OVER'); const v = E.pub(S, now); ok(v.players.every(p => p.role) && v.nights.length && v.titles.length, 'النهاية تكشف الكل'); ok(!E.act(S, 'p2', { a: 'again' }, now) && E.act(S, 'p1', { a: 'again' }, now) && S.players.length === 6 && S.phase === 'ROLE_REVEAL' && S.players.every(p => p.alive && !p.shown), 'جولة ثانية ومعهم المتأخر'); }

sec('ألعاب عشوائية كاملة + فحص التسريب بكل خطوة');
let games = 0, wins = {};
for (let g = 0; g < 600; g++) {
  const N = 5 + g % 12, S = E.create(0); for (let i = 0; i < N; i++) E.join(S, 'ل' + i, '', 0); const r = E.rand, ex = Object.keys(E.EXTRAS);
  if (g % 2) for (let k = 0; k < 2; k++) E.act(S, 'p1', { a: 'set', k: 'extra', v: ex[r(4)] }, 0); if (g % 3 === 0) E.act(S, 'p1', { a: 'set', k: 'killers', v: 1 + r(E.maxKillers(N)) }, 0); if (g % 5 === 0) E.act(S, 'p1', { a: 'set', k: 'reveal', v: false }, 0);
  now = 0; E.start(S, now); let steps = 0;
  while (S.phase !== 'GAME_OVER' && steps++ < 30000) {
    const a = S.players[r(N)], t = r(6) ? 'p' + (1 + r(N)) : 'none';
    E.act(S, a.id, { a: S.phase === 'NIGHT' ? 'pick' : S.phase === 'ROLE_REVEAL' ? 'knew' : S.phase === 'DISCUSSION' ? (r(5) ? 'mayor' : 'endtalk') : 'vote', to: t, pn: S.pn }, now);
    if (!r(40)) E.setOnline(S, a.id, !a.on, now); now += r(1500); E.tick(S, now);
    if (steps % 7 === 0) S.players.forEach(p => { const v = E.view(S, p.id, now), maf = E.team(p) === 'mafia';
      v.players.forEach(q => { const real = E.by(S, q.id); if (q.role && !(real.shown || S.phase === 'GAME_OVER')) { ok(false, 'تسريب دور'); } });
      if (!maf && v.me.partners.length) ok(false, 'شركاء لغير المافيا'); if (maf && v.me.partners.some(x => E.team(E.by(S, x.id)) !== 'mafia')) ok(false, 'شريك غلط'); if (S.phase !== 'GAME_OVER' && (v.nights || v.win || v.ballots)) ok(false, 'سجل قبل النهاية'); if (S.phase === 'NIGHT' && (v.voted != null || v.players.some(q => q.off))) ok(false, 'الليل يسرّب'); });
  }
  if (S.phase === 'GAME_OVER') { games++; wins[S.win.team] = (wins[S.win.team] || 0) + 1; }
}
ok(games === 600, 'كل الألعاب انتهت ' + games); console.log('   فوز:', JSON.stringify(wins));
console.log(f ? 'FAILS ' + f : 'ALL OK (' + n + ' فحص)'); process.exit(f ? 1 : 0);
