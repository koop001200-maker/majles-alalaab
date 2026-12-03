const R=process.env.JROOT||'/home/user/-.';
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [n,w,h] of [['tv',1920,1080],['phone',390,844]]){
const c=await b.newContext({viewport:{width:w,height:h},isMobile:w<900,hasTouch:w<900});await c.addInitScript(()=>{try{sessionStorage.setItem('majlis_started','1');
const mk=(g,gn,rows,d)=>({date:new Date(Date.now()-d*36e5).toISOString(),kind:'game',game:g,gname:gn,uid:g+d,sig:g+d,winner:rows.filter(x=>x.r===1).map(x=>x.n).join(' و '),rows,awards:[]});
localStorage.setItem('majlis_honor',JSON.stringify([
 mk('kh','خمّن وش هو؟',[{n:'فهد',s:80,r:1},{n:'نورة',s:55,r:2},{n:'سعد',s:30,r:3}],50),
 mk('wsh','وش الصح؟',[{n:'نورة',s:12,r:1},{n:'فهد',s:9,r:2},{n:'سعد',s:9,r:2}],30),
 mk('mak','من أنا؟',[{n:'فريق الصقور',s:20,r:1},{n:'فريق النخيل',s:14,r:2}],20),
 mk('hf','لخبطة حروف',[{n:'فهد',s:7,r:1},{n:'نورة',s:5,r:2},{n:'سعد',s:1,r:3}],5),
 {date:new Date().toISOString(),winner:'فريق الصقور',teams:['فريق الصقور','فريق النخيل'],games:['من أنا؟']}]))}catch(e){}});
const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await p.goto('file://'+R+'/index.html');await p.waitForTimeout(500);
await p.click('#honorbtn');await p.waitForTimeout(400);
const fits=await p.evaluate(()=>{const b=document.getElementById('honorbox').getBoundingClientRect();return {bottom:Math.round(b.bottom),vh:innerHeight,sh:document.getElementById('honorbox').scrollHeight,ch:document.getElementById('honorbox').clientHeight}});
console.log(n,JSON.stringify(fits),'errs',e.length);
await p.screenshot({path:process.env.S+'/honor_'+n+'.png'});await c.close()}
await b.close()})();
