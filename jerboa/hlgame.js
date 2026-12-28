/* «فوق ولا تحت؟» لعبة كاملة من طريق المستخدم: الرئيسية ← لعب حر ← لمّة ← الإعدادات ← جوالات بالرابط ← ٣ جولات ← النهاية.
   النقاط تنحسب هنا بحاسبة مستقلة وتتقارن بالمضيف والجوالات، وكل رسالة تطلع من المضيف تتسجل ونفحص إن الرقم المخفي ما يطلع قبل الكشف. */
const R = process.env.JROOT || require('path').resolve(__dirname, '..'), { chromium } = require('playwright'), HL = require(R + '/js/jw-hl.js');
const NAMES = ['فهد', 'نورة', 'سعود', 'ريم', 'أبو خالد', 'سارة', 'تركي', 'هند', 'ماجد', 'لمى', 'بدر', 'جود', 'راكان', 'دانة', 'أم سعد', 'عبدالرحمن الطويل'];
let seed = +process.env.SEED || Date.now() % 1e6; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
/* الحاسبة المستقلة (مكتوبة من نص القوانين، ما تستخدم المحرّك) */
function cmpPts(o, right, sure) { let d = 0; if (right) { o.run++; d = 10 + (sure ? 10 : 0) + (o.run > 5 ? 10 : o.run > 2 ? 5 : 0); } else { o.run = 0; if (sure) d = -10; } const b = o.tot; o.tot = Math.max(0, b + d); return d; }
function closePts(L, v) { const s = [...new Set(L.map(x => Math.abs(x.x - v)))]; return L.map(x => { const e = Math.abs(x.x - v), better = L.filter(y => Math.abs(y.x - v) < e).length; return better === 0 ? 30 : L.length === 2 ? 0 : better === 1 ? 20 : better === 2 ? 10 : 0; }); }
/* رقم كامل مو جزء من غيره («5 آيات» داخل «15 آيات») */
const shows = (t, h) => new RegExp('(^|[^\\d,.])' + h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^\\d])').test(t);
async function play({ n, teams = 0, refresh = false, again = false }) {
  let f = 0, cnt = 0; const ok = (c, m, quiet) => { cnt++; if (!c) f++; if (!c || !quiet) console.log(c ? 'ok  ' : 'FAIL', m); }, errs = [], reqs = [];
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce', hasTouch: true }); c.setDefaultTimeout(9000);
  await c.addInitScript(() => { try { localStorage.setItem('majlis_fam_snd', '0'); } catch (e) {} const O = window.BroadcastChannel; if (!O) return; const pm = O.prototype.postMessage; window.__out = []; O.prototype.postMessage = function (m) { if (m && m.to) window.__out.push({ at: Date.now(), m: JSON.parse(JSON.stringify(m)) }); return pm.call(this, m); }; });
  try {
    console.log('seed', seed, 'لاعبين', n, teams ? teams + ' فرق' : 'كل واحد لحاله');
    const tv = await c.newPage(); tv.on('pageerror', e => errs.push('tv: ' + e.message));
    await tv.goto('file://' + R + '/index.html?local=1'); await tv.waitForTimeout(500); await tv.click('#go').then(() => tv.click('#whoskip')); await tv.waitForTimeout(300); await tv.locator('a.game[href="jawlat.html"]').click(); await tv.waitForTimeout(1000); await require('./jwopen.js')(tv);
    let fr = tv.frame({ name: 'majlis-play' }); await fr.waitForFunction(() => window.HL_DATA && JW_HOST.core.plan().includes('hl'));
    ok(await fr.evaluate(() => { const p = JW_HOST.core.plan(); return p.indexOf('hl') === p.indexOf('quick') + 1; }), 'اللعبة ضمن لمّة وبعد «سرعة البديهة»');
    // من الإعدادات: نخلي «فوق ولا تحت؟» بس (مثل المستخدم)
    await fr.evaluate(() => { JW_HOST.core.ORDER.forEach(k => { if (k !== 'hl') JW_HOST.state().settings.off[k] = true; }); JW_HOST.core.save(); });
    await fr.evaluate(() => JW_HOST.act('settings')); ok(await fr.locator('[data-a=hlN][data-v="1"][aria-pressed=true]').count() === 1, 'الافتراضي: جولة وحدة'); await fr.evaluate(() => JW_HOST.act('hlN', '3')); /* ٣ جولات عشان نفحص السلسلة والرصيد بينها */ ok(await fr.locator('[data-a=gon][data-v=hl][aria-pressed=true]').count() === 1 && await fr.locator('[data-a=hlCat]').count() === 8, 'الإعدادات فيها اللعبة و٨ فئات', true); await fr.evaluate(() => JW_HOST.act('close'));
    await fr.evaluate(t => { const C = JW_HOST.core; C.setSolo(!t); if (t) { C.S().settings.teamsN = t; C.ensureTeams(); C.save(); } JW_HOST.render(); }, teams);
    const code = await fr.evaluate(() => JW_HOST.state().code), ph = [];
    const join = async i => { const p = await c.newPage(); await p.setViewportSize({ width: 360, height: 640 }); p.on('pageerror', e => errs.push('ph' + i + ': ' + e.message)); p.on('request', q => reqs.push(q.url())); await p.goto('file://' + R + '/jawlat.html?room=' + code + '&local=1&p=' + (i + 1)); await p.waitForSelector('#jn'); await p.fill('#jn', NAMES[i]); await p.click('#jf button[type=submit]'); await p.waitForFunction(() => JW_PHONE.state()); return p; };
    for (let i = 0; i < n; i += 4) ph.push(...await Promise.all(NAMES.slice(i, Math.min(n, i + 4)).map((_, k) => join(i + k))));
    const S = () => fr.evaluate(() => { const s = JW_HOST.state(); return JSON.parse(JSON.stringify({ phase: s.phase, stage: s.stage, ri: s.ri, item: s.item, flash: s.flash, qa: s.qa, res: s.res, timer: s.timer, players: s.players, teams: s.teams, hlRes: s.hlRes })); });
    const until = (fn, a, t) => fr.waitForFunction(fn, a, { timeout: t || 15000, polling: 60 });
    ok((await S()).players.length === n, n + ' لاعبين داخل'); await fr.click('[data-a=start]');
    const ids = Object.fromEntries((await S()).players.map(p => [p.name, p.id])), O = NAMES.slice(0, n).map(nm => ({ nm, id: ids[nm], run: 0, tot: 0, sure: 0, ok: 0, q: 0 })), used = new Set(), revealAt = [], items = [], sent = {}; let noleak = 0;
    const reload = async (i, tag) => { await ph[i].waitForFunction(() => !HL_UI.state().pend); /* المضيف أكّد الجواب */ const v0 = await ph[i].evaluate(() => { const v = JW_PHONE.state(); return { n: v.me.name, sc: v.me.tscore, m: v.p && v.p.mine, k: v.p && v.p.k, ph: v.phase }; }); await ph[i].reload(); await ph[i].waitForFunction(() => window.JW_PHONE && JW_PHONE.state()); const v = await ph[i].evaluate(() => { const v = JW_PHONE.state(); return { n: v.me.name, sc: v.me.tscore, m: v.p && v.p.mine, k: v.p && v.p.k, ph: v.phase, w: v.p && v.p.wait, form: !!document.querySelector('#jf') }; }); ok(!v.form && v.n === v0.n && v.sc === v0.sc && (v.k !== v0.k || v.m === v0.m) && !v.w, 'تحديث الجوال بـ' + tag + ' يرجّع نفس اللاعب ونقاطه' + (v0.m ? ' وجوابه' : '') + (!v.form && v.n === v0.n && v.sc === v0.sc && (v.k !== v0.k || v.m === v0.m) && !v.w ? '' : ' قبل ' + JSON.stringify(v0) + ' بعد ' + JSON.stringify(v))); };
    for (let r = 0; r < 3; r++) {
      if (r) { await until(r => { const s = JW_HOST.state(); return s.ri === r && s.phase !== 'board'; }, r); }
      if (refresh && r === 1) await reload(0, 'الاستعداد');
      await until(() => JW_HOST.state().phase === 'play'); let s = await S(); const it = s.item; items.push(it);
      ok(it.st.length === 5 && it.st.filter(x => x.t === 'cmp').length === 4 && new Set(it.st.map(x => x.m)).size === 5 && new Set(it.st.map(x => x.cn)).size === 5 && it.st.slice(0, 4).every((x, i) => x.lvl === Math.min(3, 1 + r + [0, 0, 1, 2][i])), 'الجولة ' + (r + 1) + ': ٥ مواضيع مختلفة — ' + it.st.map(x => x.mt.n).join('، ') + ' (صعوبة ' + it.st.map(x => x.lvl) + ')'); const gain = Object.fromEntries(O.map(o => [o.nm, o.tot]));
      for (let q = 0; q < 5; q++) {
        await until(q => { const s = JW_HOST.state(); return s.phase === 'play' && s.stage === q && !s.flash; }, q); const st = it.st[q], mt = st.mt, hid = HL.fmt(st.b.v, mt);
        ok(!used.has(st.b.id) && (!st.a || !used.has(st.a.id)), 'ما يتكرر بند', true); used.add(st.b.id); if (st.a) used.add(st.a.id);
        await Promise.all(ph.map(p => p.waitForFunction(k => { const v = JW_PHONE.state(); return v.p && v.p.k === k && document.querySelector('.hlp-b,#hlv'); }, it.uid + '.' + q)));
        ok(!shows(await fr.evaluate(() => document.getElementById('app').innerText), hid) || (st.a && HL.fmt(st.a.v, mt) === hid), 'التلفزيون ما يعرض الرقم قبل الكشف', true);
        const one = ph[(q + r) % n], two = await one.evaluate(() => { const c = document.querySelectorAll('.hlp-c').length, b = [...document.querySelectorAll('.hlp-b,[data-p=hlsend]')].map(e => { const r = e.getBoundingClientRect(); return [r.height, r.bottom, r.width]; }), y = document.querySelector('.pbody'); return { c, b, sc: y.scrollHeight - y.clientHeight, w: document.documentElement.scrollWidth - innerWidth, h: innerHeight, t: document.body.innerText }; });
        ok(two.c === (st.t === 'cmp' ? 2 : 1) && two.b.every(x => (st.t !== 'cmp' || x[0] >= 64) && x[1] <= two.h) && two.sc <= 0 && two.w <= 0, 'الجوال ٣٦٠×٦٤٠: البطاقات والأزرار بدون تمرير ' + JSON.stringify([two.b, two.sc, two.w]), true); ok(!shows(two.t, hid) || (st.a && HL.fmt(st.a.v, mt) === hid), 'الجوال ما يعرض الرقم قبل الكشف', true);
        /* عدم التأثر: نغيّر كل السر عند المضيف (القيمة والاتجاه والتاريخ والمصدر والأسئلة الجاية والصعوبة) — رسالة كل جوال لازم تبقى نفسها حرف بحرف */
        const same = await fr.evaluate(q => { const C = JW_HOST.core, s = C.S(), it = s.item, keep = JSON.stringify(it), snap = () => { const n = Date.now; const t = n(); Date.now = () => t; try { return s.players.map(p => { const v = C.viewFor(p); delete v.left; delete v.now; /* ختم وقت لتزامن الخطفة */ return JSON.stringify(v); }); } finally { Date.now = n; } }, a = snap();
          it.st.forEach((x, i) => { if (i < q) return; x.lvl = 9; x.b.v = 7777777 + i; x.b.d = 'سر'; x.b.s = 'سر'; x.dir = -x.dir; if (i > q) { x.b.n = 'سر'; x.m = x.cn = 'سر'; x.mt = { n: 'سر' }; x.q = 'سر'; if (x.a) { x.a.n = 'سر'; x.a.v = 1; } } }); const b = snap(); s.item = JSON.parse(keep); return a.length > 0 && a.join() === b.join() && !/سر"|7777777/.test(b.join()); }, q);
        ok(same, 'رسالة الجوال ما تتأثر بالرقم المخفي ولا الاتجاه ولا الأسئلة الجاية', true); noleak += same ? 1 : 0;
        const skip = n > 2 && q === 2 ? (r + 1) % n : -1, A = [];
        if (refresh && r === 0 && q === 1) await reload(1, 'السؤال قبل الجواب');
        if (st.t === 'cmp') {
          await Promise.all(O.map(async (o, i) => { if (i === skip) { A[i] = null; return; } const good = rnd() < (i % 3 ? .85 : .65), v = good ? st.dir : -st.dir, sure = o.sure < 3 && rnd() < .3 ? 1 : 0, p = ph[i];
            if (sure) await p.click('[data-p=hlsure]'); if (rnd() < .3) { await p.click('[data-p=hlgo][data-v="' + -v + '"]'); } await p.click('[data-p=hlgo][data-v="' + v + '"]'); if (rnd() < .3) await p.evaluate(a => { for (let i = 0; i < 3; i++) JW_PHONE._send({ t: 'ans', q: a[0], v: a[1], sure: 1 }); }, [it.uid + '.' + q, v]); if (sure) o.sure++; A[i] = { v, sure }; }));
          if (refresh && r === 0 && q === 2) await reload(3, 'السؤال بعد الجواب');
        } else await Promise.all(O.map(async (o, i) => { const p = ph[i], x = mt.y ? st.b.v + Math.round((rnd() - .5) * 30) : Math.min(mt.u === '#' ? 114 : 1e15, Math.max(1, Math.round(st.b.v * (.5 + rnd())))); await p.fill('#hlv', i % 2 ? String(x) : String(x).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d])); ok((await p.locator('#hlread').textContent()).includes(mt.y ? String(x) : HL.read(x, mt)), 'يشوف الرقم المقروء قبل ما يرسل', true); await p.click('[data-p=hlsend]'); A[i] = { x }; sent[o.id + it.uid + '.' + q] = x; }));
        if (skip >= 0) { await until(m => JW_HOST.core.hlCount()[0] === m, n - 1); const got = await ph[skip].waitForFunction(m => (document.getElementById('hlgot') || {}).textContent === m, 'جاوب ' + (n - 1) + ' من ' + n).then(() => 1, () => 0); ok(got, 'الجوال يشوف «جاوب ' + (n - 1) + ' من ' + n + '» بس', true); ok(!(await S()).flash, 'ينتظر اللي ما جاوب', true); await fr.evaluate(() => JW_HOST.advance()); }
        await until(q => { const s = JW_HOST.state(); return s.stage === q && s.flash; }, q); s = await S(); revealAt[r * 5 + q] = s.flash.at;
        let exp; if (st.t === 'cmp') exp = O.map((o, i) => { o.q++; const right = !!A[i] && A[i].v === st.dir; if (right) o.ok++; return cmpPts(o, right, A[i] && A[i].sure); }); else { const L = A.map((a, i) => ({ i, x: a.x })); exp = closePts(L, st.b.v); O.forEach((o, i) => o.tot += exp[i]); }
        O.forEach((o, i) => { const h = s.flash.p[o.id]; ok(h && h.pts === exp[i] && h.tot === o.tot && (st.t !== 'cmp' || h.run === o.run), 'نقاط ' + o.nm + ' ج' + (r + 1) + ' س' + (q + 1) + ': ' + (h && [h.pts, h.tot, h.run]) + ' المتوقع ' + [exp[i], o.tot, o.run], true); });
        const w = ph[(q * 3 + r) % n], io = (q * 3 + r) % n; await w.waitForFunction(() => document.querySelector('.hlp-r')); const wt = await w.evaluate(() => document.querySelector('.hlp').innerText); ok(wt.includes(hid) && wt.includes(String(O[io].tot)) && (st.t !== 'cmp' || (exp[io] > 0 ? /✓ جبتها!/ : A[io] ? /✗ قريبة… بس لا/ : /ما جاوبت/).test(wt)), 'الجوال وقت الكشف: الرقم والنتيجة والرصيد', true);
        const tt = await fr.evaluate(() => document.getElementById('app').innerText); ok(tt.includes(hid) && tt.includes(st.b.d) && (st.t !== 'cmp' || (/✓/.test(tt) && /✗/.test(tt))), 'التلفزيون وقت الكشف: الرقم وتاريخه و✓/✗', true);
        if (refresh && r === 0 && q === 3) await reload(4, 'الكشف');
        await fr.evaluate(() => JW_HOST.advance());
      }
      await until(() => JW_HOST.state().phase === 'reveal'); s = await S(); O.forEach(o => ok(s.res.p[o.id] === o.tot - gain[o.nm], 'نقاط الجولة ' + o.nm, true));
      if (teams) s.teams.forEach((t, i) => { const ms = s.players.filter(p => p.team === i).map(p => O.find(o => o.id === p.id)); const a = Math.round(ms.reduce((x, o) => x + o.tot - gain[o.nm], 0) / ms.length); ok(s.res.t[i].pts === a, 'نقاط الفريق = متوسط أعضائه (' + s.res.t[i].pts + '/' + a + ')', true); });
      else s.players.forEach(p => ok(s.teams[p.team].score === O.find(o => o.id === p.id).tot, 'مجموع اللاعب', true));
      if (refresh && r === 0) await reload(5, 'ملخص الجولة'); await fr.evaluate(() => JW_HOST.advance()); await until(() => JW_HOST.state().phase === 'board'); if (refresh && r === 0) await reload(6, 'الترتيب');
      if (refresh && r === 1) { await fr.evaluate(() => location.reload()).catch(() => {}); await tv.waitForTimeout(900); fr = tv.frame({ name: 'majlis-play' }); await fr.waitForFunction(() => window.JW_HOST && JW_HOST.state()); if (await fr.locator('[data-a=resume]').count()) await fr.click('[data-a=resume]'); ok((await S()).players.length === n && (await S()).ri === 1, 'تحديث التلفزيون: اللعبة ترجع مكانها'); await fr.waitForFunction(m => JW_HOST.state().players.filter(p => p.online).length === m, n); }
      if (JSON.stringify(await fr.evaluate(() => JW_HOST.state().phase)) === '"board"') await fr.evaluate(() => JW_HOST.advance());
    }
    await until(() => JW_HOST.state().phase === 'final'); if (refresh) await reload(7, 'النهاية');
    const T = await fr.evaluate(() => JW_HOST.core.hlTitles()), pc = O.map(o => o.ok / o.q); ok(T[0] && T[0][1] === 'الموسوعة' && Math.abs(O.find(o => o.nm === T[0][2]).ok / 12 - Math.max(...pc)) < 1e-9, 'الألقاب: ' + T.map(x => x[1] + ' ' + (x[1] === 'أصعب سؤال' ? '' : x[2]) + ' ' + x[3]).join(' · ')); ok(!T.some(x => /undefined|NaN/.test(x.join())), 'ألقاب نظيفة', true);
    ok(await fr.locator('.award', { hasText: 'الموسوعة' }).count() === 1, 'شاشة النهاية تعرض الألقاب');
    // ===== السرية: كل رسالة طلعت من المضيف =====
    { const out = await fr.evaluate(() => window.__out), keys = { cmp: 'k i n t c mn q u y fx b wait a h l mine sure sl f'.split(' '), close: 'k i n t c mn q u y fx b wait mine f'.split(' ') }; let bad = [], seen = 0, pre = 0;
      out.forEach(({ m: { to, msg: v } }) => { if (v.t !== 'state' || v.g !== 'hl') return; seen++;
        /* تخمين اللاعب نفسه (mine) يرجع له هو بس؛ ممكن يصادف الرقم الصح — نتأكد إنه فعلاً اللي كتبه، ونشيله قبل البحث عن الرقم المخفي */
        const mine = v.p && v.p.t === 'close' ? v.p.mine : null; if (mine != null && sent[to + v.p.k] !== mine) bad.push('mine مو تخمينه ' + mine + '/' + sent[to + v.p.k]);
        const j = JSON.stringify(v, (k, x) => (k === 'mine' && mine != null) || k === 'left' || k === 'total' ? undefined : x), has = h => new RegExp('(^|[^\\d,])' + h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^\\d,]|,(?!\\d))').test(j); /* رقم كامل، مو جزء من عدّاد الوقت (left:11995 فيه 1995) */ if (/"(lvl|sn|uid|fresh|src|sourceUrl)"/.test(j) || /https?:/.test(j)) bad.push('مفتاح ممنوع ' + j.slice(0, 200)); const it = items.find(x => v.p && v.p.k && v.p.k.startsWith(x.uid + '.'));
        if (v.phase === 'ready') { if (v.p) bad.push('محتوى بالاستعداد'); return; } if (v.phase !== 'play') return; if (!it) return; const p = v.p, s = it.st[p.i];
        Object.keys(p).forEach(k => { if (!keys[p.t].includes(k)) bad.push('حقل زيادة ' + k); }); Object.keys(p.b).forEach(k => { if (!['n', 'e'].includes(k)) bad.push('حقل بالمخفية ' + k); });
        it.st.slice(p.i + 1).forEach(x => { if (p.b.n === x.b.n || (p.a && p.a.n === x.b.n)) bad.push('السؤال الجاي'); });
        if (!p.f) { pre++; const ax = p.a && p.a.x; it.st.slice(p.i).forEach(x => { const h = HL.fmt(x.b.v, x.mt); if (h !== ax && (has(h) || (x.b.v >= 1000 && has(String(x.b.v))))) bad.push('الرقم ' + h + ' قبل الكشف: ' + j.slice(Math.max(0, j.indexOf(h) - 60), j.indexOf(h) + 40)); }); } });
      ok(seen > n * 20 && !bad.length, 'السرية: ' + seen + ' رسالة (' + pre + ' قبل الكشف) بدون الرقم المخفي ولا الاتجاه ولا الصعوبة ولا السؤال الجاي ' + [...new Set(bad)].slice(0, 4).join(' | ')); }
    ok(noleak === 15, 'السرية: غيّرنا السر عند المضيف بكل سؤال (' + noleak + '/15) ورسائل الجوالات ما تغيّر فيها حرف');
    ok(!reqs.some(u => /jw-hl-data/.test(u)) && await ph[0].evaluate(() => !window.HL_DATA && !document.querySelector('script[src*="hl-data"]')), 'ملف الأرقام ما يتحمّل بالجوال');
    if (again) { await fr.click('[data-a=again]'); await until(() => { const s = JW_HOST.state(); return s.phase === 'play' && s.ri === 0; }); await ph[0].waitForSelector('.hlp-b'); const s = await S(); ok(s.players.length === n && s.teams.every(t => t.score === 0) && !s.item.st.some(x => used.has(x.b.id)), 'جلسة جديدة بدون مسح الرمز من جديد، ونقاط صفر، وبنود ما انشافت'); ok(await ph[0].evaluate(() => JW_PHONE.state().p.sl) === 3, '«واثق» يرجع ٣'); }
    ok(!errs.length, 'بدون أخطاء كونسول ' + errs.slice(0, 3).join('|'));
  } catch (e) { ok(false, 'توقف: ' + e.message.split('\n').slice(0, 2).join(' ')); }
  await b.close(); console.log(`hl ${n}: ${cnt - f}/${cnt}` + (f ? ' FAILS ' + f : ' ALL OK')); process.exit(f ? 1 : 0);
}
module.exports = play;
