const R=process.env.JROOT||'/home/user/-.';
const {chromium}=require('playwright');let f=0;const ok=(c,m)=>{if(!c)f++;console.log(c?'ok':'FAIL',m)};
(async()=>{const b=await chromium.launch();
for(const sub of [false,true]){
 const c=await b.newContext({viewport:{width:1366,height:768}});await c.addInitScript((sub)=>{try{sessionStorage.setItem('majlis_started','1');localStorage.setItem('majlis_who',JSON.stringify({kind:'teams',names:['أ','ب']}));if(sub){localStorage.setItem('majlis_dev','1');localStorage.setItem('majlis_sub_v1',JSON.stringify({plan:'month',at:Date.now(),until:Date.now()+2592e6,name:''}))}}catch(e){}},sub);
 const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
 await p.goto('file://'+R+'/index.html');await p.waitForTimeout(500);
 const locked=await p.evaluate(()=>[...document.querySelectorAll('a.game.sublocked')].map(x=>x.dataset.g).join());
 ok(locked===(sub?'':'hu,sw,sj'),'sub='+sub+' locked cards: '+locked);
 for(const g of ['hu']){
  await p.click('a.game[data-g='+g+']');await p.waitForTimeout(600);
  const pay=await p.locator('.mp-back').count(), fr=await p.locator('#play iframe, #play:not([hidden])').count();
  ok(pay===0&&fr>0,'sub='+sub+' click '+g+' opens the game (0.99: guest sees the game lock, not the paywall) paywall='+pay+' playOpen='+fr);
  if(!sub){await p.goto('file://'+R+'/index.html');await p.waitForTimeout(300)}
  else {await p.evaluate(()=>{const b=document.getElementById('hm');});}
  if(sub){await p.goto('file://'+R+'/index.html');await p.waitForTimeout(300)}
 }
 for(const pg of ['hurouf.html','seenjeem.html']){
  await p.goto('file://'+R+'/'+pg);await p.waitForTimeout(500);
  const gate=await p.locator('[aria-label="للمشتركين فقط"]').count();
  ok(gate===(sub?0:1),'sub='+sub+' direct '+pg+' gate='+gate);
 }
 ok(e.length===0,'no errs '+e);await c.close()}
await b.close();console.log(f?'FAILS':'ALL OK')})();
