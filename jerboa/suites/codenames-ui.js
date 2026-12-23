const R=process.env.JROOT||'/home/user/-.';
const {chromium,devices}=require('playwright');let f=0;const ok=(c,m)=>{if(!c)f++;console.log(c?'ok':'FAIL',m)};
const O='/tmp/claude-0/-home-user---/b4e8e985-6ad1-5a69-b9a9-7fff08507b25/scratchpad/live/cn_';
const DEV=[['tv',{viewport:{width:1366,height:768}}],['phone',devices['iPhone 13']],['ipad',devices['iPad (gen 7) landscape']]];
(async()=>{const b=await chromium.launch();
for(const [dn,d] of DEV){
 const c=await b.newContext({...d,reducedMotion:'reduce'});
 await c.addInitScript(()=>{try{sessionStorage.setItem('majlis_started','1');localStorage.setItem('majlis_dev','1')}catch(e){}});
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+R+'/codenames.html?cn=solo');await p.waitForTimeout(400);
 const tap=async(s)=>{const l=p.locator(s).first();(d.hasTouch?await l.tap():await l.click());await p.waitForTimeout(120)};
 await p.screenshot({path:O+dn+'_home.png'});
 await tap('[data-a=start]');await p.screenshot({path:O+dn+'_setup.png'});
 await tap('[data-a=go]');await p.waitForTimeout(300);
 ok(await p.locator('.cn-brief').count()===1,dn+': brief screen with leaders prompt');
 await tap('[data-a=map]');ok(await p.locator('.cn-box.warn').count()===1,dn+': secrecy warning shown before map');
 ok(await p.locator('.cn-km').count()===0,dn+': no key in DOM while warning is up');
 await tap('[data-a=map-show]');ok(await p.locator('.cn-km').count()===25,dn+': map shows 25');await p.screenshot({path:O+dn+'_map.png'});
 await tap('[data-a=map-hide]');ok(await p.locator('.cn-km').count()===0,dn+': map removed from DOM after hide');
 await tap('[data-a=brief-go]');await p.waitForTimeout(400);
 ok(await p.locator('#cn-in').count()===1,dn+': clue input for human spymaster');
 // invalid clue
 const w=(await p.locator('.cn-card span').allTextContents()).find(x=>/^\S{3,}$/.test(x.trim())); // كلمة مركّبة (مثل «قوس قزح») لها رسالة ثانية
 await p.fill('#cn-in',w);await p.keyboard.press('Enter');ok((await p.textContent('#cn-err')).includes('مطابق'),dn+': board-word clue rejected');
 await p.fill('#cn-in','نجوم');await tap('[data-a=cn][data-v="2"]');await p.fill('#cn-in','نجوم');await p.keyboard.press('Enter');await p.waitForTimeout(300);
 ok(await p.locator('.cn-clue b').textContent()==='نجوم','clue displayed');
 ok((await p.textContent('.cn-sub')).includes('3'),dn+': guesses = number+1 (3)');
 ok(await p.locator('[data-a=end]').isDisabled(),dn+': cannot end turn before a guess');
 // ضغطة وحدة تكشف البطاقة (بدون تأكيد)
 const t=await p.evaluate(()=>{const S=window.CN_TEST.state();const t=S.turn;return {t,own:[...S.key].map((c,i)=>c===t?i:-1).filter(i=>i>=0),neu:[...S.key].map((c,i)=>c==='n'?i:-1).filter(i=>i>=0)}});
 await tap('.cn-card[data-v="'+t.own[0]+'"]');await p.waitForTimeout(250);
 ok(await p.locator('.cn-card.sel').count()===0&&await p.locator('.cn-card.rev.'+t.t).count()===1,dn+': one tap reveals own card; turn continues');
 ok(await p.locator('.cn-hist .cn-hc').count()>=(dn==='ipadP'||dn==='ipP'||dn==='ipL'?0:1),dn+': clue log chip shown');
 ok(await p.evaluate(()=>window.CN_TEST.state().turn)===t.t,dn+': own card keeps turn');
 await p.screenshot({path:O+dn+'_play.png'});
 await tap('.cn-card[data-v="'+t.neu[0]+'"]');await p.waitForTimeout(300);
 ok(await p.locator('.cn-board.locked').count()===1&&await p.locator('.cn-toast.lock').count()===1,dn+': wrong card locks the selection');
 const lockedBefore=await p.locator('.cn-card.rev').count();await tap('.cn-card[data-v="'+t.own[1]+'"]');ok(await p.locator('.cn-card.rev').count()===lockedBefore,dn+': locked: further taps ignored');
 await tap('[data-a=log]');ok(await p.locator('.cn-lcol').count()===2&&await p.locator('.cn-lcol .cn-hc').count()>=1,dn+': clue log dialog lists clues');await tap('[data-a=ov-close]');await p.waitForTimeout(2200);
 ok(await p.evaluate(()=>window.CN_TEST.state().turn)!==t.t,dn+': neutral ends turn, other team starts');
 // second device link
 await tap('[data-a=link]');ok(await p.locator('.cn-qr svg').count()===1,dn+': QR shown');
 // (تسريب المفتاح) الباركود بدون مفتاح، والخريطة ما توصل إلا بعد موافقة الشاشة
 await p.waitForFunction(()=>document.querySelector('.cn-qr svg'));const link=await p.evaluate(()=>{const c=CN_TEST.state();return CN_LINK.url(CN_LINK.open(c.id))});const code=await p.evaluate(()=>CN_TEST.spyCode());ok(/#cap=\w{8}\.\w{12}$/.test(link)&&!link.includes(code.slice(2,27)),dn+': QR link has no key');
 const p2=await c.newPage();await p2.goto(link);await p.waitForSelector('[data-a=cap-ok]');ok(await p2.locator('.cn-km').count()===0&&/\d\d/.test(await p2.textContent('h2')),dn+': spy device waits for approval');
 await p.evaluate(()=>document.querySelector('[data-a=cap-ok]').click());await p2.waitForSelector('#cn-spybtn');
 await p2.click('#cn-spybtn');ok(await p2.locator('.cn-km').count()===25,dn+': spy device shows 25');
 const key=await p2.$$eval('.cn-km',a=>a.map(x=>x.className.split(' ')[1]).join(''));const kk=await p.evaluate(()=>window.CN_TEST.state().key);ok(key===kk,dn+': spy device key == game key');
 await p2.screenshot({path:O+dn+'_spydev.png'});
 // assassin ends game
 const a=await p.evaluate(()=>{const S=window.CN_TEST.state();return S.key.indexOf('a')});
 await p.evaluate(()=>{const S=window.CN_TEST.state();if(S.phase==='clue'){window.CN_TEST.giveClue('اختبار',1,false,[])}});
 await p.waitForTimeout(200);
 await p.evaluate((i)=>window.CN_TEST.reveal(i),a);await p.waitForTimeout(400);
 ok(await p.locator('.cn-over').count()===1,dn+': assassin ends game with stats');
 ok((await p.textContent('.cn-over')).includes('القاتل'),dn+': result explains assassin');
 await p.screenshot({path:O+dn+'_over.png'});
 const h=await p.evaluate(()=>localStorage.getItem('cn_hist_v1'));ok(h===null,dn+': no round history stored (removed 1.00)');
 const hon=await p.evaluate(()=>JSON.parse(localStorage.getItem('majlis_honor')||'[]').some(x=>x.game==='cn'));ok(hon,dn+': recorded in شيخ المجلس');
 ok(errs.length===0,dn+': no errors '+errs);
 await c.close();}
await b.close();console.log(f?'FAILS '+f:'ALL OK')})();
