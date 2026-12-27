// طلب 1.26: «وين حنا؟» بصور ثابتة مرخّصة (21 دولة) جنب المقاطع — بدقة دولة، نفس مسار اللعب من الرئيسية
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const fs = require('fs'); global.window = {}; require(R + '/js/fd-countries.js'); require(R + '/js/wh-clips.js');
  const ALL = window.WH_CLIPS, PH = ALL.filter(c => c.photo), M = window.FD_COUNTRIES;
  ok(PH.length >= 20 && new Set(PH.map(c => c.country)).size === PH.length, 'صور: ' + PH.length + ' صورة من ' + new Set(PH.map(c => c.country)).size + ' دولة مختلفة');
  ok(PH.every(c => c.prec === 'country' && c.lat == null && c.lon == null && M[c.country]), 'كل صورة بدقة دولة بدون إحداثية ودولتها بالقائمة');
  ok(PH.every(c => /^(CC BY(-SA)? [0-9.]+|CC0|Public domain)$/.test(c.lic) && c.by && /^https:\/\//.test(c.page) && c.src), 'كل صورة بترخيص حر + مصوّر + رابط الصفحة الأصلية');
  ok(PH.every(c => fs.existsSync(R + '/img/wh/' + c.id + '.jpg') && fs.statSync(R + '/img/wh/' + c.id + '.jpg').size > 40000 && !fs.existsSync(R + '/vid/wh/' + c.id + '.mp4')), 'لكل صورة ملفها (JPG) بدون فيديو');
  ok(PH.every(c => !c.name.includes(M[c.country].n) && !/wh\d+/.test(c.name)), 'أسماء الصور ما تكشف الدولة');
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const errs = [];
  const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce', hasTouch: true }); c.setDefaultTimeout(8000);
  await c.addInitScript(() => { try { localStorage.setItem('majlis_fam_snd', '0'); } catch (e) {} });
  const tv = await c.newPage(); tv.on('pageerror', e => errs.push(e.message)); tv.on('console', m => { if (m.type() === 'error' && !/favicon|WebSocket|hivemq/.test(m.text())) errs.push(m.text()); });
  await tv.goto('file://' + R + '/index.html'); await tv.waitForTimeout(700); await tv.click('#go').then(() => tv.click('#whoskip')); await tv.waitForTimeout(400);
  await tv.locator('a.game[href="jawlat.html"]').click(); await tv.waitForTimeout(1400); await require('../jwopen.js')(tv); const fr = tv.frame({ name: 'majlis-play' });
  await fr.evaluate(() => { window.WH_CLIPS = window.WH_CLIPS.filter(c => c.photo); }); // الصور بس
  const code = await fr.evaluate(() => JW_HOST.state().code);
  const join = async (k, nm) => { const p = await c.newPage(); await p.setViewportSize({ width: 390, height: 844 }); p.on('pageerror', e => errs.push('ph: ' + e.message)); await p.goto('file://' + R + '/jawlat.html?room=' + code + '&local=1&p=' + k); await p.waitForTimeout(300); await p.fill('#jn', nm); await p.click('#jf button[type=submit]'); await p.waitForTimeout(400); return p; };
  const p1 = await join(1, 'فهد'), p2 = await join(2, 'نورة'); await fr.click('[data-a=solo][data-v="1"]');
  const st = () => fr.evaluate(() => { const s = JW_HOST.state(); return JSON.parse(JSON.stringify({ ph: s.phase, item: s.item, ri: s.ri, whRes: s.whRes })); });
  const waitPh = async (ph) => { for (let i = 0; i < 50; i++) { const s = await st(); if (s.ph === ph) return s; if (['intro', 'board', 'ready'].includes(s.ph)) await fr.click('[data-a=skip]').catch(() => {}); await fr.waitForTimeout(300); } return st(); };
  await fr.evaluate(() => { const S = JW_HOST.state(); S.settings.games = ['wh'].concat(S.settings.games.filter(k => k !== 'wh')); S.settings.off = {}; S.settings.games.forEach(k => { if (k !== 'wh') S.settings.off[k] = true; }); Object.assign(S.settings, { whMode: 'world', whLen: 1, whSec: 45, whLvl: 0, whCont: '', whTheme: '' }); S.used.wh = []; S.whSess = []; JW_HOST.core.save(); });
  await fr.click('[data-a=start]'); await fr.waitForTimeout(300);
  const seen = [], pts = [];
  for (let r = 0; r < 5; r++) {
    const s = await waitPh('play'); if (s.ph !== 'play') break; seen.push(s.item.id);
    if (r === 0) {
      ok(s.item.photo === 1 && !s.item.vid && /^img\/wh\/wh\d+\.jpg$/.test(s.item.img), 'الجولة صورة ثابتة (بدون فيديو)');
      await tv.waitForTimeout(600);
      const im = await fr.evaluate(() => { const i = document.querySelector('#whv img.wh-img'); return i && { w: i.naturalWidth, h: i.naturalHeight, ok: i.complete, vid: !!document.querySelector('#whv video') }; });
      ok(im && im.ok && im.w >= 700 && im.h >= 390 && !im.vid, 'الصورة تتحمّل ' + JSON.stringify(im));
      const body = await fr.textContent('.stage'); ok(!body.includes(M[s.item.country].n), 'الدولة مخفية على الشاشة وقت اللعب');
      await tv.screenshot({ path: '/tmp/wh125-play.png' });
    }
    const tc = s.item.country, ct = M[tc];
    await p1.waitForSelector('#pmap svg'); await p1.evaluate(([a, o]) => JW_PHONE.pin(a, o), [ct.lat, ct.lon]); await p1.click('[data-p=whsend]'); // وسط الدولة
    await p2.waitForSelector('#pmap svg'); await p2.evaluate(([a, o]) => JW_PHONE.pin(a, o), [0, -30]); await p2.click('[data-p=whsend]'); await p2.waitForTimeout(300);
    const rv = await waitPh('reveal'); const x = rv.whRes['0.' + r]; const pl = Object.values((x && x.p) || {}); pts.push(pl.map(q => [q.cp, q.ok, q.pts]));
    if (r === 0) { await tv.waitForTimeout(500); ok(await fr.locator('.wh-cty').count() === 1, 'الكشف: الدولة مظلّلة (' + await fr.locator('.wh-cty').count() + ')'); { const n2 = await fr.evaluate(() => JW_HOST.state().item.img2 ? 2 : 1); ok(await fr.locator('#whv img.wh-img').count() === n2, 'الكشف يعرض الصورة (وصورتها الثانية لو لها): ' + n2); } await tv.screenshot({ path: '/tmp/wh125-rev.png' }); }
    await fr.click('[data-a=skip]').catch(() => {}); await fr.waitForTimeout(400);
  }
  ok(seen.length === 5 && new Set(seen).size === 5, 'خمس جولات بدون تكرار صورة (' + seen.join(',') + ')');
  ok(pts.every(a => a.length === 2 && a.every(q => q[0] === 1)) && pts.some(a => a.some(q => q[2] === 0 || q[2] < 4500)), 'كل الجولات تنحسب بالقرب من الدولة (cp=1) والبعيد ينقص عن ٤٥٠٠: ' + JSON.stringify(pts.slice(0, 2)));
  ok(errs.length === 0, 'ما فيه أخطاء ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(f ? 'FAILS ' + f : 'all passed'); process.exit(f ? 1 : 0);
})();
