// طلب نسخة 0.98: «طريقة اللعب» تنفتح للضيف قبل الاشتراك — زر «👀 طريقة اللعب» على قفل ألعاب المشتركين (حروف وألوف، سين جيم، تحدي الصور)
// الشرح يطلع فوق القفل، وآخر لقطة «⭐ اشترك» (تفتح الاشتراك) بدل «يلا نلعب» — واللعبة ورا القفل ما تبدأ. ✕ يرجع للقفل.
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
const guest = () => { try { sessionStorage.setItem('majlis_started', '1'); localStorage.removeItem('majlis_sub_v1'); } catch (e) {} };
const PAGES = [['hurouf.html', 'hu', 'حروف'], ['suwar.html', 'sw', 'الصور']];
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [w, h] of [[1920, 1080], [390, 844], [844, 390]]) {
    for (const [page, g, name] of PAGES) {
      const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); await c.addInitScript(guest);
      const p = await c.newPage(); p.on('pageerror', e => errs.push(page + ': ' + e.message));
      await p.goto('file://' + R + '/' + page); await p.waitForTimeout(600);
      const tag = page + ' ' + w + 'x' + h + ': ';
      const lock = await p.evaluate(() => { const gt = document.querySelector('[aria-label="للمشتركين فقط"]'); const how = document.getElementById('mpg-how'); const r = how && how.getBoundingClientRect();
        return { gate: !!gt, how: !!how && !how.hidden && r.width > 0, onScreen: !!r && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth, txt: how && how.textContent.trim() }; });
      ok(lock.gate && lock.how && lock.onScreen && /طريقة اللعب/.test(lock.txt), tag + 'lock shows «👀 طريقة اللعب» on screen');
      await p.click('#mpg-how'); await p.waitForTimeout(250);
      const top = await p.evaluate(() => { const card = document.querySelector('.mjh-card'); if (!card || document.querySelector('.mjh').hidden) return null; const r = card.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + 30); return { above: !!(e && e.closest('.mjh')), title: document.getElementById('mjh-t').textContent }; });
      ok(top && top.above && top.title.includes(name), tag + 'howto opens above the lock (' + (top && top.title) + ')');
      // آخر لقطة: «⭐ اشترك»
      for (let i = 0; i < 12; i++) { const last = await p.evaluate(() => document.querySelector('.mjh-foot').classList.contains('last')); if (last) break; await p.click('.mjh-next'); await p.waitForTimeout(60); }
      ok(/⭐ اشترك/.test(await p.textContent('.mjh-next')), tag + 'last slide button is «⭐ اشترك» (' + (await p.textContent('.mjh-next')).trim() + ')');
      if (w === 1920) {
        await p.click('.mjh-next'); await p.waitForTimeout(300);
        const after = await p.evaluate(() => ({ howClosed: document.querySelector('.mjh').hidden, paywall: !!document.querySelector('.mp-back'), lock: !!document.querySelector('[aria-label="للمشتركين فقط"]'), playing: !!document.querySelector('.cell, .board .hex, .sw-play, [data-a="reveal"]') }));
        ok(after.howClosed && after.paywall && after.lock && !after.playing, tag + '«⭐ اشترك» closes the howto and opens the subscription — the game behind does not start ' + JSON.stringify(after));
        // ✕ يرجع للقفل والتركيز على الزر
        await p.evaluate(() => { const x = document.querySelector('.mp-back'); x && x.remove(); });
        await p.reload(); await p.waitForTimeout(600);
        await p.click('#mpg-how'); await p.waitForTimeout(200); await p.keyboard.press('Escape'); await p.waitForTimeout(150);
        ok(await p.evaluate(() => document.querySelector('.mjh').hidden && !!document.querySelector('[aria-label="للمشتركين فقط"]') && document.activeElement && document.activeElement.id === 'mpg-how'), tag + 'closing returns to the lock with focus on «طريقة اللعب»');
        // نفس الصفحة بعدين بدون القفل (فتح عادي): يرجع «يلا نلعب»
        await p.evaluate(g => MAJLIS_HOWTO.open(g, 99), g); await p.waitForTimeout(100);
        ok(/يلا نلعب/.test(await p.textContent('.mjh-next')), tag + 'a normal open still ends with «يلا نلعب» (guest label does not stick)');
        await p.keyboard.press('Escape');
        // الريموت: من «اشترك» بالأسهم يوصل «طريقة اللعب»
        await p.focus('#mpg-sub'); let reached = false;
        for (const k of ['ArrowLeft', 'ArrowLeft', 'ArrowRight', 'ArrowRight', 'ArrowRight']) { await p.keyboard.press(k); await p.waitForTimeout(60); if (await p.evaluate(() => document.activeElement && document.activeElement.id === 'mpg-how')) { reached = true; break; } }
        ok(reached, tag + 'remote arrows reach «طريقة اللعب» on the lock');
        await p.keyboard.press('Enter'); await p.waitForTimeout(200);
        ok(await p.evaluate(() => !document.querySelector('.mjh').hidden), tag + 'OK on it opens the howto');
      }
      await c.close();
    }
  }
  // hurouf-lab بدون شرح مسجّل: الزر مخفي (ما نعرض زر ما يسوي شي)
  {
    const c = await b.newContext({ viewport: { width: 1280, height: 720 } }); await c.addInitScript(guest);
    const p = await c.newPage(); p.on('pageerror', e => errs.push('hurouf-lab: ' + e.message));
    await p.goto('file://' + R + '/hurouf-lab.html'); await p.waitForTimeout(600);
    const r = await p.evaluate(() => ({ lock: !!document.querySelector('[aria-label="للمشتركين فقط"]'), has: !!(window.MAJLIS_HOWTO && MAJLIS_HOWTO.has('hu')), hidden: (document.getElementById('mpg-how') || {}).hidden }));
    ok(r.lock && (r.has ? r.hidden === false : r.hidden === true), 'hurouf-lab: «طريقة اللعب» shown only if the howto exists there ' + JSON.stringify(r));
    await c.close();
  }
  // المشترك: ما فيه قفل أصلاً
  {
    const c = await b.newContext({ viewport: { width: 1280, height: 720 } });
    await c.addInitScript(() => { try { sessionStorage.setItem('majlis_started', '1'); localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1', JSON.stringify({ plan: 'month', at: Date.now(), until: Date.now() + 9e9 })); } catch (e) {} });
    const p = await c.newPage(); await p.goto('file://' + R + '/seenjeem.html'); await p.waitForTimeout(500);
    ok(!(await p.$('#mpg-how')) && !(await p.$('[aria-label="للمشتركين فقط"]')), 'subscriber: no lock, nothing changed');
    await c.close();
  }
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(f ? f + ' FAILED' : 'all passed');
  process.exit(f ? 1 : 0);
})();
