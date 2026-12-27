// الرئيسية (نسخة 0.84): أسماء الألعاب بسطر واحد، أول سهم يروح لأول لعبة، شارة «للمشتركين» تختفي للمشترك بكل المقاسات،
// وبالداكن: صور الألعاب بألوانها، وشاشة الترحيب بدون صندوق و«الألعاب!» فاتحة فوق الأحمر، وسطر سعر نافذة الاشتراك مقروء
const R=process.env.JROOT||'/home/user/-.';
const {chromium}=require('playwright');let f=0;const ok=(c,m)=>{if(!c)f++;console.log(c?'ok':'FAIL',m)};
const SUB=()=>{try{sessionStorage.setItem('majlis_started','1');localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1',JSON.stringify({plan:'month',at:Date.now(),until:Date.now()+9e11,name:''}))}catch(e){}};
const lum=c=>{const m=c.match(/[\d.]+/g).map(Number).map((v,i)=>i<3?v/255:v);const g=v=>v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);return .2126*g(m[0])+.7152*g(m[1])+.0722*g(m[2])};
const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
(async()=>{const b=await chromium.launch();const errs=[];
const page=async(w,h,o={})=>{const c=await b.newContext({viewport:{width:w,height:h},reducedMotion:'reduce'});if(o.splash)await c.addInitScript(()=>{try{localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1',JSON.stringify({plan:'month',at:Date.now(),until:Date.now()+9e11,name:''}))}catch(e){}});else if(o.sub!==false)await c.addInitScript(SUB);else await c.addInitScript(()=>{try{sessionStorage.setItem('majlis_started','1')}catch(e){}});
 if(o.dark)await c.addInitScript(()=>{try{localStorage.setItem('majlis_dark','1')}catch(e){}});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto('file://'+R+'/index.html');await p.waitForTimeout(2300);return p};
// 1) أسماء الألعاب: سطر واحد وما تصغر أكثر من ٨٥٪ (على التلفزيون/اللابتوب/الآيباد)
for(const [w,h] of [[1920,1080],[1366,768],[1280,720],[1024,768]]){const p=await page(w,h);
 const r=await p.evaluate(()=>[...document.querySelectorAll('.game h2')].filter(e=>e.offsetParent).map(e=>{const fs=parseFloat(getComputedStyle(e).fontSize);e.style.fontSize='';const base=parseFloat(getComputedStyle(e).fontSize);e.style.fontSize=fs+'px';return {t:e.textContent.trim(),one:e.getBoundingClientRect().height<fs*1.6,sc:fs/base,fits:e.scrollWidth<=e.clientWidth+1}}));
 const bad=r.filter(x=>!x.one||x.sc<.84||!x.fits);ok(r.length>=10&&!bad.length,w+'x'+h+' every game name on one line, ≥85% size '+JSON.stringify(bad));await p.context().close()}
// 2) أول سهم بدون تركيز = أول لعبة (مو «شاشة كاملة» بالزاوية)
{const p=await page(1280,720);await p.keyboard.press('ArrowDown');ok(await p.evaluate(()=>document.activeElement.matches('a.game[data-nav-first]')),'first arrow on home focuses the first game');await p.context().close()}
// 3) شارة «للمشتركين»: ٠ للمشترك و٣ لغير المشترك (سين جيم من 1.92) بكل المقاسات (الجوال بالعرض كان يظهرها للمشترك)
for(const sub of [true,false])for(const [w,h] of [[844,390],[1920,1080],[390,844]]){const p=await page(w,h,{sub});
 const n=await p.evaluate(()=>[...document.querySelectorAll('.subonly')].filter(e=>e.getClientRects().length&&getComputedStyle(e).display!=='none').length);ok(n===(sub?0:3),(sub?'subscriber':'free')+' '+w+'x'+h+': '+n+' «للمشتركين» badges');await p.context().close()}
// 4) الداكن: صور الألعاب (؟ من أنا) بلون غامق فوق الأصفر
{const p=await page(1920,1080,{dark:1});const r=await p.evaluate(()=>{const a=document.querySelector('.g1 .art');const q=[...a.querySelectorAll('*')].find(e=>/؟/.test(e.textContent)&&!e.children.length)||a;return [getComputedStyle(q).color,getComputedStyle(a).backgroundColor]});
 ok(ratio(r[0],r[1])>=3,'dark: «؟» on the من أنا؟ picture readable ('+ratio(r[0],r[1]).toFixed(2)+')');await p.context().close()}
// 5) الداكن: شاشة الترحيب بدون صندوق، و«الألعاب!» فاتحة فوق الأحمر
{const p=await page(1920,1080,{dark:1,splash:1});const r=await p.evaluate(()=>{const s=document.querySelector('.sp-box h1 span');return {box:getComputedStyle(document.querySelector('.sp-box')).backgroundColor,fg:getComputedStyle(s).color,bg:getComputedStyle(s).backgroundColor,vis:!document.querySelector('.splash').hidden}});
 ok(r.vis&&/rgba\(0, 0, 0, 0\)|transparent/.test(r.box),'dark splash: no box behind the content ('+r.box+')');ok(ratio(r.fg,r.bg)>=4,'dark splash: «الألعاب!» readable on red ('+ratio(r.fg,r.bg).toFixed(2)+')');await p.context().close()}
// 6) الداكن: سطر «يعني … باليوم» بنافذة الاشتراك (ألوان بس) واسم الخطة المختارة
{const p=await page(1366,768,{dark:1,sub:false});await p.evaluate(()=>MAJLIS_PASS.openPaywall('hu'));await p.waitForTimeout(300);
 const r=await p.evaluate(()=>{const n=document.querySelector('.mp .pdnote');return [getComputedStyle(n).color,getComputedStyle(n).backgroundColor]});ok(ratio(r[0],r[1])>=4,'dark paywall: price note readable ('+ratio(r[0],r[1]).toFixed(2)+')');
 await p.context().close();}
{const p=await page(1366,768,{dark:1,sub:false});await p.evaluate(()=>MAJLIS_PASS.openPaywall(null,true));await p.waitForTimeout(300);
 const q=await p.evaluate(()=>{const n=document.querySelector('.plan.on .nm');return n?[getComputedStyle(n).color,getComputedStyle(n.closest('.plan')).backgroundColor]:null});ok(q&&ratio(q[0],q[1])>=4,'dark paywall: selected plan name readable ('+(q?ratio(q[0],q[1]).toFixed(2):'none')+')');await p.context().close()}
ok(errs.length===0,'no page errors '+errs.join(' | '));
await b.close();console.log(f?'FAILS '+f:'ALL OK');process.exit(f?1:0)})();
