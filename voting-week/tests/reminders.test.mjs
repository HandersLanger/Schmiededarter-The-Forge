import test from 'node:test';
import assert from 'node:assert/strict';
import {planReminders,stillRelevant,berlinClock,resolveRoster,computeBeer} from '../worker/reminders.mjs';
import identities from '../functions/forge-identities.json' with {type:'json'};
const a={uid:'a',name:'A'},b={uid:'b',name:'B'},c={uid:'c',name:'C'};
const base={date:'2027-01-05',status:'scheduled',members:[a,b,c],responses:{a:'yes',b:'no',c:'open'},beer:{ready:true,status:'open',name:'A'}};
const at=s=>Date.parse('2027-01-'+s+'+01:00');
const plan=(s,t,p={})=>planReminders(s,p,at(t));
const stages=r=>r.jobs.map(j=>j.stage+':'+j.uid).sort();
test('Friday, Monday and Tuesday only open, beer separately',()=>{
 let r=plan(base,'01T12:05:00');assert.deepEqual(stages(r),['attendance-fri:c']);
 r=plan(base,'01T12:10:00',r.state);assert.equal(r.jobs.length,0);
 r=plan(base,'04T18:00:00',r.state);assert.deepEqual(stages(r),['attendance-mon:c','beer-mon:a']);
 r=plan(base,'05T12:00:00',r.state);assert.deepEqual(stages(r),['attendance-tue:c']);
 r=plan(base,'05T17:00:00',r.state);assert.deepEqual(stages(r),['beer-tue:a']);
});
test('before Monday no change push, after Monday both unless volunteer',()=>{
 const next={...base,beer:{...base.beer,name:'B',volunteer:true}};
 let r=plan(base,'04T17:00:00');r=plan(next,'04T17:05:00',r.state);assert.equal(r.jobs.length,0);
 r=plan(base,'04T18:00:00',r.state);
 let q=plan(next,'04T18:05:00',r.state);assert.deepEqual(stages(q),['beer-relieved-1:a']);
 assert.deepEqual(stages(plan({...next,beer:{...next.beer,volunteer:false}},'04T18:05:00',r.state)),['beer-assigned-1:b','beer-relieved-1:a']);
 assert.equal(plan({...base,beer:{ready:true,status:'done',name:'A'}},'04T18:05:00',r.state).jobs.length,0);
 assert.equal(plan(next,'04T18:10:00',q.state).jobs.length,0);
});
test('free round to everyone once, cancellation only on transition, stale jobs suppressed',()=>{
 const cancelled={...base,status:'cancelled'},free={...base,beer:{ready:true,status:'free'}};
 const r=plan(base,'04T18:00:00'),q=plan(free,'04T18:05:00',r.state);
 assert.deepEqual(stages(q),['beer-free:a','beer-free:b','beer-free:c']);assert.equal(plan(free,'05T17:00:00',q.state).jobs.length,0);
 assert.equal(plan(cancelled,'04T18:00:00').jobs.length,0);
 const x=plan(cancelled,'04T18:05:00',r.state);assert.deepEqual(stages(x),['cancelled:a','cancelled:b','cancelled:c']);assert.equal(plan(cancelled,'05T12:00:00',x.state).jobs.length,0);
 assert.equal(stillRelevant(r.jobs.find(j=>j.category==='attendance'),{...base,responses:{c:'yes'}}),false);
 assert.equal(stillRelevant(r.jobs.find(j=>j.category==='beer'),free),false);
 assert.equal(plan(base,'04T19:00:00').jobs.length,0);
});
test('Berlin summer clock, registered season roster, beer manual choice and volunteer',()=>{
 assert.deepEqual(berlinClock(Date.parse('2027-06-07T16:00:00Z')),{today:'2027-06-07',minute:1080});
 const season={roster:[{name:'Hansi',playerId:'h'},{name:'A',playerId:'a'},{name:'B',playerId:'b'},{name:'C',playerId:'c'}],rows:[{name:'Hansi'},{name:'A'},{name:'B'},{name:'C'}],beerPlanningReady:true,beerSeed:{lottery:'seed',rows:[{name:'A',t:10,ist:0},{name:'B',t:10,ist:2}]}};
 const p=resolveRoster(season,[{id:'a',uid:'a',nickname:'A'},{id:'b',uid:identities.adminUid,nickname:'B'}]);assert.deepEqual(p.members,[{uid:identities.hansiUid,name:'Hansi'},a]);assert.deepEqual(p.missing,['B','C']);
 const day={date:base.date,status:'scheduled'},duties={[base.date]:{name:'A',status:'open',replacement:true}};
 assert.equal(computeBeer(season,[day],duties,[],[],null,day).name,'A');
 assert.equal(computeBeer(season,[day],duties,[],[],{nickname:'B'},day).name,'B');
 assert.equal(computeBeer(season,[day],{},[],[],null,day).name,'');
});

test('Friday skips all answered players and rechecks just before sending',()=>{
 const answered={...base,responses:{a:'yes',b:'no',c:'yes'}};
 assert.equal(plan(answered,'01T12:05:00').jobs.length,0);
 const missing={...base,responses:{a:'yes',b:'no'}};
 const {jobs}=plan(missing,'01T12:05:00');
 assert.deepEqual(jobs.map(j=>j.uid),['c']);
 assert.equal(stillRelevant(jobs[0],missing),true);
 assert.equal(stillRelevant(jobs[0],answered),false);
 assert.equal(stillRelevant(jobs[0],{...base,responses:{a:'yes',b:'no',c:'no'}}),false);
});
