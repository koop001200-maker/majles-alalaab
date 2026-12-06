// برا السالفة — أخطاء طلعت من تجربة اللعب الحية (نسخة 0.78)
const R=process.env.JROOT||'/home/user/-.';
const {chromium}=require('playwright');let f=0;const ok=(c,m)=>{if(!c)f++;console.log(c?'ok':'FAIL',m)};
const G=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('br_game_v1')));
(async()=>{const b=await chromium.launch();
const mk=async()=>{const c=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});await c.addInitScript(()=>{try{sessionStorage.setItem('majlis_started','1');if(!localStorage.getItem('majlis_who'))localStorage.setItem('majlis_who',JSON.stringify({kind:'players',names:['فهد','نورة','سعد']}))}catch(e){}});const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));await p.goto('file://'+R+'/bara.html');await p.waitForTimeout(300);return {c,p,e}};
const toTalk=async p=>{await p.click('[data-a=start]');await p.waitForTimeout(150);for(let i=0;i<3;i++){await p.click('[data-a=show]');await p.waitForTimeout(60);await p.click('[data-a=hide]');await p.waitForTimeout(60);}if((await G(p)).phase==='ask'){await p.click('[data-a=askskip]');await p.waitForTimeout(80);}};
// 1) انتهاء وقت النقاش يفتح التصويت صح (كان ينهار ويعلّق اللعبة)
{const {c,p,e}=await mk();await toTalk(p);
 await p.evaluate(()=>{const g=JSON.parse(localStorage.getItem('br_game_v1'));g.timeLeft=2;localStorage.setItem('br_game_v1',JSON.stringify(g));});
 await p.reload();await p.waitForTimeout(250);await p.click('[data-a=resume]');await p.waitForTimeout(150);
 if((await p.textContent('[data-a=pause]')).includes('كمّل'))await p.click('[data-a=pause]');
 await p.waitForTimeout(3300);const g=await G(p);
 ok(g.phase==='vote'&&Array.isArray(g.vorder)&&g.vorder.length===3&&g.vi===0,'timer end → secret vote ready '+JSON.stringify([g.phase,g.vorder,g.vi]));
 ok((await p.textContent('#app')).includes('التصويت السري'),'vote screen shown');ok(e.length===0,'no errors after timer end '+e);await c.close();}
// 2) لعبة محفوظة عالقة من الخطأ القديم ترجع تشتغل
{const {c,p,e}=await mk();await toTalk(p);
 await p.evaluate(()=>{const g=JSON.parse(localStorage.getItem('br_game_v1'));g.phase='vote';delete g.vorder;delete g.vi;localStorage.setItem('br_game_v1',JSON.stringify(g));});
 await p.reload();await p.waitForTimeout(250);await p.click('[data-a=resume]');await p.waitForTimeout(150);
 ok((await p.textContent('#app')).includes('التصويت السري')&&e.length===0,'stuck saved game heals '+e);await c.close();}
// 3) ضغطتين سريعة على «أصوّت» ما تحسب صوت بالغلط
{const {c,p,e}=await mk();await toTalk(p);await p.click('[data-a=tovote]');await p.waitForTimeout(150);
 const bb=await p.locator('[data-a=vshow]').boundingBox();await p.mouse.dblclick(bb.x+bb.width/2,bb.y+bb.height/2);await p.waitForTimeout(150);
 let g=await G(p);ok(Object.keys(g.votes).length===0,'double tap on vote button casts no vote '+JSON.stringify(g.votes));
 await p.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2);g=await G(p);ok(Object.keys(g.votes).length===0,'second tap right after the ballot opens is ignored');
 await p.waitForTimeout(500);await p.locator('[data-a=vote]').first().click();await p.waitForTimeout(100);g=await G(p);ok(Object.keys(g.votes).length===1,'a normal vote still counts');
 ok(e.length===0,'no errors '+e);await c.close();}
// 4) كشف الأصوات بالتدريج: أزرار التخمين مخفية أثناء الكشف، وضغطة على البطاقة تخلّصه
{const c=await b.newContext({viewport:{width:390,height:844}});await c.addInitScript(()=>{try{sessionStorage.setItem('majlis_started','1');localStorage.setItem('majlis_who',JSON.stringify({kind:'players',names:['فهد','نورة','سعد']}))}catch(e){}});
 const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));await p.goto('file://'+R+'/bara.html');await p.waitForTimeout(300);
 await p.click('[data-a=start]');await p.waitForTimeout(150);for(let i=0;i<3;i++){await p.click('[data-a=show]',{force:true});await p.waitForTimeout(60);await p.click('[data-a=hide]',{force:true});await p.waitForTimeout(60);}
 if((await G(p)).phase==='ask'){await p.click('[data-a=askskip]');await p.waitForTimeout(80);}await p.click('[data-a=tovote]');await p.waitForTimeout(150);
 for(let k=0;k<3;k++){const g=await G(p);await p.click('[data-a=vshow]',{force:true});await p.waitForTimeout(500);const v=g.vorder[g.vi];await p.click('[data-a=vote][data-i="'+[0,1,2].find(i=>i!==v)+'"]',{force:true});await p.waitForTimeout(120);}
 ok((await G(p)).phase==='verdict'&&await p.locator('.rv.on .tallyrow span').count()>0&&(await p.textContent('.rv')).match(/الأكثر أصوات|تعادلت/),'verdict reveals votes step by step');
 ok(await p.$eval('[data-a=gopt]',x=>getComputedStyle(x).visibility)==='hidden','guess buttons hidden during the reveal (no blind taps)');
 await p.mouse.click(195,300);await p.waitForTimeout(80);ok(await p.locator('.rv.on').count()===0&&await p.$eval('[data-a=gopt]',x=>getComputedStyle(x).visibility)==='visible','tap skips the reveal');
 await p.waitForTimeout(500);await p.click('[data-a=gno]');await p.waitForTimeout(100);ok((await G(p)).phase==='scores'&&e.length===0,'guess works after skip, no errors '+e);await c.close();}
await b.close();console.log(f?'FAILS '+f:'ALL OK');process.exit(f?1:0)})();
