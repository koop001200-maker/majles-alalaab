const R=process.env.JROOT||'/home/user/-.';
const {chromium}=require('playwright');let f=0;const ok=(c,m)=>{if(!c)f++;console.log(c?'ok':'FAIL',m)};const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch();
const c=await b.newContext({viewport:{width:1920,height:1080},reducedMotion:'reduce'});await c.addInitScript(()=>{try{sessionStorage.setItem('majlis_started','1');localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1',JSON.stringify({plan:'month',at:Date.now(),until:Date.now()+2592e6,name:''}))}catch(e){}});
const p=await c.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));
await p.goto('file://'+R+'/hurouf.html');await sleep(300);
// كانت «تجربة سريعة» (انشالت 0.92): نفس إعداداتها ثم «ابدأ اللعب»
await p.evaluate(()=>localStorage.setItem('hu_settings_v1',JSON.stringify({n:4,target:1,mode:'device',judge:'auto'})));await p.reload();await sleep(300);
await p.click('.home [data-a=start]');await sleep(500);
await p.evaluate(() => { const s = __hu.M.state; s.board.forEach((c, i) => { if (i >= 4 && i < 7) c.o = 0; if (i === 7) c.o = -1; }); s.board[7].dead = false; s.phase = 'board'; s.turn = 0; s.cur = null; s.board[7].l = 'ب'; });
await p.click('.hx[data-i="7"]');await sleep(1700);await p.click('.bell-btn[data-t="0"]');await sleep(150);await p.click('[data-a=reveal]');await p.click('[data-a=ok]');await sleep(2900);
const st=await p.evaluate(()=>__hu.M.state);ok(st.phase==='matchwin','match won '+st.phase);
const H=await p.evaluate(()=>JSON.parse(localStorage.getItem('majlis_honor')||'[]'));
ok(H.length===1&&H[0].game==='hu','match recorded in honor (no trial since 0.92) '+H.length);

await p.screenshot({path:process.env.S+'/hu_win_awards.png'});
ok(errs.length===0,'no errs '+errs);await b.close();console.log(f?'FAILS':'ALL OK')})();
