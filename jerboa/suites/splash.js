const R=process.env.JROOT||'/home/user/-.';
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [n,w,h] of [['lap',1366,768],['phone',390,844],['phoneL',844,390]]){
 const c=await b.newContext({viewport:{width:w,height:h},hasTouch:w<900,isMobile:w<900});
 const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
 await p.goto('file://'+R+'/index.html');await p.waitForTimeout(600);
 await p.screenshot({path:process.env.S+'/splash_'+n+'.png'});
 const vis=await p.evaluate(()=>{const b=document.getElementById('whobtn').getBoundingClientRect();return {w:Math.round(b.width),y:Math.round(b.y),h:innerHeight}});
 await p.click('#whobtn');await p.waitForTimeout(400);
 const open=await p.evaluate(()=>!document.getElementById('spnames').hidden);
 console.log(n,JSON.stringify(vis),'who dialog opens from splash:',open,'errs',e.length);
 await p.screenshot({path:process.env.S+'/splash_who_'+n+'.png'});await c.close()}
await b.close()})();
