import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorker,encode,decode} from '../worker/worker.mjs';
import identities from '../functions/forge-identities.json' with {type:'json'};
import engine from '../functions/engine.cjs';
const date='2027-01-05', id='2027-01', origin='https://handerslanger.github.io';
const env={FIREBASE_WEB_API_KEY:'fake-public-key',FORGE_WORKER_EMAIL:'robot@example.invalid',FORGE_WORKER_PASSWORD:'fake-local',FORGE_WORKER_UID:'bot'};
const fields=d=>Object.fromEntries(Object.entries(d).map(([k,v])=>[k,encode(v)]));
const decoded=d=>Object.fromEntries(Object.entries(d.fields).map(([k,v])=>[k,decode(v)]));
const docName=(p)=>'projects/schmiededarter-the-forge/databases/(default)/documents/'+p;
function fixture(){
 let time=engine.schedule(date).categoryStart-1000,version=0,finalWrites=0,collision=false;
 const docs=new Map(),tokens={admin:identities.adminUid,hansi:identities.hansiUid,friend:'friend',guest:'guest',bot:'bot'};
 const send=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
 const add=(path,data)=>docs.set(docName(path),{name:docName(path),fields:fields(data),updateTime:String(++version)});
 add('seasons/2027',{seasonStatus:'active',roster:[{name:'Hansi',playerId:'hansi-p'},{name:'Friend',playerId:'friend-p'}]});add('members/friend',{playerId:'friend-p',nickname:'Friend'});add('players/friend-p',{uid:'friend',nickname:'Friend',archived:false});add('members/outsider',{playerId:'outsider-p',nickname:'Outsider'});add('players/outsider-p',{uid:'guest',nickname:'Outsider',archived:false});add('members/archived',{playerId:'old',nickname:'Old'});add('players/old',{uid:'archived',nickname:'Old',archived:true});
 const request=async(url,init={})=>{
   const u=new URL(url),body=init.body?JSON.parse(init.body):{},bearer=init.headers?.Authorization?.replace('Bearer ','');
   if(u.pathname.endsWith('accounts:lookup')){
     const uid=tokens[body.idToken];return uid?send({users:[{localId:uid}]}):send({error:{message:'INVALID_ID_TOKEN'}},400);
   }
   if(u.pathname.endsWith('accounts:signInWithPassword')){assert.equal(body.password,env.FORGE_WORKER_PASSWORD);return send({localId:'bot',idToken:'bot',expiresIn:'3600'});}
   if(u.pathname.endsWith('/seasons/2027')){assert.equal(bearer,'admin');return send(docs.get(docName('seasons/2027')));}
   if(u.pathname.endsWith('/members')||u.pathname.endsWith('/players')){
     assert.equal(bearer,'admin');const col=u.pathname.split('/').pop();return send({documents:[...docs.values()].filter(d=>d.name.includes('/documents/'+col+'/'))});
   }
   if(u.pathname.endsWith('/members/friend')&&bearer==='friend')return send(docs.get(docName('members/friend')));if(u.pathname.endsWith('/members/guest')&&bearer==='guest')return send({error:{status:'NOT_FOUND'}},404);
   assert.equal(bearer,'bot','Only scoped technical account writes voting data');
   if(u.pathname.endsWith(':commit')){
     if(collision){collision=false;return send({error:{status:'FAILED_PRECONDITION'}},400);}
     for(const w of body.writes){const old=docs.get(w.update.name),p=w.currentDocument;if(p.exists===false&&old||p.updateTime&&old?.updateTime!==p.updateTime)return send({error:{status:'FAILED_PRECONDITION'}},400);}
     for(const w of body.writes){const v=w.update;docs.set(v.name,{...v,updateTime:String(++version)});if(v.name.includes('/modeDecisions/'))finalWrites++;}
     return send({});
   }
   if(u.pathname.endsWith(':runQuery'))return send([...docs.values()].filter(d=>d.name.includes('/votingWeekCycles/')&&decoded(d).phase!=='final').map(document=>({document})));
   const d=docs.get(u.pathname.replace(/^\/v1\//,''));return d?send(d):send({error:{status:'NOT_FOUND'}},404);
 };
 const worker=createWorker({fetcher:request,now:()=>time,random:()=>0});
 const call=async(token,action,data={},requestOrigin=origin)=>{
   const r=await worker.fetch(new Request('https://worker.example/voting',{method:'POST',headers:{Origin:requestOrigin,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({cycle:id,action,...data})}),env);
   return {status:r.status,...await r.json()};
 };
 return {call,worker,docs,setTime:t=>time=t,collision:()=>collision=true,finalWrites:()=>finalWrites};
}
test('Firestore codec preserves engine map and arrays',()=>{const s=engine.makeCycle(date,['a','b']);assert.deepEqual(decode(encode(s)),s);});
test('authenticated prepare, roster filtering, no private ballot leakage',async()=>{
 const x=fixture();assert.equal((await x.call('bad','state')).status,401);
 assert.equal((await x.call('hansi','prepare')).status,403);
 assert.equal((await x.call('admin','prepare',{firstMatch:date})).status,200);
 assert.equal((await x.call('admin','prepare',{firstMatch:date})).status,409);
 assert.equal((await x.call('guest','state')).status,403);
 assert.equal((await x.call('bot','state')).status,403);
 assert.equal((await x.call('hansi','state',{},'https://example.com')).status,403);
 const r=await x.call('friend','state');assert.equal(r.data.eligibleCount,2);assert.equal(r.data.ownVote,null);assert.ok(!('eligible' in r.data));assert.ok(!('ballots' in r.data));
});
test('deadlines, CAS retry, scheduled transitions, atomic one-time result',async()=>{
 const x=fixture(),d=engine.schedule(date);
 await x.call('admin','prepare',{firstMatch:date});
 assert.equal((await x.call('hansi','cast',{phase:'category',choice:'X01'})).status,409);
 x.setTime(d.categoryStart);x.collision();
 let r=await x.call('hansi','cast',{phase:'category',choice:'Bermuda'});assert.equal(r.status,200);assert.equal(r.data.ownVote,'Bermuda');
 assert.equal((await x.call('friend','state')).data.ownVote,null);
 r=await x.call('friend','cast',{phase:'category',choice:'Bermuda'});assert.equal(r.data.castCount,2);
 x.setTime(d.categoryEnd);await x.worker.runClock(env);await x.worker.runClock(env);
 r=await x.call('friend','state');assert.equal(r.data.phase,'final');assert.equal(r.data.result.variant,'Standard');assert.equal(x.finalWrites(),1);
 assert.equal(decoded(x.docs.get(docName('modeDecisions/voting-week-2027-01'))).official,true);
 assert.equal((await x.call('friend','cast',{phase:'category',choice:'X01'})).status,409);
 assert.equal(x.finalWrites(),1);
});

test('notification test is own inbox, member only, deterministic dedupe, no voting writes',async()=>{const x=fixture();async function call(token,body,requestOrigin=origin){const r=await x.worker.fetch(new Request('https://worker.example/notifications',{method:'POST',headers:{Origin:requestOrigin,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)}),env);return {status:r.status,...await r.json()}}assert.equal((await call('bad',{action:'test-inbox'})).status,401);assert.equal((await call('guest',{action:'test-inbox'})).status,403);assert.equal((await call('friend',{action:'test-inbox',uid:'victim'})).status,400);assert.equal((await call('friend',{action:'test-inbox'},'https://example.com')).status,403);assert.equal((await call('friend',{action:'test-inbox'})).data.created,true);assert.equal((await call('friend',{action:'test-inbox'})).data.duplicate,true);assert.equal((await call('hansi',{action:'test-inbox'})).data.created,true);const docs=[...x.docs.values()].filter(d=>d.name.includes('/forgeNotificationInbox/'));assert.equal(docs.length,2);assert(docs.some(d=>d.name.includes('/forgeNotificationInbox/friend/items/test-')));assert(docs.some(d=>d.name.includes('/forgeNotificationInbox/'+identities.hansiUid+'/items/test-')));assert(docs.every(d=>decoded(d).category==='test'&&decoded(d).read===false));assert.equal(x.finalWrites(),0);});
