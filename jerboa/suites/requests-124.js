// طلب 1.24: «وين حنا؟» — مقاطع بدولة موثّقة بدون إحداثية (prec=country): النقاط بالقرب من حدود الدولة. المقطع التجريبي يتحقن بالذاكرة (wh04 = فرنسا) عشان الاختبار ما يعتمد على مقاطع إضافية.
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => {
  const fs = require('fs'), cp = require('child_process');
  // بناء القاعدة: يقبل مقطع دولة بدون lat/lon ويرفضه لو معه إحداثيات أو بدون دولة
  const bak = fs.readFileSync(R + '/data/wh-clips.json', 'utf8'), clipsBak = fs.readFileSync(R + '/js/wh-clips.js', 'utf8');
  const tryBuild = (patch) => { const j = JSON.parse(bak), c = Object.assign({}, j.clips[3], { id: 'wh04' }, patch); Object.keys(patch).forEach(k => { if (patch[k] === undefined) delete c[k]; }); j.clips[3] = c; fs.writeFileSync(R + '/data/wh-clips.json', JSON.stringify(j)); try { cp.execSync('python3 ' + R + '/tools/build-where.py', { stdio: 'pipe' }); return true; } catch (e) { return false; } finally { fs.writeFileSync(R + '/data/wh-clips.json', bak); } };
  const a1 = tryBuild({ prec: 'country', lat: undefined, lon: undefined }), a2 = tryBuild({ prec: 'country' }), a3 = tryBuild({ prec: 'country', lat: undefined, lon: undefined, country: undefined });
  cp.execSync('python3 ' + R + '/tools/build-where.py', { stdio: 'pipe' });
  ok(a1 && !a2 && !a3, 'build-where: prec=country بدون إحداثية يعدّي · مع إحداثية أو بدون دولة يرفض');
  // حدود الدول
  global.window = {}; require(R + '/js/wh-borders.js'); const BD = window.WH_BORDERS;
  ok(Object.keys(BD).length >= 100 && BD.FR && BD.SA && BD.JP, 'حدود ' + Object.keys(BD).length + ' دولة (Natural Earth)');
  const b = await chromium.launch({ args: ['--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'] }); const errs = [];
  const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce', hasTouch: true }); c.setDefaultTimeout(8000);
  await c.addInitScript(() => { try { localStorage.setItem('majlis_fam_snd', '0'); } catch (e) {} });
  const tv = await c.newPage(); tv.on('pageerror', e => errs.push(e.message));
  await tv.goto('file://' + R + '/index.html'); await tv.waitForTimeout(700); await tv.click('#go').then(() => tv.click('#whoskip')); await tv.waitForTimeout(400);
  await tv.locator('a.game[href="jawlat.html"]').click(); await tv.waitForTimeout(1400); await require('../jwopen.js')(tv); const fr = tv.frame({ name: 'majlis-play' });
  const D = await fr.evaluate(() => { const c = JW_HOST.core, d = (a, b, k) => Math.round(c.whCD(a, b, k)); return { par: d(48.85, 2.35, 'FR'), ber: d(52.5, 13.4, 'FR'), lon: d(51.5, -0.12, 'FR'), mid: d(30, -30, 'FR'), ryd: d(24.7, 46.7, 'SA'), dxb: d(25.2, 55.3, 'SA'), tok: d(35.7, 139.7, 'JP'), sg: d(1.3, 103.8, 'SG') }; });
  ok(D.par === 0 && D.ryd === 0 && D.tok === 0, 'داخل الدولة = ٠ كم (باريس · الرياض · طوكيو)');
  ok(D.ber > 350 && D.ber < 650 && D.lon > 60 && D.lon < 250 && D.dxb > 150 && D.dxb < 450 && D.mid > 2000 && D.mid < 3500, 'بعد عن الحدود معقول: برلين ' + D.ber + ' · لندن ' + D.lon + ' · دبي عن السعودية ' + D.dxb + ' · وسط الأطلسي ' + D.mid);
  ok(D.sg >= 0 && D.sg < 200, 'دولة بدون حدود (سنغافورة) ترجع لمركزها بدون كراش (' + D.sg + ')');
  // لعب جولة: wh04 يتحول لمقطع دولة
  const join = async (k, nm) => { k = k || 1; nm = nm || 'فهد'; const code = await fr.evaluate(() => JW_HOST.state().code); const p = await c.newPage(); await p.setViewportSize({ width: 390, height: 844 }); p.on('pageerror', e => errs.push('ph: ' + e.message)); await p.goto('file://' + R + '/jawlat.html?room=' + code + '&local=1&p=' + k); await p.waitForTimeout(300); await p.fill('#jn', nm); await p.click('#jf button[type=submit]'); await p.waitForTimeout(400); return p; };
  const st = () => fr.evaluate(() => { const s = JW_HOST.state(); return JSON.parse(JSON.stringify({ ph: s.phase, item: s.item, whRes: s.whRes, res: s.res })); });
  const waitPh = async (ph) => { for (let i = 0; i < 40; i++) { const s = await st(); if (s.ph === ph) return s; if (['intro', 'board'].includes(s.ph)) await fr.click('[data-a=skip]').catch(() => {}); await fr.waitForTimeout(350); } return st(); };
  const play = async (mode, la, lo) => {
    await fr.evaluate(m => { const S = JW_HOST.state(); S.settings.games = ['wh'].concat(S.settings.games.filter(k => k !== 'wh')); S.settings.off = {}; S.settings.games.forEach(k => { if (k !== 'wh') S.settings.off[k] = true; }); Object.assign(S.settings, { whMode: m, whLen: 0, whSec: 45, whLvl: 0, whCont: '', whTheme: '', whRad: 20 }); S.used.wh = []; S.whSess = []; JW_HOST.core.save(); }, mode);
    const p = await join(1, 'فهد'), p2 = await join(2, 'نورة'); await fr.click('[data-a=solo][data-v="1"]').catch(() => {}); await fr.click('[data-a=start]'); await fr.waitForTimeout(300); const s = await waitPh('play');
    await p.waitForSelector('#pmap svg'); await p.evaluate(([a, o]) => JW_PHONE.pin(a, o), [la, lo]); await p.click('[data-p=whsend]'); await p2.waitForSelector('#pmap svg'); await p2.evaluate(([a, o]) => JW_PHONE.pin(a, o), [51.5, -0.12]); await p2.click('[data-p=whsend]'); await p.waitForTimeout(300); const r = await waitPh('reveal'); await tv.waitForTimeout(500); return { s, r, p };
  };
  await fr.evaluate(() => { const o = WH_CLIPS.filter(c => c.id === 'wh04')[0], k = JSON.parse(JSON.stringify(o)); k.prec = 'country'; delete k.lat; delete k.lon; k.country = 'FR'; WH_CLIPS.length = 0; WH_CLIPS.push(k); });
  let g = await play('world', 48.9, 2.3), x = g.r.whRes && g.r.whRes['0.0'];
  const pl = x && x.p ? Object.values(x.p) : [];
  ok(pl.length === 2 && pl.filter(q => q.ok).length === 1 && pl.some(q => !q.ok && q.d > 60 && q.d < 250 && q.pts > 2000 && q.pts < 3100), 'تخمين لندن: بعد ~١٤٠ كم عن فرنسا ينقاس من الحدود ويعطي نقاط حسب القرب (' + JSON.stringify(pl.map(q => [Math.round(q.d), q.pts])) + ')');
  ok(g.s.item.prec === 'country' && g.s.item.lat == null && x && x.p && pl.filter(q => q.cp === 1 && q.ok && q.pts === 4500).length === 1, 'تخمين داخل فرنسا = ٤٥٠٠ (٩٠٪ من الدقيق) ✅ داخل الدولة (' + JSON.stringify(x && Object.values(x.p)[0]) + ')');
  ok(await fr.locator('.wh-cty').count() === 1 && await fr.locator('.jw-star').count() === 0 && /النقاط بالقرب من حدودها/.test(await fr.textContent('.stage')) && /داخل الدولة/.test(await fr.textContent('.stage')), 'الكشف: الدولة مظلّلة بدون نجمة مكان دقيق + توضيح إن التقييم بالقرب من الحدود');
  { const t = await fr.textContent('.stage'); await tv.screenshot({ path: '/tmp/wh124.png' }); ok(/داخل الدولة ✅/.test(t) && /\d+ كم عن الدولة/.test(t), 'القائمة: الداخل «داخل الدولة ✅» والبعيد «كم عن الدولة»'); }
  await g.p.close(); await fr.evaluate(() => { try { JW_HOST.act('end-yes'); } catch (e) {} }); await fr.waitForTimeout(500);
  await tv.reload(); await tv.waitForTimeout(1500);
  await b.close(); fs.writeFileSync(R + '/js/wh-clips.js', clipsBak);
  console.log(f ? 'FAILS ' + f : 'all passed'); process.exit(f ? 1 : 0);
})();
