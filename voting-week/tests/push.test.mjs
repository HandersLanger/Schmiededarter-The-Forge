import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,verify} from 'node:crypto';
import {createWorker,encode,decode,ForgePushAlarm} from '../worker/worker.mjs';
import {pushConfig,createPushDelivery,deviceId,PushError} from '../worker/push.mjs';
import identities from '../functions/forge-identities.json' with {type:'json'};
const origin='https://handerslanger.github.io',root='projects/schmiededarter-the-forge/databases/(default)/documents';
const keypair=generateKeyPairSync('rsa',{modulusLength:2048});
const svc={project_id:'schmiededarter-the-forge',client_email:'test@schmiededarter-the-forge.iam.gserviceaccount.com',private_key:keypair.privateKey.export({format:'pem',type:'pkcs8'}),private_key_id:'test-key'};
const env={FIREBASE_WEB_API_KEY:'fake',FORGE_WORKER_EMAIL:'robot@example.invalid',FORGE_WORKER_PASSWORD:'fake',FORGE_WORKER_UID:'bot',FORGE_PUSH_TEST_ENABLED:'true',FORGE_FCM_VAPID_KEY:'A'.repeat(87),FORGE_FCM_SERVICE_ACCOUNT:JSON.stringify(svc)};
const token='registration:token_'+('A'.repeat(80)),token2='registration:token_'+('B'.repeat(80));
const toFields=x=>Object.fromEntries(Object.entries(x).map(([k,v])=>[k,encode(v)]));
const fromFields=x=>Object.fromEntries(Object.entries(x.fields).map(([k,v])=>[k,decode(v)]));
function fixture(){
 let time=1799000000000,version=0,sendError=null;
 const jobs=[],docs=new Map(),sent=[],prefs=new Map([[identities.hansiUid,true],[identities.adminUid,true],['friend',true]]);
 const tokens={hansi:identities.hansiUid,admin:identities.adminUid,friend:'friend',guest:'guest',bot:'bot'};
 const response=(d,s=200)=>new Response(JSON.stringify(d),{status:s});
 const fetcher=async(url,init={})=>{
  const u=new URL(url),d=init.body?JSON.parse(init.body):{},bearer=init.headers?.Authorization?.replace('Bearer ','');
  if(u.pathname.endsWith('accounts:lookup'))return tokens[d.idToken]?response({users:[{localId:tokens[d.idToken]}]}):response({error:{status:'INVALID_ID_TOKEN'}},400);
  if(u.pathname.endsWith('accounts:signInWithPassword'))return response({localId:'bot',idToken:'bot',expiresIn:'3600'});
  if(u.pathname.includes('/members/')){const member=u.pathname.split('/').pop();return member==='friend'&&bearer==='friend'?response({fields:toFields({nickname:'friend'})}):response({error:{status:'NOT_FOUND'}},404)}
  if(u.pathname.includes('/forgeNotificationPrefs/')){const uid=u.pathname.split('/').pop();assert(bearer==='bot'||tokens[bearer]===uid);return prefs.has(uid)?response({fields:toFields({push:prefs.get(uid)})}):response({error:{status:'NOT_FOUND'}},404)}
  assert.equal(bearer,'bot');if(u.pathname.endsWith(':commit')){for(const w of d.writes){const name=w.update?.name||w.delete,old=docs.get(name),p=w.currentDocument;if(p.exists===false&&old||p.updateTime&&old?.updateTime!==p.updateTime)return response({error:{status:'FAILED_PRECONDITION'}},400)}
   for(const w of d.writes){if(w.delete)docs.delete(w.delete);else docs.set(w.update.name,{...w.update,updateTime:String(++version)})}return response({})}
  const name=u.pathname.replace(/^\/v1\//,'');return docs.has(name)?response(docs.get(name)):response({error:{status:'NOT_FOUND'}},404);
 };
 const worker=createWorker({fetcher,now:()=>time,pushDelivery:{sendTest:async(_env,target)=>{if(sendError)throw new PushError(sendError);sent.push(target);return {accepted:true}}}});
 async function call(who,action,data={},e=env){const r=await worker.fetch(new Request('https://worker.example/notifications',{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+who,'Content-Type':'application/json'},body:JSON.stringify({action,...data})}),e);return {status:r.status,...await r.json()}}
 return {call,docs,sent,prefs,jobs,worker,advance:(ms=60001)=>time+=ms,fail:c=>sendError=c,alarmEnv:{...env,FORGE_PUSH_ALARMS:{idFromName:id=>id,get:id=>({fetch:async(url,init)=>{const job=JSON.parse(init.body);assert.equal(job.id,id);jobs.push(job);return new Response(null,{status:204})}})}}};
}
test('push feature disabled until specific config is present and only public key is returned',async()=>{const x=fixture();assert.equal(pushConfig({...env,FORGE_PUSH_TEST_ENABLED:'false'}).enabled,false);const config=await x.call('hansi','push-config');assert.deepEqual(config.data,{enabled:true,vapidKey:env.FORGE_FCM_VAPID_KEY,delayedEnabled:false});assert.equal((await x.call('guest','push-config')).status,403);assert.equal((await x.call('friend','push-config')).data.enabled,true);assert.equal((await x.call('guest','register-device',{token})).status,403);assert.equal((await x.call('hansi','register-device',{token}, {...env,FORGE_PUSH_TEST_ENABLED:'false'})).status,503);assert.equal(x.docs.size,0)});
test('device registration and one-device test with opt-out, ownership and per-device rate limit',async()=>{const x=fixture();x.prefs.set(identities.hansiUid,false);assert.equal((await x.call('hansi','register-device',{token})).status,409);x.prefs.set(identities.hansiUid,true);const r=await x.call('hansi','register-device',{token});const id=r.data.deviceId;assert.equal(id,await deviceId(token));assert.equal((await x.call('admin','test-push',{deviceId:id})).status,404);assert.equal((await x.call('admin','device-status',{deviceId:id})).data.registered,false);assert.equal((await x.call('hansi','test-push',{deviceId:id,token:token2})).status,400);assert.equal((await x.call('hansi','test-push',{deviceId:id})).data.accepted,true);assert.deepEqual(x.sent,[token]);assert.equal((await x.call('hansi','test-push',{deviceId:id})).status,429);await x.call('hansi','register-device',{token});assert.equal((await x.call('hansi','test-push',{deviceId:id})).status,429);x.advance();x.prefs.set(identities.hansiUid,false);assert.equal((await x.call('hansi','test-push',{deviceId:id})).status,409);assert.equal(x.sent.length,1);assert.equal((await x.call('admin','remove-device',{deviceId:id})).data.removed,false);assert.equal((await x.call('hansi','remove-device',{deviceId:id})).data.removed,true);assert.equal(x.docs.size,0)});
test('same token can be rebound after account switch, former owner cannot send, expired token removed',async()=>{const x=fixture();const r=await x.call('hansi','register-device',{token});const id=r.data.deviceId;await x.call('admin','register-device',{token});assert.equal((await x.call('hansi','test-push',{deviceId:id})).status,404);x.fail('unregistered');assert.equal((await x.call('admin','test-push',{deviceId:id})).status,410);assert.equal(x.docs.size,0)});
test('real RSA JWT signing and FCM request only contains fixed single-device message',async()=>{let calls=[];const delivery=createPushDelivery({now:()=>1799000000000,fetcher:async(url,init)=>{calls.push(url);if(url.includes('oauth2')){const q=new URLSearchParams(init.body),jwt=q.get('assertion'),[h,p,s]=jwt.split('.');assert.equal(JSON.parse(Buffer.from(p,'base64url')).scope,'https://www.googleapis.com/auth/firebase.messaging');assert(verify('RSA-SHA256',Buffer.from(h+'.'+p),keypair.publicKey,Buffer.from(s,'base64url')));return new Response(JSON.stringify({access_token:'access',expires_in:3600}))}assert.equal(init.headers.Authorization,'Bearer access');const {message}=JSON.parse(init.body);assert.equal(message.token,token);assert.equal(message.topic,undefined);assert.equal(message.data.kind,'forge-push-test');assert.equal(message.data.forgeRoute,'test');assert.equal(message.webpush.notification.icon,'https://handerslanger.github.io/Schmiededarter-The-Forge/forge-push-icon.png');assert.equal(message.webpush.notification.badge,'https://handerslanger.github.io/Schmiededarter-The-Forge/forge-push-badge.png');assert.equal(message.webpush.fcm_options.link,'https://handerslanger.github.io/Schmiededarter-The-Forge/?notifications=1');return new Response(JSON.stringify({name:'projects/test/messages/123'}))}});assert.deepEqual(await delivery.sendTest(env,token,'tag'),{accepted:true});await delivery.sendTest(env,token,'tag2');assert.equal(calls.filter(x=>x.includes('oauth2')).length,1);assert.equal(calls.length,3)});

