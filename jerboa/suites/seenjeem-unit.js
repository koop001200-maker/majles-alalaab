const R=process.env.JROOT||'/home/user/-.';
global.window=global;
require(R+'/js/seenjeem-data.js');const E=require(R+'/js/seenjeem-engine.js');
const D=global.SJ_DATA;let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok',m)};
const cats=['ksa','gen','sport','film','geo','islam'];
for(const diff of ['mix','easy','hard']){
  const st=E.newState({n0:'أ',n1:'ب',cats,time:30,diff},D,{},[]);
  ok(st.cells.length===36,diff+' 36 cells');
  ok(new Set(st.cells.map(c=>c.id)).size===36,diff+' unique');
  ok(cats.every((c,ci)=>[0,1,2,3,4,5].every(r=>st.cells[ci*6+r].c===c&&st.cells[ci*6+r].p===[200,200,400,400,600,600][r])),diff+' layout');
}
// easy vs hard differ
const e=E.newState({cats,diff:'easy'},D,{},[]),h=E.newState({cats,diff:'hard'},D,{},[]);
{const L=D.questions.filter(q=>q.c==='ksa'&&q.p===200).map(q=>q.id),at=s=>s.cells.slice(0,2).map(c=>L.indexOf(c.id));ok(Math.max(...at(e))<Math.min(...at(h)),'easy picks first '+at(e)+' / hard '+at(h));}
// used preference
const used={};D.questions.filter(q=>q.c==='gen'&&q.p===200).slice(0,1).forEach(q=>used[q.id]=1);
let hit=0;for(let k=0;k<30;k++){const s=E.newState({cats,diff:'mix'},D,used,[]);if(s.cells.some(c=>used[c.id]))hit++}
ok(hit===0,'avoid used when enough fresh');
// game flow
const st=E.newState({n0:'أ',n1:'ب',cats,time:30},D,{},[]);const g=E.Game(st);
ok(!g.award(0).ok,'no award before q');
ok(g.pick(0).ok&&st.phase==='q','pick');
ok(!g.pick(1).ok,'no second pick');
ok(!g.award(0).ok,'no award before reveal');
ok(g.canUse('dbl')&&g.useLife('dbl').ok,'use dbl');
ok(!g.useLife('dbl').ok,'dbl once');
ok(g.reveal().ok&&!g.useLife('two').ok,'no life after reveal');
let r=g.award(0);ok(r.ok&&r.pts===400&&st.teams[0].score===400,'double 200 => 400');
ok(!g.award(0).ok,'no double scoring');ok(st.turn===1,'turn passes');
ok(g.pick(1).ok&&g.useLife('two').ok&&g.wrongAttempt().ok&&st.cur.attempt===2&&!g.wrongAttempt().ok,'two attempts');
g.reveal();ok(g.award(1).pts===200,'plain 200');
ok(g.pick(2).ok&&!g.useLife('call').ok&&g.cancel().ok&&g.pick(2).ok,'call-a-friend rejected, cancel still works');g.reveal();g.award(-1);ok(st.teams[0].score===400&&st.teams[1].score===200,'none');
// dbl by other team: not doubled
ok(st.turn===1,'turn 1');g.pick(3);g.useLife('dbl');g.reveal();r=g.award(0);ok(r.pts===400&&!r.dbl,'dbl owner lost -> plain pts to other');
// play to end
let guard=0;while(st.phase!=='end'&&guard++<100){const i=st.cells.findIndex(c=>!c.st);g.pick(i);g.reveal();g.award(i%3===0?0:i%3===1?1:-1)}
ok(st.phase==='end','ends after all 36');ok(g.remaining()===0,'none remaining');
const s=g.stats();ok(s.scores[0]+s.scores[1]>0&&s.unanswered>=3,'stats '+JSON.stringify(s.scores)+' un='+s.unanswered);
ok(E.validState(JSON.parse(JSON.stringify(st))),'state serialisable');
// cancel
const g2=E.Game(E.newState({cats,time:30},D,{},[]));g2.pick(0);ok(g2.cancel().ok&&g2.state.phase==='board','cancel returns');
console.log(fails?'FAILS '+fails:'ALL OK');process.exit(fails?1:0)
