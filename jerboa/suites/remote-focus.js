// إعدادات حروف وألوف بالريموت (نسخة 0.81)
// 1) OK ثم سهم (أو OK مرتين) بسرعة على تلفزيون بطيء: التحديد ما يضيع وما ينقز لـ«→ رجوع» (كانت الضغطة اللي بعدها تطلّع من الإعدادات)
// 2) الإعدادات تتحدّث بالأجزاء المتغيّرة بس (نفس الزر يبقى) والنتيجة نفس الرسم الكامل بالضبط
// 3) تجربة التكبير ما تتكرر مع كل ضغطة (كانت تعيد حساب الصفحة كاملة مرتين)، وترجع تشتغل لما المحتوى يصغر
const R=process.env.JROOT||'/home/user/-.';
const {chromium}=require('playwright');let f=0;const ok=(c,m)=>{if(!c)f++;console.log(c?'ok':'FAIL',m)};
const norm=()=>{const t=document.getElementById('app').cloneNode(true);t.querySelectorAll('*').forEach(e=>{[...e.attributes].forEach(a=>{if(/^data-(mj|majlis)/.test(a.name))e.removeAttribute(a.name)});if(e.style.zoom){e.style.zoom='';if(!e.getAttribute('style'))e.removeAttribute('style')}});
 return t.innerHTML.replace(/\s+style=""/g,'')+'|'+[...document.querySelectorAll('#app input')].map(i=>i.value).join(',');};
(async()=>{const b=await chromium.launch();
const c=await b.newContext({viewport:{width:1920,height:1080}});await c.addInitScript(()=>{try{if(sessionStorage.getItem('__jinit'))return;sessionStorage.setItem('__jinit','1'); /* مرة وحدة بالتبويب: لمس localStorage ببداية كل تحميل (ملفات file://) يضيّع التخزين بعد reload أحياناً */ sessionStorage.setItem('majlis_started','1');localStorage.setItem('majlis_sub_v1',JSON.stringify({plan:'month',at:Date.now(),until:Date.now()+9e11,name:''}))}catch(e){}});
const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));const cdp=await c.newCDPSession(p);
const toSetup=async()=>{await p.goto('file://'+R+'/hurouf.html');await p.waitForTimeout(500);await p.click('[data-a=setup]');await p.waitForTimeout(800);};
await toSetup();
// 2) تحديث جزئي = نفس الرسم الكامل (بعد ٤٠ ضغطة عشوائية + كتابة اسم)
const acts=['[data-a=n]','[data-a=target]','[data-a=level]','[data-a=qmode]','[data-a=time]','[data-a=mode]','[data-a=judge]','[data-a=cat]','[data-a=cat-all]','[data-a=sound]','[data-a=final7]','[data-a=color]:not([disabled])','[data-a="pl+"]','[data-a="pl-"]'];
let seed=7;const rnd=n=>(seed=(seed*9301+49297)%233280)%n;
const keep=await p.evaluate(()=>document.querySelector('[data-a=level]'));
for(let i=0;i<40;i++){const s=acts[rnd(acts.length)];const n=await p.locator('#app '+s).count();if(!n)continue;await p.locator('#app '+s).nth(rnd(n)).click();}
await p.fill('[data-name="0"]','الصقور الذهبية');await p.click('[data-a=time][data-v="20"]');
ok(await p.inputValue('[data-name="0"]')==='الصقور الذهبية'&&(await p.textContent('.summary')).includes('الصقور الذهبية'),'typed team name survives a settings tap');
const A=await p.evaluate(norm);ok(await p.evaluate(()=>document.querySelector('[data-a=play]').isConnected),'setup still on screen');
await toSetup();const B=await p.evaluate(norm);
ok(A===B,'partial update equals a full render after 40 random taps'+(A===B?'':' — first diff at '+[...A].findIndex((ch,i)=>ch!==B[i])));
// نفس الزر يبقى بعد OK (التحديد ما ينتقل لعنصر جديد)
await p.focus('[data-a=level][data-v="hard"]');await p.evaluate(()=>window.__k=document.activeElement);await p.keyboard.press('Enter');await p.waitForTimeout(150);
ok(await p.evaluate(()=>document.activeElement===window.__k&&window.__k.getAttribute('aria-pressed')==='true'),'OK keeps focus on the very same chip, now pressed');
// السهم والتحديد ضايع: يرجع لآخر زر مو لأول زر بالشاشة
await p.evaluate(()=>document.activeElement.blur());await p.keyboard.press('ArrowDown');
ok(await p.evaluate(()=>document.activeElement.getAttribute('data-a')==='level'),'arrow with lost focus returns to the last chip (not «→ رجوع»)');
// 1) ضغطات سريعة على جهاز بطيء (CPU ×8)
await cdp.send('Emulation.setCPUThrottlingRate',{rate:8});
const chips=['[data-a=level][data-v="medium"]','[data-a=target][data-v="3"]','[data-a=n][data-v="5"]','[data-a=level][data-v="hard"]'];const bad=[];
for(const sc of [['Enter','ArrowDown'],['Enter','Enter','ArrowLeft'],['Enter','ArrowRight'],['Enter','Enter','Enter','ArrowUp']])for(const s of chips){
 await p.focus(s);await p.keyboard.press('ArrowLeft');await p.focus(s);await p.waitForTimeout(120);
 for(const k of sc)await p.keyboard.press(k);await p.waitForTimeout(400);
 const st=await p.evaluate(()=>{const a=document.activeElement;return !document.querySelector('[data-a=play]')?'left':a===document.body?'lost':a.getAttribute('data-a')==='home'?'back':''});if(st)bad.push(sc.join('+')+'@'+s+'→'+st);}
