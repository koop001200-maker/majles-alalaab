// تصغير الصناديق (majlis.js) — نسخة 0.80: لاق إعدادات حروف وألوف بالتلفزيون
// 1) بعد كل ضغطة الشاشة تنرسم بتصغيرها الصحيح من أول إطار (كانت تطلع بحجمها الكامل ثم تنط)
// (نسخة 0.89: الإعدادات صارت تبويبات وما فيه تبويب يحتاج تصغير بالتلفزيون — نكبّر خط تبويب «الأسئلة» عشان نجرب التصغير عليه)
// 2) صندوق ما يركب حتى بأصغر تصغير ما يدخل حلقة لا تنتهي (كانت مئات التغييرات بالثانية والجهاز واقف)
const R=process.env.JROOT||'/home/user/-.';
const {chromium}=require('playwright');let f=0;const ok=(c,m)=>{if(!c)f++;console.log(c?'ok':'FAIL',m)};
(async()=>{const b=await chromium.launch();
const c=await b.newContext({viewport:{width:1920,height:1080}});await c.addInitScript(()=>{try{sessionStorage.setItem('majlis_started','1');localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1',JSON.stringify({plan:'month',at:Date.now(),until:Date.now()+9e11,name:''}))}catch(e){}});
const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await p.goto('file://'+R+'/hurouf.html');await p.waitForTimeout(600);await p.click('[data-a=setup]');await p.click('[data-mjtab="hu:questions"]');
const big=await p.addStyleTag({content:'.mjp-questions .panel{font-size:1.8em}'});await p.waitForTimeout(900);
const settled=await p.evaluate(()=>document.querySelector('.mjp-questions').style.zoom||'1');
const frames=[];for(const s of ['[data-a=time][data-v="20"]','[data-a=cat][data-v="sci"]','[data-a=qmode][data-v="turns"]','[data-a=level][data-v="hard"]']){
 frames.push(await p.evaluate(sel=>new Promise(r=>{document.querySelector(sel).click();requestAnimationFrame(()=>r(document.querySelector('.mjp-questions').style.zoom||'1'))}),s));await p.waitForTimeout(250);}
ok(settled!=='1','TV settings screen is fitted ('+settled+')');
ok(frames.every(z=>z===settled),'first frame after each tap already fitted (no jump): '+frames.join(','));
// صندوق ما يركب: نضيفه للصفحة ونعد تغييرات الستايل وهي واقفة
await p.evaluate(()=>{const d=document.createElement('div');d.id='nofit';d.style.cssText='height:120px;overflow:auto;width:300px';d.innerHTML='<p style="height:3000px;margin:0">نص طويل</p>';document.body.appendChild(d);});
await p.waitForTimeout(1200);
const w=await p.evaluate(()=>new Promise(r=>{let n=0;const mo=new MutationObserver(l=>n+=l.length);mo.observe(document.body,{subtree:true,attributes:true,attributeFilter:['style']});setTimeout(()=>{mo.disconnect();r(n)},1500)}));
ok(w<5,'unfittable box does not loop (style writes in 1.5s idle: '+w+')');
await p.setViewportSize({width:1600,height:900});await p.waitForTimeout(800);
const fit=await p.evaluate(()=>{const e=document.querySelector('.mjp-questions');return [e.scrollHeight<=e.clientHeight+3,e.style.zoom||'1']});ok(fit[0],'still fits after a resize (zoom '+fit[1]+')');
// من مقاس التلفزيون للجوال: التصغير المحفوظ ما يلزق على شاشة ما تحتاجه
await big.evaluate(x=>x.remove());await p.setViewportSize({width:390,height:844});await p.waitForTimeout(600);await p.click('[data-a=time][data-v="15"]');await p.waitForTimeout(600);
ok(await p.evaluate(()=>(document.querySelector('.mjp-questions').style.zoom||'1'))==='1','no stale zoom after switching to a phone size');
ok(e.length===0,'no errors '+e);
await b.close();console.log(f?'FAILS '+f:'ALL OK');process.exit(f?1:0)})();