test('all members can self-test; delayed send requires binding, runs independently, respects due time and opt-out',async()=>{
 const x=fixture();const id=(await x.call('friend','register-device',{token})).data.deviceId;
 assert.equal((await x.call('friend','test-push-delayed',{deviceId:id})).status,503);
 assert.equal((await x.call('friend','push-config',{},x.alarmEnv)).data.delayedEnabled,true);
 assert.equal((await x.call('friend','test-push-delayed',{deviceId:id},x.alarmEnv)).data.scheduled,true);
 assert.equal(x.sent.length,0);assert.equal(x.jobs.length,1);
 assert.equal((await x.call('friend','test-push',{deviceId:id})).status,429);
 assert.equal((await x.worker.completeDelayedTest(x.alarmEnv,x.jobs[0])).cancelled,true);
 x.advance(30000);assert.equal((await x.worker.completeDelayedTest(x.alarmEnv,x.jobs[0])).accepted,true);assert.deepEqual(x.sent,[token]);
 x.advance(60001);assert.equal((await x.call('friend','test-push-delayed',{deviceId:id},x.alarmEnv)).data.scheduled,true);
 x.prefs.set('friend',false);x.advance(30000);assert.equal((await x.worker.completeDelayedTest(x.alarmEnv,x.jobs[1])).cancelled,true);assert.equal(x.sent.length,1);
});
test('delayed test cancelled after disconnect/reassignment and after expiration',async()=>{
 const x=fixture(),id=(await x.call('friend','register-device',{token})).data.deviceId;
 await x.call('friend','test-push-delayed',{deviceId:id},x.alarmEnv);await x.call('admin','register-device',{token});x.advance(30000);
 assert.equal((await x.worker.completeDelayedTest(x.alarmEnv,x.jobs[0])).cancelled,true);
 x.advance(60001);await x.call('admin','test-push-delayed',{deviceId:id},x.alarmEnv);x.advance(400000);
 assert.equal((await x.worker.completeDelayedTest(x.alarmEnv,x.jobs[1])).cancelled,true);assert.equal(x.sent.length,0);
});

