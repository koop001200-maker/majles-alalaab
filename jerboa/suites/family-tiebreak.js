const R=process.env.JROOT||'/home/user/-.';
const {chromium}=require('playwright');let f=0;const ok=(c,m)=>{if(!c)f++;console.log(c?'ok':'FAIL',m)};
(async()=>{const b=await chromium.launch();
const c=await b.newContext({viewport:{width:1366,height:768}});await c.addInitScript(()=>{try{sessionStorage.setItem('majlis_started','1')}catch(e){}});
const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await p.goto('file://'+R+'/index.html');await p.waitForTimeout(400);
// بطولة: لعبتين تعادل → تعادل بكل المعايير → لعبة فاصلة
await p.evaluate(()=>{const g=[...document.querySelectorAll('a.game:not(.locked)')].map(a=>a.getAttribute('href'));localStorage.setItem('majlis_fam',JSON.stringify({kind:'teams',teams:[{name:'أ',pts:2},{name:'ب',pts:2}],games:g.slice(0,2),nReg:2,idx:2,started:5,results:[{order:[[0,1]],pts:[1,1],mult:1},{order:[[0,1]],pts:[1,1],mult:1}]}));});
await p.keyboard.press('Escape');await p.evaluate(()=>document.getElementById('fambtn').click());await p.waitForTimeout(200);
let t=await p.textContent('#fambox');ok(t.includes('تعادل على اللقب')&&await p.locator('[data-f=playoff]').count()===1,'full tie → playoff offered');
const h0=await p.evaluate(()=>JSON.parse(localStorage.getItem('majlis_honor')||'[]').length);ok(h0===0,'nothing saved while tie unresolved');
await p.click('[data-f=playoff]');await p.waitForTimeout(150);t=await p.textContent('#fambox');ok(t.includes('لعبة فاصلة'),'playoff stage');
const ft=await p.evaluate(()=>{const f=JSON.parse(localStorage.getItem('majlis_fam'));f.waiting=true;localStorage.setItem('majlis_fam',JSON.stringify(f));return f.games.length});ok(ft===3,'playoff game appended');
await p.evaluate(()=>{document.getElementById('famdlg').hidden=true});await p.keyboard.press('Escape');await p.evaluate(()=>document.getElementById('fambtn').click());await p.waitForTimeout(150);
await p.click('[data-f=drawall]');ok(await p.locator('[data-f=famok]').isDisabled(),'playoff cannot end in a draw');
await p.click('[data-f=clearorder]');await p.click('[data-fw="1"]');await p.click('[data-f=famok]');await p.waitForTimeout(150);
t=await p.textContent('#fambox');ok(t.includes('بطل بطولة المجلس')&&t.includes('ب')&&t.includes('الفاصلة'),'playoff winner is champion');
const f1=await p.evaluate(()=>JSON.parse(localStorage.getItem('majlis_fam')).teams.map(x=>x.pts).join());ok(f1==='2,2','playoff gives no points');
let hon=await p.evaluate(()=>JSON.parse(localStorage.getItem('majlis_honor')||'[]'));ok(hon.length===1&&hon[0].winner==='ب','champion saved once');
await p.click('[data-f=undo]');await p.waitForTimeout(150);hon=await p.evaluate(()=>JSON.parse(localStorage.getItem('majlis_honor')||'[]'));ok(hon.length===0,'undo removes the honor record');
// tie broken by wins: أ 3 pts 1 win; ب 3 pts 0 wins
await p.evaluate(()=>{const g=[...document.querySelectorAll('a.game:not(.locked)')].map(a=>a.getAttribute('href'));localStorage.setItem('majlis_fam',JSON.stringify({kind:'teams',teams:[{name:'أ',pts:3},{name:'ب',pts:3},{name:'ج',pts:3}],games:g.slice(0,2),nReg:2,idx:2,started:6,results:[{order:[[0],[1],[2]],pts:[3,1,0],mult:1},{order:[[2],[1],[0]],pts:[0,2,3],mult:1}]}));});
await p.keyboard.press('Escape');await p.evaluate(()=>document.getElementById('fambtn').click());await p.waitForTimeout(150);t=await p.textContent('#fambox');ok(t.includes('بطل بطولة المجلس')&&/انحسم/.test(t),'3-way points tie broken by wins/last game: '+t.slice(0,120));
// pick mode: last place picks next game
await p.evaluate(()=>{const g=[...document.querySelectorAll('a.game:not(.locked)')].map(a=>a.getAttribute('href'));localStorage.setItem('majlis_fam',JSON.stringify({kind:'teams',teams:[{name:'أ',pts:2},{name:'ب',pts:0}],games:g.slice(0,3),nReg:3,idx:1,pick:true,started:7,results:[{order:[[0],[1]],pts:[2,0],mult:1}]}));});
await p.keyboard.press('Escape');await p.evaluate(()=>document.getElementById('fambtn').click());await p.waitForTimeout(150);t=await p.textContent('#fambox');ok(t.includes('ب (المركز الأخير) يختار'),'last place picks');
const g3=await p.evaluate(()=>JSON.parse(localStorage.getItem('majlis_fam')).games[2]);await p.click(`[data-fpick="${g3}"]`);const g1=await p.evaluate(()=>JSON.parse(localStorage.getItem('majlis_fam')).games[1]);ok(g1===g3,'picked game moved next');
// clinch: 4 teams? 2 teams, 3 games, after 2 games lead 4-0 remaining max 2 → clinched
await p.evaluate(()=>{const g=[...document.querySelectorAll('a.game:not(.locked)')].map(a=>a.getAttribute('href'));localStorage.setItem('majlis_fam',JSON.stringify({kind:'teams',teams:[{name:'أ',pts:4},{name:'ب',pts:0}],games:g.slice(0,3),nReg:3,idx:2,started:8,results:[{order:[[0],[1]],pts:[2,0],mult:1},{order:[[0],[1]],pts:[2,0],mult:1}]}));});
await p.keyboard.press('Escape');await p.evaluate(()=>document.getElementById('fambtn').click());await p.waitForTimeout(150);ok(/ضمن(وا|ت|ن)? اللقب/.test(await p.textContent('#fambox')),'clinch detected');
// match point: 2 teams, 3 games, leader 2-0 after game 1 → winning game 2 clinches
await p.evaluate(()=>{const g=[...document.querySelectorAll('a.game:not(.locked)')].map(a=>a.getAttribute('href'));localStorage.setItem('majlis_fam',JSON.stringify({kind:'teams',teams:[{name:'أ',pts:2},{name:'ب',pts:0}],games:g.slice(0,3),nReg:3,idx:1,started:10,results:[{order:[[0],[1]],pts:[2,0],mult:1}]}));});
await p.keyboard.press('Escape');await p.evaluate(()=>document.getElementById('fambtn').click());await p.waitForTimeout(150);ok((await p.textContent('#fambox')).includes('ماتش بوينت لـأ'),'match point announced');
// no match point when the trailing team can still catch up (double final)
await p.evaluate(()=>{const g=[...document.querySelectorAll('a.game:not(.locked)')].map(a=>a.getAttribute('href'));localStorage.setItem('majlis_fam',JSON.stringify({kind:'teams',teams:[{name:'أ',pts:2},{name:'ب',pts:0}],games:g.slice(0,3),nReg:3,idx:1,dbl:true,started:11,results:[{order:[[0],[1]],pts:[2,0],mult:1}]}));});
await p.keyboard.press('Escape');await p.evaluate(()=>document.getElementById('fambtn').click());await p.waitForTimeout(150);ok(!(await p.textContent('#fambox')).includes('ماتش بوينت'),'no match point when a double final keeps it open');
// legacy stored state (old format) still renders
await p.evaluate(()=>{localStorage.setItem('majlis_fam',JSON.stringify({teams:[{name:'أ',pts:3},{name:'ب',pts:0}],games:['min-akoon.html','khammen.html'],idx:1,results:[{w:['أ'],mult:1}]}));});
await p.keyboard.press('Escape');await p.evaluate(()=>document.getElementById('fambtn').click());await p.waitForTimeout(150);ok((await p.textContent('#fambox')).includes('اللعبة 2 من 2'),'legacy tournament still loads');
await p.screenshot({path:(process.env.S||'/tmp')+'/fam_tb.png'});
ok(e.length===0,'no errs '+e);await b.close();console.log(f?'FAILS '+f:'ALL OK');process.exit(f?1:0)})();
