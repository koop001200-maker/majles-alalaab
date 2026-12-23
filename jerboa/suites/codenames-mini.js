const R=process.env.JROOT||'/home/user/-.';
const {chromium,devices}=require('playwright');let f=0;const ok=(c,m)=>{if(!c)f++;console.log(c?'ok':'FAIL',m)};
(async()=>{const b=await chromium.launch();const c=await b.newContext({...devices['iPad (gen 7) landscape'],reducedMotion:'reduce'});
await c.addInitScript(()=>{sessionStorage.setItem('majlis_started','1');localStorage.setItem('majlis_dev','1')});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+R+'/codenames.html?cn=solo');await p.waitForTimeout(300);
await p.tap('[data-a=start]');await p.tap('[data-a=n][data-v="2"]');
ok((await p.textContent('.cn-tm.b')).includes('الحاسب'),'2 players -> mini mode, computer plays team 2');
ok(await p.locator('[data-a=sm][data-t=r][data-v=auto][aria-pressed=true]').count()===1,'human team defaults to auto spymaster in mini mode');
await p.tap('[data-a=go]');await p.waitForTimeout(300);
// both teams auto: no brief; wait for first auto clue
await p.waitForFunction(()=>{const S=window.CN_TEST.state();return S.phase==='guess'},null,{timeout:8000});
let S=await p.evaluate(()=>{const S=window.CN_TEST.state();return {turn:S.turn,clue:S.clue,auto:S.clue.auto,phase:S.phase,start:S.start}});
ok(S.auto&&!!S.clue.w,'auto spymaster gave a clue: «'+S.clue.w+'» '+S.clue.n);
// play our guesses (as human team 'r'): reveal intended words if our turn, else AI plays
for(let k=0;k<30;k++){
 const st=await p.evaluate(()=>{const S=window.CN_TEST.state();return {phase:S.phase,turn:S.turn,over:S.phase==='over',int:(S.clue&&S.clue.int||[]).filter(i=>!S.rev[i]&&S.key[i]===S.turn),made:S.made}});
 if(st.over)break;
 if(st.phase==='guess'&&st.turn==='r'){ if(st.int.length){await p.evaluate(i=>window.CN_TEST.reveal(i),st.int[0])}else if(st.made>=1){await p.evaluate(()=>window.CN_TEST.endTurn())} else await p.evaluate(()=>window.CN_TEST.endTurn()); }
 await p.waitForTimeout(st.turn==='b'?1700:500);
}
const fin=await p.evaluate(()=>{const S=window.CN_TEST.state();return {ph:S.phase,aiTurns:S.log.filter(e=>e.t==='b').length,aiHits:S.stats.b.found,r:S.stats.r.found}});
ok(fin.aiTurns>=1,'computer team took turns: '+JSON.stringify(fin));
ok(errs.length===0,'no errors '+errs);
await b.close();console.log(f?'FAILS '+f:'ALL OK')})();
