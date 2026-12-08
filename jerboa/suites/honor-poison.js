const R=process.env.JROOT||'/home/user/-.';
const {chromium}=require('playwright');let f=0;const ok=(c,m)=>{if(!c)f++;console.log(c?'ok':'FAIL',m)};
(async()=>{const b=await chromium.launch();
const c=await b.newContext({viewport:{width:1366,height:768}});await c.addInitScript(()=>{try{sessionStorage.setItem('majlis_started','1');if(sessionStorage.getItem('__jinit'))return;sessionStorage.setItem('__jinit','1'); /* مرة وحدة بالتبويب: لمس localStorage مع كل تحميل يضيّع اللي انكتب قبل reload (file://) */
const mk=(n,r)=>({date:new Date().toISOString(),kind:'game',game:'kh',gname:'خمّن وش هو؟',uid:'u'+n,winner:n,rows:r});
if(!localStorage.getItem('majlis_honor'))localStorage.setItem('majlis_honor',JSON.stringify([mk('constructor',[{n:'constructor',s:5,r:1},{n:'toString',s:3,r:2}]),mk('__proto__',[{n:'__proto__',s:9,r:1},{n:'x',s:1,r:2}]),{date:'x',kind:'game',winner:'a',rows:[]},{date:'x',kind:'game',winner:'b',rows:[{n:'b',s:1}]},{date:'x',kind:'game',winner:'c',rows:[null]},{date:new Date().toISOString(),winner:'constructor',teams:['a'],games:['x']}]))}catch(e){}});
const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await p.goto('file://'+R+'/index.html');await p.waitForTimeout(500);
await p.click('#honorbtn');await p.waitForTimeout(400);
ok(await p.evaluate(()=>!document.getElementById('honordlg').hidden&&document.getElementById('honorbox').innerText.includes('شيخ المجلس')),'honor dialog opens with poisoned records');
ok(e.length===0,'no page errors '+e);
await p.evaluate(()=>{const h=JSON.parse(localStorage.getItem('majlis_honor'));const g=[];for(let i=0;i<350;i++)g.push({date:new Date().toISOString(),kind:'game',game:'kh',gname:'خمّن',uid:'z'+i,winner:'ف',rows:[{n:'ف',s:2,r:1},{n:'ن',s:1,r:2}]});localStorage.setItem('majlis_honor',JSON.stringify(g));
localStorage.setItem('majlis_fam',JSON.stringify({teams:[{name:'أ',pts:3},{name:'ب',pts:0}],games:['min-akoon.html'],idx:1,results:[{w:['أ']}]}))});
await p.reload();await p.waitForTimeout(500);await p.click('#fambtn');await p.waitForTimeout(400);
const n=await p.evaluate(()=>JSON.parse(localStorage.getItem('majlis_honor')).length);
ok(n===351,'family finish keeps all records: '+n);
await b.close();console.log(f?'FAILS':'ALL OK')})();
