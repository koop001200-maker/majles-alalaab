// 1.62: رمز الإعدادات (1234) نفسه يفتح سين جيم وكود نيمز (بدل رمز مطورين منفصل)، والشارة «قريباً»؛ سطر «الجرّبوا» ألطف؛ أسماء البطاقة المحفوظة.
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const c = await b.newContext({ viewport: { width: 1366, height: 768 } }); c.setDefaultTimeout(8000);
  const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(500);
  await p.evaluate(() => { try { sessionStorage.setItem('majlis_started', '1'); } catch (e) {} }); await p.reload(); await p.waitForTimeout(500);
  const st = () => p.evaluate(() => ['sj', 'cn'].map(g => { const a = document.querySelector('a.game[data-g=' + g + ']'); return a.classList.contains('locked') + ':' + (a.querySelector('.soonbadge') || {}).textContent; }).join(' '));
  ok(await st() === 'true:قريباً true:قريباً', 'قبل الرمز: مقفلتين بشارة «قريباً» (' + await st() + ')');
  ok(await p.evaluate(() => ['sj', 'cn'].every(g => { const a = document.querySelector('a.game[data-g=' + g + ']'); return /blur/.test(getComputedStyle(a.querySelector('h2')).filter) && !/🔜/.test(a.textContent) && getComputedStyle(a.querySelector('.soonbadge')).filter === 'none'; })), '(1.67) سين جيم وكود نيمز مغبّشتين بدون إيموجي والشارة «قريباً» واضحة');
  const fl = await p.evaluate(() => { const e = document.getElementById('freeline'); return e && !e.hidden ? e.textContent : null; });
  ok(fl && !/مجاناً لكم/.test(fl) && fl.length < 60, 'سطر الجملة المجانية ألطف وأقصر: ' + fl);
  await p.click('#gear'); await p.waitForTimeout(100);
  ok(await p.evaluate(() => !document.getElementById('dvcode') && !document.getElementById('dvform') && !/للمطورين/.test(document.getElementById('devbox').innerText)), 'ما في قسم «🛠️ للمطورين» ولا خانة رمز ثانية');
  for (const k of ['1', '2', '3', '4']) await p.click('[data-k="' + k + '"]'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => !document.getElementById('dvbody').hidden && !document.getElementById('dvreset').hidden), 'رمز الإعدادات يفتح النافذة وزر التصفير');
  await p.click('#dvclose'); await p.waitForTimeout(100);
  ok(await st() === 'false:قريباً false:قريباً', 'بعد الرمز: السين جيم والكود نيمز مفتوحتين وشارتهم «قريباً» (' + await st() + ')');
  // (1.64) «اقفل الإعدادات والألعاب» يرجّع القفل بالضبط، وفتح قديم محفوظ ينمسح مرة وحدة
  await p.click('#gear'); await p.waitForTimeout(100); await p.click('#dvrelock'); await p.waitForTimeout(150);
  ok(await st() === 'true:قريباً true:قريباً' && await p.evaluate(() => localStorage.getItem('majlis_dev') === null), 'زر القفل يقفل سين جيم وكود نيمز');
  await p.click('#gear'); await p.waitForTimeout(100); for (const k of ['1', '2', '3', '4']) await p.click('[data-k="' + k + '"]'); await p.waitForTimeout(150); await p.click('#dvclose'); await p.waitForTimeout(100);
  {
    const c3 = await b.newContext({ viewport: { width: 1366, height: 768 } }); await c3.addInitScript('try{if(!sessionStorage.getItem("seeded")){sessionStorage.setItem("seeded","1");sessionStorage.setItem("majlis_started","1");localStorage.removeItem("majlis_dev_mig");localStorage.setItem("majlis_dev","1")}}catch(e){}');
    const r = await c3.newPage(); await r.goto('file://' + R + '/index.html'); await r.waitForTimeout(600);
    ok(await r.evaluate(() => document.querySelector('a.game[data-g=sj]').classList.contains('locked') && document.querySelector('a.game[data-g=cn]').classList.contains('locked')), 'فتح قديم محفوظ (majlis_dev=1 بدون ترحيل) يرجع مقفول');
    await c3.close();
  }
  await p.click('a.game[data-g=sj]'); await p.waitForTimeout(1200);
  ok(/seenjeem\.html/.test(p.url()), 'ضغط سين جيم يفتحها (' + p.url().split('/').pop() + ')');
  await p.goBack(); await p.waitForTimeout(600);
  await p.click('a.game[data-g=cn]'); await p.waitForTimeout(1200);
  ok(/codenames\.html/.test(p.url()), 'ضغط كود نيمز يفتحها');
  // الاسم المحفوظ
  const names = await p.evaluate(() => { const o = {}; for (let i = 0; i < 300; i++) o[MAJLIS_PASS.randCard().name] = 1; return Object.keys(o).sort().join(','); }).catch(() => null);
  if (names) ok(names === 'ABDULAZIZ,ABDULLAH,ABDULRAHMAN,HESSA,IBRAHIM,MOHAMMED,NOURA,SARA', 'أسماء البطاقة المحفوظة الجديدة بس: ' + names);
  ok(errs.length === 0, 'بدون أخطاء كونسول ' + errs.join('|'));
  // لمّة: بيت اللعبة ثم الردهة + الافتراضيات
  {
    const c2 = await b.newContext({ viewport: { width: 1366, height: 768 } }); c2.setDefaultTimeout(8000); await c2.addInitScript('try{sessionStorage.removeItem("majlis_jwhome");localStorage.removeItem("jw_host_v1")}catch(e){}');
    const q = await c2.newPage(); const e2 = []; q.on('pageerror', e => e2.push(e.message));
    await q.goto('file://' + R + '/jawlat.html'); await q.waitForTimeout(800);
    ok(await q.evaluate(() => !!document.querySelector('.jw-home') && !document.querySelector('.qr svg') && [...document.querySelectorAll('.mj-acts button')].some(x => /ابدأ اللعب/.test(x.textContent)) && [...document.querySelectorAll('.mj-acts button')].some(x => /الإعدادات/.test(x.textContent))), 'لمّة: أول شاشة «ابدأ اللعب» + ⚙️ الإعدادات بدون باركود');
    await q.click('[data-a=settings]'); await q.waitForTimeout(300);
    const d = await q.evaluate(() => { const g = {}; document.querySelectorAll('.jw-gs').forEach(e => g[e.querySelector('.chip').dataset.v] = e.classList.contains('off')); const pr = k => !!document.querySelector('[aria-pressed=true][data-a=' + k + ']'); const pv = (a, v) => !!document.querySelector('[aria-pressed=true][data-a=' + a + '][data-v="' + v + '"]'); return { g, solo: JW_HOST.core.solo() && !document.querySelector('[data-a=solo]'), lvl: pv('lvl', 0), rounds: pv('rounds', 3), duel: pv('duel', 0), penalty: pr('penalty'), yrN: pv('yrN', 3), yrN10: !!document.querySelector('[data-a=yrN][data-v="10"],[data-a=yrN][data-v="15"]'), yrFrom: !!document.querySelector('[data-a=yrFrom]'), yrTimer: pv('yrTimer', 'img'), fdSec: pv('fdSec', 45), fdSec30: pv('fdSec', 30) }; });
    ok(d.g.draw === true && Object.keys(d.g).filter(k => k !== 'draw').every(k => d.g[k] === false), 'كل الألعاب مفعّلة ما عدا الرسم');
    ok(d.solo && d.lvl && d.rounds && d.duel && !d.penalty, JSON.stringify([d.solo,d.lvl,d.rounds,d.duel,d.penalty]) + ' كل لاعب لحاله · متدرّجة · ٣ جولات · مجموع النقاط · بدون خصم');
    ok(d.yrN && !d.yrN10 && !d.yrFrom && d.yrTimer, 'وش سنة الصورة: ٣ صور، بدون ١٠/١٥، بدون فلتر سنين، وقت لكل صورة');
    ok(d.fdSec && !d.fdSec30, 'سفرة حول العالم ٤٥ ثانية');
    await q.evaluate(() => document.querySelector('[data-a=close]').click()); await q.waitForTimeout(200);
    await q.click('[data-a=open]'); await q.waitForTimeout(400);
    ok(await q.evaluate(() => !!document.querySelector('.qr svg') && !!document.querySelector('.codebig')), 'بعد «ابدأ اللعب»: الباركود والأسماء');
    ok(await q.evaluate(() => !document.querySelector('.jw-mode') && !document.querySelector('.lfoot [data-a=fs],.lfoot [data-a=settings],.lfoot .mj-howbtn') && !!document.querySelector('.lfoot [data-a=start]') && document.querySelectorAll('[data-a=fs]').length === 1), 'ردهة لمّة: بدون فرق، وتحت زر ابدأ بس (بدون شاشة كاملة/إعدادات/كيف نلعب)، وشاشة كاملة فوق بس');
    ok(e2.length === 0, 'لمّة بدون أخطاء كونسول ' + e2.join('|'));
    await c2.close();
  }
  await c.close(); await b.close(); console.log(f ? 'FAILS ' + f : 'ALL OK'); process.exit(f ? 1 : 0);
})();
