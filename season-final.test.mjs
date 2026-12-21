import assert from 'node:assert/strict';
import {rounds,deck,newEvent,rankings,makePending,calculate,validateTeams,finalize,attendanceSelection,selectedParticipants,drawTeams} from './season-final.js';
const state=newEvent();
assert.equal(state.enabled.length,25);
assert.equal(deck.find(c=>c.id===5).name,'Last Strike');
assert.deepEqual(calculate(rounds[5],[420,380,460,350,410,390],5,5,100),[320,280,360,250,310,390]);
assert.deepEqual(calculate(rounds[1],[1,0,301,100,16,15],2,1),[-1,0,-150,-100,-16,-15]);
assert.deepEqual(calculate(rounds[1],[0,20,99,101,300,301],3,3),[0,-20,-99,-1,-300,-301]);
assert.deepEqual(calculate(rounds[2],[301,0,10,10,10,10],1,2),[301,75,10,10,10,10]);
assert.deepEqual(calculate(rounds[2],[301,0,10,10,10,10],1,6),[301,100,10,10,10,10]);
assert.deepEqual(calculate(rounds[4],[100,101,0,10,10,10],0,18),[100,86,0,9,9,9]);
assert.deepEqual(calculate(rounds[0],[300,250,100,99,20,0],5,22),[250,200,50,49,-30,0]);
assert.throws(()=>validateTeams(state.teams));
state.teams.forEach((t,i)=>{t.members=[i+'-a',i+'-b','']});
validateTeams(state.teams);state.teams[0].members[2]='X';state.teams[1].members[2]='Y';validateTeams(state.teams);
state.started=true;state.pending=makePending(state);assert.equal(state.pending.owner,null);
assert.throws(()=>finalize(state));
state.pending.raw=['100','100','150','200','250','300'];state.results.push(finalize(state));state.pending=makePending(state,()=>.4);
assert.ok([0,1].includes(state.pending.owner));assert.equal(state.pending.offers.length,3);assert.equal(new Set(state.pending.offers).size,3);
assert.throws(()=>finalize(state));state.pending.joker=state.pending.offers[0];state.pending.raw=['0','0','0','0','0','0'];state.pending.extra='0';state.results.push(finalize(state));
assert.equal(rankings(state).length,6);
console.log('Scoring, limits, team validation, draw and Last Strike: OK');

// Exercise the event controller with a minimal DOM surface and real local persistence.
const {mountSeasonFinal}=await import('./season-final.js');
const values=new Map();
globalThis.localStorage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
globalThis.confirm=()=>true;
const listeners={};
const root={dataset:{},innerHTML:'',querySelector:()=>null,addEventListener:(name,fn)=>listeners[name]=fn};
let admin=true;
mountSeasonFinal(root,()=>admin);
const stored=()=>JSON.parse([...values.values()][0]);
const input=(attr,dataset,value)=>listeners.input({target:{matches:q=>q===attr,dataset,value}});
const action=(action,id)=>listeners.click({target:{closest:()=>({dataset:{action,id}})}});
action('manual');
for(let i=0;i<6;i++)for(let j=0;j<2;j++)input('[data-member]',{member:i+':'+j},'Name '+i+' '+j);
action('start');assert.equal(stored().started,true);
for(let index=0;index<6;index++){
  const p=stored().pending;
  assert.equal(p.index,index);
  if(index)action('choose',String(p.offers[0]));
  for(let i=0;i<6;i++)input('[data-raw]',{raw:String(i)},String(i*20));
  if(deck.find(c=>c.id===stored().pending.joker)?.extra)input('[data-extra]',{},'0');
  action('submit');
  assert.equal(stored().results.length,index+1);
}
assert.equal(stored().pending,null);
action('undo');assert.equal(stored().results.length,5);assert.equal(stored().pending.index,5);
admin=false;action('reset');assert.equal(stored().results.length,5);
admin=true;
action('reset');assert.equal(stored().results.length,0);assert.equal(stored().started,false);
console.log('Controller: start, six rounds, Joker selection, persisted results, undo, reset, admin guard: OK');


// Attendance and independent invitations, including manual/registered identity deduplication.
const date='2026-12-22';
const roster=Array.from({length:14},(_,i)=>'Spieler '+(i+1));
const source={roster:[...roster,'Toni'],responses:[
 ...roster.slice(0,11).map((nickname,i)=>({uid:'uid'+i,nickname,status:'yes'})),
 {uid:'uid13',nickname:roster[13],status:'no',guest:true},
 {uid:'manual-sheriff',nickname:'Sheriff',status:'no'},
 {uid:'real-toni',nickname:'Toni',status:'yes'},
],knownGuests:['Bekannter Gast']};
const signup=attendanceSelection(date,source);
assert.equal(signup.players.filter(x=>x.selected).length,12);
assert.equal(signup.players.filter(x=>x.key==='sheriff').length,1);
assert.equal(signup.guests.length,1);
assert.equal(signup.guests[0].inviter,roster[13]);
assert.throws(()=>selectedParticipants(signup),/Gäste/);
signup.guests[0].name='Bekannter Gast';
assert.equal(selectedParticipants(signup).length,13);
const repeated=attendanceSelection(date,source,signup);
assert.equal(repeated.guests[0].name,'Bekannter Gast');
signup.guests[0].included=false;
assert.equal(selectedParticipants(signup).length,12);
signup.guests[0].included=true;signup.guests.push({id:'manual:1',name:'Gast zwei',included:true,inviter:''});
assert.equal(selectedParticipants(signup).length,14);
signup.guests[1].name='Toni';assert.throws(()=>selectedParticipants(signup),/Ligaspieler/);signup.guests[1].name='Gast zwei';
for(const number of [12,13,14]){
 const participants=selectedParticipants(signup).slice(0,number);
 for(let i=0;i<100;i++){
  const teams=drawTeams(participants);
  validateTeams(teams);
  assert.equal(teams.filter(t=>t.members.length===3).length,number-12);
  assert.equal(teams.filter(t=>t.members.length===2).length,18-number);
  assert.deepEqual(teams.flatMap(t=>t.members).sort(),participants.map(p=>p.name).sort());
 }
}
assert.throws(()=>drawTeams(selectedParticipants(signup).slice(0,11)));
console.log('Attendance: independent +1, guest resolution, date refresh, alias deduplication, 12–14 randomized assignments OK');

// New UI workflow: default load, confirmation before draw and persistence of guests.
values.clear();root.dataset={};
mountSeasonFinal(root,()=>admin,{defaultDate:date,load:async d=>{assert.equal(d,date);return source}});
await new Promise(r=>setImmediate(r));
assert.equal(stored().signup.loadedDate,date);
assert.equal(stored().setupMode,'attendance');
action('draw-teams');assert.equal(stored().setupMode,'attendance');
input('[data-guest-name]',{guestName:'0'},'Gast Eins');
globalThis.confirm=()=>false;
action('draw-teams');assert.equal(stored().setupMode,'attendance');
globalThis.confirm=()=>true;
action('draw-teams');assert.equal(stored().setupMode,'drawn');
assert.equal(stored().teams.flatMap(t=>t.members).length,13);
assert.equal(stored().guestNames[0],'Gast Eins');
assert.equal(stored().started,false);
action('start');assert.equal(stored().started,true);
assert.equal(stored().teams.flatMap(t=>t.members).filter(Boolean).length,13);
console.log('Controller: load, guest entry, cancellation, random draw, team confirmation and start OK');
