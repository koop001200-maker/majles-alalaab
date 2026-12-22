// بطولة المجلس — الجوكر 🃏 (نسخة 0.78): كل فريق يدبّل نقاطه في لعبة وحدة يختارها قبل ما تبدأ
const R=process.env.JROOT||'/home/user/-.';
const W = require('../famwiz.js');
const {chromium}=require('playwright');let f=0;const ok=(c,m)=>{if(!c)f++;console.log(c?'ok':'FAIL',m)};
(async()=>{const b=await chromium.launch();
const c=await b.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'});await c.addInitScript(()=>{try{sessionStorage.setItem('majlis_started','1')}catch(e){}});
const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));
await p.goto('file://'+R+'/index.html');await p.waitForTimeout(400);
const F=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('majlis_fam')));
const open=async()=>{await p.evaluate(()=>{document.getElementById('famdlg').hidden=true});await p.keyboard.press('Escape');await p.evaluate(()=>document.getElementById('fambtn').click());await p.waitForTimeout(150);};
const T=()=>p.textContent('#fambox');
const setF=o=>p.evaluate(o=>{const g=[...document.querySelectorAll('a.game:not(.locked)')].map(a=>a.getAttribute('href'));o.games=g.slice(0,o.n);delete o.n;localStorage.setItem('majlis_fam',JSON.stringify(o));},o);
// 1) الإعداد: الخيار يطلع ويتفعّل
await p.evaluate(()=>{localStorage.removeItem('majlis_fam');localStorage.setItem('majlis_who',JSON.stringify({kind:'teams',names:['الصقور','النخيل']}))});await open();
await W.games(p,3);await W.step(p,3);ok(await p.locator('[data-f-jk]').count()===1,'joker option in setup');
await p.check('[data-f-jk]');await W.step(p,1);await W.step(p,3);
ok(await p.locator('[data-f-jk]').isChecked(),'joker choice survives going back and forth');
await p.uncheck('[data-f-ev]'); // الجوكر لحاله (البطاقات لها اختبارها requests-101)
await W.begin(p);await p.waitForTimeout(150);let s=await F();ok(s&&s.joker===true,'tournament stores joker rule');
// 2) اللعبة الأولى: النخيل يلعب الجوكر (ويقدر يتراجع قبل البداية)
ok(await p.locator('[data-fjk]').count()===2,'joker buttons for each team');
await p.click('[data-fjk="1"]');s=await F();ok(s.teams[1].jk===0&&await p.getAttribute('[data-fjk="1"]','aria-pressed')==='true','joker declared');
await p.click('[data-fjk="1"]');s=await F();ok(s.teams[1].jk===undefined,'joker can be taken back before the game');
await p.click('[data-fjk="1"]');
await p.evaluate(()=>{const f=JSON.parse(localStorage.getItem('majlis_fam'));f.waiting=true;localStorage.setItem('majlis_fam',JSON.stringify(f));});await open();
ok(await p.locator('[data-fjk]').count()===0,'no joker toggles on the result screen (locked after start)');
await p.click('[data-fw="1"]');await p.waitForTimeout(80);ok((await p.textContent('[data-fw="1"]')).includes('🃏')&&(await p.textContent('[data-fw="1"]')).includes('+4'),'result preview shows doubled points (+4)');
await p.click('[data-f=famok]');await p.waitForTimeout(150);for(let _i=0;_i<3;_i++){const _n=p.locator('#fambox [data-f=next]');if(!(await _n.count()))break;await _n.click();await p.waitForTimeout(60);}s=await F();
ok(s.teams[1].pts===4&&s.teams[0].pts===0&&JSON.stringify(s.results[0].jk)==='[1]','joker doubles the winner points and is recorded');
ok(await p.locator('[data-fjk="1"]').isDisabled()&&/لعب(ه|ته|وه|نه)/.test(await p.textContent('[data-fjk="1"]')),'used joker cannot be played again');
ok((await T()).includes('🃏 النخيل'),'games list shows who played the joker');
// 3) تراجع يرجع لشاشة النتيجة والجوكر محفوظ
await p.click('[data-f=undo]');await p.waitForTimeout(150);s=await F();ok(s.teams[1].pts===0&&s.teams[1].jk===0&&s.waiting,'undo keeps the joker on that game');
await p.click('[data-fw="1"]');await p.click('[data-f=famok]');await p.waitForTimeout(150);for(let _i=0;_i<3;_i++){const _n=p.locator('#fambox [data-f=next]');if(!(await _n.count()))break;await _n.click();await p.waitForTimeout(60);}s=await F();ok(s.teams[1].pts===4,'re-confirm gives the same doubled points');
// 4) تخطي لعبة يرجّع الجوكر
await p.click('[data-fjk="0"]');s=await F();ok(s.teams[0].jk===1,'second team declares on game 2');
await p.click('[data-f=skipgame]');await p.waitForTimeout(120);s=await F();ok(s.teams[0].jk===undefined&&s.idx===2,'skipping the game refunds the joker');
ok((await T()).includes('آخر فرصة'),'last eligible game warns «آخر فرصة»');
// 5) الأخيرة الدبل: ما ينلعب فيها الجوكر
await setF({kind:'teams',teams:[{name:'أ',pts:2},{name:'ب',pts:0}],n:2,nReg:2,idx:1,dbl:true,joker:true,started:9,results:[{order:[[0],[1]],pts:[2,0],mult:1}]});await open();
ok(await p.locator('[data-fjk]').count()===0&&(await T()).includes('ما ينلعب في الأخيرة الدبل'),'no joker on the double final');
// 6) الحسم يحسب الجوكر: أ 4 ب 0 قبل الأخيرة — ب معه جوكر = ما انحسم، بدونه = انحسم
await setF({kind:'teams',teams:[{name:'أ',pts:4},{name:'ب',pts:0}],n:3,nReg:3,idx:2,joker:true,started:10,results:[{order:[[0],[1]],pts:[2,0],mult:1},{order:[[0],[1]],pts:[2,0],mult:1}]});await open();
let t=await T();ok(!/ضمن(وا|ت|ن)? اللقب/.test(t)&&t.includes('ب'),'unused joker keeps the trailing team alive');
ok((await p.locator('.f-board small[title]').count())>=1,'board marks who still holds a joker');
await setF({kind:'teams',teams:[{name:'أ',pts:4},{name:'ب',pts:0,jk:0}],n:3,nReg:3,idx:2,joker:true,started:11,results:[{order:[[0],[1]],pts:[2,0],mult:1,jk:[1]},{order:[[0],[1]],pts:[2,0],mult:1}]});await open();
ok(/ضمن(وا|ت|ن)? اللقب/.test(await T()),'joker already used → leader clinches');
// 7) ماتش بوينت يحسب جوكر الخصم
await setF({kind:'teams',teams:[{name:'أ',pts:2},{name:'ب',pts:0}],n:3,nReg:3,idx:1,joker:true,started:12,results:[{order:[[0],[1]],pts:[2,0],mult:1}]});await open();
ok(!(await T()).includes('ماتش بوينت'),'no match point while the rival still has a joker for later');
await p.click('[data-fjk="0"]');ok((await T()).includes('ماتش بوينت لـأ'),'leader declaring the joker creates a match point');
// 8) جائزة أنجح جوكر في الختام
await setF({kind:'teams',teams:[{name:'أ',pts:2},{name:'ب',pts:4,jk:1}],n:2,nReg:2,idx:2,joker:true,started:13,results:[{order:[[0],[1]],pts:[2,0],mult:1},{order:[[1],[0]],pts:[0,4],mult:1,jk:[1]}]});await open();
await p.click('#fambox [data-f=results]');await p.waitForTimeout(150); // 1.04: الجوائز بـ«📜 استعراض النتائج»
t=await T();ok(t.includes('أنجح جوكر: ب')&&t.includes('+2'),'final awards «أنجح جوكر»');
// 9) بيانات خربانة ما تكسر
await setF({kind:'teams',teams:[{name:'أ',pts:0,jk:'x'},{name:'ب',pts:0,jk:99}],n:2,nReg:2,idx:0,joker:true,started:14,results:[]});await open();
ok(await p.locator('[data-fjk]').count()===2&&!(await p.locator('[data-fjk]').first().isDisabled()),'corrupt joker data is cleaned');
ok(e.length===0,'no page errors '+e.join(' | '));
await b.close();console.log(f?'FAILS '+f:'ALL OK');process.exit(f?1:0)})();
