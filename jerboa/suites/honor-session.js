// 👑 شيخ المجلس (كان «بطل المجلس» — نسخة 0.87): للجلسة بس (بدون أسبوع/شهر) ومقسوم 👥 فرق / 🙋 لاعبين
// الجلسة = الألعاب المتتالية بدون فجوة أكثر من ٤ ساعات، أو من ضغطة «جلسة جديدة»
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
const H = 36e5;
const seed = (recs) => { localStorage.setItem('majlis_honor', JSON.stringify(recs)); localStorage.removeItem('majlis_honor_sess'); };
const mk = (g, gn, rows, hAgo, team) => { const r = { date: new Date(Date.now() - hAgo * 36e5).toISOString(), kind: 'game', game: g, gname: gn, uid: g + hAgo, sig: g + hAgo, winner: rows.filter(x => x.r === 1).map(x => x.n).join(' و '), rows, awards: [] }; if (team != null) r.team = team; return r; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(() => { try { sessionStorage.setItem('majlis_started', '1'); localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1', JSON.stringify({ plan: 'month', at: Date.now(), until: Date.now() + 9e11, name: '' })); } catch (e) {} });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(500);
  const T = (rows) => rows; // للقراءة
  const recs = [
    mk('cn', 'كود نيمز', T([{ n: 'فريق قديم', s: 9, r: 1 }, { n: 'الصقور', s: 2, r: 2 }]), 50),            // جلسة قديمة (قبل يومين): ما تنعرض
    mk('mak', 'من أنا؟', T([{ n: 'الصقور', s: 20, r: 1 }, { n: 'النخيل', s: 14, r: 2 }]), 3.5, true),
    mk('br', 'برا السالفة', T([{ n: 'فهد', s: 5, r: 1 }, { n: 'نورة', s: 3, r: 2 }, { n: 'سعد', s: 1, r: 3 }]), 3),   // بدون team → لاعبين
    mk('hu', 'حروف وألوف', T([{ n: 'الصقور', s: 3, r: 1 }, { n: 'النخيل', s: 1, r: 2 }]), 2),           // بدون team → فرق
    mk('kh', 'خمّن وش هو؟', T([{ n: 'نورة', s: 60, r: 1 }, { n: 'فهد', s: 40, r: 2 }]), 1, false),
    mk('rt', 'رتّب وفوز', T([{ n: 'فهد', s: 30, r: 1 }, { n: 'نورة', s: 10, r: 2 }]), 0.5, false),        // رتّبها وضع لاعب ضد لاعب
    { date: new Date(Date.now() - 0.2 * H).toISOString(), who: 'players', winner: 'فهد', teams: ['فهد', 'نورة'], games: ['برا السالفة'] }, // بطولة لاعبين
  ];
  await p.evaluate(seed, recs);
  const open = async () => { await p.evaluate(() => { const d = document.getElementById('honordlg'); if (!d.hidden) document.querySelector('#honorbox [data-h=close]').click(); }); await p.evaluate(() => { document.getElementById('honorbtn').hidden = false; }); await p.click('#honorbtn'); await p.waitForTimeout(250); };
  const box = () => p.textContent('#honorbox');
  await open();
  // 1.07: الواجهة = الشيخ بس، والباقي ورا «📊 إحصائيات»
  const hero = () => p.evaluate(() => (document.querySelector('#honorbox .f-big') || {}).textContent || '');
  let t = await box();
  ok(await hero() === 'فهد' && /فوزين من 3 ألعاب · 🏆 بطل البطولة/.test(t), 'main view: the sheikh = فهد (latest kind: players), 2 wins of 3 + won the tournament — ' + t.replace(/\s+/g, ' '));
  ok(/👥 شيخ الفرق: الصقور/.test(t), 'main view: one small line for the other kind\'s sheikh (teams: الصقور)');
  ok(!(await p.$('#honorbox [data-hk]')) && !(await p.$('#honorbox .f-board')) && !(await p.$('#honorbox [data-h=new]')) && !/الترتيب|آخر الفايزين|هذي الجلسة/.test(t), 'main view: no tabs, rankings, lists or session info');
  ok(await p.$('#honorbox.h-main [data-h=stats]') && (await p.textContent('#honorbox [data-h=stats]')).trim() === '📊 إحصائيات', 'small «📊 إحصائيات» button at the bottom');
  ok(await p.evaluate(() => { const b = document.querySelector('#honorbox [data-h=stats]'), last = [...document.querySelectorAll('#honorbox button')].pop(), go = document.querySelector('#honorbox [data-h=close]'); return last === b && b.getBoundingClientRect().height < go.getBoundingClientRect().height && b.getBoundingClientRect().top > go.getBoundingClientRect().bottom; }), '…it is the last thing, smaller than «تم» and under it');
  ok(await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-h') === 'close'), 'remote: focus starts on «تم»');
  await p.focus('#honorbox [data-h=stats]'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-h') === 'main'), 'remote: OK on «📊 إحصائيات» opens the stats, focus on «👑 رجوع للشيخ»');
  t = await box();
  ok(!/الأسبوع|الشهر|كل الوقت/.test(t) && !(await p.$('#honorbox [data-hp]')), 'no week / month / all-time tabs');
  ok(await p.$('#honorbox [data-hk=teams]') && await p.$('#honorbox [data-hk=players]'), 'teams / players tabs exist');
  ok(await p.getAttribute('#honorbox [data-hk=players]', 'aria-pressed') === 'true', 'opens on the kind of the latest result (players tournament)');
  ok(/هذي الجلسة من الساعة .* · 5 ألعاب · بطولة/.test(t), 'shows when the session started + 5 games · 1 tournament: ' + (t.match(/🕘.*?بطولة/) || [''])[0]);
  ok(await hero() === 'فهد', 'players champion = فهد (2 wins: برا السالفة + رتّبها) — got ' + await hero());
  ok(!/الصقور|النخيل/.test(await p.textContent('#honorbox .f-board')), 'team names are not in the players ranking');
  ok(/بطولات المجلس بهالجلسة/.test(t) && /فهد/.test(t), 'players tournament shows under players');
  // الفرق
  await p.click('#honorbox [data-hk=teams]'); await p.waitForTimeout(150); t = await box();
  ok(await hero() === 'الصقور', 'teams champion = الصقور (من أنا؟ + حروف وألوف) — got ' + await hero());
  ok(!/فريق قديم/.test(t), 'a game from two days ago (old session) is not counted');
  ok(!/فهد|نورة|سعد/.test(await p.textContent('#honorbox .f-board')), 'player names are not in the teams ranking');
  ok(/شيخ الجلسة/.test(t), 'teams hero says «شيخ الجلسة»');
  // بالريموت: OK على تبويب يبدّل والتركيز يبقى عليه
  await p.focus('#honorbox [data-hk=players]'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => document.activeElement.getAttribute('data-hk') === 'players' && document.activeElement.getAttribute('aria-pressed') === 'true'), 'remote: OK switches tab and focus stays on it');
  // جلسة جديدة: ضغطتين
  await p.click('#honorbox [data-h=new]'); await p.waitForTimeout(120);
  ok(/اضغط مرة ثانية/.test(await box()) && await hero() === 'فهد', 'first press only arms «جلسة جديدة»');
  await p.click('#honorbox [data-h=new]'); await p.waitForTimeout(150); t = await box();
  ok(/جلسة جديدة — تبدأ مع أول لعبة/.test(t) && !(await p.$('#honorbox .f-big')), 'second press starts an empty session');
  ok((await p.evaluate(() => JSON.parse(localStorage.getItem('majlis_honor')).length)) === recs.length, 'old results stay saved (only hidden)');
  // نتيجة جديدة بعد «جلسة جديدة» تنعرض لحالها
  await p.evaluate(() => { const h = JSON.parse(localStorage.getItem('majlis_honor')); h.push({ date: new Date(Date.now() + 1000).toISOString(), kind: 'game', game: 'hu', gname: 'حروف وألوف', uid: 'hu-new', sig: 'x', winner: 'النخيل', rows: [{ n: 'النخيل', s: 3, r: 1 }, { n: 'الصقور', s: 2, r: 2 }], awards: [] }); localStorage.setItem('majlis_honor', JSON.stringify(h)); });
  await open();
  ok(await hero() === 'النخيل' && !/شيخ اللاعبين/.test(await box()), 'after a new session the new game\'s winner is the sheikh (' + await hero() + ')');
  await p.click('#honorbox [data-h=stats]'); await p.waitForTimeout(150); t = await box();
  ok(/· لعبة وحدة/.test(t), 'stats: only the new game counts');
  await p.click('#honorbox [data-h=main]'); await p.waitForTimeout(150);
  ok(await hero() === 'النخيل' && await p.$('#honorbox.h-main'), '«👑 رجوع للشيخ» goes back to the sheikh');
  // فجوة أكثر من ٤ ساعات = جلسة جديدة تلقائياً
  await p.evaluate(seed, [mk('hu', 'حروف وألوف', [{ n: 'الصقور', s: 3, r: 1 }, { n: 'النخيل', s: 1, r: 2 }], 5)]);
  await open();
  ok(/ما فيه شيخ بعد/.test(await box()) && !(await p.$('#honorbox .f-big')) && !(await p.$('#honorbox [data-h=stats]')), 'last game more than 4h ago → new empty session: «ما فيه شيخ بعد», no stats button');
  await p.screenshot({ path: (process.env.S || '/tmp') + '/honor_session.png' });
  await p.close();
  // التسجيل من داخل لعبة: يحفظ فرق/لاعبين
  const g = await ctx.newPage(); g.on('pageerror', e => errs.push(e.message));
  await g.goto('file://' + R + '/khammen.html'); await g.waitForTimeout(500);
  const kinds = await g.evaluate(() => { localStorage.removeItem('majlis_honor'); const H = MAJLIS_HONOR, st = [{ name: 'أ', score: 5 }, { name: 'ب', score: 2 }];
    H.record({ game: 'kh', uid: 'kh1', team: true, standings: st }); H.record({ game: 'kh', uid: 'kh2', team: false, standings: st }); H.record({ game: 'br', uid: 'br1', standings: st }); H.record({ game: 'cn', uid: 'cn1', standings: st }); H.record({ game: 'rt', uid: 'rt1', team: false, standings: st });
    return JSON.parse(localStorage.getItem('majlis_honor')).map(r => r.game + ':' + r.team).join(' '); });
  ok(kinds === 'kh:true kh:false br:false cn:true rt:false', 'MAJLIS_HONOR.record stores team/players: ' + kinds);
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(f ? 'FAILS ' + f : 'ALL OK'); process.exit(f ? 1 : 0);
})();