ok(bad.length===0,'fast OK+arrow / OK+OK on a slow TV never loses focus or jumps to «→ رجوع» '+bad.join(' | '));
// 3) تجربة التكبير: بعد أول ضغطة ما فيه أي تغيير تصغير (= ما فيه إعادة حساب إجبارية)
await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});await toSetup();
const z0=await p.evaluate(()=>document.querySelector('.setup').style.zoom||'1');
await p.click('[data-a=time][data-v="5"]');await p.waitForTimeout(400);
await p.evaluate(()=>{window.__zw=0;new MutationObserver(l=>l.forEach(m=>{const o=(m.oldValue||'').match(/zoom:\s*([\d.]+)/),n=(m.target.getAttribute('style')||'').match(/zoom:\s*([\d.]+)/);if((o&&o[1])!==(n&&n[1]))window.__zw++})).observe(document.getElementById('app'),{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['style']})});
for(const s of ['[data-a=time][data-v="15"]','[data-a=level][data-v="hard"]','[data-a=target][data-v="1"]','[data-a=cat-all]','[data-a=n][data-v="4"]','[data-a=level][data-v="mixed"]']){await p.click(s);await p.waitForTimeout(250);}
ok(z0!=='1'&&await p.evaluate(()=>window.__zw)===0&&await p.evaluate(()=>document.querySelector('.setup').style.zoom||'1')===z0,'no grow-back retries on repeated taps (zoom stays '+z0+', writes '+await p.evaluate(()=>window.__zw)+')');
// المحتوى صغر بدون ما يتغيّر عدد العناصر: يكبر بعد ٤ ثواني بدون ضغطات (احتياط)
await p.evaluate(()=>document.querySelectorAll('.setup .panel').forEach(x=>x.style.fontSize='9px'));await p.waitForTimeout(1500);
const zMid=await p.evaluate(()=>document.querySelector('.setup').style.zoom||'1');await p.waitForTimeout(4000);
ok(zMid===z0&&await p.evaluate(()=>(document.querySelector('.setup').style.zoom||'1')==='1'),'smaller content (same elements) grows back after 4s idle ('+zMid+' → '+await p.evaluate(()=>document.querySelector('.setup').style.zoom||'1')+')');
await toSetup();
await p.evaluate(()=>document.querySelectorAll('.setup .col .panel').forEach((x,i)=>{if(i)x.innerHTML='<b>قصير</b>'}));await p.waitForTimeout(700);
ok(await p.evaluate(()=>(document.querySelector('.setup').style.zoom||'1')==='1'),'content got shorter → box grows back to full size');
// ثلاث جهات: نفس التحديث الجزئي
await p.goto('file://'+R+'/hurouf-lab.html?mode=tri');await p.waitForTimeout(700);
const lacts=['[data-a=level]','[data-a=time]','[data-a=cat]','[data-a=cat-all]','[data-a=T]','[data-a=knock-opt]'];
for(let i=0;i<20;i++){const s=lacts[rnd(lacts.length)];const n=await p.locator('#app '+s+':not([disabled])').count();if(!n)continue;await p.locator('#app '+s+':not([disabled])').nth(rnd(n)).click();}
if(await p.locator('[data-n="1"]').count()){await p.fill('[data-n="1"]','النخيل');await p.locator('#app [data-a=time]').first().click();}
const LA=await p.evaluate(norm);await p.reload();await p.waitForTimeout(700);const LB=await p.evaluate(norm);
ok(LA===LB,'three-sides setup: partial update equals a full render'+(LA===LB?'':' — first diff at '+[...LA].findIndex((ch,i)=>ch!==LB[i])+': '+LA.slice([...LA].findIndex((ch,i)=>ch!==LB[i])-60,[...LA].findIndex((ch,i)=>ch!==LB[i])+60)));
ok(e.length===0,'no page errors '+e.join(' | '));
await b.close();console.log(f?'FAILS '+f:'ALL OK');process.exit(f?1:0)})();
