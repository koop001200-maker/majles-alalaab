const R=process.env.JROOT||'/home/user/-.';
const W = require('../famwiz.js');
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
await p.fill('[data-ft="1"]',await p.inputValue('[data-ft="0"]'));await p.click('[data-f=nextstep]');ok((await p.textContent('#fambox')).includes('مختلفة'),'duplicate team names refused');
await p.fill('[data-ft="1"]','العيال');await p.click('[data-f=addteam]');await p.fill('[data-ft="2"]','البنات');
await W.games(p,3);ok(await p.locator('[data-fg][aria-pressed=true]').count()===3,'3 games picked in order');await W.step(p,3);
ok(await p.locator('[data-f-ev]').isChecked(),'🎴 surprise cards on by default (1.01)');await p.uncheck('[data-f-ev]'); // هذا الاختبار للقوانين الأساسية: بدون بطاقات
await W.begin(p);await p.waitForTimeout(150);
ok((await p.textContent('#fambox')).includes('اللعبة 1 من 3'),'stage 1 shown');await p.screenshot({path:S+'/fam_stage.png'});
for(let g=0;g<3;g++){
  await p.click('[data-f=play]');await p.waitForTimeout(700);
  ok(await p.locator('#play iframe').count()===1,'game '+(g+1)+' opens in frame');
  ok(await p.locator('#fambar').isHidden(),'family bar hidden during the game');
  // game returns home (simulate the in-game home button)
  await p.evaluate(()=>{const fr=document.querySelector('#play iframe');window.postMessage({},'*');});
  await p.goBack();await p.waitForTimeout(500);
  ok(await p.locator('#famdlg').isVisible()&&(await p.textContent('#fambox')).includes('ترتيب'),'after game '+(g+1)+' asks for the ranking');
  if(g===0)await p.screenshot({path:S+'/fam_result.png'});
  ok(await p.locator('[data-f=famok]').isDisabled(),'confirm disabled until a ranking');
  // teams: 0=first default, 1=العيال, 2=البنات
  if(g===0){await p.click('[data-fw="1"]');ok(await p.locator('[data-f=famok]').isDisabled(),'two still unranked → disabled');await p.click('[data-fw="2"]');} // العيال 1st(3) البنات 2nd(1) 0 last(0)
  if(g===1){await p.click('[data-fw="0"]');await p.click('[data-f=tie]');await p.click('[data-fw="1"]');ok((await p.textContent('#fambox')).includes('+2'),'tied first (of 3) each get 1+1=2')} // 0 & العيال tie 1st (2 each), البنات 0
  if(g===2){await p.click('[data-fw="2"]');await p.click('[data-fw="1"]');} // البنات 1st(3) العيال 2nd(1) 0 last
  await p.click('[data-f=famok]');await p.waitForTimeout(200);for(let _i=0;_i<3;_i++){const _n=p.locator('#fambox [data-f=next]');if(!(await _n.count()))break;await _n.click();await p.waitForTimeout(60);}
  const pts=await p.evaluate(()=>JSON.parse(localStorage.getItem('majlis_fam')).teams.map(t=>t.pts));
  if(g===0)ok(pts.join()==='0,3,1','placement points 3/1/0 '+pts);
  if(g===1){ok(pts.join()==='2,5,1','tie shares 1st place points '+pts);ok((await p.textContent('#fambox')).includes('كل شي يتحدد بالأخيرة'),'suspense line before the last game');
    await p.click('[data-f=undo]');await p.waitForTimeout(150);const u=await p.evaluate(()=>JSON.parse(localStorage.getItem('majlis_fam')));ok(u.idx===1&&u.teams.map(t=>t.pts).join()==='0,3,1'&&u.waiting,'undo reverts last result');
    await p.click('[data-fw="0"]');await p.click('[data-f=tie]');await p.click('[data-fw="1"]');await p.click('[data-f=famok]');await p.waitForTimeout(150);for(let _i=0;_i<3;_i++){const _n=p.locator('#fambox [data-f=next]');if(!(await _n.count()))break;await _n.click();await p.waitForTimeout(60);}}
  if(g===2)ok(pts.join()==='2,6,4','final points '+pts);
}
const txt=await p.textContent('#fambox');ok(txt.includes('بطل بطولة المجلس')&&txt.includes('العيال'),'final: العيال champion (3+2+1=6)');
ok(/6/.test(txt)&&await p.locator('.f-podium').count()===1,'score 6 + podium shown');await p.screenshot({path:S+'/fam_final.png'});
await p.click('#fambox [data-f=results]');await p.waitForTimeout(200);ok((await p.textContent('#fambox')).includes('أكثر انتصارات'),'awards shown in «📜 استعراض النتائج»');
await p.click('[data-f=done]');await p.waitForTimeout(200);
await p.click('#honorbtn');await p.waitForTimeout(200);ok((await p.textContent('#honorbox')).includes('العيال'),'honor board shows the champion');await p.screenshot({path:S+'/fam_honor.png'});
await p.keyboard.press('Escape');ok(await p.locator('#honordlg').isHidden(),'Esc closes honor board');
await p.reload();await p.waitForTimeout(300);await p.click('#honorbtn');ok((await p.textContent('#honorbox')).includes('العيال'),'honor persists after reload');
ok(errs.length===0,'no errors '+errs);await c.close()}
await b.close();console.log(f?'FAILS '+f:'ALL OK');process.exit(f?1:0)})();
