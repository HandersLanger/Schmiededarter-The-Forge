import test from 'node:test';
import assert from 'node:assert/strict';
import {resultEvents,planResultReminders,stillRelevantResult,resultsEnabled} from '../worker/result-reminders.mjs';
import {planMonthClosure} from '../functions/season-statistics.mjs';
import {createWorker,encode,decode,ForgeReminderQueue} from '../worker/worker.mjs';
import identities from '../functions/forge-identities.json' with {type:'json'};
const first='2027-01-05',last='2027-01-26';
const t1=Date.parse(first+'T21:45:00Z'),t2=Date.parse(last+'T21:45:00Z');
const roster=[{name:'Stefan',uid:'stef',playerId:'s'},{name:'Toni',uid:'toni',playerId:'t'},{name:'Flo',uid:'flo',playerId:'f'}];
const members=[...roster,{name:'Admin',uid:identities.adminUid}];
const row=(name,games=0,wins=0,dayWins=0,monthWins=0)=>({name,games,wins,dayWins,monthWins,originalPoints:wins+3*dayWins+5*monthWins,originalRank:1});
const played=(date,completedAt,wins=[3,1,1],winner='Stefan')=>({date,status:'played',completedAt,groups:[{number:1,games:wins.reduce((a,b)=>a+b,0),winner,players:[{name:'Stefan',wins:wins[0],guest:false},{name:'Toni',wins:wins[1],guest:false},{name:'Gast X',wins:wins[2],guest:true}]}]});
const open=()=>({season:{seasonStatus:'active',roster,rows:[row('Stefan',5,3,1),row('Toni',5,1),row('Flo')]},payload:{history:[played(first,t1),{date:last,status:'scheduled'}]}});
const plan=(event,previous={},now=event.at)=>planResultReminders({event,members},previous,now);
test('day: winner personal instead of general, absent members get general, no guest/admin, stale or invalid ledger suppressed',()=>{
 const {season,payload}=open(),events=resultEvents(season,payload,t1),e=events[0];
 assert.equal(events.length,1);assert.equal(e.stage,'day');
 const r=plan(e);assert.equal(r.jobs.length,3);assert.equal(r.jobs[0].title,'Du bist Tagessieger! 🏆');assert(r.jobs[0].body.includes('+3'));assert(r.jobs.slice(1).every(j=>j.title==='Spieltag abgeschlossen'));assert.equal(r.jobs[0].id,'auto-result-2027-01-05-day');
 assert.equal(plan(e,r.state,t1+5000).jobs.length,0);
 assert(stillRelevantResult(r.jobs[0],events,members,t1));
 assert.equal(stillRelevantResult(r.jobs[0],events,members.slice(1),t1),false);
 assert.equal(stillRelevantResult({...r.jobs[0],title:'falsch'},events,members,t1),false);
 assert.equal(resultEvents(season,payload,t1-1).length,0);assert.equal(resultEvents(season,payload,t1+1800001).length,0);
 assert.equal(resultEvents({...season,rows:season.rows.map(r=>({...r,originalPoints:0}))},payload,t1).length,0);
});
test('last match: only monthly after official +5 booking, no historical replay, no duplicate; late cancellation handled',()=>{
 const {season,payload}=open();
 payload.history[1]=played(last,t2,[3,0,1]);
 season.rows=[row('Stefan',9,6,2),row('Toni',9,1),row('Flo')];
 assert.equal(resultEvents(season,payload,t2).length,0);
 const m=planMonthClosure(season,payload,last,t2);assert.equal(m.status,'closed');
 season.rows=m.rows;
 const e=resultEvents(season,m.payload,t2);assert.equal(e.length,1);assert.equal(e[0].stage,'month');
 const r=plan(e[0]);assert.equal(r.jobs.length,3);assert.equal(r.jobs[0].title,'Du bist Monatssieger! 🏆');assert(r.jobs[0].body.includes('+5'));assert.equal(r.jobs[1].title,'Monatsstatistik · Januar 2027');assert.equal(r.jobs[0].id,'auto-result-2027-01-month');
 assert.equal(resultEvents(season,m.payload,t2+1800001).length,0);
 assert.equal(resultEvents(season,{...m.payload,monthClosures:{}},t2).length,0);
 const late=open();late.payload.history[1].status='cancelled';const closed=planMonthClosure(late.season,late.payload,last,t2);assert.equal(closed.status,'closed');assert.equal(resultEvents({...late.season,rows:closed.rows},closed.payload,t2)[0].stage,'month');
});
test('month decider: neither daily nor monthly until confirmed; winner receives personal only',()=>{
 const {season,payload}=open();
 payload.history=[played(first,t1,[2,2,0],'Stefan')];season.rows=[row('Stefan',4,2,1),row('Toni',4,2),row('Flo')];
 assert.equal(planMonthClosure(season,payload,first,t1).status,'decider');assert.equal(resultEvents(season,payload,t1).length,0);
 const m=planMonthClosure(season,payload,first,t1+60000,{key:'2027-01',winner:'Toni'});assert.equal(m.status,'closed');
 const e=resultEvents({...season,rows:m.rows},m.payload,t1+60000);assert.equal(e.length,1);assert.equal(plan(e[0]).jobs[1].title,'Du bist Monatssieger! 🏆');
});
const env={FIREBASE_WEB_API_KEY:'fake',FORGE_WORKER_EMAIL:'robot@example.invalid',FORGE_WORKER_PASSWORD:'fake',FORGE_WORKER_UID:'bot',FORGE_AUTO_NOTIFY_ENABLED:'true',FORGE_RESULTS_NOTIFY_ENABLED:'true',FORGE_PUSH_TEST_ENABLED:'true',FORGE_FCM_VAPID_KEY:'A'.repeat(87),FORGE_FCM_SERVICE_ACCOUNT:JSON.stringify({project_id:'schmiededarter-the-forge',client_email:'test@example.gserviceaccount.com',private_key:'-----BEGIN PRIVATE KEY-----'})};
const root='projects/schmiededarter-the-forge/databases/(default)/documents';
const fields=obj=>Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,encode(v)]));
test('existing cron reuses calendar; independent flag, fresh result validation, inbox claim, push opt-out, reset suppresses pending delivery',async()=>{
 const {season,payload}=open(),docs=new Map(),observed=[],pushed=[],calls=[];
 const add=(path,obj)=>{const name=root+'/'+path;docs.set(name,{name,fields:fields(obj),updateTime:'1'})};
 add('seasons/control',{activeSeason:'2027'});add('seasons/2027',season);add('seasons/2027/history/calendar-2027',{payloadJson:JSON.stringify(payload)});
 for(const p of roster)add('publicProfiles/'+p.playerId,{uid:p.uid,nickname:p.name});
 add('forgeNotificationPrefs/stef',{push:true,categories:{results:true}});add('forgeNotificationPrefs/toni',{push:true,categories:{results:false}});
 const device='a'.repeat(64),token='registration:'+('a'.repeat(80));add('forgePushDevices/'+device,{uid:'stef',token});
 const response=(d,status=200)=>new Response(JSON.stringify(d),{status});
 const fetcher=async(url,init={})=>{
  const u=new URL(url),req=init.body?JSON.parse(init.body):{};
  if(u.pathname.endsWith('accounts:signInWithPassword'))return response({localId:'bot',idToken:'bot',expiresIn:'3600'});
  assert.equal(init.headers.Authorization,'Bearer bot');
  if(u.pathname.endsWith(':runQuery'))return response(req.structuredQuery.where.fieldFilter.value.stringValue==='stef'?[{document:docs.get(root+'/forgePushDevices/'+device)}]:[]);
  if(u.pathname.endsWith(':commit')){for(const w of req.writes){if(w.currentDocument.exists===false&&docs.has(w.update.name))return response({error:{status:'ALREADY_EXISTS'}},409);docs.set(w.update.name,w.update);}return response({});}
  const path=u.pathname.replace(/^\/v1\//,'');calls.push(path);
  if(u.searchParams.has('pageSize'))return response({documents:[...docs.values()].filter(d=>d.name.startsWith(path+'/')&&!d.name.slice(path.length+1).includes('/'))});
  const d=docs.get(path);return d?response(d):response({error:{status:'NOT_FOUND'}},404);
 };
 const worker=createWorker({fetcher,now:()=>t1,pushDelivery:{sendNotice:async(_env,target,j)=>{assert.equal(j.category,'results');pushed.push(target)}}});
 const binding={idFromName:id=>id,get:id=>({fetch:async(url,init)=>{if(url.endsWith('/results')){assert.equal(id,'result-auto-result-2027-01-05-day');observed.push(JSON.parse(init.body));}return new Response(null,{status:204})}})};
 const e={...env,FORGE_REMINDER_QUEUE:binding};
 assert(!resultsEnabled({...e,FORGE_RESULTS_NOTIFY_ENABLED:'false'}));
 await worker.runReminderClock({...e,FORGE_RESULTS_NOTIFY_ENABLED:'false'});assert.equal(observed.length,0);
 const priorCalls=calls.length;await worker.runReminderClock(e);assert.equal(calls.length-priorCalls,priorCalls);assert.equal(observed.length,1);
 const jobs=planResultReminders(observed[0],{},t1).jobs;assert.deepEqual(jobs.map(j=>j.uid),['stef','toni','flo']);
 assert.equal((await worker.dispatchReminder({...e,FORGE_RESULTS_NOTIFY_ENABLED:'false'},jobs[0])).skipped,true);
 assert.deepEqual(await worker.dispatchReminder(e,jobs[0]),{inbox:true,pushed:1});
 assert.equal((await worker.dispatchReminder(e,jobs[0])).skipped,true);
 assert.deepEqual(await worker.dispatchReminder(e,jobs[1]),{inbox:true,pushed:0});
 assert.deepEqual(pushed,[token]);
 add('seasons/2027/history/calendar-2027',{payloadJson:JSON.stringify({history:[{date:first,status:'scheduled'},{date:last,status:'scheduled'}]})});
 add('seasons/2027',{...season,rows:roster.map(p=>row(p.name))});
 assert.equal((await worker.dispatchReminder(e,jobs[2])).skipped,true);
 assert.equal([...docs.values()].filter(d=>d.name.includes('/forgeNotificationInbox/')&&decode(d.fields.category)==='results').length,2);
});
test('shared DO result namespace enqueues once and consumes each recipient once',async()=>{
 const {season,payload}=open(),event=resultEvents(season,payload,t1)[0],original=Date.now;
 const map=new Map();let alarm=null;
 const tx={get:async k=>map.get(k),put:async(k,v)=>map.set(k,v),getAlarm:async()=>alarm,setAlarm:async t=>{alarm=t}};
 const queue=new ForgeReminderQueue({storage:{...tx,transaction:async fn=>fn(tx)}},env);
 const request=()=>new Request('https://reminder.internal/results',{method:'POST',body:JSON.stringify({event,members})});
 try{Date.now=()=>t1;assert.equal((await queue.fetch(request())).status,204);assert.equal((await queue.fetch(request())).status,204);assert.equal(map.get('queue').length,3);let n=0;queue.worker={dispatchReminder:async(_e,j)=>{assert.equal(j.category,'results');n++}};for(let i=0;i<4;i++)await queue.alarm();assert.equal(n,3);}
 finally{Date.now=original}
});
