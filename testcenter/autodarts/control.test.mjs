import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,readConfig,saveEntry,removeEntry,summary,demo,STORAGE_KEY,event} from './control.mjs';
test('test configuration starts empty, namespaced, no connection or credentials',()=>{assert.equal(STORAGE_KEY,'forge-testcenter-autodarts-dev1-v1');assert.deepEqual(summary(empty()),{boards:0,enabled:0,boardIds:0,players:0,mapped:0,unmapped:0});assert.equal(empty().environment,'local-test');});
test('create, edit, pause and remove boards, reject duplicate display and external IDs',()=>{
 let s=saveEntry(empty(),'boards',{id:'b1',name:'Board 1',externalId:'board-1',enabled:true},1);
 s=saveEntry(s,'boards',{id:'b2',name:'Board 2',externalId:'',enabled:true},2);
 assert.throws(()=>saveEntry(s,'boards',{id:'b3',name:'board 1',externalId:'',enabled:true}),/bereits vergeben/);
 assert.throws(()=>saveEntry(s,'boards',{id:'b3',name:'Board 3',externalId:'board-1',enabled:true}),/bereits vergeben/);
 s=saveEntry(s,'boards',{id:'b1',name:'Board 1',externalId:'board-1',enabled:false},3);
 assert.equal(summary(s).enabled,1);assert.equal(s.boards.length,2);
 s=removeEntry(s,'boards','b2',4);assert.equal(s.boards.length,1);assert.equal(s.log.length,4);
});
test('test player unique mapping, IDs optional, aliases editable, board namespace separate',()=>{
 let s=demo(1);assert.equal(summary(s).mapped,1);assert.equal(summary(s).unmapped,1);
 assert.throws(()=>saveEntry(s,'players',{id:'c',name:'testspieler a',externalId:'new',alias:''}),/bereits vergeben/);
 assert.throws(()=>saveEntry(s,'players',{id:'c',name:'Testspieler C',externalId:'demo-player-a',alias:''}),/bereits vergeben/);
 s=saveEntry(s,'players',{id:'demo-b',name:'Testspieler B',externalId:'demo-player-b',alias:'B'},2);
 assert.equal(summary(s).mapped,2);
 s=saveEntry(s,'players',{id:'different',name:'Testspieler C',externalId:'demo-board-001',alias:''},3);
 assert.equal(summary(s).mapped,3);
});
test('import strict local schema, safe field whitelisting, duplicate and malformed rejection',()=>{
 const s=demo(1);assert.deepEqual(readConfig(JSON.parse(JSON.stringify(s))),s);
 assert.throws(()=>readConfig({...s,environment:'production'}),/lokale/);
 assert.throws(()=>readConfig({...s,boards:[...s.boards,...s.boards]}),/bereits vergeben/);
 assert.throws(()=>readConfig({...s,log:[{at:-1,text:'x'}]}),/Protokollzeitpunkt/);
 assert.throws(()=>saveEntry(s,'boards',{id:'b',name:'B',externalId:'https://example.test/secret',enabled:true}),/Keine Zugangsdaten/);
 assert.equal(readConfig({...s,apiKey:'discard',players:s.players.map(x=>({...x,token:'discard'}))}).apiKey,undefined);
 assert.equal(readConfig({...s,players:s.players.map(x=>({...x,token:'discard'}))}).players[0].token,undefined);
});
test('bounded local audit log and example separation',()=>{
 let s=empty();for(let i=0;i<100;i++)s=event(s,'Änderung '+i,i);
 assert.equal(s.log.length,80);assert.equal(s.log[0].text,'Änderung 99');
 assert(summary(demo(1)).boards===1);assert.equal(empty().boards.length,0);
});
