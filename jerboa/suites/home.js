const R=process.env.JROOT||'/home/user/-.';
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();for(const [w,h] of [[1366,768],[844,390]]){const c=await b.newContext({viewport:{width:w,height:h}});await c.addInitScript(()=>{sessionStorage.setItem('majlis_started','1');localStorage.setItem('majlis_dev','1')});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto('file://'+R+'/suwar.html?x=1&local=1');await p.waitForTimeout(900);
console.log(w,await p.evaluate(()=>{const e=document.querySelector('.home-pill');if(!e)return 'NO PILL';const r=e.getBoundingClientRect();return JSON.stringify({t:e.textContent,href:e.getAttribute('href'),x:r.x|0,y:r.y|0,w:r.width|0,h:r.height|0,dv:document.body.scrollHeight-innerHeight})}),errs);
await p.screenshot({path:'home_'+w+'.png'});}await b.close()})()
