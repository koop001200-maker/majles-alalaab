const R=process.env.JROOT||'/home/user/-.';
const {chromium}=require('playwright');let f=0;const ok=(c,m)=>{if(!c)f++;console.log(c?'ok':'FAIL',m)};
(async()=>{const b=await chromium.launch();
const c=await b.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'});
await c.addInitScript(()=>{try{sessionStorage.setItem('majlis_started','1');localStorage.setItem('majlis_dev','1')}catch(e){}});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|net::|Failed to load/.test(m.text()))errs.push('c:'+m.text())});
await p.goto('file://'+R+'/codenames.html?cn=solo');await p.waitForTimeout(500);
ok(await p.locator('[data-a=start]').count()===1,'home renders');
// engine: boards, counts, no duplicates, secrecy
const r=await p.evaluate(()=>{const T=window.CN_TEST;const out={bad:[],dups:0};
 for(let k=0;k<150;k++){T.settings().n=6;T.settings().mode=['normal','quick','untimed','challenge'][k%4];T.settings().level=['easy','medium','hard'][k%3];T.newGame();const S=T.state();
  const cnt={r:0,b:0,n:0,a:0};for(const ch of S.key)cnt[ch]++;
  const s=S.start,o=s==='r'?'b':'r';
  if(!(cnt[s]===9&&cnt[o]===8&&cnt.n===7&&cnt.a===1))out.bad.push('counts '+JSON.stringify(cnt));
  if(new Set(S.words).size!==25)out.dups++;
 }return out});
ok(r.bad.length===0,'150 boards: 9/8/7/1 split '+r.bad.slice(0,2));ok(r.dups===0,'no duplicate words on a board');
// DOM secrecy: before reveal no key info in DOM
await p.evaluate(()=>{window.CN_TEST.settings().sm={r:'player',b:'player'};window.CN_TEST.newGame();});
const html=await p.evaluate(()=>document.getElementById('app').innerHTML);
ok(!/class="cn-card[^"]*\b(ghost|rev)\b/.test(html),'brief: cards show no identity');
ok(!/data-k=|data-kind|ghost/.test(html),'no key attributes in DOM');
// clue rules
const cl=await p.evaluate(()=>{const T=window.CN_TEST,S=T.state();const w=document.querySelector('.cn-card span').textContent;
 return {same:T.clueError(w),two:T.clueError('كلمتين هنا'),num:T.clueError('اسم٣'),empty:T.clueError(''),good:T.clueError('zzxqv'),root:T.clueError('ال'+w)}});
ok(!!cl.same&&!!cl.two&&!!cl.num&&!!cl.empty&&!!cl.root&&cl.good==='','clue validation: board word/two words/digits/empty/derivative rejected; valid accepted '+JSON.stringify(cl));
// auto clue quality across many boards
const q=await p.evaluate(()=>{const T=window.CN_TEST;let n=0,clean=0,leak=0,noClue=0,sumN=0;
 for(let k=0;k<200;k++){T.settings().mode='normal';T.settings().level=['easy','medium','hard'][k%3];T.settings().sm={r:'auto',b:'auto'};T.newGame();const S=T.state();
  const t=S.start;const c=T.autoClue(t);n++;if(!c||!c.clue){noClue++;continue}
  if(T.clueError(c.clue))leak++;sumN+=c.n;
  const bad=c.int.filter(i=>S.key[i]!==t).length;if(bad===0)clean++;}
 return {n,clean,leak,noClue,avg:(sumN/n).toFixed(2)}});
ok(q.leak===0&&q.noClue===0,'auto clues never match board words '+JSON.stringify(q));
ok(q.clean/q.n>0.6,'auto clue links only own words in '+Math.round(100*q.clean/q.n)+'% of first turns');
// full auto-vs-auto simulations (fast-forward by calling engine directly)
const sim=await p.evaluate(()=>{const T=window.CN_TEST;const res={r:0,b:0,assassin:0,all:0,stuck:0,wrong:0,turns:[]};
 for(let g=0;g<60;g++){T.settings().n=6;T.settings().sm={r:'auto',b:'auto'};T.settings().mode='untimed';T.settings().level='medium';T.newGame();const S=T.state();
  let guard=0;while(S.phase!=='over'&&guard++<300){
   if(S.phase==='brief'||S.phase==='clue'){ const t=S.turn;const c=T.autoClue(t);if(S.phase==='brief')T.beginTurn(S.start);T.giveClue(c.clue,c.n,true,c.int);continue}
   if(S.phase==='guess'){ if(S.lock){T.endTurn();continue} // intelligent-ish guesser: intended first
     const t=S.turn;const intended=(S.clue.int||[]).filter(i=>!S.rev[i]);const pick=intended.length?intended[0]:[...Array(25).keys()].filter(i=>!S.rev[i])[0];
     if(intended.length===0&&S.made>=1){T.endTurn();continue}
     T.reveal(pick);continue}
  }
  if(S.phase!=='over')res.stuck++;else{res[S.winner]++;res[S.reason]++;const h=JSON.parse(localStorage.majlis_honor).pop();if(h.winner!==(S.winner==='r'?'الفريق الأحمر':'الفريق الأزرق')||h.uid!=='cn'+S.id)res.wrong++;res.turns.push(S.log.length)}}
 for(const t of ['r','b']){T.newGame();const S=T.state();T.beginTurn(t);S.turn=t;S.stats[t].found=7;S.stats[t==='r'?'b':'r'].found=3;T.giveClue('تجربة',1,false,[]);const x=[...Array(25).keys()].find(i=>'rbn'.indexOf(S.key.charAt(i))<0);T.reveal(x);const h=JSON.parse(localStorage.majlis_honor).pop();if(S.reason!=='assassin'||S.phase!=='over')res.wrong+=100;res.assassin++;if(h.winner!==(t==='b'?'الفريق الأحمر':'الفريق الأزرق'))res.wrong++;}
 res.avgTurns=(res.turns.reduce((a,b)=>a+b,0)/res.turns.length).toFixed(1);delete res.turns;return res});
ok(sim.wrong===0&&sim.assassin>0,'شيخ المجلس يسجل الفايز الصح حتى لو الخسران متقدم وكشف السوداء ('+sim.assassin+' سوداء، غلط '+sim.wrong+')');
ok(sim.stuck===0,'60 auto-vs-auto games all finish '+JSON.stringify(sim));
await b.close();console.log('errs',errs);console.log(f?'FAILS '+f:'ALL OK')})();
