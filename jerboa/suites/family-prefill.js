const R=process.env.JROOT||'/home/user/-.';
const {chromium}=require('playwright');let f=0;const ok=(c,m)=>{if(!c)f++;console.log(c?'ok':'FAIL',m)};
(async()=>{const b=await chromium.launch();
const c=await b.newContext({viewport:{width:1366,height:768}});await c.addInitScript(()=>{try{sessionStorage.setItem('majlis_started','1')}catch(e){}});
const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await p.goto('file://'+R+'/index.html');await p.waitForTimeout(400);
await p.evaluate(()=>{const g=[...document.querySelectorAll('a.game:not(.locked)')].map(a=>a.getAttribute('href'));localStorage.setItem('majlis_fam',JSON.stringify({kind:'teams',teams:[{name:'أ',pts:0},{name:'ب',pts:0},{name:'ج',pts:0}],games:g.slice(0,2),nReg:2,idx:0,started:9,results:[]}));});
await p.evaluate(()=>document.getElementById('fambtn').click());await p.waitForTimeout(150);
await p.click('[data-f=play]');await p.waitForTimeout(900);
const fr=p.frames().find(x=>x!==p.mainFrame());ok(!!fr,'game frame open');
ok(await fr.evaluate(()=>JSON.stringify(window.MAJLIS_FAM_TEAMS&&MAJLIS_FAM_TEAMS()))==='["أ","ب","ج"]','game sees tournament teams');
await fr.evaluate(()=>parent.postMessage({majlis:{famscores:[{n:'أ',s:5},{n:'ب',s:9},{n:'ج',s:5}]}},'*'));
await fr.evaluate(()=>parent.postMessage({majlis:'famback'},'*'));await p.waitForTimeout(400);
const t=await p.textContent('#fambox');ok(t.includes('رتّبناها لكم'),'ranking prefilled from game scores');
ok(!(await p.locator('[data-f=famok]').isDisabled()),'confirm ready');
await p.click('[data-f=famok]');await p.waitForTimeout(150);
ok(await p.locator('#fambox .f-podium.f-rv').count()===1&&await p.locator('#fambox [data-f=next]').count()===1,'after approve: the game result podium comes first');
const pts=await p.evaluate(()=>JSON.parse(localStorage.getItem('majlis_fam')).teams.map(t=>t.pts).join());ok(pts==='0,3,0','ب 1st=3, أ/ج tied 2nd → 0 '+pts);
// playoff: game sees only tied teams
await p.evaluate(()=>{const f=JSON.parse(localStorage.getItem('majlis_fam'));f.games.push(f.games[0]);f.idx=2;f.tb=[0,2];f.waiting=true;localStorage.setItem('majlis_fam',JSON.stringify(f));});
await p.keyboard.press('Escape');await p.evaluate(()=>document.getElementById('fambtn').click());await p.waitForTimeout(150);
ok(await p.locator('[data-fw]').count()===2,'playoff ranking shows only tied teams');
await p.click('[data-f=replay]');await p.waitForTimeout(900);const fr2=p.frames().find(x=>x!==p.mainFrame());
ok(await fr2.evaluate(()=>JSON.stringify(MAJLIS_FAM_TEAMS()))==='["أ","ج"]','playoff game gets only tied teams');
// نسخة 0.79: نتيجة لعبة سابقة محفوظة (نفس الأسماء) ما تنقرا بدل اللعبة الحالية، ونهايتها ما تطلّع شريط الرجوع
{const q=await c.newPage();q.on('pageerror',x=>e.push(x.message));await q.goto('file://'+R+'/index.html');await q.waitForTimeout(300);
 await q.evaluate(()=>{localStorage.setItem('majlis_fam',JSON.stringify({kind:'teams',teams:[{name:'أ',pts:0},{name:'ب',pts:0},{name:'ج',pts:0}],games:['bara.html','khammen.html'],nReg:2,idx:0,started:21,results:[]}));
  localStorage.setItem('br_game_v1',JSON.stringify({players:[{name:'أ',score:7},{name:'ب',score:2},{name:'ج',score:1}],phase:'over',round:3,total:3,history:[]}));
  localStorage.setItem('zz_old_game',JSON.stringify({teams:[{name:'أ',score:900},{name:'ب',score:100},{name:'ج',score:50}]}));});
 await q.evaluate(()=>{window.__m=[];window.addEventListener('message',ev=>window.__m.push(JSON.stringify(ev.data)))});
 await q.evaluate(()=>document.getElementById('fambtn').click());await q.waitForTimeout(150);await q.click('[data-f=play]');await q.waitForTimeout(2300);
 const g=q.frames().find(x=>x!==q.mainFrame());
 ok(await g.locator('.mj-famback').count()===0&&!(await q.evaluate(()=>window.__m.join()))
  .includes('famscores'),'stale finished save: no return bar, no scores sent');
 await g.evaluate(()=>localStorage.setItem('br_game_v1',JSON.stringify({players:[{name:'أ',score:1},{name:'ب',score:5},{name:'ج',score:3}],phase:'over',round:3,total:3,history:[]})));
 await q.waitForTimeout(1600);const sent=await q.evaluate(()=>window.__m.find(x=>x.includes('famscores'))||'');
 ok(sent.includes('"s":5')&&!sent.includes('900'),'scores come from the game just played, not an old save '+sent);
 ok(await g.locator('.mj-famback [data-mj-famback]').count()===1,'real end shows the return banner with «النتيجة الحين»');
 await q.close();}
ok(e.length===0,'no errs '+e);await b.close();console.log(f?'FAILS '+f:'ALL OK');process.exit(f?1:0)})();
