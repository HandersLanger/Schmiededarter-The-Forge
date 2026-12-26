'use strict';
const {initializeApp}=require('firebase-admin/app');
const {getFirestore}=require('firebase-admin/firestore');
const {onCall,HttpsError}=require('firebase-functions/v2/https');
const {onSchedule}=require('firebase-functions/v2/scheduler');
const {logger}=require('firebase-functions');
const engine=require('./engine.cjs');
const {adminUid,hansiUid}=require('./forge-identities.json');
initializeApp();
const db=getFirestore();
const region='europe-west1';
const cycles=db.collection('votingWeekCycles');
const initialDate='2027-01-05';
const validId=id=>typeof id==='string'&&/^20\d{2}-(01|03|05|09|11)$/.test(id);
const adminOnly=uid=>{if(uid!==adminUid)throw new HttpsError('permission-denied','Nur die Administration darf das.');};
async function roster(){
  const [members,players]=await Promise.all([db.collection('members').get(),db.collection('players').get()]);
  const eligible=new Set([hansiUid]);
  const p=new Map(players.docs.map(d=>[d.id,d.data()]));
  for(const d of members.docs){
    const m=d.data(),linked=p.get(m.playerId);
    if(d.id!==adminUid&&linked&&linked.uid===d.id&&!linked.archived&&linked.nickname===m.nickname)eligible.add(d.id);
  }
  return [...eligible];
}
async function mutate(id,fn,uid=null,admin=false){
  return db.runTransaction(async tx=>{
    const ref=cycles.doc(id),snap=await tx.get(ref);
    if(!snap.exists)throw new HttpsError('not-found','Diese Voting Week ist noch nicht freigeschaltet.');
    const original=snap.data();
    if(uid&&!admin&&!original.eligible.includes(uid))throw new HttpsError('permission-denied','Du bist für diese Voting Week nicht stimmberechtigt.');
    const now=Date.now();
    const advanced=engine.advance(original,now);
    let next=advanced,error=null;
    try{next=fn(advanced,now);}catch(e){error=e.message;}
    // Publish a durable official decision only on transition to final. No league writes.
    const changed=JSON.stringify(original)!==JSON.stringify(next);
    if(changed){
      tx.set(ref,next);
      if(next.phase==='final'&&original.phase!=='final'){
        tx.create(db.collection('modeDecisions').doc('voting-week-'+id),{
          year:Number(id.slice(0,4)),cycle:id,category:next.category,variant:next.variant,
          firstMatch:next.dates.firstMatch,decidedAt:new Date(next.result.decidedAt).toISOString(),
          official:true,status:'final',method:next.result.method,source:'voting-week'
        });
      }
    }
    return {state:next,now,error};
  });
}
exports.forgeVotingWeek=onCall({region},async request=>{
  const uid=request.auth?.uid;
  if(!uid)throw new HttpsError('unauthenticated','Bitte zuerst anmelden.');
  const d=request.data||{},admin=uid===adminUid,id=d.cycle||'2027-01';
  if(!validId(id))throw new HttpsError('invalid-argument','Ungültiger Abstimmungszeitraum.');
  if(d.action==='prepare'){
    adminOnly(uid);
    const firstMatch=d.firstMatch||initialDate;
    let state;
    try{
      state=engine.makeCycle(firstMatch,await roster(),d.config||engine.defaultConfig());
      if(state.id!==id||Date.now()>=state.dates.categoryEnd)throw Error('Termin oder Zeitraum ist ungültig.');
    }catch(e){throw new HttpsError('failed-precondition',e.message);}
    await db.runTransaction(async tx=>{
      const ref=cycles.doc(id);
      if((await tx.get(ref)).exists)throw new HttpsError('already-exists','Die Voting Week wurde bereits angelegt. Stimmen bleiben erhalten.');
      tx.create(ref,state);
    });
  }else if(!['state','cast','configure','decide'].includes(d.action)){
    throw new HttpsError('invalid-argument','Unbekannte Aktion.');
  }
  if(['configure','decide'].includes(d.action))adminOnly(uid);
  const {state,now,error}=await mutate(id,(s,t)=>{
    if(d.action==='cast'){
      if(admin)throw Error('Bitte mit dem Spielerprofil abstimmen.');
      return engine.cast(s,uid,d.phase,d.choice,t);
    }
    if(d.action==='configure')return engine.configure(s,d.config,t);
    if(d.action==='decide')return engine.decide(s,d.choice,t);
    return s;
  },uid,admin);
  if(error)throw new HttpsError('failed-precondition',error);
  return engine.view(state,uid,admin,now);
});
exports.forgeVotingWeekClock=onSchedule({schedule:'every 5 minutes',timeZone:'Europe/Berlin',region},async ()=>{
  const open=await cycles.where('phase','!=','final').get();
  for(const doc of open.docs){
    try{await mutate(doc.id,s=>s);}catch(e){logger.error('Voting Week transition failed',{cycle:doc.id,error:e.message});}
  }
});
