import test from 'node:test';
import assert from 'node:assert/strict';
import {allocateManualGroups,manualLivePayload,finishManualDay,assertManualOwnership} from './manual-matchday.mjs';
import {monthAward2027,planMonthClosure,leagueLedger,confirmedMonths,monthStats} from './season-statistics.mjs';
const date='2027-01-05',last='2027-01-26';
const row=name=>({name,games:0,wins:0,dayWins:0,monthWins:0,originalPoints:0,originalRank:1});
const season=()=>({seasonStatus:'active',rows:['Stefan','Toni','Hansi','Flo','Leon','Tom'].map(row)});
const draft=(d=date,names=['Stefan','Toni','Gast X'],wins=[3,1,1])=>({date:d,phase:3,groups:[names],wins:[wins],guests:['Gast X'],names,sessionId:'session-test-123',active:0,start:0,throwConfirmed:{0:true}});
const payload=()=>({history:[{date,status:'scheduled'},{date:last,status:'scheduled'}]});
test('first group lottery, later table ranking, guest separation, 5/6/13-player grouping',()=>{
 const s=season(),names=s.rows.map(r=>r.name);
 const f=allocateManualGroups(names,[],s.rows,[],date,()=>0);assert.equal(f.first,true);assert.deepEqual(f.groups.map(g=>g.length),[3,3]);assert.equal(f.start,0);
 assert.notDeepEqual(f.groups,names.length===6?[names.slice(0,3),names.slice(3)]:[]);
 const ranked=allocateManualGroups(names,[],s.rows,[{date,status:'played'}],last);assert.equal(ranked.first,false);assert.equal(ranked.start,1);
 const withGuest=allocateManualGroups([...names.slice(0,5),'Gast X'],['Gast X'],s.rows,[],date,()=>0);assert.equal(withGuest.groups.flat().length,6);
 assert.throws(()=>allocateManualGroups(['Stefan','stefan'],[],s.rows,[],date),/eindeutig/);
 assert.throws(()=>allocateManualGroups(['A','B'],['A','B'],s.rows,[],date),/Ligaspieler/);
 const large=Array.from({length:13},(_,i)=>row('P'+i));assert.deepEqual(allocateManualGroups(large.map(r=>r.name),[],large,[],date,()=>0).groups.map(g=>g.length),[4,3,3,3]);
});
test('official manual close adds only player points, automatic month on final day Stefan eligible, no double award',()=>{
 const s=season(),p=payload(),m=draft();s.liveMatch=manualLivePayload(m);
 const t=Date.parse(date+'T21:00:00Z'),a=finishManualDay(s,p,m,date,t,'X01 · 501 Double Out');
 assert.equal(a.month.status,'pending');assert.equal(a.payload.history[0].groups[0].winner,'Stefan');assert.equal(a.payload.history[0].mode,'X01 · 501 Double Out');
 assert.equal(a.rows.find(r=>r.name==='Stefan').originalPoints,6);assert.equal(a.rows.find(r=>r.name==='Stefan').games,5);assert(!a.rows.some(r=>r.name==='Gast X'));
 const m2=draft(last,['Stefan','Toni','Gast X'],[3,0,1]),b=finishManualDay({...s,rows:a.rows,liveMatch:manualLivePayload(m2)},a.payload,m2,last,t+21*86400000);
 assert.equal(b.month.status,'closed');assert.equal(b.month.winner,'Stefan');assert.equal(b.rows.find(r=>r.name==='Stefan').monthWins,1);assert.equal(b.rows.find(r=>r.name==='Stefan').originalPoints,17);
 assert.equal(confirmedMonths(b.payload,b.rows,last).length,1);assert.equal(monthAward2027(b.payload,b.rows,'2027-01',last).points,'+5');
 assert.equal(planMonthClosure({...s,rows:b.rows,liveMatch:null},b.payload,last,t).status,'pending');
 assert.throws(()=>finishManualDay({...s,rows:b.rows,liveMatch:null},b.payload,m2,last,t),/bereits abgeschlossen/);
});
test('group decider, month decider, explicit selection and no early bonus',()=>{
 const s=season(),p={history:[{date,status:'scheduled'}]},m=draft(date,['Stefan','Toni'],[2,2]);m.guests=[];
 assert.throws(()=>finishManualDay(s,p,m,date,1000),/Decider/);
 m.deciders={0:{name:'Toni',signature:JSON.stringify([m.date,m.groups[0],m.wins[0],m.guests])}};
 const out=finishManualDay(s,p,m,date,1000);assert.equal(out.month.status,'decider');assert.equal(out.rows.find(r=>r.name==='Toni').originalPoints,5);
 assert.equal(monthAward2027(out.payload,out.rows,'2027-01',date).points,'Offen');assert.deepEqual(out.month.month.choices,['Stefan','Toni']);
 const impossible=planMonthClosure({...s,rows:out.rows},out.payload,date,1001,{key:'2027-01',winner:'Flo'});assert.equal(impossible.status,'review');
 const done=planMonthClosure({...s,rows:out.rows},out.payload,date,1001,{key:'2027-01',winner:'Stefan'});assert.equal(done.status,'closed');assert.equal(done.rows.find(r=>r.name==='Stefan').monthWins,1);assert.equal(done.payload.history[0].manualMonthWinner,'Stefan');
 assert.equal(confirmedMonths(done.payload,done.rows,date)[0].winner,'Stefan');
});
test('future date and mismatched live ownership rejected, cancelled month dates and inconsistent table safe',()=>{
 const s=season(),p=payload(),m=draft();assert.throws(()=>finishManualDay(s,p,m,'2027-01-01',1),/noch nicht/);
 assert.throws(()=>assertManualOwnership({...s,liveMatch:{date,sessionId:'other-session'}},m),/anderer/);
 const a=finishManualDay(s,p,m,date,1);const h={...a.payload,history:a.payload.history.map(d=>d.date===last?{...d,status:'cancelled'}:d)};
 assert.equal(monthStats(h.history,a.rows,'2027-01',date).winner,'Stefan');
 const bad=a.rows.map(r=>r.name==='Stefan'?{...r,wins:0}:r);assert.equal(leagueLedger(h.history,bad),null);assert.equal(planMonthClosure({...s,rows:bad},h,date,1).status,'review');
});
