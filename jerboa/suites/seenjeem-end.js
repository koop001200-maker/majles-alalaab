const R=process.env.JROOT||'/home/user/-.';
const {chromium}=require('playwright');let f=0;const ok=(c,m)=>{if(!c)f++;console.log(c?'ok':'FAIL',m)};
(async()=>{const b=await chromium.launch();
for(const [n,w,h] of [['768',1366,768],['1080',1920,1080],['600',1280,600]]){
const c=await b.newContext({viewport:{width:w,height:h},reducedMotion:'reduce'});await c.addInitScript(()=>{try{sessionStorage.setItem('majlis_started','1');localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1',JSON.stringify({plan:'month',at:Date.now(),until:Date.now()+2592e6,name:''}));localStorage.setItem('majlis_who',JSON.stringify({kind:'teams',names:['أ','ب','ج','د']}))}catch(e){}});
const p=await c.newPage();await p.goto('file://'+R+'/seenjeem.html?start=1&sj=old');await p.waitForTimeout(700);
let k=0;while(await p.locator('.win').count()===0&&k++<200){ if(await p.locator('.q').count()){ if(await p.locator('[data-a=reveal]').count()) await p.keyboard.press('Space'); await p.keyboard.press(k%2?'1':'2'); } else { await p.keyboard.press('Enter'); } await p.waitForTimeout(40); }
await p.waitForTimeout(600);
const m=await p.evaluate(()=>{const b=document.querySelector('.win .btns');const r=b.getBoundingClientRect();const w=document.querySelector('.win');return {btnBottom:Math.round(r.bottom),vh:innerHeight,scroll:w.scrollHeight>w.clientHeight}});
ok(m.btnBottom<=m.vh+1,n+' end buttons inside viewport '+JSON.stringify(m));
await p.screenshot({path:process.env.S+'/sj_end_'+n+'.png'});await c.close()}
await b.close();console.log(f?'FAILS':'ALL OK')})();