test('durable alarm persists job, refuses duplicate, and consumes once before delivery',async()=>{
 const map=new Map();let alarmAt=null,calls=0;
 const tx={get:async k=>map.get(k),put:async(k,v)=>map.set(k,v),delete:async k=>map.delete(k),setAlarm:async t=>{alarmAt=t}};
 const alarm=new ForgePushAlarm({storage:{transaction:fn=>fn(tx)}},env);
 alarm.worker={completeDelayedTest:async(_env,j)=>{assert.equal(j.id,await deviceId(token));calls++}};
 const t=Date.now(),job={id:await deviceId(token),uid:'friend',reservedAt:t,updatedAt:t,dueAt:t+30000};
 const schedule=()=>alarm.fetch(new Request('https://push-alarm.internal/schedule',{method:'POST',body:JSON.stringify(job)}));
 assert.equal((await schedule()).status,204);assert.equal(alarmAt,job.dueAt);assert.equal((await schedule()).status,409);
 await alarm.alarm();assert.equal(calls,0);
 map.get('pending').dueAt=Date.now()-1;await alarm.alarm();await alarm.alarm();assert.equal(calls,1);assert.equal(map.size,0);
});

test('administrator notification preserves target entry, app route and existing FCM payload',async()=>{
 const delivery=createPushDelivery({now:()=>1799000000000,fetcher:async(url,init)=>{
 if(url.includes('oauth2'))return new Response(JSON.stringify({access_token:'access',expires_in:3600}));
 const {message}=JSON.parse(init.body);assert.equal(message.data.forgeApp,'admin');assert.equal(message.webpush.notification.tag,'forge-test-123--admin');assert.equal(message.webpush.fcm_options.link,'https://handerslanger.github.io/Schmiededarter-The-Forge/?app=admin&notifications=1');assert(message.notification.title);return new Response(JSON.stringify({name:'projects/test/messages/123'}));
 }});
 assert.deepEqual(await delivery.sendTest(env,token,'forge-test-123','admin'),{accepted:true});
});

