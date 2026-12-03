const R=process.env.JROOT||'/home/user/-.';
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:1366,height:768}});await c.addInitScript(()=>{sessionStorage.setItem('majlis_started','1');localStorage.setItem('majlis_dev','1')});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto('file://'+R+'/suwar.html?x=1&local=1');await p.waitForTimeout(800);
console.log(await p.evaluate(()=>{window.SW_HOST.exec('start-manual');return JSON.stringify({ph:window.SW_HOST.state().phase,t:(document.getElementById('toast')||{}).textContent})}));
await p.screenshot({path:'empty.png'});console.log('errs',errs);await b.close()})()
