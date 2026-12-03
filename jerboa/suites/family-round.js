const R=process.env.JROOT||'/home/user/-.';
const {chromium}=require('playwright');const S=process.env.S;
let f=0;const ok=(c,m)=>{if(!c){f++;console.log('FAIL',m)}else console.log('ok',m)};
(async()=>{const b=await chromium.launch();
for(const [w,h] of [[1366,768],[390,844],[844,390],[1920,1080]]){
const c=await b.newContext({viewport:{width:w,height:h},reducedMotion:'reduce'});await c.addInitScript(()=>{try{sessionStorage.setItem('majlis_started','1')}catch(e){}});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+R+'/index.html');await p.waitForTimeout(400);
const lay=await p.evaluate(()=>({vs:document.documentElement.scrollHeight-innerHeight,btn:[...document.querySelectorAll('.subrow button')].every(b=>{const r=b.getBoundingClientRect();return r.bottom<=innerHeight+1&&r.right<=innerWidth+1&&r.left>=-1})}));
ok((lay.vs<=1||w<=640||h<=520)&&(lay.btn||w<=640||h<=520),w+'x'+h+' hub still fits with the new buttons '+JSON.stringify(lay));
if(w!==1366){await p.screenshot({path:S+'/fam_hub_'+w+'.png'});await c.close();continue}
await p.click('#fambtn');await p.waitForTimeout(200);
ok(await p.locator('#famdlg').isVisible(),'family dialog opens');await p.screenshot({path:S+'/fam_setup.png'});
// same names → error
await p.fill('[data-ft="1"]',await p.inputValue('[data-ft="0"]'));await p.click('[data-f=start]');ok((await p.textContent('#fambox')).includes('مختلفة'),'duplicate team names refused');
await p.fill('[data-ft="1"]','العيال');await p.click('[data-f=addteam]');await p.fill('[data-ft="2"]','البنات');
ok(await p.locator('[data-fg][aria-pressed=true]').count()===3,'3 games preselected');
await p.click('[data-f=start]');await p.waitForTimeout(150);
ok((await p.textContent('#fambox')).includes('اللعبة 1 من 3'),'stage 1 shown');await p.screenshot({path:S+'/fam_stage.png'});
for(let g=0;g<3;g++){
  await p.click('[data-f=play]');await p.waitForTimeout(700);
  ok(await p.locator('#play iframe').count()===1,'game '+(g+1)+' opens in frame');
  ok(await p.locator('#fambar').isHidden(),'family bar hidden during the game');
  // game returns home (simulate the in-game home button)
  await p.evaluate(()=>{const fr=document.querySelector('#play iframe');window.postMessage({},'*');});
  await p.goBack();await p.waitForTimeout(500);
  ok(await p.locator('#famdlg').isVisible()&&(await p.textContent('#fambox')).includes('مين فاز'),'after game '+(g+1)+' asks who won');
  if(g===0)await p.screenshot({path:S+'/fam_result.png'});
  ok(await p.locator('[data-f=famok]').isDisabled(),'confirm disabled until a pick');
  if(g===1){await p.click('[data-fw="0"]');await p.click('[data-fw="1"]');ok((await p.textContent('[data-f=famok]')).includes('التعادل'),'two picks = tie')}else await p.click('[data-fw="1"]');
  await p.click('[data-f=famok]');await p.waitForTimeout(200);
  if(g===1){const pts=await p.evaluate(()=>JSON.parse(localStorage.getItem('majlis_fam')).teams.map(t=>t.pts));ok(pts[2]===0,'tie gives nothing to the team that did not tie '+pts)}
}
const txt=await p.textContent('#fambox');ok(txt.includes('بطل جولة العائلة')&&txt.includes('العيال'),'final: العيال champion (3+1+3=7)');
ok(/7/.test(txt),'score 7 shown');await p.screenshot({path:S+'/fam_final.png'});
await p.click('[data-f=done]');await p.waitForTimeout(200);
await p.click('#honorbtn');await p.waitForTimeout(200);ok((await p.textContent('#honorbox')).includes('العيال'),'honor board shows the champion');await p.screenshot({path:S+'/fam_honor.png'});
await p.keyboard.press('Escape');ok(await p.locator('#honordlg').isHidden(),'Esc closes honor board');
await p.reload();await p.waitForTimeout(300);await p.click('#honorbtn');ok((await p.textContent('#honorbox')).includes('العيال'),'honor persists after reload');
ok(errs.length===0,'no errors '+errs);await c.close()}
await b.close();console.log(f?'FAILS '+f:'ALL OK');process.exit(f?1:0)})();
