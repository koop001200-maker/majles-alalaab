const R=process.env.JROOT||'/home/user/-.';
const {chromium}=require('playwright');let f=0;const ok=(c,m)=>{if(!c)f++;console.log(c?'ok':'FAIL',m)};const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();
const c=await b.newContext({viewport:{width:1920,height:1080},reducedMotion:'reduce'});await c.addInitScript(()=>{try{sessionStorage.setItem('majlis_started','1');localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1',JSON.stringify({plan:'month',at:Date.now(),until:Date.now()+2592e6,name:''}))}catch(e){}});
const p=await c.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));
await p.goto('file://'+R+'/hurouf.html');await sleep(300);
// كانت «تجربة سريعة» (انشالت 0.92): نفس إعداداتها ثم «ابدأ اللعب»
await p.evaluate(()=>localStorage.setItem('hu_settings_v1',JSON.stringify({n:4,target:1,mode:'device',judge:'auto'})));await p.reload();await sleep(300);
await p.click('.home [data-a=start]');await sleep(500);
// claim one cell for team 0
await p.click('.hx.free');await sleep(1700);await p.click('.bell-btn[data-t="0"]');await sleep(150);await p.click('[data-a=reveal]');await p.click('[data-a=ok]');await sleep(300);
let st=await p.evaluate(()=>__hu.M.state);ok(st.board.some(c=>c.o===0)&&st.phase==='result','cell claimed → result');
ok(await p.locator('[data-a=undo]').count()===1,'undo button visible');
await p.click('[data-a=undo]');await sleep(300);
st=await p.evaluate(()=>__hu.M.state);ok(st.board.every(c=>c.o===-1)&&(st.phase==='judge'||st.phase==='answering'),'undo → cell free again, back to '+st.phase);
ok(await p.locator('[data-a=undo]').count()===0,'undo button gone');
// adjust wins
const target=await p.evaluate(()=>__hu.M.settings.target);
await p.click('.wadj button[data-t="0"][data-v="1"]').catch(()=>{});await sleep(200);
st=await p.evaluate(()=>__hu.M.state);ok(target===1?st.wins[0]===0:st.wins[0]===1,'wins adjust respects target-1 cap (target '+target+') wins='+st.wins);
ok(errs.length===0,'no errs '+errs);await b.close();console.log(f?'FAILS':'ALL OK')})();
