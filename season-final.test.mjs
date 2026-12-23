import assert from 'node:assert/strict';
import {rounds,eventRounds,validRoundPlan,deck,newEvent,rankings,makePending,calculate,validateTeams,finalize,makeNaming,namingIssue,namesComplete,confirmTeamName,rosterSelection,selectedParticipants,drawTeams} from './season-final.js';
const state=newEvent();
assert.equal(state.enabled.length,26);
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
action('open-briefing');assert.equal(stored().briefing.page,0);action('next-briefing');assert.equal(stored().briefing.page,1);action('start');assert.equal(stored().started,true);
assert.equal(stored().transition,'throw-order');
assert.match(root.innerHTML,/data-transition-stage="throw-order"/);
assert.equal((root.innerHTML.match(/data-sf-order-drag="/g)||[]).length,6);
assert.doesNotMatch(root.innerHTML,/data-raw="/);
assert.deepEqual(stored().order,[0,1,2,3,4,5]);
action('throw-down','0');assert.deepEqual(stored().order,[1,0,2,3,4,5]);
action('throw-up','5');assert.deepEqual(stored().order,[1,0,2,3,5,4]);
// Simulate the same pointer-capture drag used for both desktop and touch.
function dragSetup(from,to,cancel=false){
 const list={children:[]};
 for(let i=0;i<6;i++)list.children.push({parentElement:list,style:{},classList:{add(){},remove(){}},getBoundingClientRect:()=>({top:i*64,height:54})});
 const handle={dataset:{sfOrderDrag:String(from)},closest:()=>list.children[from],setPointerCapture(){}};
 listeners.pointerdown({button:0,pointerId:1,clientY:from*64+25,target:{closest:()=>handle},preventDefault(){}});
 handle.onpointermove({clientY:to*64+25});
 if(cancel)handle.onpointercancel();else handle.onpointerup({clientY:to*64+25});
}
dragSetup(4,1);
assert.deepEqual(stored().order,[1,5,0,2,3,4]);
dragSetup(0,5,true);
assert.deepEqual(stored().order,[1,5,0,2,3,4]);
const orderDraft=stored().order;
root.dataset={};mountSeasonFinal(root,()=>admin);
assert.equal(stored().transition,'throw-order');
assert.deepEqual(stored().order,orderDraft);
assert.doesNotMatch(root.innerHTML,/data-raw="/);
action('confirm-throw-order');assert.equal(stored().transition,null);
assert.deepEqual(stored().order,orderDraft);
assert.equal((root.innerHTML.match(/data-raw="/g)||[]).length,6);
assert.deepEqual([...root.innerHTML.matchAll(/data-raw="(\d+)"/g)].map(m=>Number(m[1])),orderDraft);
action('throw-up','3');assert.deepEqual(stored().order,orderDraft);
assert.doesNotMatch(root.innerHTML,/data-sf-order-drag="/);
console.log('One-time initial order: pointer drag, cancellation, arrow controls, persistence, confirmation and lock OK');

const totalRounds=eventRounds(stored()).length;
for(let index=0;index<totalRounds;index++){
  const p=stored().pending;
  assert.equal(p.index,index);
  assert.deepEqual(stored().order,orderDraft);
  if(index){
    assert.equal(stored().transition,'result');
    action('next-transition');assert.equal(stored().transition,'mode');
    action('next-transition');assert.equal(stored().transition,'joker');
    action('choose',String(p.offers[0]));assert.equal(stored().transition,null);
  }
  for(let i=0;i<6;i++)input('[data-raw]',{raw:String(i)},String(i*20));
  if(deck.find(c=>c.id===stored().pending.joker)?.extra)input('[data-extra]',{},'0');
  action('submit');
  assert.equal(stored().results.length,index+1);
}
assert.equal(stored().pending,null);
assert.equal(stored().transition,'result');
assert.match(root.innerHTML,/Turnier abgeschlossen/);
action('next-transition');assert.equal(stored().transition,null);
assert.doesNotMatch(root.innerHTML,/id="sfTransitionDialog"/);
assert.match(root.innerHTML,/data-action="export"/);
action('undo');assert.equal(stored().results.length,totalRounds-1);assert.equal(stored().pending.index,totalRounds-1);
admin=false;action('reset');assert.equal(stored().results.length,totalRounds-1);
admin=true;
action('reset');assert.equal(stored().results.length,0);assert.equal(stored().started,false);
console.log('Controller: start, seven rounds, Joker selection, persisted results, undo, reset, admin guard: OK');



// Roster only: nobody is automatically selected, even if an old attendance payload exists.
const roster=Array.from({length:14},(_,i)=>'Spieler '+(i+1));
const source={roster:[...roster,'Toni','Sheriff'],responses:[{nickname:'Toni',status:'yes',guest:true}],knownGuests:['Bekannter Gast']};
const signup=rosterSelection(source);
assert.equal(signup.players.length,15);
assert.equal(signup.players.filter(x=>x.selected).length,0);
assert.equal(signup.guests.length,0);
assert.equal(signup.players.filter(x=>x.key==='sheriff').length,1);
for(const player of signup.players.slice(0,12))player.selected=true;
assert.equal(selectedParticipants(signup).length,12);
signup.guests.push({id:'manual:1',name:'',included:true});
assert.throws(()=>selectedParticipants(signup),/Gäste/);
signup.guests[0].name='Bekannter Gast';
assert.equal(selectedParticipants(signup).length,13);
const repeated=rosterSelection(source,signup);
assert.equal(repeated.players.filter(p=>p.selected).length,12);
assert.equal(repeated.guests[0].name,'Bekannter Gast');
signup.guests.push({id:'manual:2',name:'Gast zwei',included:true});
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
const migrated=rosterSelection(source,{players:[{name:'Toni',selected:true}],guests:[{id:'invite:x',included:true,name:''},{id:'invite:y',included:true,name:'Alter Gast'},{id:'manual:x',included:false,name:'Abwesend'}]});
assert.equal(migrated.players.filter(p=>p.selected).length,1);
assert.deepEqual(migrated.guests.map(g=>g.name),['Alter Gast']);
console.log('Roster: no registration preselection, active selection, guests, refresh, old draft migration and 12–14 randomized assignments OK');

// New SVG UI workflow: default load, click people, add guest, confirmation and persisted teams.
values.clear();root.dataset={};
mountSeasonFinal(root,()=>admin,{load:async()=>source});
await new Promise(r=>setImmediate(r));
assert.equal(stored().signup.loaded,true);
assert.equal(stored().setupMode,'selection');
assert.match(root.innerHTML,/class="sf-hero"/);
assert.match(root.innerHTML,/<svg viewBox="0 0 24 24"/);
assert.doesNotMatch(root.innerHTML,/Spieltagsanmeldung|type="date"/);
assert.equal(stored().signup.players.filter(p=>p.selected).length,0);
action('draw-teams');assert.equal(stored().setupMode,'selection');
for(let i=0;i<12;i++)action('toggle-player',String(i));
assert.equal(stored().signup.players.filter(p=>p.selected).length,12);
action('toggle-player','0');assert.equal(stored().signup.players.filter(p=>p.selected).length,11);
action('toggle-player','0');action('add-guest');input('[data-guest-name]',{guestName:'0'},'Gast Eins');
action('add-guest');action('remove-guest','1');assert.equal(stored().signup.guests.length,1);
globalThis.confirm=()=>false;
action('draw-teams');assert.equal(stored().setupMode,'selection');
globalThis.confirm=()=>true;
action('draw-teams');assert.equal(stored().setupMode,'drawn');
assert.equal(stored().teams.flatMap(t=>t.members).length,13);
assert.equal(stored().guestNames[0],'Gast Eins');
assert.equal(stored().started,false);
assert.match(root.innerHTML,/TEAMS AUSGELOST/);
assert.match(root.innerHTML,/sf-team-grid/);
const assignments=stored().teams.map(t=>t.members);
action('start');assert.equal(stored().started,false);
action('open-naming');
assert.equal(stored().naming.step,0);
assert.match(root.innerHTML,/sfNameDialog/);
assert.match(root.innerHTML,/Wie heißt euer Team/);
action('confirm-name');assert.equal(stored().naming.step,0);
input('[data-name-draft]',{},'Die Hämmer');
action('confirm-name');assert.equal(stored().naming.step,1);
assert.equal(stored().teams[0].name,'Die Hämmer');
input('[data-name-draft]',{},' die hämmer ');
action('confirm-name');assert.equal(stored().naming.step,1);
input('[data-name-draft]',{},'Die Schläger');
action('pause-name');assert.equal(stored().naming.open,false);
assert.equal(stored().naming.drafts[1],'Die Schläger');
root.dataset={};mountSeasonFinal(root,()=>admin,{load:async()=>source});
action('open-naming');assert.equal(stored().naming.step,1);
action('previous-name');assert.equal(stored().naming.step,0);
assert.equal(stored().naming.drafts[0],'Die Hämmer');
action('confirm-name');assert.equal(stored().naming.step,1);
action('confirm-name');assert.equal(stored().naming.step,2);
for(let i=2;i<6;i++){
 input('[data-name-draft]',{},'Schmiedeteam '+(i+1));
 action('confirm-name');
}
assert.equal(stored().naming.step,6);
assert.equal(stored().naming.open,false);
assert.ok(namesComplete(stored()));
assert.match(root.innerHTML,/SO WIRD GESPIELT!/);
assert.equal(stored().briefing.page,0);
assert.equal(stored().briefing.open,true);
assert.equal((root.innerHTML.match(/class="sf-brief-round"/g)||[]).length,eventRounds(stored()).length);
assert.equal((root.innerHTML.match(/class="sf-brief-rule"/g)||[]).length,4);
for(const label of ['Alle gegen alle','Ein Checkout – alle stoppen','Ein Punktekonto','Wer holt den Titel?','Restpunkte abziehen','Decider'])assert.ok(root.innerHTML.includes(label),label);
assert.doesNotMatch(root.innerHTML,/data-action="start"/);
assert.deepEqual(stored().teams.map(t=>t.members),assignments);
assert.equal(stored().teams[1].name,'Die Schläger');
action('start');assert.equal(stored().started,false);
action('next-briefing');assert.equal(stored().briefing.page,1);
assert.match(root.innerHTML,/UNDERDOG PRIVILEGE/);
assert.match(root.innerHTML,/<b>3<\/b><span>Joker zur Auswahl<\/span>/);
assert.match(root.innerHTML,/<b>1<\/b><span>darf aktiviert werden<\/span>/);
assert.equal((root.innerHTML.match(/class="sf-brief-rule"/g)||[]).length,4);
for(const label of ['Vor dem Spiel','Wer darf ziehen?','Nur eine Disziplin','Autodarts &amp; Wertung','alle fünf','Miss','Turnierwertung'])assert.ok(root.innerHTML.includes(label),label);
assert.equal((root.innerHTML.match(/data-brief-joker="/g)||[]).length,stored().enabled.length);
for(const c of deck){
  const show=stored().enabled.includes(c.id)&&!c.unavailable;
  assert.equal(root.innerHTML.includes('data-brief-joker="'+c.id+'"'),show,c.name);
}
assert.match(root.innerHTML,/Die letzte eigene Aufnahme wird jedem Gegner abgezogen/);
assert.match(root.innerHTML,/Einmal direkt nach der Aufnahme alle drei Darts erneut werfen/);
action('previous-briefing');assert.equal(stored().briefing.page,0);
action('pause-briefing');assert.equal(stored().briefing.open,false);
assert.match(root.innerHTML,/BEREIT FÜR DIE SCHMIEDE/);
root.dataset={};mountSeasonFinal(root,()=>admin,{load:async()=>source});
action('open-briefing');assert.equal(stored().briefing.page,0);
action('next-briefing');
assert.equal(stored().briefing.page,1);
action('start');assert.equal(stored().started,true);assert.equal(stored().transition,'throw-order');action('confirm-throw-order');
assert.equal(stored().briefing.open,false);
assert.deepEqual(stored().teams.map(t=>t.members),assignments);
console.log('Controller: SVG selection, random draw, team overview, sequential naming, duplicate guard, pause/reload/back, complete and start OK');

// Unconfirmed v1.1.0.27 attendance imports no longer preselect anyone.
values.clear();root.dataset={};
const old=newEvent();old.setupMode='attendance';old.signup={date:'2026-12-22',loadedDate:'2026-12-22',players:[{name:'Toni',status:'yes',selected:true}],guests:[{id:'invite:x',included:true,name:'Benannter Gast'},{id:'invite:y',included:true,name:''}],knownGuests:[]};
localStorage.setItem('forge-grand-score-2026-v1',JSON.stringify(old));
mountSeasonFinal(root,()=>admin,{load:async()=>source});
await new Promise(r=>setImmediate(r));
assert.equal(stored().setupMode,'selection');
assert.equal(stored().signup.players.filter(p=>p.selected).length,0);
assert.deepEqual(stored().signup.guests.map(g=>g.name),['Benannter Gast']);
console.log('Migration: old unconfirmed attendance selections cleared; named guests preserved');


// Previously drawn, named teams retain their assignments and confirmed names.
const oldDraw=newEvent();
oldDraw.setupMode='drawn';
oldDraw.teams=Array.from({length:6},(_,i)=>({name:i===2?'Team 3':'Mannschaft '+(i+1),members:['Person '+(i*2+1),'Person '+(i*2+2)]}));
oldDraw.naming=makeNaming(oldDraw.teams,true);
assert.equal(oldDraw.naming.step,2);
assert.equal(oldDraw.naming.drafts[0],'Mannschaft 1');
assert.equal(oldDraw.naming.drafts[2],'');
assert.equal(oldDraw.naming.confirmed.filter(Boolean).length,5);
const completeOld=oldDraw.teams.map((t,i)=>({...t,name:'Altteam '+i}));
assert.equal(makeNaming(completeOld,true).step,6);
assert.equal(makeNaming(completeOld,true).open,false);
console.log('Migration: existing teams and prior custom names preserved');

// The whole draw stays visible until naming is explicitly started.
values.clear();root.dataset={};
mountSeasonFinal(root,()=>admin,{load:async()=>source});
await new Promise(r=>setImmediate(r));
for(let i=0;i<12;i++)action('toggle-player',String(i));
const originalTimer=globalThis.setTimeout;
globalThis.setTimeout=()=>{throw Error('Naming must not open on a timer')};
action('draw-teams');
globalThis.setTimeout=originalTimer;
assert.equal(stored().naming.open,false);
assert.match(root.innerHTML,/TEAMS AUSGELOST/);
assert.equal((root.innerHTML.match(/class="sf-team-tile"/g)||[]).length,6);
assert.match(root.innerHTML,/id="sfOverviewDialog"/);
assert.equal(stored().overviewOpen,true);
action('close-overview');
assert.equal(stored().overviewOpen,false);
assert.doesNotMatch(root.innerHTML,/id="sfOverviewDialog"/);
action('open-overview');
assert.equal(stored().overviewOpen,true);
assert.match(root.innerHTML,/id="sfOverviewDialog"/);
for(const member of stored().teams.flatMap(t=>t.members))assert.ok(root.innerHTML.includes(member));
assert.doesNotMatch(root.innerHTML,/id="sfNameDialog"/);
root.dataset={};mountSeasonFinal(root,()=>admin,{load:async()=>source});
assert.doesNotMatch(root.innerHTML,/id="sfNameDialog"/);
action('open-naming');
assert.equal(stored().naming.open,true);
assert.match(root.innerHTML,/sfNameDialog/);
assert.equal(stored().overviewOpen,false);
assert.doesNotMatch(root.innerHTML,/id="sfOverviewDialog"/);
action('pause-name');
assert.equal(stored().overviewOpen,true);
assert.match(root.innerHTML,/id="sfOverviewDialog"/);
assert.doesNotMatch(root.innerHTML,/id="sfNameDialog"/);
console.log('Large overview dialog: all six teams, close/reopen, reload, naming and back without simultaneous dialogs');

// Saved named teams from the previous release receive the briefing without redrawing.
values.clear();root.dataset={};
const preBrief=newEvent();preBrief.setupMode='drawn';
preBrief.teams=completeOld;preBrief.naming=makeNaming(completeOld,true);
delete preBrief.briefing;
localStorage.setItem('forge-grand-score-2026-v1',JSON.stringify(preBrief));
mountSeasonFinal(root,()=>admin);
assert.match(root.innerHTML,/SO WIRD GESPIELT!/);
action('next-briefing');assert.deepEqual(stored().teams,completeOld);
action('start');assert.equal(stored().started,true);assert.equal(stored().transition,'throw-order');action('confirm-throw-order');
const activeBefore=stored();root.dataset={};
mountSeasonFinal(root,()=>admin);
assert.deepEqual(stored(),activeBefore);
assert.match(root.innerHTML,/Gesamtwertung/);
assert.doesNotMatch(root.innerHTML,/SO WIRD GESPIELT!/);
console.log('Briefing: hero, dynamic modes, two pages, start guard, pause/reload and existing events safe OK');




// Live scoreboard only: setup/briefing content stays available, live overview omits
// duplicative pool and rules, all six named teams and score input bindings remain.
assert.equal((root.innerHTML.match(/class="sf-score-team"/g)||[]).length,6);
assert.equal((root.innerHTML.match(/class="sf-total"/g)||[]).length,6);
for(const team of activeBefore.teams)assert.ok(root.innerHTML.includes(team.name));
assert.doesNotMatch(root.innerHTML,/data-sf-details="(?:deck|rules)"/);
assert.equal((root.innerHTML.match(/data-raw="/g)||[]).length,6);
assert.match(root.innerHTML,/class="sf-score-entry-grid"/);
for(let i=0;i<6;i++)input('[data-raw]',{raw:String(i)},String(100+i*10));
action('submit');
assert.equal((root.innerHTML.match(/class="sf-history-mobile"/g)||[]).length,6);
assert.match(root.innerHTML,/sf-round-delta sf-positive/);
assert.match(root.innerHTML,/data-transition-stage="result"/);
assert.match(root.innerHTML,/Runde 1 abgeschlossen/);
assert.doesNotMatch(root.innerHTML,/data-raw="/);
assert.doesNotMatch(root.innerHTML,/data-live-joker="/);
const pendingAfterRound=stored().pending;
action('submit');assert.equal(stored().results.length,1);
action('choose',String(pendingAfterRound.offers[0]));assert.equal(stored().pending.joker,null);
root.dataset={};mountSeasonFinal(root,()=>admin);
assert.equal(stored().transition,'result');
action('next-transition');
assert.equal(stored().transition,'mode');
assert.match(root.innerHTML,/Nächster Spielmodus/);
assert.match(root.innerHTML,/301 Master Out/);
assert.match(root.innerHTML,/Restpunkte abziehen/);
assert.doesNotMatch(root.innerHTML,/data-raw="/);
assert.doesNotMatch(root.innerHTML,/data-live-joker="/);
root.dataset={};mountSeasonFinal(root,()=>admin);
assert.equal(stored().transition,'mode');
action('next-transition');assert.equal(stored().transition,'joker');
assert.match(root.innerHTML,/data-transition-stage="joker"/);
assert.match(root.innerHTML,/Underdog Joker/);
action('previous-transition');assert.equal(stored().transition,'mode');
action('previous-transition');assert.equal(stored().transition,'result');
action('next-transition');action('next-transition');
assert.deepEqual(stored().pending,pendingAfterRound);
root.dataset={};mountSeasonFinal(root,()=>admin);
assert.equal(stored().transition,'joker');
assert.match(root.innerHTML,/data-transition-stage="joker"/);
assert.doesNotMatch(root.innerHTML,/data-sf-details="(?:deck|rules)"/);
assert.ok(stored().results.length===1);
console.log('Live Grand Score: named standings, round history and score inputs retained; redundant live pool and rules removed');

// Live Joker cards: three graphics, concise faces, native collapsed exact rules,
// addressed owner, no duplicate Joker list. Choosing is still a separate action.
const offered=stored().pending.offers;
const ownerName=stored().teams[stored().pending.owner].name;
assert.match(root.innerHTML,/id="sfJokerTeam" class="sf-joker-team"/);
assert.ok(root.innerHTML.includes(ownerName));
assert.match(root.innerHTML,/Wählt euren Joker für die nächste Runde!/);
assert.equal((root.innerHTML.match(/data-live-joker="/g)||[]).length,3);
assert.equal((root.innerHTML.match(/class="sf-joker-symbol"><svg/g)||[]).length,3);
assert.equal((root.innerHTML.match(/data-action="choose"/g)||[]).length,3);
assert.equal((root.innerHTML.match(/class="sf-joker-rule" data-joker-rule="/g)||[]).length,3);
assert.doesNotMatch(root.innerHTML,/<details class="sf-joker-rule"[^>]*\bopen\s*>/);
for(const id of offered){
 const card=deck.find(c=>c.id===id);
 assert.ok(root.innerHTML.includes('data-live-joker="'+id+'"'));
 assert.ok(root.innerHTML.includes(card.rule.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')));
}
// Preserve an expanded rule when exactly that Joker is activated in the same round.
const chosen=offered[0],roundIndex=stored().pending.index;
root.querySelector=q=>q==='details[data-joker-rule="'+chosen+'"][data-joker-round="'+roundIndex+'"]'?{open:true}:null;
action('choose',String(chosen));
root.querySelector=()=>null;
assert.equal(stored().pending.joker,chosen);
assert.equal(stored().transition,null);
assert.doesNotMatch(root.innerHTML,/id="sfTransitionDialog"/);
assert.ok(root.innerHTML.indexOf('data-live-joker="'+chosen+'"')<root.innerHTML.indexOf('<section class="sf-scoreboard"'));
assert.equal((root.innerHTML.match(/data-live-joker="/g)||[]).length,1);
assert.match(root.innerHTML,/✓ Joker aktiviert/);
assert.match(root.innerHTML,/Euer Joker für diese Runde/);
assert.match(root.innerHTML,/<details class="sf-joker-rule"[^>]*\bopen\s*>/);
assert.equal((root.innerHTML.match(/data-raw="/g)||[]).length,6);
assert.doesNotMatch(root.innerHTML,/data-sf-details="(?:deck|rules)"/);
console.log('Live Joker: owner prompt, three graphic cards, collapsed rules, chosen card and retained expanded detail OK');

// Throw-order and entry-order use the same rotated team IDs, not rank or fixed team
// order. Inputs still update raw scores by team ID, including reload and undo.
const currentOrder=()=>stored().order.map((_,i)=>stored().order[(stored().results.length+i)%stored().order.length]);
const throwRows=()=>[...root.innerHTML.matchAll(/data-throw-team="(\d+)"/g)].map(m=>Number(m[1]));
const scoreFields=()=>[...root.innerHTML.matchAll(/data-raw="(\d+)"/g)].map(m=>Number(m[1]));
assert.match(root.innerHTML,/id="sfThrowOrder" class="sf-order-title">Anwurfreihenfolge/);
assert.match(root.innerHTML,/class="sf-danger sf-reset-bottom" data-action="reset"/);
assert.match(root.innerHTML,/<div class="sf-header sf-live-header"><div class="sf-header-top"><div><h2>THE GRAND SCORE<\/h2><\/div><\/div><\/div>/);
assert.doesNotMatch(root.innerHTML,/Autodarts spielt die Partien/);
assert.ok(root.innerHTML.indexOf('data-action="reset"')>root.innerHTML.indexOf('data-action="export"'));
assert.equal((root.innerHTML.match(/data-action="reset"/g)||[]).length,1);
const sameOrder=currentOrder();
assert.deepEqual(throwRows(),sameOrder);
assert.deepEqual(scoreFields(),sameOrder);
const expectedRaw=Array(6),previewBox={textContent:''};
root.querySelector=q=>q==='#sfPreview'?previewBox:null;
sameOrder.forEach((id,pos)=>{expectedRaw[id]=200+pos;input('[data-raw]',{raw:String(id)},String(200+pos));});
if(deck.find(c=>c.id===stored().pending.joker)?.extra)input('[data-extra]',{},'0');
assert.deepEqual(stored().pending.raw.map(Number),expectedRaw);
assert.match(previewBox.textContent,/Wertungsvorschau:/);
let prev=-1;
for(const id of sameOrder){const found=previewBox.textContent.indexOf(stored().teams[id].name);assert.ok(found>prev);prev=found}
root.querySelector=()=>null;
action('submit');
assert.deepEqual(stored().results.at(-1).raw,expectedRaw);
assert.equal(stored().transition,'result');
assert.equal(throwRows().length,0);
assert.equal(scoreFields().length,0);
action('next-transition');action('next-transition');
assert.equal(scoreFields().length,0); // next round waits for Joker selection
action('choose',String(stored().pending.offers[0]));
assert.deepEqual(throwRows(),[...sameOrder.slice(1),sameOrder[0]]);
assert.deepEqual(scoreFields(),throwRows());
action('undo');
assert.deepEqual(throwRows(),sameOrder);
assert.deepEqual(scoreFields(),sameOrder);
assert.deepEqual(stored().pending.raw.map(Number),expectedRaw);
root.dataset={};mountSeasonFinal(root,()=>admin);
assert.deepEqual(scoreFields(),sameOrder);
const beforeReset=stored();
let resetPrompt='';
globalThis.confirm=msg=>{resetPrompt=msg;return false};
action('reset');
assert.deepEqual(stored(),beforeReset);
assert.match(resetPrompt,/Alle lokalen Teams, Teamnamen, Joker und Ergebnisse werden gelöscht/);
globalThis.confirm=()=>true;
action('reset');
assert.equal(stored().started,false);
assert.equal(stored().results.length,0);
assert.equal(stored().setupMode,'selection');
assert.doesNotMatch(root.innerHTML,/sf-reset-top" data-action="reset"/);
console.log('Live order: numbered teams, matching entry order, correct team IDs, rotation, preview, undo, reload and confirmed reset OK');


// Existing live tournament from the previous release, already waiting for Joker:
const prior=JSON.parse(JSON.stringify(activeBefore));
prior.pending.raw=['100','110','120','130','140','150'];
prior.results.push(finalize(prior));
prior.pending=makePending(prior,()=>.4);
delete prior.transition;
delete prior.roundPlan;
const priorPending=JSON.parse(JSON.stringify(prior.pending));
values.clear();root.dataset={};localStorage.setItem('forge-grand-score-2026-v1',JSON.stringify(prior));
mountSeasonFinal(root,()=>admin);
assert.match(root.innerHTML,/data-transition-stage="joker"/);
assert.equal((root.innerHTML.match(/data-live-joker="/g)||[]).length,3);
assert.doesNotMatch(root.innerHTML,/data-raw="/);
action('choose',String(priorPending.offers[0]));
assert.deepEqual(stored().pending.offers,priorPending.offers);
assert.deepEqual(stored().results,prior.results);
assert.equal(stored().transition,null);
const strip=root.innerHTML.match(/<div class="sf-chips sf-round-strip"[^>]*>(.*?)<\/div>/s)[1];
assert.equal((strip.match(/role="listitem"/g)||[]).length,rounds.length);
assert.equal((strip.match(/<svg /g)||[]).length,rounds.length);
assert.equal((strip.match(/class="sf-strip-sign /g)||[]).length,rounds.length);
const visibleStripText=strip.replace(/<[^>]+>/g,'').trim();
assert.equal(visibleStripText,rounds.map(r=>r.sign>0?'+':'−').join(''));
assert.match(strip,/aria-current="step"/);
assert.equal(scoreFields().length,6);
assert.match(root.innerHTML,/data-action="undo"/);
assert.match(root.innerHTML,/data-action="export"/);
console.log('Round intermission: result → mode → Joker → live, persistent stages/offers, final result, legacy migration and SVG-only itinerary OK');

// Compact order appears once, between the activated Joker and the live table.
// The six score fields still follow precisely the same team ID sequence.
const compactOrderStart=root.innerHTML.indexOf('<section class="sf-throw-order sf-compact-order"');
const activeJokerStart=root.innerHTML.indexOf('<section class="sf-joker-section sf-active-joker-section"');
const liveTableStart=root.innerHTML.indexOf('<section class="sf-scoreboard"');
assert.ok(activeJokerStart>=0&&activeJokerStart<compactOrderStart&&compactOrderStart<liveTableStart);
assert.ok(liveTableStart<root.innerHTML.indexOf('<section class="sf-round-panel"'));
assert.equal((root.innerHTML.match(/id="sfThrowOrder"/g)||[]).length,1);
assert.deepEqual(throwRows(),scoreFields());
assert.deepEqual(scoreFields(),currentOrder());
console.log('Compact throw order: active Joker → order → live table → inputs, same input order and no duplicate');

// Configurable round plan at participant selection, independent from roster and results.
action('reset');
assert.deepEqual(eventRounds(stored()).map(r=>r.mode),['hs','x01','gotcha','x01','bermuda','x01','hs']);
assert.equal(eventRounds(stored()).at(-1).max,1080);
assert.match(root.innerHTML,/data-action="open-plan"/);
const standardPlan=stored().roundPlan;
assert.ok(validRoundPlan(standardPlan));
assert.equal(validRoundPlan([]),false);
assert.equal(validRoundPlan([{mode:'hs',darts:5}]),false);
action('open-plan');
assert.match(root.innerHTML,/id="sfPlanDialog"/);
action('plan-add','bermuda');
action('plan-down','0');
assert.equal(stored().planEditor.draft.length,8);
assert.deepEqual(stored().roundPlan,standardPlan);
root.dataset={};mountSeasonFinal(root,()=>admin);
assert.match(root.innerHTML,/id="sfPlanDialog"/);
assert.equal(stored().planEditor.draft.length,8);
action('close-plan');
assert.deepEqual(stored().roundPlan,standardPlan);
assert.doesNotMatch(root.innerHTML,/id="sfPlanDialog"/);
action('open-plan');action('plan-add','hs');action('plan-default');
assert.deepEqual(stored().planEditor.draft,standardPlan);
// Remove the seven-round default down to a custom three-round itinerary.
for(let i=6;i>=3;i--)action('plan-remove',String(i));
action('plan-up','2');
assert.deepEqual(stored().planEditor.draft.map(r=>r.mode),['hs','gotcha','x01']);
const planDrag=(from,to,cancel=false)=>{
 const list={children:stored().planEditor.draft.map((_,i)=>({style:{},classList:{add(){},remove(){}},getBoundingClientRect:()=>({top:i*100,height:90})}))};
 list.children.forEach(el=>el.parentElement=list);
 const handle={dataset:{planDrag:String(from)},closest:()=>list.children[from],setPointerCapture(){}};
 listeners.pointerdown({button:0,pointerId:1,clientY:from*100+45,target:{closest:()=>handle},preventDefault(){}});
 handle.onpointermove({clientY:to*100+45});
 if(cancel)handle.onpointercancel();else handle.onpointerup({clientY:to*100+45});
};
planDrag(0,2,true);
assert.deepEqual(stored().planEditor.draft.map(r=>r.mode),['hs','gotcha','x01']);
planDrag(0,2);
assert.deepEqual(stored().planEditor.draft.map(r=>r.mode),['gotcha','x01','hs']);
planDrag(2,0);
listeners.change({target:{matches:q=>q==='[data-plan-darts]',dataset:{planDarts:'0'},value:'9'}});
assert.equal(stored().planEditor.draft[0].darts,9);
assert.deepEqual(stored().roundPlan,standardPlan);
action('save-plan');
assert.deepEqual(stored().roundPlan,[{mode:'hs',darts:9},{mode:'gotcha'},{mode:'x01'}]);
assert.equal(stored().planEditor,null);
assert.match(root.innerHTML,/3 Runden · Modi hinzufügen/);
action('manual');
for(let i=0;i<6;i++)for(let j=0;j<2;j++)input('[data-member]',{member:i+':'+j},'Custom '+i+' '+j);
action('open-briefing');assert.equal((root.innerHTML.match(/class="sf-brief-round"/g)||[]).length,3);assert.match(root.innerHTML,/<b>9 Darts<\/b>/);
action('next-briefing');action('start');action('confirm-throw-order');assert.equal(stored().started,true);
assert.doesNotMatch(root.innerHTML,/data-action="open-plan"/);
action('open-plan');assert.equal(stored().planEditor,null);
assert.match(root.innerHTML,/max="540"/);
for(let index=0;index<3;index++){
 const p=stored().pending,r=eventRounds(stored())[index];
 assert.equal(p.index,index);
 if(index){
   assert.ok(p.offers.every(id=>deck.find(c=>c.id===id).modes.includes(r.mode)));
   action('next-transition');action('next-transition');action('choose',String(p.offers[0]));
 }
 for(let i=0;i<6;i++)input('[data-raw]',{raw:String(i)},String(i*10));
 if(deck.find(c=>c.id===stored().pending.joker)?.extra)input('[data-extra]',{},'0');
 action('submit');assert.equal(stored().results.length,index+1);
}
assert.equal(stored().pending,null);
assert.match(root.innerHTML,/Turnier abgeschlossen/);
action('undo');assert.equal(stored().pending.index,2);
assert.deepEqual(stored().roundPlan,[{mode:'hs',darts:9},{mode:'gotcha'},{mode:'x01'}]);
console.log('Custom tournament plan: defaults, add/remove, drag and cancel, editable darts, persistence, dynamic rules, Joker modes, scoring, completion and locked live plan OK');

// Bullseye Only is a manual checkout restriction, never a score modifier.
const bull=deck.find(c=>c.id===29);
assert.equal(bull.name,'Bullseye Only');
assert.equal(bull.type,'debuff');
assert.deepEqual(bull.modes,['x01','gotcha']);
assert.ok(newEvent().enabled.includes(29));
for(const mode of ['x01','gotcha','hs','bermuda']){
 const e=newEvent();
 e.roundPlan=[{mode:'hs',darts:12},mode==='hs'?{mode,darts:12}:{mode}];
 e.enabled=[2,19,29];
 e.results=[{delta:[0,1,2,3,4,5]}];
 const p=makePending(e,()=>.5);
 assert.equal(p.offers.includes(29),bull.modes.includes(mode));
 if(bull.modes.includes(mode)){
   const r=eventRounds(e)[1],raw=[0,50,100,150,200,250];
   assert.deepEqual(calculate(r,raw,0,29),calculate(r,raw).map(n=>n===0?0:n));
 }
}
// An existing pre-start draft receives the new card once; deliberate changes persist.
const oldPool=newEvent();delete oldPool.jokerPoolVersion;oldPool.enabled=oldPool.enabled.filter(id=>id!==29);
values.clear();root.dataset={};localStorage.setItem('forge-grand-score-2026-v1',JSON.stringify(oldPool));
mountSeasonFinal(root,()=>admin);
action('open-pool');
assert.match(root.innerHTML,/data-action="toggle-joker" data-id="29" aria-pressed="true"/);
action('close-pool');
action('open-plan');action('close-plan');
assert.ok(stored().enabled.includes(29));
assert.equal(stored().jokerPoolVersion,2);
action('open-pool');action('toggle-joker','29');action('close-pool');
root.dataset={};mountSeasonFinal(root,()=>admin);
action('open-pool');
assert.match(root.innerHTML,/data-action="toggle-joker" data-id="29" aria-pressed="false"/);
action('close-pool');
// Active legacy events retain their selected joker pool and pending offers.
const oldLive=JSON.parse(JSON.stringify(activeBefore));
delete oldLive.jokerPoolVersion;
oldLive.enabled=oldLive.enabled.filter(id=>id!==29);
values.clear();root.dataset={};localStorage.setItem('forge-grand-score-2026-v1',JSON.stringify(oldLive));
mountSeasonFinal(root,()=>admin);
input('[data-raw]',{raw:'0'},'100');
assert.ok(!stored().enabled.includes(29));
assert.deepEqual(stored().pending.offers,oldLive.pending.offers);
console.log('Bullseye Only: correct modes, unchanged score, one-time draft migration, disabled preference and ongoing event preserved');

// The card can be toggled in a previously started tournament without resetting.
assert.match(root.innerHTML,/data-action="open-pool"/);
const liveBeforePool=stored();
action('open-pool');
assert.match(root.innerHTML,/id="sfPoolDialog"/);
assert.match(root.innerHTML,/data-action="toggle-joker" data-id="29" aria-pressed="false"/);
assert.equal((root.innerHTML.match(/data-action="toggle-joker" data-id="/g)||[]).length,29);
action('toggle-joker','29');
assert.ok(stored().enabled.includes(29));
assert.match(root.innerHTML,/data-action="toggle-joker" data-id="29" aria-pressed="true"/);
assert.deepEqual(stored().pending,liveBeforePool.pending);
assert.deepEqual(stored().results,liveBeforePool.results);
action('toggle-joker','29');
assert.ok(!stored().enabled.includes(29));
action('toggle-joker','29');action('close-pool');
assert.doesNotMatch(root.innerHTML,/id="sfPoolDialog"/);
root.dataset={};mountSeasonFinal(root,()=>admin);
assert.ok(stored().enabled.includes(29));
action('open-pool');assert.match(root.innerHTML,/data-action="toggle-joker" data-id="29" aria-pressed="true"/);action('close-pool');
for(let i=0;i<6;i++)input('[data-raw]',{raw:String(i)},String(100+i*10));
action('submit');action('next-transition');action('next-transition');
const originalOffers=stored().pending.offers.slice();
action('choose',String(originalOffers[0]));
assert.match(root.innerHTML,/data-action="correct-joker"/);
action('correct-joker');
assert.equal(stored().pending.joker,null);
assert.deepEqual(stored().pending.offers,originalOffers);
assert.equal(stored().transition,'joker');
action('choose',String(originalOffers[1]));
assert.equal(stored().pending.joker,originalOffers[1]);
// No correction once an end score has been entered.
input('[data-raw]',{raw:'0'},'0');action('correct-joker');
assert.equal(stored().pending.joker,originalOffers[1]);
root.dataset={};mountSeasonFinal(root,()=>admin);
assert.match(root.innerHTML,/data-action="correct-joker" hidden/);
const minimum=JSON.parse(JSON.stringify(liveBeforePool));minimum.enabled=[2,19,21];
values.clear();root.dataset={};localStorage.setItem('forge-grand-score-2026-v1',JSON.stringify(minimum));mountSeasonFinal(root,()=>admin);
action('open-pool');action('toggle-joker','21');
assert.deepEqual(stored().enabled,[2,19,21]);assert.match(root.innerHTML,/mindestens drei passende Joker/);
action('close-pool');
console.log('Pool controls: live activate/deactivate, persistence, no changed offers/results, minimum draw pool, safe correction before scoring, bottom reset and title-only header OK');

// All three formerly disabled cards can now be manually released.
action('reset');
action('open-pool');
assert.equal((root.innerHTML.match(/data-pool-card="/g)||[]).length,deck.length);
assert.equal((root.innerHTML.match(/data-action="toggle-joker" data-id="/g)||[]).length,29);
assert.match(root.innerHTML,/26 von 29 Karten aktiv/);
for(const id of [8,10,28]){
 assert.equal(deck.find(c=>c.id===id).optIn,true);
 assert.match(root.innerHTML,new RegExp('data-action="toggle-joker" data-id="'+id+'" aria-pressed="false"'));
 action('toggle-joker',String(id));
 assert.ok(stored().enabled.includes(id));
 assert.match(root.innerHTML,new RegExp('data-action="toggle-joker" data-id="'+id+'" aria-pressed="true"'));
}
assert.match(root.innerHTML,/29 von 29 Karten aktiv/);
action('close-pool');
root.dataset={};mountSeasonFinal(root,()=>admin);
assert.equal(stored().enabled.length,29);
assert.equal(deck.find(c=>c.id===8).modes.join(','),'x01');
assert.deepEqual(calculate(rounds[1],[20,30,40,50,60,70],1,10,3),[-20,-9,-40,-50,-60,-70]);
assert.deepEqual(calculate(rounds[0],[200,100,150,300,120,160],1,10,4),[200,128,150,300,120,160]);
const lucky=newEvent();
lucky.enabled.push(10);
lucky.roundPlan=[{mode:'x01'},{mode:'hs',darts:12}];
lucky.results=[{delta:[0,1,2,3,4,5]}];
lucky.pending={index:1,owner:0,offers:[10,2,19],joker:10,raw:['100','101','102','103','104','105'],extra:'3',used:false};
assert.equal(finalize(lucky).delta[0],121);
lucky.pending.extra='13';assert.throws(()=>finalize(lucky));
const reloadState=JSON.parse(JSON.stringify(activeBefore));
reloadState.enabled.push(28);reloadState.results=[{index:0,delta:[10,20,30,40,50,60]}];
reloadState.pending={index:1,owner:0,offers:[28,2,19],joker:28,raw:['','','','','',''],extra:'',used:false};
reloadState.transition=null;
values.clear();root.dataset={};localStorage.setItem('forge-grand-score-2026-v1',JSON.stringify(reloadState));mountSeasonFinal(root,()=>admin);
assert.match(root.innerHTML,/Reload als verbraucht markieren/);action('used');assert.equal(stored().pending.used,true);assert.match(root.innerHTML,/Reload verbraucht/);
assert.match(root.innerHTML,/data-action="correct-joker" hidden/);
console.log('Opt-in cards: 29 selectable; Straight Out manual, Lucky Seven validated and scored, Reload usage persisted');

// Known guests are real selectable cards, not just autocomplete suggestions.
// Historical names don't count until selected; manual names become registered cards.
values.clear();root.dataset={};
const guestSource={roster:[...roster,'Sheriff'],knownGuests:['Bekannter Gast',' bekannter gast ','Toni','Noch ein Gast']};
mountSeasonFinal(root,()=>admin,{load:async()=>guestSource});
await new Promise(r=>setImmediate(r));
assert.deepEqual(stored().signup.knownGuests,['Bekannter Gast','Noch ein Gast']);
assert.equal(stored().signup.guests.length,0);
assert.match(root.innerHTML,/data-action="toggle-known-guest" data-id="0" aria-pressed="false"/);
assert.match(root.innerHTML,/Bekannter Gast<\/span><small class="sf-guest">Gast/);
for(let i=0;i<11;i++)action('toggle-player',String(i));
action('toggle-known-guest','0');
assert.equal(selectedParticipants(stored().signup).length,12);
assert.match(root.innerHTML,/data-action="toggle-known-guest" data-id="0" aria-pressed="true"/);
action('toggle-known-guest','0');
assert.equal(stored().signup.guests.length,0);
action('toggle-known-guest','1');
action('add-guest');
input('[data-guest-name]',{guestName:'1'},'  Neuer Gast  ');
action('confirm-guest','1');
assert.ok(stored().signup.knownGuests.includes('Neuer Gast'));
assert.equal(stored().signup.guests.find(g=>g.name==='Neuer Gast').id,'known:neuer gast');
assert.equal(selectedParticipants(stored().signup).length,13);
action('add-guest');input('[data-guest-name]',{guestName:'2'},'neuer gast');action('confirm-guest','2');
assert.match(root.innerHTML,/bereits ausgewählt/);
action('remove-guest','2');
action('add-guest');input('[data-guest-name]',{guestName:'2'},'Toni');action('confirm-guest','2');
assert.match(root.innerHTML,/Ligaspieler/);
action('remove-guest','2');
root.dataset={};mountSeasonFinal(root,()=>admin,{load:async()=>guestSource});await new Promise(r=>setImmediate(r));
assert.equal(stored().signup.players.filter(p=>p.selected).length,11);
assert.equal(stored().signup.guests.length,2);
assert.ok(stored().signup.knownGuests.includes('Neuer Gast'));
const newGuestIndex=stored().signup.knownGuests.indexOf('Neuer Gast');
action('toggle-known-guest',String(newGuestIndex));
assert.equal(selectedParticipants(stored().signup).length,12);
action('toggle-known-guest',String(newGuestIndex));
action('draw-teams');
assert.equal(stored().setupMode,'drawn');
assert.equal(stored().teams.flatMap(t=>t.members).length,13);
assert.deepEqual(stored().guestNames.sort(),['Neuer Gast','Noch ein Gast']);
assert.ok(stored().teams.flatMap(t=>t.members).includes('Neuer Gast'));
console.log('Guest tiles: historical guests, no automatic attendance, new names, duplicates/aliases, persistence, counters and draw OK');

// Matchday's guest catalog and actual card-click path use the historical player flags,
// keep known guests unselected initially, and add selected guests to both arrays.
const {readFileSync}=await import('node:fs');
const {runInNewContext}=await import('node:vm');
const indexHtml=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const canonicalSource=indexHtml.slice(indexHtml.indexOf('function forgeCanonical('),indexHtml.indexOf('function forgeStatYears('));
const helpers=indexHtml.slice(indexHtml.indexOf('function forgeGuestChoices('),indexHtml.indexOf('function forgeGuestRegistration('));
const sectionStart=indexHtml.indexOf("const grid=node('div','',p,'real-player-grid');");
const sectionEnd=indexHtml.indexOf("btn('Gruppen einteilen'",sectionStart);
const selectionSource=indexHtml.slice(sectionStart,sectionEnd);
const match={names:['Sheriff'],guests:[]};
const cards=[];
const node=(tag,text,parent,cls)=>{const x={tag,text,children:[],setAttribute(key,value){this[key]=value}};parent?.children?.push(x);return x};
const matchCtx={m:match,p:{children:[]},leagueBase:[{name:'Sheriff'}],bcHistory:[{groups:[{players:[{name:'Archivgast',guest:true},{name:'Toni',guest:true},{name:'Kein Gast',guest:false}]}]}],realMCDates:[{groups:[{players:[{name:' archivgast ',guest:true},{name:'Neuer Archivgast',guest:true}]}]}],node,btn:(label,fn,parent)=>{const x=node('button',label,parent);x.click=fn;cards.push(x);return x},realMCLoading:false,alert:()=>{}};
runInNewContext(canonicalSource+helpers+selectionSource,matchCtx);
assert.equal(cards.filter(c=>c.children.some(x=>x.text==='Archivgast')).length,1);
assert.ok(cards.some(c=>c.children.some(x=>x.text==='Neuer Archivgast')));
assert.equal(cards.filter(c=>c.children.some(x=>x.text==='Toni')).length,0);
const archiveGuest=cards.find(c=>c.children.some(x=>x.text==='Archivgast'));
assert.equal(archiveGuest['aria-pressed'],'false');
archiveGuest.click();
assert.deepEqual([...match.names],['Sheriff','Archivgast']);
assert.deepEqual([...match.guests],['Archivgast']);
console.log('Matchday: known historical guests shown once, alias excluded, selecting a guest includes the name and guest flag');

// The final supports every feasible size for six pairs/triples, including guests.
const expanded=Array.from({length:19},(_,i)=>({name:'Teilnehmer '+(i+1),guest:i>=15}));
for(let n=12;n<=18;n++){
 const participants=expanded.slice(0,n);
 const selected=rosterSelection({roster:participants.filter(p=>!p.guest).map(p=>p.name)});
 selected.players.forEach(p=>p.selected=true);
 selected.guests=participants.filter(p=>p.guest).map(p=>({id:'manual:'+p.name,name:p.name,included:true}));
 assert.equal(selectedParticipants(selected).length,n);
 for(let i=0;i<100;i++){
  const teams=drawTeams(selectedParticipants(selected));
  assert.equal(teams.length,6);validateTeams(teams);
  assert.equal(teams.filter(t=>t.members.length===3).length,n-12);
  assert.equal(teams.filter(t=>t.members.length===2).length,18-n);
  assert.deepEqual(teams.flatMap(t=>t.members).sort(),participants.map(p=>p.name).sort());
 }
}
for(const n of [11,19]){
 const participants=expanded.slice(0,n);
 const selected=rosterSelection({roster:participants.map(p=>p.name)});
 selected.players.forEach(p=>p.selected=true);
 assert.throws(()=>selectedParticipants(selected),/12–18/);
 assert.throws(()=>drawTeams(participants),/12–18/);
}
const invalidTeamSizes=drawTeams(expanded.slice(0,16));
const donor=invalidTeamSizes.find(t=>t.members.length===3);
const receiver=invalidTeamSizes.find(t=>t!==donor&&t.members.length===3);
receiver.members.push(donor.members.pop());
assert.throws(()=>validateTeams(invalidTeamSizes),/2–3 Personen/);
assert.throws(()=>validateTeams(drawTeams(expanded.slice(0,18)).slice(0,5)),/Sechs feste Teams/);

// Controller: 15 league players + 3 guests can proceed, 19 is blocked.
// Verify the dynamic distribution text and the full 18-player draw and start.
values.clear();root.dataset={};
const capacitySource={roster:expanded.slice(0,15).map(p=>p.name),knownGuests:expanded.slice(15).map(p=>p.name)};
mountSeasonFinal(root,()=>admin,{load:async()=>capacitySource});
await new Promise(r=>setImmediate(r));
for(let i=0;i<11;i++)action('toggle-player',String(i));
assert.match(root.innerHTML,/data-action="draw-teams" disabled/);
for(let i=11;i<15;i++)action('toggle-player',String(i));
assert.match(root.innerHTML,/3 Zweierteams \+ 3 Dreierteams/);
for(let i=0;i<3;i++)action('toggle-known-guest',String(i));
assert.match(root.innerHTML,/6 Dreierteams/);
assert.doesNotMatch(root.innerHTML,/data-action="draw-teams" disabled/);
action('toggle-known-guest','3');
assert.match(root.innerHTML,/data-action="draw-teams" disabled/);
action('draw-teams');
assert.equal(stored().setupMode,'selection');
action('toggle-known-guest','3');
action('draw-teams');
assert.equal(stored().setupMode,'drawn');
assert.equal(stored().guestNames.length,3);
assert.ok(stored().teams.every(t=>t.members.length===3));
action('open-naming');
for(let i=0;i<6;i++){input('[data-name-draft]',{},'Team Name '+(i+1));action('confirm-name')}
action('next-briefing');action('start');
assert.equal(stored().started,true);
assert.equal(stored().teams.flatMap(t=>t.members).length,18);

// Also exercise the manual team form and the exact start validation at 18.
values.clear();root.dataset={};mountSeasonFinal(root,()=>admin);
action('manual');
for(let i=0;i<6;i++)for(let j=0;j<3;j++)input('[data-member]',{member:i+':'+j},'M '+i+' '+j);
assert.match(root.innerHTML,/12–18 Spieler/);
action('open-briefing');action('next-briefing');action('start');
assert.equal(stored().started,true);
assert.equal(stored().teams.flatMap(t=>t.members).length,18);
console.log('Capacity: 700 randomized draws for 12–18; boundary checks, 2–3 per team, mixed roster + guests, 19 blocked, 18-player draw and manual start OK');
