import test from 'node:test';
import assert from 'node:assert/strict';
import engine from '../functions/engine.cjs';
import identities from '../functions/forge-identities.json' with {type:'json'};
import {planVotingReminders,stillRelevantVoting,votingEnabled} from '../worker/voting-reminders.mjs';
import {createWorker,encode,decode,ForgeReminderQueue} from '../worker/worker.mjs';
const a='alpha',b='bravo',c='charlie',players=[a,b,c];
const initial=()=>engine.makeCycle('2027-01-05',players,{X01:['301 Double Out','501 Double Out'],Bermuda:['Standard']});
const plan=(s,t,p={})=>planVotingReminders(s,p,t);
test('launch schedule: no retroactive starts, reminder only missing votes, dedupe and fresh vote check',()=>{
 let s=initial(),t=s.dates.categoryStart;
 s=engine.advance(s,t);
 let r=plan(s,t);assert.equal(r.jobs.length,3);assert(r.jobs.every(j=>j.stage==='category-open'));
 assert.equal(plan(s,t+300000,r.state).jobs.length,0);
 assert.equal(plan(s,t+3600000).jobs.length,0);
 const first=s.dates.reminders[0].at;
 s=engine.cast(s,a,'category','X01',t);
 r=plan(s,first);assert.deepEqual(r.jobs.map(j=>j.uid),[b,c]);
 assert.equal(plan(s,first+300000,r.state).jobs.length,0);
 s=engine.cast(s,b,'category','X01',first+1000);
 assert.equal(stillRelevantVoting(r.jobs[0],s,first+1000),false);
 assert.equal(stillRelevantVoting(r.jobs[1],s,first+1000),true);
 s=engine.advance(s,s.dates.categoryEnd);
 r=plan(s,s.dates.variantStart,r.state);assert.equal(r.jobs.length,3);assert(r.jobs.every(j=>j.stage==='variant-open'));
 s=engine.cast(s,a,'variant','301 Double Out',s.dates.variantStart);
 for(const reminder of s.dates.reminders.filter(x=>x.phase==='variant')){
  r=plan(s,reminder.at,r.state);assert.deepEqual(r.jobs.map(j=>j.uid),[b,c]);
 }
 s=engine.advance(s,s.dates.variantEnd);assert.equal(s.phase,'final');
 r=plan(s,s.result.decidedAt,r.state);assert.equal(r.jobs.length,3);assert(r.jobs.every(j=>j.body.includes('301 Double Out')));
 assert.equal(plan(s,s.result.decidedAt+300000,r.state).jobs.length,0);
 assert.equal(stillRelevantVoting(r.jobs[0],s,s.result.decidedAt),true);
 assert.equal(plan(s,s.result.decidedAt+1800001).jobs.length,0);
});
test('regular cycle: runoff all eligible, reminder six hours before deadline, no tie in short launch',()=>{
 let s=engine.makeCycle('2027-03-02',[...players,identities.adminUid],{X01:['301 Double Out'],Bermuda:['Standard']});
 s=engine.advance(s,s.dates.categoryStart);
 s=engine.cast(s,a,'category','X01',s.dates.categoryStart);
 s=engine.cast(s,b,'category','Bermuda',s.dates.categoryStart);
 let r=plan(s,s.dates.categoryEnd-86400000);assert.deepEqual(r.jobs.map(j=>j.uid),[c]);
 s=engine.advance(s,s.dates.categoryEnd);assert.equal(s.phase,'categoryTie');
 r=plan(s,s.dates.categoryEnd);assert.deepEqual(r.jobs.map(j=>j.uid),players);
 s=engine.cast(s,c,'categoryTie','X01',s.dates.categoryEnd);
 r=plan(s,s.dates.categoryTieEnd-21600000,r.state);assert.deepEqual(r.jobs.map(j=>j.uid),[a,b]);assert(r.jobs.every(j=>j.stage==='categoryTie-reminder-1'));
 let launch=initial();launch=engine.advance(launch,launch.dates.categoryStart);launch=engine.cast(launch,a,'category','X01',launch.dates.categoryStart);launch=engine.cast(launch,b,'category','Bermuda',launch.dates.categoryStart);
 launch=engine.advance(launch,launch.dates.categoryEnd,()=>0);assert(!launch.phase.endsWith('Tie'));
});
test('independent switch and existing open cycles',()=>{assert.equal(votingEnabled({FORGE_AUTO_NOTIFY_ENABLED:'true'}),false);assert.equal(votingEnabled({FORGE_VOTING_NOTIFY_ENABLED:'true'}),false);assert.equal(votingEnabled({FORGE_AUTO_NOTIFY_ENABLED:'true',FORGE_VOTING_NOTIFY_ENABLED:'true'}),true)});
const env={FIREBASE_WEB_API_KEY:'fake',FORGE_WORKER_EMAIL:'robot@example.invalid',FORGE_WORKER_PASSWORD:'fake',FORGE_WORKER_UID:'bot',FORGE_AUTO_NOTIFY_ENABLED:'true',FORGE_VOTING_NOTIFY_ENABLED:'true',FORGE_PUSH_TEST_ENABLED:'true',FORGE_FCM_VAPID_KEY:'A'.repeat(87),FORGE_FCM_SERVICE_ACCOUNT:JSON.stringify({project_id:'schmiededarter-the-forge',client_email:'test@example.gserviceaccount.com',private_key:'-----BEGIN PRIVATE KEY-----'})};
const root='projects/schmiededarter-the-forge/databases/(default)/documents';
const fields=obj=>Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,encode(v)]));
test('worker observes final state from recent result query, claim dedupe, preferences and current vote recheck',async()=>{
 let s=initial(),time=s.dates.reminders[0].at,version=0,queryCount=0;
 s=engine.advance(s,time);s=engine.cast(s,a,'category','X01',time);
 const docs=new Map(),observed=[],pushed=[];
 const add=(path,obj)=>{const name=root+'/'+path;docs.set(name,{name,fields:fields(obj),updateTime:String(++version)})};
 const putCycle=()=>add('votingWeekCycles/'+s.id,s);putCycle();
 const device='a'.repeat(64),token='registration:'+('a'.repeat(80));
 add('forgePushDevices/'+device,{uid:b,token});
 add('forgeNotificationPrefs/'+b,{push:true,categories:{voting:true}});
 add('forgeNotificationPrefs/'+c,{push:true,categories:{voting:false}});
 const response=(d,status=200)=>new Response(JSON.stringify(d),{status});
 const fetcher=async(url,init={})=>{
   const u=new URL(url),req=init.body?JSON.parse(init.body):{};
   if(u.pathname.endsWith('accounts:signInWithPassword'))return response({localId:'bot',idToken:'bot',expiresIn:'3600'});
   assert.equal(init.headers.Authorization,'Bearer bot');
   if(u.pathname.endsWith(':runQuery')){
     queryCount++;
     const q=req.structuredQuery, f=q.where.fieldFilter;
     if(f.field.fieldPath==='phase')return response(s.phase==='final'?[]:[{document:docs.get(root+'/votingWeekCycles/'+s.id)}]);
     if(f.field.fieldPath==='result.decidedAt')return response(s.phase==='final'?[{document:docs.get(root+'/votingWeekCycles/'+s.id)}]:[]);
     if(f.field.fieldPath==='uid')return response(f.value.stringValue===b?[{document:docs.get(root+'/forgePushDevices/'+device)}]:[]);
     throw Error('unexpected query');
   }
   if(u.pathname.endsWith(':commit')){
     for(const w of req.writes){if(w.currentDocument.exists===false&&docs.has(w.update.name))return response({error:{status:'ALREADY_EXISTS'}},409);docs.set(w.update.name,w.update);}
     return response({});
   }
   const doc=docs.get(u.pathname.replace(/^\/v1\//,''));return doc?response(doc):response({error:{status:'NOT_FOUND'}},404);
 };
 const worker=createWorker({fetcher,now:()=>time,pushDelivery:{sendNotice:async(_env,target,j)=>{assert.equal(j.category,'voting');pushed.push(target)}}});
 const binding={idFromName:id=>id,get:id=>({fetch:async(url,init)=>{assert.equal(id,'vote-2027-01');assert(url.endsWith('/voting'));observed.push(JSON.parse(init.body));return new Response(null,{status:204})}})};
 const e={...env,FORGE_REMINDER_QUEUE:binding};
 await worker.runClock({...e,FORGE_VOTING_NOTIFY_ENABLED:'false'});assert.equal(observed.length,0);assert.equal(queryCount,1);
 await worker.runClock(e);assert.equal(observed.length,1);const jobs=plan(observed[0],time).jobs;
 assert.deepEqual(jobs.map(j=>j.uid),[b,c]);
 assert.equal((await worker.dispatchReminder({...e,FORGE_VOTING_NOTIFY_ENABLED:'false'},jobs[0])).skipped,true);
 assert.deepEqual(await worker.dispatchReminder(e,jobs[0]),{inbox:true,pushed:1});
 assert.equal((await worker.dispatchReminder(e,jobs[0])).skipped,true);
 assert.deepEqual(await worker.dispatchReminder(e,jobs[1]),{inbox:true,pushed:0});
 assert.deepEqual(pushed,[token]);
 s=engine.cast(s,c,'category','X01',time);putCycle();assert.equal((await worker.dispatchReminder(e,jobs[1])).skipped,true);
 s=engine.advance(s,s.dates.categoryEnd);s=engine.cast(s,a,'variant','301 Double Out',s.dates.variantStart);
 time=s.dates.variantEnd;s=engine.advance(s,time);putCycle();await worker.runClock(e);
 assert.equal(observed.at(-1).phase,'final');assert.equal(plan(observed.at(-1),time).jobs.length,3);
 const inbox=[...docs.values()].filter(d=>d.name.includes('/forgeNotificationInbox/'));assert.equal(inbox.length,2);
 assert(inbox.every(d=>decode(d.fields.category)==='voting'));
});
test('shared durable queue isolates voting namespace, schedules once, no opt-in bypass',async()=>{
 const state=initial(),time=state.dates.categoryStart,original=Date.now;
 const cycle=engine.advance(state,time);
 const map=new Map();let alarm=null;
 const tx={get:async k=>map.get(k),put:async(k,v)=>map.set(k,v),getAlarm:async()=>alarm,setAlarm:async t=>{alarm=t}};
 const storage={...tx,transaction:async fn=>fn(tx)};
 const queue=new ForgeReminderQueue({storage},env);
 const request=()=>new Request('https://reminder.internal/voting',{method:'POST',body:JSON.stringify(cycle)});
 try{
   Date.now=()=>time;
   assert.equal((await queue.fetch(request())).status,204);
   assert.equal(map.get('queue').length,3);assert.equal(alarm,time+100);
   assert.equal((await queue.fetch(request())).status,204);assert.equal(map.get('queue').length,3);
   let count=0;queue.worker={dispatchReminder:async(_env,j)=>{assert.equal(j.category,'voting');count++}};
   await queue.alarm();await queue.alarm();await queue.alarm();await queue.alarm();assert.equal(count,3);assert.equal(map.get('queue').length,0);
 }finally{Date.now=original}
});
