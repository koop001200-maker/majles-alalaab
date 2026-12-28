/* (2.03) بعد أول لعبة لازم تطلع الخطفة على الشاشة بكل الحالات الواقعية (كانت تنلغي بصمت مع المواجهة أو جوال مطفي أو لاعبين بدون جوال) */
const {chromium}=require('playwright'),R=process.env.JROOT||require('path').resolve(__dirname,'..','..');
(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']});let bad=0;
for(const C of ['عادي','المواجهة مفعّلة','الجوال شاشته طفت','لاعبين من التلفزيون بدون جوال','بالمراكز','فرق']){
 const c=await b.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'});c.setDefaultTimeout(9000);const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+R+'/index.html?local=1');await p.waitForTimeout(600);await p.click('#go').then(()=>p.click('#whoskip')).catch(()=>{});await p.waitForTimeout(400);await p.locator('a.game[href="jawlat.html"]').click();await p.waitForTimeout(1000);await require(R+'/jerboa/jwopen.js')(p);
 const fr=p.frame({name:'majlis-play'});await fr.waitForFunction(()=>window.JW_HOST);if(await fr.locator('[data-a=open]').count())await fr.locator('[data-a=open]').first().click();await fr.waitForSelector('.codebig');
 const code=await fr.evaluate(()=>JW_HOST.state().code),ph=[];
 await fr.evaluate(C=>{const s=JW_HOST.core.S().settings;if(C==='المواجهة مفعّلة')s.duel=true;if(C==='بالمراكز')s.kh.mode='rank';if(C==='فرق')JW_HOST.core.setSolo(false);JW_HOST.core.save()},C);
 if(C==='لاعبين من التلفزيون بدون جوال'){for(const n of ['سعد','نورة']){await fr.fill('#jw-tvname',n);await fr.click('[data-a=tvadd]')}}
 else for(let i=0;i<2;i++){const q=await c.newPage();await q.goto('file://'+R+'/jawlat.html?room='+code+'&local=1&p='+i);await q.fill('#jn',['سعد','نورة'][i]);await q.click('#jf button[type=submit]');await q.waitForFunction(()=>JW_PHONE.state());ph.push(q)}
 await p.waitForTimeout(500);await fr.locator('[data-a=start]').first().click();await fr.waitForFunction(()=>JW_HOST.state().phase!=='lobby');
 if(C==='الجوال شاشته طفت'){for(const q of ph)await q.close();await fr.evaluate(()=>JW_HOST.state().players.forEach(x=>x.online=false))}
 let res='';for(let k=0;k<60;k++){const s=await fr.evaluate(()=>{const s=JW_HOST.state();return{p:s.phase,gi:s.gi,g:s.plan.slice(0,2).join('>')}});if(s.p==='trap'){res='طلعت الخطفة';break}if(s.gi>=1){res='قفزت لـ'+s.g.split('>')[1]+' بدون خطفة';break}
   const nb=fr.locator('.hostbar [data-a=skip]');if(await nb.count())await nb.first().click({timeout:2000}).catch(()=>{});await p.waitForTimeout(200)}
 const tv=res==='طلعت الخطفة'?await fr.locator('.stage').first().isVisible():false;
 let good=res==='طلعت الخطفة'&&tv&&!errs.length;
 if(good&&C==='الجوال شاشته طفت'){const q=await c.newPage();await q.goto('file://'+R+'/jawlat.html?room='+code+'&local=1&p=0');await q.waitForSelector('[data-kh]',{timeout:9000}).catch(()=>{good=false;res+=' بس الجوال الراجع ما وصلته'})}
 if(good&&C==='المواجهة مفعّلة'){const before=await fr.evaluate(()=>JW_HOST.state().teams.map(t=>t.score).join());for(const q of ph){await q.waitForSelector('[data-kh]').catch(()=>{});await q.locator('[data-kh]').first().dispatchEvent('pointerdown').catch(()=>{})}await fr.waitForFunction(()=>JW_HOST.state().phase!=='trap',null,{timeout:30000});if(before!==await fr.evaluate(()=>JW_HOST.state().teams.map(t=>t.score).join())){good=false;res+=' بس تغيّرت النقاط'}}
 console.log(good?'ok  ':'FAIL',C,'←',res,errs.slice(0,2).join());if(!good)bad++;await c.close()}
await b.close();console.log('kh-always: '+(6-bad)+'/6'+(bad?' FAILS '+bad:' ALL OK'));process.exit(bad?1:0)})();
