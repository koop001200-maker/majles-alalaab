// طلب نسخة 1.11: «اذا تقدر تعرف الاسم اذا هو ذكر او انثى وتكتب لها او له كل شيء مؤنث او مذكر… من ضمنها يصير شيخة المجلس»
// MAJLIS_G (js/majlis-gender.js) يخمّن من الاسم، وزر 👨/👩 (👬/👭 للفرق) جنب كل اسم بتجهيز البطولة يصحّح التخمين ويحفظه (majlis_gender)
// الطريق الحقيقي: الرئيسية ← شاشة البداية ← «🏆 بطولة المجلس» (بدون majlis_started)
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const fresh = async (w, h, o) => {
    o = o || {};
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    await c.addInitScript(() => { try { localStorage.setItem('majlis_fam_snd', '0'); } catch (e) {} });
    if (o.dark) await c.addInitScript(() => { try { localStorage.setItem('majlis_dark', '1'); } catch (e) {} });
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(700);
    return [c, p];
  };
  const T = p => p.textContent('#fambox');
  const sp = s => String(s).replace(/\s+/g, ' ');
  const playBack = async p => { await p.click('[data-f=play]'); await p.waitForTimeout(900); await p.goBack(); await p.waitForTimeout(700); };
  const rank = async (p, order) => { for (const i of order) { await p.click('[data-fw="' + i + '"]'); await p.waitForTimeout(60); } };
  const nextAll = async p => { for (let i = 0; i < 4 && await p.locator('#fambox [data-f=next]').count(); i++) { await p.click('#fambox [data-f=next]'); await p.waitForTimeout(250); } };
  const confirm = async (p, order) => { await playBack(p); await rank(p, order); await p.click('[data-f=famok]'); await p.waitForTimeout(250); };
  const gen = (p, i) => p.evaluate(i => { const x = document.querySelector('#fambox [data-fgen="' + i + '"]'); return x ? { t: x.textContent, on: x.getAttribute('aria-pressed'), l: x.getAttribute('aria-label') } : null; }, i);
  const open = async p => { await p.keyboard.press('Enter'); await p.waitForTimeout(500); };
  const startT = async (p, o) => {
    if (await p.isChecked('[data-f-ev]')) await p.uncheck('[data-f-ev]');
    if (o && o.games) {
      for (const h of await p.$$eval('#fambox [data-fg][aria-pressed="true"]', l => l.map(x => x.getAttribute('data-fg')))) await p.click('#fambox [data-fg="' + h + '"]');
      for (const h of o.games) await p.click('#fambox [data-fg="' + h + '"]');
    }
    await p.click('[data-f=start]'); await p.waitForTimeout(300);
  };

  // ===== 0) التخمين من الاسم (نفس الصفحة) =====
  {
    const [c, p] = await fresh(1366, 768);
    const g = await p.evaluate(() => {
      const one = ['نورة', 'سارة', 'مريم', 'العنود', 'هيا', 'أسماء', 'منى', 'فهد', 'سعود', 'حمزة', 'أسامة', 'علاء', 'مصطفى', 'عبدالله', 'طه', 'جود'].map(n => n + ':' + MAJLIS_G.of(n, false));
      const grp = ['البنات', 'الشباب', 'نورة وسارة', 'فهد ونورة', 'فريق الصقور', 'الأمهات'].map(n => n + ':' + MAJLIS_G.of(n, true));
      return one.concat(grp).join(' ') + ' | ' + [1, 2, 3, 11].map(MAJLIS_G.wins).join('،');
    });
    ok(g.includes('نورة:f') && g.includes('سارة:f') && g.includes('مريم:f') && g.includes('العنود:f') && g.includes('هيا:f') && g.includes('أسماء:f') && g.includes('منى:f'), 'girls\' names → feminine');
    ok(g.includes('فهد:m') && g.includes('سعود:m') && g.includes('حمزة:m') && g.includes('أسامة:m') && g.includes('علاء:m') && g.includes('مصطفى:m') && g.includes('عبدالله:m') && g.includes('طه:m'), 'boys\' names (incl. حمزة/أسامة/علاء/مصطفى) → masculine');
    ok(g.includes('البنات:fp') && g.includes('نورة وسارة:fp') && g.includes('الأمهات:fp') && g.includes('الشباب:mp') && g.includes('فهد ونورة:mp') && g.includes('فريق الصقور:mp'), 'teams: girls\' groups → feminine plural, others → plural');
    ok(g.includes('فوز واحد،فوزين،3 انتصارات،11 فوز'), 'wins wording: فوز واحد · فوزين · 3 انتصارات · 11 فوز');
    await c.close();
  }

  // ===== 1) أشخاص: زر 👨/👩 جنب الاسم، يتحدث مع الكتابة، والتصحيح ينحفظ ويغلب التخمين =====
  {
    const [c, p] = await fresh(1920, 1080);
    await open(p);
    await p.click('[data-f-kind=players]'); await p.waitForTimeout(150);
    await p.fill('[data-ft="0"]', 'نورة'); await p.fill('[data-ft="1"]', 'حمزة'); await p.waitForTimeout(100);
    let a = await gen(p, 0), z = await gen(p, 1);
    ok(a && a.t === '👩' && a.on === 'true' && z && z.t === '👨' && z.on === 'false', 'players setup: a toggle next to each name — نورة 👩, حمزة 👨 (live while typing)');
    ok(/بنت/.test(a.l) && /ولد/.test(z.l), 'the toggles say what they mean (aria-label)');
    ok((await T(p)).includes('نخاطب كل لاعب بالمذكر أو المؤنث'), 'one short line explains the toggle');
    await p.fill('[data-ft="0"]', 'جود'); await p.waitForTimeout(100);
    a = await gen(p, 0); ok(a.t === '👨', 'جود (could be either) → guessed 👨');
    await p.click('[data-fgen="0"]'); await p.waitForTimeout(100);
    a = await gen(p, 0); const st = await p.evaluate(() => localStorage.getItem('majlis_gender'));
    ok(a.t === '👩' && a.on === 'true' && /"جود":"f"/.test(st || ''), 'one tap → 👩, saved in majlis_gender ' + st);
    ok(await p.inputValue('[data-ft="0"]') === 'جود', 'tapping the toggle keeps the typed name');
    await startT(p);
    // لعبة ١: حمزة الأول
    await confirm(p, [1, 0]);
    let t = sp(await T(p)); ok(t.includes('حمزة فاز!') && !t.includes('حمزة فازت'), 'game 1: «حمزة فاز!» (ة at the end but a boy)');
    await p.click('#fambox [data-f=next]'); await p.waitForTimeout(300);
    t = sp(await T(p)); ok(t.includes('حمزة أول متصدر للبطولة'), 'standings: «حمزة أول متصدر للبطولة!»');
    await nextAll(p);
    // لعبة ٢: جود الأولى
    await confirm(p, [0, 1]);
    t = sp(await T(p)); ok(t.includes('جود فازت!'), 'game 2: «جود فازت!» (the saved correction wins over the guess)');
    await nextAll(p);
    // لعبة ٣: جود ← التتويج
    await confirm(p, [0, 1]); await nextAll(p);
    ok(await p.locator('#famdlg.f-stage').count() === 1, 'last game → crowning stage');
    await p.click('#fambox [data-f=results]'); await p.waitForTimeout(300);
    t = sp(await p.textContent('#fambox h2'));
    ok(t.includes('جود — بطلة بطولة المجلس'), 'results: «جود — بطلة بطولة المجلس» (' + t + ')');
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    await p.click('#honorbtn'); await p.waitForTimeout(300);
    const kick = sp(await p.textContent('#honorbox .h-kick')), sub = sp(await p.textContent('#honorbox .h-sub'));
    ok(kick === 'شيخة المجلس', '«👑» window: «شيخة المجلس» (' + kick + ')');
    ok(sub.includes('بطلة بطولة المجلس'), 'and under the name: «🏆 بطلة بطولة المجلس» (' + sub + ')');
    await c.close();
  }

  // ===== 2) فرق: البنات بالمؤنث الجمع، والشباب بالجمع، و«نتوّج الحين» =====
  {
    const [c, p] = await fresh(1366, 768);
    await open(p);
    await p.fill('[data-ft="0"]', 'الشباب'); await p.fill('[data-ft="1"]', 'البنات'); await p.waitForTimeout(100);
    const a = await gen(p, 0), z = await gen(p, 1);
    ok(a.t === '👬' && z.t === '👭', 'teams setup: الشباب 👬, البنات 👭');
    await startT(p);
    await confirm(p, [1, 0]);
    let t = sp(await T(p)); ok(t.includes('البنات فازن!'), 'game 1: «البنات فازن!»');
    await p.click('#fambox [data-f=next]'); await p.waitForTimeout(300);
    t = sp(await T(p)); ok(t.includes('البنات أول متصدرات للبطولة'), 'standings: «البنات أول متصدرات للبطولة!»');
    await nextAll(p);
    await confirm(p, [1, 0]); await nextAll(p);
    t = sp(await T(p));
    ok(t.includes('البنات ضمنن اللقب') && t.includes('يلحقهن'), 'clinch question: «🔒 البنات ضمنن اللقب!… ما أحد يقدر يلحقهن»');
    await p.click('#fambox [data-f=crownnow]'); await p.waitForTimeout(400);
    await p.click('#fambox [data-f=results]'); await p.waitForTimeout(300);
    t = sp(await p.textContent('#fambox h2')); ok(t.includes('البنات — بطلات بطولة المجلس'), 'results: «البنات — بطلات بطولة المجلس»');
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    await p.click('#honorbtn'); await p.waitForTimeout(300);
    ok(sp(await p.textContent('#honorbox .h-kick')) === 'شيخات المجلس' && sp(await p.textContent('#honorbox .h-sub')).includes('بطلات بطولة المجلس'), '«👑» window: «شيخات المجلس» + «بطلات بطولة المجلس»');
    await c.close();
  }
  {
    const [c, p] = await fresh(1366, 768);
    await open(p);
    await p.fill('[data-ft="0"]', 'الصقور'); await p.fill('[data-ft="1"]', 'البنات');
    await startT(p);
    await confirm(p, [0, 1]);
    ok(sp(await T(p)).includes('الصقور فازوا!'), 'a boys\' team: «الصقور فازوا!»');
    await c.close();
  }

  // ===== 3) خمّن داخل البطولة: «يا نورة لفّي وجهك» / «يا بنات لفّن وجيهكن» =====
  for (const o of [{ players: true, n: ['نورة', 'فهد'], want: { 'نورة': 'يا نورة لفّي وجهك', 'فهد': 'يا فهد لف وجهك' } }, { n: ['الشباب', 'البنات'], want: { 'البنات': 'يا بنات لفّن وجيهكن', 'الشباب': 'يا شباب لفّوا وجيهكم' } }]) {
    const [c, p] = await fresh(1366, 768);
    await open(p);
    if (o.players) await p.click('[data-f-kind=players]');
    await p.fill('[data-ft="0"]', o.n[0]); await p.fill('[data-ft="1"]', o.n[1]);
    await startT(p, { games: ['khammen.html', 'min-akoon.html', 'rattebha.html'] });
    await p.click('[data-f=play]'); await p.waitForTimeout(1800);
    const g = p.frames().find(x => x !== p.mainFrame() && /khammen/.test(x.url()));
    ok(!!g, (o.players ? 'players' : 'teams') + ': khammen opened inside the tournament');
    if (g) {
      await g.click('[data-ui=quick]'); await g.waitForFunction(() => /وجه|وجيه/.test((document.querySelector('.instr') || {}).textContent || ''), null, { timeout: 8000 }).catch(() => {});
      const ins = sp(await g.textContent('.instr').catch(() => ''));
      const who = Object.keys(o.want).find(n => ins.includes(n.replace(/^ال/, '')));
      ok(who && ins.includes(o.want[who]), 'khammen hand-off speaks to ' + who + ': «' + ins.slice(0, 60) + '»');
    }
    await c.close();
  }

  // ===== 4) الجوال: الزر ما يضغط خانة الاسم ولا يطلع برا الشاشة (فاتح + ليلي) =====
  for (const o of [{ w: 390, h: 844 }, { w: 390, h: 844, dark: true }, { w: 844, h: 390 }]) {
    const [c, p] = await fresh(o.w, o.h, { dark: o.dark });
    await open(p);
    const m = await p.evaluate(() => [...document.querySelectorAll('#fambox .f-tn')].map(s => { const i = s.querySelector('input').getBoundingClientRect(), g = s.querySelector('.f-gen').getBoundingClientRect(), cs = getComputedStyle(s.querySelector('.f-gen')); return { iw: Math.round(i.width), gl: Math.round(g.left), gr: Math.round(g.right), gw: Math.round(g.width), bg: cs.backgroundColor }; }));
    ok(m.length >= 2 && m.every(x => x.iw >= 100 && x.gl >= 0 && x.gr <= o.w && x.gw >= 30), o.w + 'x' + o.h + (o.dark ? ' dark' : '') + ': name box ≥100px wide, toggle on screen ' + JSON.stringify(m[0]));
    if (o.dark) ok(m.every(x => x.bg !== 'rgb(255, 255, 255)'), 'dark: the toggle is not a white box');
    await c.close();
  }

  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(f ? f + ' failed' : 'all passed'); process.exit(f ? 1 : 0);
})();
