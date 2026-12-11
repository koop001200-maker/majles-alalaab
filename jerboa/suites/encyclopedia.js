const R=process.env.JROOT||'/home/user/-.';
const {chromium}=require('playwright');let f=0;const ok=(c,m)=>{if(!c)f++;console.log(c?'ok':'FAIL',m)};
const S='/tmp/claude-0/-home-user---/b4e8e985-6ad1-5a69-b9a9-7fff08507b25/scratchpad';
(async()=>{const b=await chromium.launch();
for(const [vn,w,h,touch] of [['tv',1366,768,false],['phone',390,844,true],['ipad',820,1180,true]]){
 const c=await b.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:w<900});await c.addInitScript(()=>{try{sessionStorage.setItem('majlis_started','1')}catch(e){}});
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+R+'/encyclopedia.html');await p.waitForTimeout(400);
 ok((await p.textContent('#count')).includes('1533'),vn+' shows 1533 questions');
 ok(await p.locator('#letters .lt').count()===29,vn+' 28 letters + all');
 const tap=async(s)=>{const l=p.locator(s).first();if(touch)await l.tap();else await l.click()};
 await tap('.lt[data-L="ب"]');ok(await p.locator('.qc').count()>0&&(await p.locator('.qc .lc').allTextContents()).every(x=>x==='ب'),vn+' letter filter ب');
 await tap('.lt[data-L=""]');
 await tap('.chip[data-c="geo"]');ok((await p.locator('.qc .tag:first-child').allTextContents()).every(x=>x==='جغرافيا'),vn+' category filter');
 await tap('.chip[data-c=""]');
 await p.fill('#q','تركيا');await p.waitForTimeout(300);ok(await p.locator('.qc').count()>0,vn+' search «تركيا» → '+await p.locator('.qc').count());
 await p.fill('#q','');await p.waitForTimeout(300);
 await p.fill('#q','اسطنبول');await p.waitForTimeout(300);ok(await p.locator('.qc').count()>0,vn+' search normalizes hamza (اسطنبول finds إسطنبول)');
 await p.fill('#q','');await p.waitForTimeout(300);
 await tap('.show');ok(await p.locator('.qc .a').count()===1,vn+' reveal one answer');
 await tap('#revall');ok(await p.locator('.show').count()===0,vn+' reveal all');
 await tap('#revall');
 await tap('#rand');ok(await p.locator('#rbox:not([hidden])').count()===1,vn+' random card');
 await tap('#rshow');ok(await p.locator('#rbox .a').count()===1,vn+' random reveal');
 await tap('#more');ok(await p.locator('.qc').count()===60,vn+' load more → 60');
 const hs=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);ok(!hs,vn+' no horizontal scroll');
 await p.screenshot({path:S+'/enc_'+vn+'.png'});
 ok(errs.length===0,vn+' no errors '+errs);await c.close()}
await b.close();console.log(f?'FAILS':'ALL OK')})();
