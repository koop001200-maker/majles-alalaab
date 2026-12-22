// «المافيا» — جوالات فقط: جوال المضيف يطفى وسط اللعبة، وبعد ٣٠ ثانية تكمل من جوال أقدم لاعب بنفس الأدوار، ثم يرجع المضيف القديم كلاعب.
const { hub, join, until, V, NAMES, tap } = require('../mafnet.js'); let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
(async () => { const H = await hub({ T: { nightMin: 2, dawn: 3 } }); try {
  const h = await H.dev(390, 844, H.url, { name: 'host', mobile: true }); await h.click('[data-a=phone]'); await join(h, NAMES[0]); const url = await h.evaluate(() => MAFIA_UI.joinUrl(MAFIA_PHONE.view().code, MAFIA_PHONE.view().k));
  const ph = [h]; for (let i = 1; i < 6; i++) ph.push(await join(await H.dev(390, 844, url, { name: NAMES[i], mobile: true, dev: false }), NAMES[i]));
  await tap(h, '[data-a=start]'); await until(async () => (await V(ph[5])).phase === 'ROLE_REVEAL', 'بدأت'); for (const p of ph) await tap(p, '[data-a=knew]');
  await until(async () => (await V(ph[1])).phase === 'NIGHT', 'الليل'); for (const p of ph) await tap(p, '[data-pick=none]'); await until(async () => (await V(ph[1])).phase === 'DISCUSSION', 'النقاش');
  const roles = await Promise.all(ph.map(async p => (await V(p)).me.role)), night = (await V(ph[1])).night; await new Promise(r => setTimeout(r, 3500));
  const st = await h.evaluate(() => localStorage.getItem('maf_host_v1').length); ok(st > 500, 'المضيف حافظ الغرفة');
  // ولا جوال يقدر يفتح النسخة لحاله
  const two = await ph[1].evaluate(async () => { const m = JSON.stringify(MAFIA_PHONE); return /"role"/.test(m); }); ok(!two, 'الوارث ما عنده أدوار مفتوحة');
  H.pages.delete(h); await h.close(); const t0 = Date.now(); console.log('   جوال المضيف طفى');
  await until(async () => (await ph[2].evaluate(() => document.getElementById('mfnet').textContent)).includes('ساكت'), 'تنبيه', 20000); ok(true, 'اللاعبين يشوفون «جوال المضيف ساكت»');
  await until(() => ph[1].evaluate(() => /host=1/.test(location.search) && MAFIA_PHONE.room && MAFIA_PHONE.view()), 'الاستلام', 50000); const dt = Date.now() - t0; ok(dt > 25000 && dt < 45000, 'أقدم لاعب استلم بعد ' + Math.round(dt / 1000) + ' ثانية');
  await until(async () => (await V(ph[3])).host === (await V(ph[1])).me.id && (await V(ph[3])).phase === 'DISCUSSION', 'البقية معه'); const now = await Promise.all(ph.slice(1).map(async p => (await V(p)).me.role)); ok(now.join() === roles.slice(1).join(), 'نفس الأدوار'); ok((await V(ph[3])).night === night, 'ونفس الليلة');
  ok((await V(ph[3])).left > 60000, 'الوقت ما طار: باقي ' + Math.round((await V(ph[3])).left / 1000) + ' ث');
  const back = await h.__c.newPage(); H.pages.add(back); back.on('pageerror', e => H.errs.push('back ' + e.message)); await back.goto(H.url + '?room=' + url.match(/room=(\w+)/)[1] + '&host=1');
  await until(async () => { const v = await V(back); return v && v.phase === 'DISCUSSION' && !v.me.host && v.me.role === roles[0]; }, 'رجوع القديم', 25000); ok(!(await back.evaluate(() => localStorage.getItem('maf_host_v1'))), 'المضيف القديم رجع لاعب بدوره، وانمسحت نسخته');
  await tap(ph[1], '[data-a=endtalk]'); await until(async () => (await V(back)).phase === 'VOTING' && (await V(ph[4])).phase === 'VOTING', 'التصويت'); ok(true, 'المضيف الجديد يتحكم واللعبة تكمل');
} catch (e) { ok(false, 'توقف: ' + e.message.split('\n')[0]); } ok(!H.errs.length, 'بدون أخطاء ' + H.errs.slice(0, 3)); await H.close(); console.log(f ? 'FAILS ' + f : 'ALL OK'); process.exit(f ? 1 : 0); })();
