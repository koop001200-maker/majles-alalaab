const R=process.env.JROOT||'/home/user/-.';
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'ok ':'FAIL ')+m);if(!c)f++};
const ctx=async()=>{const c=await b.newContext({viewport:{width:1366,height:768}});await c.addInitScript(()=>{try{sessionStorage.setItem('majlis_started','1');localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1',JSON.stringify({plan:'month',at:Date.now(),until:Date.now()+864e5*30,name:''}))}catch(e){}});return c};
// rattebha
{const c=await ctx();const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));await p.goto('file://'+R+'/rattebha.html');await p.waitForTimeout(300);
await p.click('[data-ui=homestart]');await p.waitForTimeout(200);
if(!await p.locator('#tn-0').count()){console.log(await p.evaluate(()=>[...document.querySelectorAll('[data-a]')].map(x=>x.dataset.a).join(',')))}
await p.fill('#tn-0','الصقور');await p.fill('#tn-1',' الصقور ');await p.click('[data-ui=start]');await p.waitForTimeout(200);
ok(await p.locator('.error').count()&&(await p.textContent('.error')).includes('مكرر'),'rattebha dup refused');
await p.fill('#tn-1','النمور');await p.click('[data-ui=start]');await p.waitForTimeout(300);
ok(!(await p.locator('#tn-0').count()),'rattebha distinct names start');ok(!e.length,'rt no errors '+e);await c.close()}
// min-akoon
{const c=await ctx();const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));await p.goto('file://'+R+'/min-akoon.html');await p.waitForTimeout(300);
await p.click('[data-act=setup]');await p.waitForTimeout(200);
const ins=p.locator('[data-team-name]');const n=await ins.count();ok(n>=2,'mak inputs '+n);
await ins.nth(0).fill('أ');await ins.nth(1).fill('أ');await p.click('[data-act=start]');await p.waitForTimeout(200);
ok((await p.evaluate(()=>document.body.innerText)).includes('مكرر'),'mak dup refused');
await ins.nth(1).fill('ب');await p.click('[data-act=start]');await p.waitForTimeout(300);
ok(!(await p.evaluate(()=>document.body.innerText)).includes('مكرر'),'mak distinct ok');ok(!e.length,'mak no errors '+e);await c.close()}
// khammen
{const c=await ctx();const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));await p.goto('file://'+R+'/khammen.html');await p.waitForTimeout(300);
await p.click('[data-ui=quick]');await p.waitForTimeout(200);
const before=await p.evaluate(()=>JSON.parse(localStorage.getItem('kh_settings_v1')||'{}').players||[]);
await p.fill('#new-player','سعود');await p.press('#new-player','Enter');await p.waitForTimeout(100);await p.fill('#new-player','سعود');await p.press('#new-player','Enter');await p.waitForTimeout(150);
const txt=await p.evaluate(()=>document.body.innerText);ok(txt.includes('موجود'),'kh dup refused');const pl=await p.evaluate(()=>JSON.parse(localStorage.getItem('kh_settings_v1')).players);ok(pl.filter(x=>x==='سعود').length===1,'kh not added twice '+pl);ok(!e.length,'kh no errors '+e);await c.close()}
console.log(f?'FAILS '+f:'ALL OK');await b.close()})()
