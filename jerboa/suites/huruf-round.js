const R=process.env.JROOT||'/home/user/-.';
const {chromium}=require('playwright');let f=0;const ok=(c,m)=>{if(!c)f++;console.log(c?'ok':'FAIL',m)};
(async()=>{const b=await chromium.launch();
for(const [n,w,h] of [['tv',1366,768],['phone',390,844],['phoneL',844,390]]){
const c=await b.newContext({viewport:{width:w,height:h},reducedMotion:'reduce'});await c.addInitScript(()=>{try{sessionStorage.setItem('majlis_started','1');window.__HF_CD=0;window.__HF_NEXT_MS=1e9}catch(e){}});
const p=await c.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));
await p.goto('file://'+R+'/huruf.html');await p.waitForTimeout(250);
await p.click('#h-start');await p.waitForTimeout(200);
for(const nm of ['فهد','نورة']){await p.fill('#in-player',nm);await p.press('#in-player','Enter')}
await p.click('#c-here');await p.waitForTimeout(300);
const tags=[];
for(let i=0;i<3;i++){
 await p.evaluate(()=>{const n=document.querySelector('#d-next');if(n)n.click()});await p.waitForTimeout(150);
 tags.push(await p.evaluate(()=>document.querySelector('.round-tag')?.textContent||''));
 if(i===1)await p.screenshot({path:process.env.S+'/hf_round_'+n+'.png'});
}
ok(tags.join('|')==='الجولة الثانية|الجولة الثالثة|الجولة الرابعة',n+' tags '+tags.join('|'));
const fit=await p.evaluate(()=>({vs:document.documentElement.scrollHeight-innerHeight,hs:document.documentElement.scrollWidth-innerWidth}));ok(fit.vs<=2&&fit.hs<=2,n+' fits '+JSON.stringify(fit));
ok(errs.length===0,n+' no errs '+errs);await c.close()}
await b.close();console.log(f?'FAILS':'ALL OK')})();
