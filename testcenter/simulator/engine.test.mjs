import test from 'node:test';
import assert from 'node:assert/strict';
import {KEY,MODES,createSession,project,ingest,eventFor,parseDart,legResultRecords} from './engine.mjs';
function game(modeId='301-do',players=[{id:'a',name:'A'},{id:'b',name:'B'}]){
 let session=createSession({id:'sim-session',board:{id:'board',name:'Board'},modeId,players}),seq=0;
 const view=()=>project(session);
 function send(kind,args={}){const e=eventFor(view(),kind,args,'e'+(++seq),seq);session=ingest(session,e).session;return e;}
 function dart(segment){const q=view();return send('dart',{segment,source:q.connected?'virtual':'manual',playerId:q.activePlayer.id});}
 const visit=(...segments)=>segments.forEach(dart);
 return {view,send,dart,visit,last:()=>session.events.at(-1),snapshot:()=>session};
}
test('all catalog X01 modes, valid segments and invalid inputs',()=>{
 assert.equal(MODES.length,10);
 assert.deepEqual(parseDart('T20'),{code:'T20',points:60,mult:3});
 assert.equal(parseDart('DB').points,50);assert.equal(parseDart('SB').points,25);assert.equal(parseDart('MISS').points,0);
 for(const d of ['T21','D25','S00','-1','T0','x','S21'])assert.throws(()=>parseDart(d));
 assert(KEY.includes('testcenter'));
});
test('180 visit, automatic player rotation, actual dart count and no production data',()=>{
 const g=game('501-do');g.visit('T20','T20','T20');const q=g.view();
 assert.equal(q.leg.rows[0].remaining,321);assert.equal(q.leg.rows[0].darts,3);assert.equal(q.leg.rows[0].points,180);assert.equal(q.lastVisit.points,180);assert.equal(q.activePlayer.id,'b');
 assert.equal(g.snapshot().environment,'local-test');assert.deepEqual(legResultRecords(q),[]);
});
test('bust on 1, overscore and wrong double: full visit rollback and darts counted',()=>{
 const g=game('170-do');g.visit('T20','T20','T20');assert.equal(g.view().leg.rows[0].remaining,170);assert.equal(g.view().lastVisit.bust,true);assert.equal(g.view().leg.rows[0].darts,3);assert.equal(g.view().leg.rows[0].points,0);
 g.visit('T20','T20','T20');g.visit('T20','T20','T16');assert.equal(g.view().leg.rows[0].remaining,2);
 g.visit('MISS','MISS','MISS');g.dart('S1');assert.equal(g.view().leg.rows[0].remaining,2);assert.equal(g.view().lastVisit.bust,true);
 g.visit('MISS','MISS','MISS');g.dart('S2');assert.equal(g.view().leg.rows[0].remaining,2);assert.equal(g.view().lastVisit.bust,true);
 g.visit('MISS','MISS','MISS');g.dart('D1');assert.equal(g.view().leg.winner,'a');
});
test('double-in, master-in, master-out and exact checkout',()=>{
 const g=game('301-di-do');g.visit('T20','S20','D20');assert.equal(g.view().leg.rows[0].remaining,261);assert.equal(g.view().lastVisit.points,40);assert.equal(g.view().leg.rows[0].opened,true);
 const h=game('301-mi-mo');h.visit('MISS','T20','T20');assert.equal(h.view().leg.rows[0].remaining,181);
 const k=game('170-mo');k.visit('T20','T20','DB');assert.equal(k.view().leg.winner,'a');assert.equal(k.view().leg.finish.points,170);
 const m=game('170-mo');m.visit('T20','T20','T10');m.visit('MISS','MISS','MISS');m.dart('D10');assert.equal(m.view().leg.winner,'a');
});
test('correction of 180 updates scores, player ownership, visits and dart count without duplication',()=>{
 const g=game('501-do');g.visit('T20','T20','T20');const id=g.last().id;g.send('correct',{targetId:id,segment:'S20'});
 const q=g.view();assert.equal(q.leg.rows[0].remaining,361);assert.equal(q.lastVisit.points,140);assert.equal(q.leg.rows[0].darts,3);assert.equal(q.activePlayer.id,'b');assert.equal(q.leg.darts.length,3);
 assert.throws(()=>g.send('correct',{targetId:g.snapshot().events[0].id,segment:'S1'}),/letzten Dart/);
});
test('correct invalid checkout or bust to reopen leg/turn, then complete official test result',()=>{
 const g=game('170-do');g.visit('T20','T20','DB');assert.equal(g.view().leg.winner,'a');
 const id=g.last().id;g.send('correct',{targetId:id,segment:'SB'});assert.equal(g.view().leg.winner,null);assert.equal(g.view().leg.rows[0].remaining,25);assert.equal(g.view().activePlayer.id,'b');
 g.send('correct',{targetId:id,segment:'DB'});assert.equal(g.view().leg.winner,'a');
 g.send('finish',{decider:null});const q=g.view();assert.equal(q.result.rows[0].points,4);assert.equal(q.result.rows[0].dayWins,1);const legs=legResultRecords(q);assert.equal(legs.length,1);assert.equal(legs[0].verified,false);assert.equal(legs[0].official,false);assert.equal(legs[0].finish.darts,3);
 assert.throws(()=>g.send('next'),/bereits abgeschlossen/);
});
test('replaying event is idempotent including after completion; conflicting payload rejected',()=>{
 const g=game('170-do');g.visit('T20','T20','DB');const previous=g.last(),original=g.snapshot();
 const r=ingest(original,previous);assert.equal(r.duplicate,true);assert.strictEqual(r.session,original);
 assert.throws(()=>ingest(original,{...previous,segment:'SB'}),/Konflikt/);
 g.send('finish',{decider:null});assert.equal(ingest(g.snapshot(),previous).duplicate,true);
 assert.throws(()=>ingest(g.snapshot(),{...previous,id:'new',sessionId:'foreign'}),/Fremde/);
});
test('connection loss, reject virtual source, manual throws, reconnect, manual result explicitly no performance stats',()=>{
 const g=game('170-do');g.dart('T20');g.send('connection',{connected:false});assert.equal(g.view().connected,false);
 assert.throws(()=>g.send('dart',{playerId:'a',segment:'T20',source:'virtual'}),/manuell/);
 g.dart('T20');g.send('connection',{connected:true});g.dart('DB');assert.equal(g.view().leg.winner,'a');g.send('next');assert.equal(g.view().activePlayer.id,'b');g.send('connection',{connected:false});
 g.send('manual-result',{playerId:'b'});assert.equal(g.view().leg.source,'manual-result');
 assert.throws(()=>g.send('finish',{decider:null}),/Decider/);g.send('finish',{decider:'b'});
 const q=g.view();assert.equal(q.result.champion,'b');assert.equal(q.result.rows.find(p=>p.id==='b').points,4);assert.equal(q.result.rows.find(p=>p.id==='a').points,1);assert.equal(q.result.rows[0].games,2);assert.equal(legResultRecords(q).length,1);assert.equal(legResultRecords(q)[0].leg,1);
});
test('wrong player, stale leg, duplicate stored IDs, reset independence and roster checks',()=>{
 const g=game();assert.throws(()=>g.send('dart',{source:'virtual',playerId:'b',segment:'S1'}),/aktuellen Spieler/);
 const event=g.dart('S1');assert.throws(()=>ingest(g.snapshot(),{...event,id:'new',leg:2}),/verspätete/);
 assert.throws(()=>project({...g.snapshot(),events:[event,event]}),/Doppeltes/);
 assert.throws(()=>game('301-do',[{id:'a',name:'A'},{id:'a',name:'B'}]),/eindeutig/);
 assert.equal(game().view().eventCount,0);
});
test('three-player leg start rotation and final official test table',()=>{
 const g=game('170-do',[{id:'a',name:'A'},{id:'b',name:'B'},{id:'c',name:'C'}]);g.visit('T20','T20','DB');g.send('next');assert.equal(g.view().activePlayer.id,'b');g.visit('T20','T20','DB');g.send('next');assert.equal(g.view().activePlayer.id,'c');g.visit('T20','T20','DB');g.send('finish',{decider:'c'});const q=g.view();assert.deepEqual(q.result.rows.map(p=>p.games),[3,3,3]);assert.equal(q.result.rows.find(p=>p.id==='c').points,4);
});
