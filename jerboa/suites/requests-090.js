// طلبات نسخة 0.90:
// 1) خمّن وش هو: زر «❌ تخمين غلط» سريع ينقص محاولة بضغطة وحدة (ومقفل وقت الإيقاف)
// 2) نافذة ⚙️ الإعدادات بالرئيسية مقفلة برمز 1234 (لوحة أرقام للريموت) + «🔒 اقفلها»، ورمز المطورين 1122 داخلها مثل ما هو
// 3) لخبطة حروف: الإعدادات تبويبين بس (المتسابقون · الإعدادات) بدون «الجولة» و«الكلمات» وبدون «شاشة عرض منفصلة»، والإنهاء المبكر من شاشة اللعب
// 4) الأسماء: «عبدالرحمن» بكل قوائم الأسماء، و«فريق الحوامة» و«فريق الجكر» انشالوا
const R = process.env.JROOT || '/home/user/-.';
const fs = require('fs');
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
const sub = () => { try { sessionStorage.setItem('majlis_started', '1'); window.__HF_NEXT_MS = 0; if (sessionStorage.getItem('__jinit')) return; sessionStorage.setItem('__jinit', '1'); localStorage.setItem('majlis_sub_v1', JSON.stringify({ plan: 'month', at: Date.now(), until: Date.now() + 9e11, name: '' })); } catch (e) {} };
(async () => {
  const b = await chromium.launch(); const errs = [];
  // ===== 4) الأسماء (ملفات المصدر) =====
  const src = { 'index.html': 'PEOPLE', 'huruf.html': 'const B', 'js/app.js': 'NM_BOYS', 'js/rattebha.js': 'NM_BOYS', 'js/khammen.js': 'BOYS', 'js/bara.js': 'BOYS' };
  for (const [file, v] of Object.entries(src)) { const t = fs.readFileSync(R + '/' + file, 'utf8'); const line = t.split('\n').find(l => l.includes(v + ' = [')) || ''; ok(/["']عبدالرحمن["']/.test(line) && /["']محمد["']/.test(line), file + ': name list has محمد and عبدالرحمن'); }
  const idx = fs.readFileSync(R + '/index.html', 'utf8'), fun = idx.split('\n').find(l => l.includes('var TEAM_FUN = [')) || '';
  ok(fun && !/الحوامة|الجكر/.test(fun) && !/فريق الحوامة|فريق الجكر/.test(idx.replace(/<li>[\s\S]*?<\/li>/g, '')), 'team names «فريق الحوامة» and «فريق الجكر» removed');
  // واجهة «مين بيلعب؟»: الأسماء الجاهزة فيها عبدالرحمن، والفرق ما فيها الحوامة/الجكر
  {
    const c = await b.newContext({ viewport: { width: 1366, height: 768 } }); await c.addInitScript(sub);
    const p = await c.newPage(); p.on('pageerror', e => errs.push('who: ' + e.message));
    await p.goto('file://' + R + '/index.html#who'); await p.waitForTimeout(600);
    const teams = await p.$$eval('#whochips [data-pick]', x => x.map(b => b.getAttribute('data-pick')));
    await p.click('#spnames [data-kind="players"]'); await p.waitForTimeout(150);
    const people = await p.$$eval('#whochips [data-pick]', x => x.map(b => b.getAttribute('data-pick')));
    ok(teams.length > 10 && !teams.some(t => /الحوامة|الجكر/.test(t)), '«مين بيلعب؟» team chips: ' + teams.length + ' names, none of the removed two');
    ok(people.includes('عبدالرحمن') && people.includes('محمد'), '«مين بيلعب؟» people chips include محمد and عبدالرحمن');
    await c.close();
  }
  // ===== 2) قفل نافذة الإعدادات =====
  {
    const c = await b.newContext({ viewport: { width: 960, height: 540 } }); await c.addInitScript(sub);
    const p = await c.newPage(); p.on('pageerror', e => errs.push('gate: ' + e.message));
    await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(600);
    const st = () => p.evaluate(() => ({ gate: !document.getElementById('dvgate').hidden, body: !document.getElementById('dvbody').hidden, err: !document.getElementById('dvgerr').hidden, zoom: !!document.getElementById('zin').getClientRects().length, fit: (() => { const x = document.querySelector('#devbox .box'); return x.scrollHeight <= x.clientHeight + 2; })(), focus: document.activeElement.id }));
    await p.click('#gear'); await p.waitForTimeout(100); let s = await st();
    ok(s.gate && !s.body && !s.zoom && s.focus === 'dvgcode' && s.fit, '⚙ asks for the code first (nothing else shown, code box focused, fits 960×540)');
    await p.keyboard.type('4321'); await p.waitForTimeout(80); s = await st();
    ok(s.gate && s.err, 'wrong code → «الرمز غير صحيح» and stays locked');
    // بالريموت: ▼ من خانة الرمز للأرقام، وOK يكتب الرقم
    await p.focus('#dvgcode'); await p.keyboard.press('ArrowDown'); const onPad = await p.evaluate(() => !!document.activeElement.closest('#dvpad'));
    await p.focus('[data-k="1"]'); await p.keyboard.press('Enter'); await p.focus('[data-k="2"]'); await p.keyboard.press('Enter'); await p.focus('[data-k="3"]'); await p.keyboard.press('Enter');
    ok(onPad && await p.inputValue('#dvgcode') === '123', 'remote: ▼ reaches the keypad and OK types digits');
    await p.click('[data-k="4"]'); await p.waitForTimeout(80); s = await st();
    ok(!s.gate && s.body && s.zoom && s.fit, '1234 opens the settings (zoom, developer code, notes)');
    await p.click('#dvclose'); await p.click('#gear'); await p.waitForTimeout(80);
    ok(!(await st()).gate, 'stays open for the rest of the session');
    await p.fill('#dvcode', '1122'); await p.click('#dvform button[type=submit]'); await p.waitForTimeout(100);
    ok(await p.evaluate(() => localStorage.getItem('majlis_dev') === '1' && !document.getElementById('dvreset').hidden), 'developer code 1122 still works inside');
    await p.click('#dvrelock'); await p.waitForTimeout(80);
    const closed = await p.evaluate(() => document.getElementById('devbox').hidden); await p.click('#gear'); await p.waitForTimeout(80);
    ok(closed && (await st()).gate, '«🔒 اقفلها» closes and locks it again');
    await p.keyboard.press('Escape'); ok(await p.evaluate(() => document.getElementById('devbox').hidden), 'Escape closes the locked window');
    await c.close();
  }
  // ===== 1) خمّن: «❌ تخمين غلط» =====
  for (const [w, h] of [[1920, 1080], [390, 664]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); await c.addInitScript(sub);
    const p = await c.newPage(); p.on('pageerror', e => errs.push('khammen: ' + e.message));
    await p.goto('file://' + R + '/khammen.html'); await p.waitForTimeout(500);
    await p.click('[data-ui=setup]'); await p.waitForTimeout(200); await p.click('.setup-foot [data-ui=start]'); await p.waitForTimeout(300);
    for (const a of ['peek', 'memdone', 'start']) { await p.click('[data-act=' + a + ']'); await p.waitForTimeout(150); }
    const hearts = () => p.evaluate(() => document.querySelectorAll('.hearts span:not(.off)').length);
    const tag = 'khammen ' + w + 'x' + h + ': ';
    const fits = await p.evaluate(() => { const r = document.querySelector('[data-act=quick-wrong]').getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0 && document.scrollingElement.scrollHeight <= innerHeight + 2; });
    ok(fits, tag + '«❌ تخمين غلط» is on screen without scrolling');
    await p.click('[data-act=quick-wrong]'); await p.waitForTimeout(150);
    ok(await hearts() === 4 && /باقي لك 4/.test(await p.textContent('.feedback')), tag + 'one tap = one attempt gone (4 left) with the usual message');
    await p.click('[data-act=pause]'); await p.waitForTimeout(100);
    ok(await p.$eval('[data-act=quick-wrong]', x => x.disabled), tag + 'disabled while paused');
    await p.click('[data-act=pause]'); await p.waitForTimeout(100);
    if (w === 1920) { for (let i = 0; i < 4; i++) { await p.click('[data-act=quick-wrong]'); await p.waitForTimeout(120); } ok(await p.evaluate(() => /خلصت المحاولات/.test(document.querySelector('.stage').textContent) && !!document.querySelector('[data-act=next]')), tag + 'fifth wrong ends the turn (no attempts left)'); }
    await c.close();
  }
  // ===== 3) لخبطة حروف =====
  {
    const c = await b.newContext({ viewport: { width: 960, height: 540 }, reducedMotion: 'reduce' }); await c.addInitScript(sub);
    const p = await c.newPage(); p.on('pageerror', e => errs.push('huruf: ' + e.message));
    await p.goto('file://' + R + '/huruf.html'); await p.waitForTimeout(400);
    await p.click('#h-setup'); await p.waitForTimeout(250);
    const tabs = await p.$$eval('[data-ctab]', x => x.map(b => b.getAttribute('data-ctab')).join(','));
    ok(tabs === 'people,settings', 'huruf settings tabs = المتسابقون · الإعدادات (' + tabs + ')');
    ok(await p.evaluate(() => !document.getElementById('c-open-display') && !document.querySelector('[data-col=round],[data-col=words],#c-word,#c-words')), 'no «شاشة عرض منفصلة», no round or words panes (the correct word is not on this page any more)');
    ok(await p.evaluate(() => !/شاشة عرض منفصلة|#display/.test(document.body.innerText)), 'no help text about a separate screen');
    await p.fill('#in-player', 'سعد'); await p.press('#in-player', 'Enter'); await p.fill('#in-player', 'نورة'); await p.press('#in-player', 'Enter');
    await p.click('#c-here'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => location.hash === '#display' && !document.getElementById('d-end').hidden), 'game screen shows «🏁 إنهاء» during the contest');
    await p.click('#d-end'); await p.waitForTimeout(150); await p.click('#modal-yes'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => document.getElementById('d-end').hidden && /النتائج النهائية/.test(document.getElementById('stage').textContent)), '«🏁 إنهاء» → confirm → final results');
    // كلمات انحذفت قبل (لما كانت صفحة الكلمات موجودة) ترجع مرة وحدة، والكلمات المضافة تبقى
    await p.evaluate(() => localStorage.setItem('tahaddi-alhuruf-v1', JSON.stringify({ v: 1, bank: 7, t: 0, players: [], settings: {}, game: {}, seen: [], words: [{ id: 'c1', text: 'سلام', level: 'medium' }] })));
    await p.goto('file://' + R + '/huruf.html#control'); await p.reload(); await p.waitForTimeout(400);
    await p.fill('#in-player', 'ريم'); await p.press('#in-player', 'Enter'); await p.waitForTimeout(150);
    const wv = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('tahaddi-alhuruf-v1')); return { n: s.words.length, mine: s.words.some(w => w.id === 'c1'), bank: s.bank }; });
    ok(wv.n > 600 && wv.mine && wv.bank === 9, 'old save with words deleted → ready words come back, added words kept (' + wv.n + ')');
    await c.close();
  }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(f ? 'FAILS ' + f : 'ALL OK'); process.exit(f ? 1 : 0);
})();
