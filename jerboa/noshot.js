/* يعطّل لقطات الشاشة داخل مجموعات الاختبار (ما نبي صور تنكتب في المشروع) */
try {
  const g = require('child_process').execSync('npm root -g').toString().trim();
  let pw; try { pw = require('playwright'); } catch (e) { pw = require(g + '/playwright'); }
  const wrapPage = p => { p.screenshot = async () => Buffer.alloc(0); return p; };
  const wrapCtx = c => { const np = c.newPage.bind(c); c.newPage = async (...a) => wrapPage(await np(...a)); c.on('page', wrapPage); return c; };
  const wrapBrowser = b => { const nc = b.newContext.bind(b); b.newContext = async (...a) => wrapCtx(await nc(...a)); const np = b.newPage.bind(b); b.newPage = async (...a) => wrapPage(await np(...a)); return b; };
  // (1.12) صفحات file:// داخل إطار: كروميوم أحياناً (~٢٥٪) يعطي الإطار تخزين منفصل عن الصفحة الأم، فاللعبة ما تشوف «majlis_fam»
  // (البطولة) — يصير بالنسخ القديمة بعد. على الموقع الحقيقي (https نفس الأصل) ما يصير. هذا العلم يوحّد أصل file:// فيثبت الاختبار.
  const FA = '--allow-file-access-from-files';
  const l = pw.chromium.launch.bind(pw.chromium); pw.chromium.launch = async (o, ...a) => { o = Object.assign({}, o); o.args = (o.args || []).concat((o.args || []).includes(FA) ? [] : [FA]); return wrapBrowser(await l(o, ...a)); };
} catch (e) {}
