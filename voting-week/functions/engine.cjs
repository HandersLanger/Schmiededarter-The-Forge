'use strict';
const catalog = require('./catalog.json');
const {randomInt} = require('node:crypto');
const HOUR = 3600000;
const DAY = 24 * HOUR;
const fail = (message) => { throw new Error(message); };
const clone = (x) => JSON.parse(JSON.stringify(x));
const distinct = (x) => [...new Set(x)];
const byName = (n) => catalog.find(x=>x.name===n);

// Dates are civil Berlin dates, not the browser's timezone. Calendar arithmetic
// occurs in UTC on civil dates; conversion to an instant handles DST.
function berlinInstant(date,hour=0) {
  const civil=Date.parse(date+'T00:00:00Z');
  if(!Number.isFinite(civil)||new Date(civil).toISOString().slice(0,10)!==date||!Number.isInteger(hour)||hour<0||hour>23) fail('Ungültiger Termin.');
  const wanted=civil+hour*HOUR;
  const fmt=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  let t=wanted;
  for(let i=0;i<3;i++){
    const parts=Object.fromEntries(fmt.formatToParts(t).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));
    const actual=Date.parse(parts.year+'-'+parts.month+'-'+parts.day+'T'+parts.hour+':'+parts.minute+':'+parts.second+'Z');
    t+=wanted-actual;
  }
  return t;
}
function schedule(firstMatch) {
  berlinInstant(firstMatch);
  const t=Date.parse(firstMatch+'T00:00:00Z');
  if(new Date(t).getUTCDay()!==2) fail('Der erste Spieltag muss ein Dienstag sein.');
  const day=(offset)=>new Date(t+offset*DAY).toISOString().slice(0,10);
  if(firstMatch==='2027-01-05')return {firstMatch,categoryStart:berlinInstant('2026-12-30'),categoryEnd:berlinInstant('2027-01-02',18),categoryTieEnd:berlinInstant('2027-01-02',18),variantStart:berlinInstant('2027-01-02',18),variantEnd:berlinInstant('2027-01-05',18),variantTieEnd:berlinInstant('2027-01-05',18),tieMode:'lot',reminders:[{phase:'category',at:berlinInstant('2027-01-01',18)},{phase:'variant',at:berlinInstant('2027-01-04',18)},{phase:'variant',at:berlinInstant('2027-01-05',12)}]};
  return {firstMatch,categoryStart:berlinInstant(day(-8)),categoryEnd:berlinInstant(day(-6),18),categoryTieEnd:berlinInstant(day(-5),18),variantStart:berlinInstant(day(-4)),variantEnd:berlinInstant(day(-2),18),variantTieEnd:berlinInstant(day(-1),18)};
}
function validateConfig(config={}) {
  if(!config||typeof config!=='object'||Array.isArray(config)) fail('Ungültiger Katalog.');
  const allowed={};
  for(const [name, variants] of Object.entries(config)){
    const category=byName(name);
    if(!category||!Array.isArray(variants)||!variants.length||variants.length!==distinct(variants).length||variants.some(v=>!category.variants.includes(v))) fail('Ungültige Kategorie oder Variante.');
    allowed[name]=[...variants];
  }
  if(!Object.keys(allowed).length) fail('Mindestens eine Kategorie muss freigegeben sein.');
  return allowed;
}
function defaultConfig(){return Object.fromEntries(catalog.map(x=>[x.name,[...x.variants]]));}
function makeCycle(firstMatch,eligible,config=defaultConfig()){
  const dates=schedule(firstMatch);
  if(!Array.isArray(eligible)||!eligible.length||eligible.length>200||eligible.some(x=>typeof x!=='string'||!x||x.includes('/')||x==='__proto__'||x==='constructor'||x==='prototype')) fail('Keine gültige Wählerliste.');
  return {id:firstMatch.slice(0,7),schema:1,dates,config:validateConfig(config),eligible:distinct(eligible),phase:'waiting',ballots:{category:{},categoryTie:{},variant:{},variantTie:{}},category:null,variant:null,tieOptions:[],history:[],result:null};
}
function options(s){
  if(s.phase==='category') return Object.keys(s.config);
  if(s.phase==='variant') return s.config[s.category];
  if(s.phase==='categoryTie'||s.phase==='variantTie') return s.tieOptions;
  return [];
}
function deadline(s){
  return ({category:s.dates.categoryEnd,categoryTie:s.dates.categoryTieEnd,variant:s.dates.variantEnd,variantTie:s.dates.variantTieEnd})[s.phase]??null;
}
function tally(s,phase=s.phase,choices=options(s)){
  const rows=choices.map(name=>({name,count:0}));
  for(const [uid,vote] of Object.entries(s.ballots[phase]||{})){
    if(!s.eligible.includes(uid)) continue;
    const r=rows.find(x=>x.name===vote);if(r)r.count++;
  }
  return rows.sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name,'de'));
}
function closePhase(s,now,random){
  const phase=s.phase,rows=tally(s),max=rows[0]?.count||0;
  const leaders=max?rows.filter(x=>x.count===max).map(x=>x.name):[];
  s.history.push({phase,closedAt:deadline(s),tally:rows});
  if(!leaders.length){
    s.pendingChoices=options(s);s.phase=phase.startsWith('category')?'categoryAdmin':'variantAdmin';return;
  }
  if(leaders.length>1&&!phase.endsWith('Tie')&&s.dates.tieMode!=='lot'){
    s.tieOptions=leaders;s.phase=phase+'Tie';return;
  }
  // Regular cycles draw only after a tied runoff; launch cycle draws immediately. Writes are transactionally committed.
  const winner=leaders.length===1?leaders[0]:leaders[random(leaders.length)];
  resolve(s,phase,winner,now,leaders.length>1?'lot':'vote');
}
function resolve(s,phase,winner,now,method){
  s.history.push({phase,winner,method,decidedAt:now});
  s.tieOptions=[];delete s.pendingChoices;
  if(phase.startsWith('category')){
    s.category=winner;
    const variants=s.config[winner];
    if(variants.length===1){s.variant=variants[0];finish(s,now,'single');}
    else s.phase='variantWaiting';
  } else {s.variant=winner;finish(s,now,method);}
}
function finish(s,now,method){
  s.phase='final';s.result={category:s.category,variant:s.variant,method,decidedAt:now,firstMatch:s.dates.firstMatch};
}
function advance(state,now=Date.now(),random=randomInt){
  const s=clone(state);
  // A missed scheduler run can catch up but must never fabricate a vote.
  for(let i=0;i<10;i++){
    const before=s.phase;
    if(s.phase==='waiting'&&now>=s.dates.categoryStart){
      if(Object.keys(s.config).length===1)resolve(s,'category',Object.keys(s.config)[0],now,'single');
      else s.phase='category';
    }else if(s.phase==='variantWaiting'&&now>=s.dates.variantStart) s.phase='variant';
    else if(deadline(s)!==null&&now>=deadline(s))closePhase(s,now,random);
    if(s.phase===before)break;
  }
  return s;
}
function cast(state,uid,phase,choice,now=Date.now(),random=randomInt){
  const s=advance(state,now,random);
  if(!s.eligible.includes(uid))fail('Du bist für diese Abstimmung nicht stimmberechtigt.');
  if(phase!==s.phase||deadline(s)===null||now>=deadline(s))fail('Diese Abstimmungsphase ist beendet. Bitte aktualisieren.');
  if(choice!==null&&!options(s).includes(choice))fail('Diese Option steht nicht zur Wahl.');
  if(choice===null)delete s.ballots[phase][uid];else s.ballots[phase][uid]=choice;
  return s;
}
function decide(state,choice,now=Date.now(),random=randomInt){
  const s=advance(state,now,random);
  if(!['categoryAdmin','variantAdmin'].includes(s.phase)||!s.pendingChoices?.includes(choice))fail('Keine offene Entscheidung für diese Option.');
  resolve(s,s.phase,choice,now,'admin');
  return advance(s,now,random);
}
function canRescheduleLaunch(s,now=Date.now()){
 if(s.id!=='2027-01'||s.dates?.firstMatch!=='2027-01-05'||s.dates.tieMode==='lot'||now>=schedule('2027-01-05').categoryEnd||!['waiting','category','categoryAdmin'].includes(s.phase)||s.category||s.variant||s.result)return false;
 if(['categoryTie','variant','variantTie'].some(p=>Object.keys(s.ballots[p]||{}).length))return false;
 return (s.history||[]).every(h=>h.phase==='category'&&Array.isArray(h.tally)&&h.tally.every(r=>r.count===0));
}
function rescheduleLaunch(state,now=Date.now()){
 if(!canRescheduleLaunch(state,now))fail('Vorhandener Wahlverlauf kann nicht automatisch umgeplant werden.');
 const s=clone(state);s.launchAdjustment={previousDates:s.dates,previousPhase:s.phase,adjustedAt:now};s.dates=schedule('2027-01-05');s.phase='waiting';s.history=[];s.tieOptions=[];delete s.pendingChoices;
 return advance(s,now);
}
function configure(s,config,now=Date.now()){
  if(s.phase!=='waiting'||now>=s.dates.categoryStart)fail('Der Katalog ist seit Abstimmungsbeginn gesperrt.');
  return {...clone(s),config:validateConfig(config)};
}
function view(s,uid,admin=false,now=Date.now()){
  const activeOptions=options(s),rows=tally(s);
  return {id:s.id,dates:s.dates,phase:s.phase,category:s.category,variant:s.variant,deadline:deadline(s),serverNow:now,
    options:activeOptions,tally:rows,eligibleCount:s.eligible.length,castCount:rows.reduce((n,r)=>n+r.count,0),ownVote:s.ballots[s.phase]?.[uid]??null,
    canVote:s.eligible.includes(uid)&&deadline(s)!==null,history:s.history,result:s.result,
    ...(admin?{config:s.config,pendingChoices:s.pendingChoices||[],canRescheduleLaunch:canRescheduleLaunch(s,now),admin:true}:{}),
  };
}
module.exports={catalog,berlinInstant,schedule,defaultConfig,validateConfig,makeCycle,options,deadline,tally,advance,cast,decide,configure,view,canRescheduleLaunch,rescheduleLaunch};
