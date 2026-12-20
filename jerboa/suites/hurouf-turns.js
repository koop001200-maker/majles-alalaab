// حروف وألوف: نظام «لكل فريق سؤال» — بدون جرس، السؤال للفريق صاحب الدور
const R=process.env.JROOT||'/home/user/-.';
const {chromium}=require('playwright');let f=0;const ok=(c,m)=>{if(!c)f++;console.log(c?'ok':'FAIL',m)};const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();
const c=await b.newContext({viewport:{width:1920,height:1080},reducedMotion:'reduce'});await c.addInitScript(()=>{try{sessionStorage.setItem('majlis_started','1');localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1',JSON.stringify({plan:'month',at:Date.now(),until:Date.now()+2592e6,name:''}))}catch(e){}});
const p=await c.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));
await p.goto('file://'+R+'/hurouf.html');await sleep(300);await p.click('[data-a=setup]');await sleep(200);
// default fast: chip exists, pressed on fast
ok(await p.locator('[data-a=qmode][data-v=fast][aria-pressed=true]').count()===1,'default = fast');
await p.click('[data-mjtab="hu:questions"]');await p.click('[data-a=qmode][data-v=turns]');await sleep(150);
ok(await p.locator('[data-a=qmode][data-v=turns][aria-pressed=true]').count()===1,'turns chip pressed');
ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('hu_settings_v1')).qmode)==='turns','saved');
await p.click('[data-a=play]');await sleep(500);
// round 1: team 0 picks → goes straight to answering for team 0, no bell phase
await p.click('.hx.free');await sleep(2000);
let st=await p.evaluate(()=>__hu.M.state);
ok(st.phase==='answering'&&st.cur.buzz.team===0,'turn 1 → team 0 answers directly ('+st.phase+')');
ok(await p.locator('.bell-btn').count()===0,'no bell buttons');
await p.click('[data-a=reveal]');await p.click('[data-a=ok]');await sleep(300);
await p.click('[data-a=next]');await sleep(500);
await p.click('.hx.free');await sleep(2000);
st=await p.evaluate(()=>__hu.M.state);
ok(st.phase==='answering'&&st.cur.buzz.team===1,'turn 2 → team 1 answers ('+st.phase+')');
// wrong answer → rival steal still allowed
await p.click('[data-a=reveal]');await p.click('[data-a=no]');await sleep(300);
st=await p.evaluate(()=>__hu.M.state);ok(st.phase==='answering'&&st.cur.buzz.team===0&&st.cur.buzz.rival,'wrong → other team gets the steal');
ok(errs.length===0,'no errs '+errs);await b.close();console.log(f?'FAILS':'ALL OK')})();
