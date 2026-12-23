/* فحص إعدادات الألعاب (نسخة 0.82) — تستخدمه jerboa/suites/settings-*.js:
   morph: التحديث الجزئي (MAJLIS_MORPH) يطلع نفس الرسم الكامل بالضبط بعد كل ضغطة (والحقول ومربعات الاختيار نفس القيم)
   remote: OK ثم سهم بسرعة على جهاز بطيء (CPU ×8) ما يضيّع التحديد ولا ينقز لـ«رجوع» ولا يطلع من الإعدادات (إلا لو الحركة البطيئة نفسها توديه) */
const NAV=/رجوع|الرئيسية|الصفحة الأولى|ابدأ|التالي|تجربة|طريقة|ملء|⛶|إدارة|حفظ|إلغاء|^تم|تمام|إغلاق|✕|سجل|تعليمات|ربط|بنك|الألغاز|كمّل|متابعة|اللعب|المباراة|▶|بدء/;
// games: [[صفحة, زر فتح الإعدادات]]، mode: 'morph' (التحديث الجزئي) أو 'remote' (الريموت السريع)
module.exports=async function(games,mode){const R=process.env.JROOT||'/home/user/-.';
let chromium;try{({chromium}=require('playwright'))}catch(e){({chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright'))}let f=0;const ok=(c,m)=>{if(!c)f++;console.log(c?'ok':'FAIL',m)};
const b=await chromium.launch();
for(const [pg,entry] of games.filter(g=>!process.env.ONLY||process.env.ONLY.split(',').includes(g[0]))){
const c=await b.newContext({viewport:{width:+(process.env.W||1920),height:+(process.env.H||1080)}});await c.addInitScript(()=>{try{localStorage.setItem('majlis_cn3','0')}catch(e){}/* إعدادات «بدون جوالات» */let z=12345;Math.random=()=>((z=(z*1103515245+12345)%2147483648)/2147483648);/* نفس الترتيب العشوائي بكل تحميل (البطيء والسريع يبدون من نفس الشاشة) */try{sessionStorage.setItem('majlis_started','1');localStorage.setItem('majlis_dev','1');/* (1.57) سين جيم وكود نيمز مقفلتين للمطورين */localStorage.setItem('majlis_sub_v1',JSON.stringify({plan:'month',at:Date.now(),until:Date.now()+9e11,name:''}))}catch(e){}});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const cdp=await c.newCDPSession(p);
const tag=pg+(entry?' '+entry:'');
const open=async()=>{await p.goto('file://'+R+'/'+pg+'.html'+(pg==='seenjeem'?'?sj=old':''));await p.waitForTimeout(500);if(entry){await p.locator(entry).first().click();await p.waitForTimeout(500);}
 // فاحص: بعد كل تحديث جزئي نقارن الشاشة بنفس الـHTML لو انرسم كامل (الخصائص مرتّبة، بدون تصغير التركيب)
 await p.evaluate(()=>{const ser=(n)=>{if(n.nodeType===3)return n.nodeValue;if(n.nodeType!==1)return '';const at=[...n.attributes].filter(a=>!/^data-(mj|majlis)/.test(a.name)).map(a=>{let v=a.value;if(a.name==='style'){v=v.replace(/(^|;)\s*zoom\s*:[^;]*;?/gi,'$1').replace(/\s+/g,'');if(!v)return null;}return a.name+'="'+v+'"'}).filter(Boolean).sort();
   let s='<'+n.tagName+' '+at.join(' ')+'>';for(const k of n.childNodes)if(!k.__mjx)s+=ser(k);if(/^(INPUT)$/.test(n.tagName)&&n!==document.activeElement)s+='{'+n.value+'|'+n.checked+'}';return s+'</'+n.tagName+'>'};
  window.__mc={n:0,bad:[]};const orig=window.MAJLIS_MORPH;window.MAJLIS_MORPH=function(root,html){orig(root,html);window.__mc.n++;const t=document.createElement(root.tagName);t.innerHTML=html;
   t.querySelectorAll('input').forEach(i=>{i.__fresh=1});const A=[...root.childNodes].filter(k=>!k.__mjx).map(ser).join(''),B=[...t.childNodes].map(n=>{if(n.nodeType!==1)return ser(n);return ser(n)}).join('').replace(/\{[^}]*\}/g,'');
   const A2=A.replace(/\{[^}]*\}/g,'');if(A2!==B&&window.__mc.bad.length<3){const i=[...A2].findIndex((ch,k)=>ch!==B[k]);window.__mc.bad.push('…'+A2.slice(Math.max(0,i-50),i)+' ⟦'+A2.slice(i,i+70)+'⟧ ≠ ⟦'+B.slice(i,i+70)+'⟧')}
   // الحقول (غير المركّز عليها) قيمتها = قيمة الرسم الكامل
   const fi=[...t.querySelectorAll('input')],li=[...root.querySelectorAll('input')];li.forEach((x,k)=>{if(x===document.activeElement||!fi[k]||window.__mc.bad.length>=3)return;if(x.type==='checkbox'||x.type==='radio'){if(x.checked!==fi[k].hasAttribute('checked'))window.__mc.bad.push('checkbox '+(x.id||k)+' checked='+x.checked)}else if(x.value!==(fi[k].getAttribute('value')||''))window.__mc.bad.push('input value '+x.value+' vs '+fi[k].getAttribute('value'))});};});};
await open();const sig=()=>p.evaluate(()=>{const h=[...document.querySelectorAll('h1,h2,h3,.page-head,.head')].filter(e=>e.getClientRects().length).map(e=>e.textContent.trim().slice(0,20))[0]||'';return h+'#'+!!document.querySelector('dialog[open],.modal:not([hidden])')});
const S0=await sig();
const cands=await p.evaluate(NAVS=>{const NAV=new RegExp(NAVS);const sel=e=>{if(e.id)return '#'+CSS.escape(e.id);let s=e.tagName.toLowerCase();for(const a of e.attributes)if(a.name.startsWith('data-')&&a.name!=='data-mjid')s+='['+a.name+'="'+a.value.replace(/"/g,'\\"')+'"]';return s};
 const root=[...document.querySelectorAll('dialog[open],.modal:not([hidden])')].filter(e=>e.getClientRects().length).pop()||document; // نافذة إعدادات مفتوحة: خياراتها بس
 const grab=()=>[...root.querySelectorAll('button:not([disabled]),input[type=checkbox]')].filter(e=>e.getClientRects().length&&!e.closest('.majlis-pager')&&!e.hasAttribute('data-open-sets')&&!NAV.test(e.textContent.trim())).map(sel);
 // الإعدادات تبويبات (نسخة 0.89): نجمع خيارات كل تبويب ثم نرجع للتبويب الأول
 const tabs=[...root.querySelectorAll('[role=tab]')].filter(t=>t.getClientRects().length),on=tabs.find(t=>t.getAttribute('aria-selected')==='true');let all=grab();
 tabs.forEach(t=>{t.click();all=all.concat(grab())});if(on)on.click();
 return all.filter((s,i,a)=>a.indexOf(s)===i&&document.querySelectorAll(s).length===1)},NAV.source);
// زر بتبويب مخفي: نفتح تبويبه أول (مثل ما يسوي اللاعب)
const showTab=s=>p.evaluate(s=>{const e=document.querySelector(s);if(!e||e.getClientRects().length)return;const pn=e.closest('[data-mjpane]'),col=!pn&&e.closest('.c-grid>[data-col]');const t=pn?document.querySelector('[data-mjtab="'+pn.getAttribute('data-mjpane')+'"]'):col?document.querySelector('[data-ctab="'+col.getAttribute('data-col')+'"]'):null;if(t)t.click();},s);
let seed=11;const rnd=n=>(seed=(seed*9301+49297)%233280)%n;let clicks=0,reopen=0;const good=[];
for(let i=0;i<(mode==='morph'?24:0)&&cands.length;i++){const s=cands[rnd(cands.length)];if(!(await p.locator(s).count()))continue;await showTab(s);await p.locator(s).first().click({timeout:2000}).catch(()=>{});clicks++;await p.waitForTimeout(120);
 if(await sig()!==S0){reopen++;await open();}else if(!good.includes(s))good.push(s);}
const mc=await p.evaluate(()=>window.__mc);
if(mode==='morph')ok(mc.bad.length===0,tag+': partial update = full render ('+mc.n+' updates, '+clicks+' taps, '+reopen+' left, '+cands.length+' options)'+(mc.bad.length?' — '+mc.bad.join(' || '):''));
// ريموت: OK ثم سهم — بطيء (المتوقع) مقابل سريع على جهاز بطيء
const bad=[];const where=async()=>{if(await sig()!==S0)return 'LEFT';return p.evaluate(()=>{const a=document.activeElement;if(!a||a===document.body)return 'lost';let s=a.tagName;for(const x of a.attributes)if(x.name.startsWith('data-')&&x.name!=='data-mjid')s+='['+x.name+'='+x.value+']';return s+(a.id?'#'+a.id:'')+'"'+a.textContent.trim().slice(0,10)+'"'})};
const picks=mode==='remote'?cands.filter((s,i)=>i%Math.max(1,Math.floor(cands.length/3))===0).slice(0,3):[];
for(const [sc,s] of picks.map((s,i)=>[[['Enter','ArrowDown'],['Enter','Enter','ArrowUp'],['Enter','ArrowRight']][i],s])){const r=[];
 for(const fast of [false,true]){await p.evaluate(()=>{try{const k=localStorage.getItem('majlis_sub_v1');localStorage.clear();localStorage.setItem('majlis_sub_v1',k)}catch(e){}});await open(); // نفس البداية للحركتينif(!(await p.locator(s).count())){r.push('-');continue;}await showTab(s);await p.focus(s);await p.keyboard.press('ArrowLeft');await p.focus(s);await p.waitForTimeout(120);
  if(!(await p.evaluate(s=>document.activeElement&&document.activeElement.matches(s),s))){r.push('nofocus');continue;} // ما قدرنا نوقف عليه (مخفي بهالمقاس)
  if(fast)await cdp.send('Emulation.setCPUThrottlingRate',{rate:8});for(const k of sc){await p.keyboard.press(k);if(!fast)await p.waitForTimeout(500);}await p.waitForTimeout(450);r.push(await where());await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});}
 const backish=x=>x==='lost'||x==='LEFT'||/رجوع|الرئيسية|مجلس الألعاب|الصفحة الأولى/.test(x);
 if(r[0]!==r[1]&&backish(r[1])&&!backish(r[0]))bad.push(sc.join('+')+'@'+s+': slow→'+r[0]+' fast→'+r[1]);}
if(mode==='remote')ok(bad.length===0,tag+': fast remote presses never lose focus, jump to «رجوع» or leave settings'+(bad.length?' — '+bad.join(' | '):''));
ok(errs.length===0,tag+': no page errors '+errs.slice(0,2).join(' | '));
await c.close();}
await b.close();console.log(f?'FAILS '+f:'ALL OK');process.exit(f?1:0)};
