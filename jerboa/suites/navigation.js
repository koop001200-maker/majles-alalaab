const R=process.env.JROOT||'/home/user/-.';
// أسهم الريموت: تتنقل بين بطاقات المجلس وأزرار شاشات الألعاب
const {chromium}=require('playwright');let f=0;const ok=(c,m)=>{if(!c)f++;console.log(c?'ok':'FAIL',m)};
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:1366,height:768}});
await c.addInitScript(()=>{try{sessionStorage.setItem('majlis_started','1');localStorage.setItem('majlis_dev','1')}catch(e){}});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+R+'/index.html');await p.waitForTimeout(400);
const act=()=>p.evaluate(()=>{const a=document.activeElement;return a?(a.id||a.className||a.tagName)+'|'+(a.textContent||'').trim().slice(0,12):''});
await p.focus('a.game.g1');const a0=await act();
await p.keyboard.press('ArrowLeft');const a1=await act();ok(a1!==a0&&/game/.test(a1),'hub: ArrowLeft moves to next card '+a0+' → '+a1);
await p.keyboard.press('ArrowRight');ok(await act()===a0,'hub: ArrowRight goes back');
await p.keyboard.press('ArrowDown');const a2=await act();ok(a2!==a0,'hub: ArrowDown moves '+a2);
for(const pg of ['min-akoon','khammen','rattebha','bara','huruf','seenjeem','hurouf','wsh']){
  const q=await c.newPage();q.on('pageerror',e=>errs.push(pg+': '+e.message));await q.goto('file://'+R+'/'+pg+'.html');await q.waitForTimeout(400);
  await q.evaluate(()=>document.activeElement&&document.activeElement.blur());
  await q.keyboard.press('ArrowDown');const x=await q.evaluate(()=>document.activeElement&&document.activeElement!==document.body);
  await q.keyboard.press('ArrowDown');const y=await q.evaluate(()=>document.activeElement&&document.activeElement.textContent.trim().slice(0,14));
  ok(x,pg+': arrows reach a control ('+y+')');await q.close()}
ok(errs.length===0,'no errors '+errs);await b.close();console.log(f?'FAILS':'ALL OK')})();
