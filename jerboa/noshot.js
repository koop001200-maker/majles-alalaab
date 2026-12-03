/* يعطّل لقطات الشاشة داخل مجموعات الاختبار (ما نبي صور تنكتب في المشروع) */
try {
  const g = require('child_process').execSync('npm root -g').toString().trim();
  let pw; try { pw = require('playwright'); } catch (e) { pw = require(g + '/playwright'); }
  const wrapPage = p => { p.screenshot = async () => Buffer.alloc(0); return p; };
  const wrapCtx = c => { const np = c.newPage.bind(c); c.newPage = async (...a) => wrapPage(await np(...a)); c.on('page', wrapPage); return c; };
  const wrapBrowser = b => { const nc = b.newContext.bind(b); b.newContext = async (...a) => wrapCtx(await nc(...a)); const np = b.newPage.bind(b); b.newPage = async (...a) => wrapPage(await np(...a)); return b; };
  const l = pw.chromium.launch.bind(pw.chromium); pw.chromium.launch = async (...a) => wrapBrowser(await l(...a));
} catch (e) {}
