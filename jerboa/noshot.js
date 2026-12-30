/* يعطّل لقطات الشاشة داخل مجموعات الاختبار (ما نبي صور تنكتب في المشروع) */
try {
  const g = require('child_process').execSync('npm root -g').toString().trim();
  let pw; try { pw = require('playwright'); } catch (e) { pw = require(g + '/playwright'); }
  const wrapPage = p => { if (p.__mj) return p; p.__mj = 1; p.screenshot = async () => Buffer.alloc(0);
    // (1.93) الموقع يدخل الشاشة الكاملة مع أول ضغطة، وPlaywright ما يغيّر المقاس وهي كاملة: نطلع أول ثم نغيّر
    const sv = p.setViewportSize.bind(p); p.setViewportSize = async v => { try { return await sv(v); } catch (e) { if (!/fullscreen/.test(e.message)) throw e; await p.evaluate(() => document.exitFullscreen()).catch(() => {}); await p.waitForTimeout(150); return sv(v); } }; return p; };
  const wrapCtx = c => { const np = c.newPage.bind(c); c.newPage = async (...a) => wrapPage(await np(...a)); c.on('page', wrapPage); return c; };
  /* (1.99) «الخطفة» مفتوحة للكل، ومعها «أسئلة كل لعبة» بدل خيارات الطول. هذي السويتات تفحص الأطوال القديمة (٥ أسئلة بفوق ولا تحت ووين هذي، وخيارات الطول) — ?kh=old لسا مدعوم؛ الجديد تغطيه kh-flow وkh-rounds */
  const KHOLD = /(requests-(114|117|118|121|122|123|125|162|173|173b|173c|174|193)|hl-(2|8|16)|mp-lamma)\.js$/.test(process.argv[1] || '') ? "try{localStorage.setItem('majlis_kh','0')}catch(e){}" : '';
  const wrapBrowser = b => { const nc = b.newContext.bind(b); b.newContext = async (...a) => { const c = wrapCtx(await nc(...a)); await c.addInitScript("try{sessionStorage.setItem('majlis_jwhome','1');localStorage.setItem('majlis_dev_mig','1');if(!localStorage.getItem('jw_host_v1'))localStorage.setItem('jw_host_v1',JSON.stringify({code:'12345',phase:'lobby',players:[],settings:{sv:27,solo:false,penalty:true,off:{},fdSec:30}}))}catch(e){}"); if (KHOLD) await c.addInitScript(KHOLD); if (!/jw-mix\.js$/.test(process.argv[1] || "")) await c.addInitScript("try{localStorage.setItem('majlis_jw_mix','0')}catch(e){}"); return c; }; /* (1.62) لمّة تبدأ بشاشة «ابدأ اللعب»؛ الاختبارات القديمة تتخطاها وتبدأ بالافتراضيات القديمة (فرق + خصم، requests-162 يرجّعها) */ const np = b.newPage.bind(b); b.newPage = async (...a) => wrapPage(await np(...a)); return b; };
  // (1.12) صفحات file:// داخل إطار: كروميوم أحياناً (~٢٥٪) يعطي الإطار تخزين منفصل عن الصفحة الأم، فاللعبة ما تشوف «majlis_fam»
  // (البطولة) — يصير بالنسخ القديمة بعد. على الموقع الحقيقي (https نفس الأصل) ما يصير. هذا العلم يوحّد أصل file:// فيثبت الاختبار.
  const FA = '--allow-file-access-from-files';
  const l = pw.chromium.launch.bind(pw.chromium); pw.chromium.launch = async (o, ...a) => { o = Object.assign({}, o); o.args = (o.args || []).concat((o.args || []).includes(FA) ? [] : [FA]); return wrapBrowser(await l(o, ...a)); };
} catch (e) {}
