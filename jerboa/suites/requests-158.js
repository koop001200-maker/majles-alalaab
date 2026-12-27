// 1.58 (نتائج الجربوع الكامل): خمّن بالوضع الداكن — ضغطة على مساحة فاضية بالإعدادات كانت تغيّر «نمط اللعب» لقيمة «dark»
// (لأن <html data-mode="dark"> يطابق [data-mode] بالتفويض) فيطلع «undefined» وتنفك الأزرار. نفحصه من طريق المستخدم (الرئيسية ← البطاقة ← الإعدادات).
const R = process.env.JROOT || '/home/user/-.';
const { chromium } = require('playwright');
let f = 0; const ok = (c, m) => { if (!c) f++; console.log(c ? 'ok  ' : 'FAIL', m); };
const SUB = () => { try { localStorage.setItem('majlis_dev', '1'); localStorage.setItem('majlis_sub_v1', JSON.stringify({ plan: 'month', at: Date.now(), until: Date.now() + 9e11, name: '' })); } catch (e) {} };
const mode = fr => fr.evaluate(() => { try { return (JSON.parse(localStorage.getItem('kh_settings_v1') || '{}') || {}).mode; } catch (e) { return 'ERR'; } });
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  for (const dark of [true, false]) {
    for (const via of ['index', 'direct']) {
      const tag = (dark ? 'داكن' : 'فاتح') + ' · ' + (via === 'index' ? 'من الرئيسية' : 'صفحة اللعبة مباشرة');
      const c = await b.newContext({ viewport: { width: 1366, height: 768 } });
      await c.addInitScript(SUB); await c.addInitScript(d => { try { if (d) localStorage.setItem('majlis_dark', '1'); } catch (e) {} }, dark);
      if (via === 'direct') await c.addInitScript(() => { try { sessionStorage.setItem('majlis_started', '1'); } catch (e) {} }); // من الرئيسية: بدون majlis_started (شاشة البداية حقيقية)
      c.setDefaultTimeout(8000);
      const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
      let fr = p;
      if (via === 'index') {
        await p.goto('file://' + R + '/index.html'); await p.waitForTimeout(600); await p.click('#go').then(() => p.click('#whoskip')); await p.waitForTimeout(300);
        await p.locator('a.game[href="khammen.html"]').click(); await p.waitForTimeout(1400); fr = p.frame({ name: 'majlis-play' });
      } else { await p.goto('file://' + R + '/khammen.html'); await p.waitForTimeout(800); }
      ok(!!fr, tag + ': اللعبة انفتحت');
      if (!fr) { await c.close(); continue; }
      ok((await fr.evaluate(() => document.documentElement.getAttribute('data-mode') === 'dark')) === dark, tag + ': وضع الصفحة ' + (dark ? 'داكن' : 'فاتح'));
      await fr.click('[data-ui=setup]'); await fr.waitForTimeout(300);
      ok(await fr.locator('[data-mode]').count() >= 3, tag + ': شاشة الإعدادات (٣ أنماط)');
      // نختار «فرق» ثم نضغط مساحات فاضية: عنوان الحقل، التلميح، لوحة الإعدادات، زر «إضافة» (فورم فاضي)
      await fr.click('[data-mode=teams]'); await fr.waitForTimeout(150);
      ok(await fr.locator('[data-mode=teams][aria-pressed=true]').count() === 1, tag + ': اخترنا «فرق»');
      const blanks = ['.panel .label', '.panel .hint', '.panel', '#add-player .btn'];
      for (const sel of blanks) {
        await fr.locator(sel).first().click({ timeout: 3000 }).catch(() => {}); await fr.waitForTimeout(120);
        const m = await mode(fr);
        ok(m === 'teams', tag + ': بعد ضغط «' + sel + '» النمط يبقى teams (الحالي: ' + m + ')');
      }
      const txt = await fr.evaluate(() => document.body.innerText);
      ok(!/undefined|NaN|\[object Object\]/.test(txt), tag + ': ما فيه undefined على الشاشة');
      ok(await fr.locator('[data-mode][aria-pressed=true]').count() === 1, tag + ': زر نمط واحد مضغوط');
      // وبدّل لـ«مواجهة» ثم «فردي»: تشتغل عادي
      await fr.click('[data-mode=duel]'); await fr.waitForTimeout(120); ok(await mode(fr) === 'duel', tag + ': التبديل لمواجهة');
      await fr.click('[data-mode=solo]'); await fr.waitForTimeout(120); ok(await mode(fr) === 'solo', tag + ': التبديل لفردي');
      ok(errs.length === 0, tag + ': بدون أخطاء كونسول' + (errs.length ? ' — ' + errs[0].slice(0, 80) : ''));
      await c.close();
    }
  }
  await b.close(); console.log(f ? 'FAILS ' + f : 'ALL OK'); process.exit(f ? 1 : 0);
})();