test('voting notification uses existing FCM infrastructure and independent switch',async()=>{
 const config={...env,FORGE_AUTO_NOTIFY_ENABLED:'true',FORGE_VOTING_NOTIFY_ENABLED:'true'};
 let sends=0;
 const delivery=createPushDelivery({now:()=>1799000000000,fetcher:async(url,init)=>{
   if(url.includes('oauth2'))return new Response(JSON.stringify({access_token:'access',expires_in:3600}));
   const {message}=JSON.parse(init.body);sends++;
   assert.equal(message.token,token);assert.equal(message.data.forgeRoute,'voting');assert.equal(message.data.kind,'forge-notification');
   assert.equal(message.webpush.fcm_options.link,'https://handerslanger.github.io/Schmiededarter-The-Forge/?notifications=1&forgeRoute=voting');
   assert.equal(message.webpush.notification.tag,'forge-voting-auto-vote-2027-01-final');assert.equal(message.notification.title,'Ergebnis');
   return new Response(JSON.stringify({name:'projects/test/messages/123'}));
 }});
 const job={id:'auto-vote-2027-01-final',category:'voting',title:'Ergebnis',body:'Gewählt'};
 await assert.rejects(delivery.sendNotice({...config,FORGE_VOTING_NOTIFY_ENABLED:'false'},token,job),e=>e.code==='not-configured');
 await delivery.sendNotice(config,token,job);assert.equal(sends,1);
});

test('results notice uses results route and separate switch',async()=>{
 const config={...env,FORGE_AUTO_NOTIFY_ENABLED:'true',FORGE_RESULTS_NOTIFY_ENABLED:'true'};
 let sends=0;
 const delivery=createPushDelivery({now:()=>1799000000000,fetcher:async(url,init)=>{
   if(url.includes('oauth2'))return new Response(JSON.stringify({access_token:'access',expires_in:3600}));
   const {message}=JSON.parse(init.body);sends++;
   assert.equal(message.data.forgeRoute,'results');
   assert.equal(message.webpush.fcm_options.link,'https://handerslanger.github.io/Schmiededarter-The-Forge/?notifications=1&forgeRoute=results');
   assert.equal(message.webpush.notification.tag,'forge-results-auto-result-2027-01-month');
   return new Response(JSON.stringify({name:'projects/test/messages/123'}));
 }});
 const job={id:'auto-result-2027-01-month',category:'results',title:'Monatsstatistik',body:'Ausgewertet'};
 await assert.rejects(delivery.sendNotice({...config,FORGE_RESULTS_NOTIFY_ENABLED:'false'},token,job),e=>e.code==='not-configured');
 await delivery.sendNotice(config,token,job);assert.equal(sends,1);
});
