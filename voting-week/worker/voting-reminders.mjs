import engine from '../functions/engine.cjs';
import identities from '../functions/forge-identities.json' with {type:'json'};

const WINDOW=30*60000, HOUR=3600000;
export const validVotingCycle=id=>typeof id==='string'&&/^2027-(01|03|05|09|11)$/.test(id);
export const votingEnabled=env=>env.FORGE_AUTO_NOTIFY_ENABLED==='true'&&env.FORGE_VOTING_NOTIFY_ENABLED==='true';
const uidOK=uid=>typeof uid==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(uid)&&uid!==identities.adminUid;
const active=['category','variant','categoryTie','variantTie'];
const starts={category:'categoryStart',variant:'variantStart',categoryTie:'categoryEnd',variantTie:'variantEnd'};
const hasVote=(s,uid)=>Object.hasOwn(s.ballots?.[s.phase]||{},uid);
const inWindow=(now,t)=>Number.isFinite(t)&&now>=t&&now<t+WINDOW;
const label=phase=>phase==='category'?'Spielkategorie':phase==='variant'?'Spielvariante':'Stichentscheid';
const format=t=>new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}).format(t);
const period=s=>({ '01':'Januar/Februar','03':'März/April','05':'Mai/Juni','09':'September/Oktober','11':'November/Dezember'})[s.id.slice(5)];
export function votingEvents(s,now){
 if(!validVotingCycle(s?.id)||!s.dates||!Array.isArray(s.eligible))return [];
 const p=s.phase, end=engine.deadline(s),events=[];
 if(p==='final'&&s.result&&inWindow(now,s.result.decidedAt)){
   const mode=s.result.category+' · '+s.result.variant;
   events.push({stage:'final',title:'Spielmodus steht fest! 🎯',body:'Für '+period(s)+' spielen wir '+mode+'.',onlyOpen:false});
 }else if(active.includes(p)&&Number.isFinite(end)&&now<end){
   const configuredStart=s.dates[starts[p]];
   const lastCategoryDecision=p==='variant'?(s.history||[]).filter(h=>h.phase?.startsWith('category')&&h.winner&&Number.isFinite(h.decidedAt)).at(-1)?.decidedAt:undefined;
   const start=Math.max(configuredStart,lastCategoryDecision||configuredStart);
   if(inWindow(now,start))events.push({stage:p+'-open',title:p.endsWith('Tie')?'Voting Week · Stichentscheid':'Voting Week · '+label(p),body:(p.endsWith('Tie')?'Es gibt einen Gleichstand. Stimme im Stichentscheid ab.':'Die Abstimmung zur '+label(p)+' ist eröffnet.')+' Bis '+format(end)+' Uhr.',onlyOpen:false});
   const explicit=Array.isArray(s.dates.reminders);
   const times=explicit?s.dates.reminders.filter(r=>r.phase===p).map(r=>r.at):[end-(p.endsWith('Tie')?6:24)*HOUR];
   for(let i=0;i<times.length;i++){if(times[i]>=start&&times[i]<end&&inWindow(now,times[i]))events.push({stage:p+'-reminder-'+(i+1),title:'Voting Week · Deine Stimme fehlt',body:'Du hast beim Thema '+label(p)+' noch nicht abgestimmt. Bis '+format(end)+' Uhr kannst du mitentscheiden.',onlyOpen:true});}
 }
 return events;
}
export function planVotingReminders(s,prior={},now){
 const slots={...(prior.slots||{})},jobs=[];
 for(const event of votingEvents(s,now)){
   if(slots[event.stage])continue;
   slots[event.stage]=true;
   for(const uid of new Set(s.eligible)){
     if(!uidOK(uid)||event.onlyOpen&&hasVote(s,uid))continue;
     jobs.push({id:'auto-vote-'+s.id+'-'+event.stage,cycle:s.id,uid,stage:event.stage,category:'voting',title:event.title,body:event.body,createdAt:now});
   }
 }
 return {state:{slots},jobs};
}
export function stillRelevantVoting(job,s,now){
 if(!s||s.id!==job.cycle||!uidOK(job.uid)||!s.eligible?.includes(job.uid))return false;
 if(job.stage==='final')return s.phase==='final'&&!!s.result&&job.body==='Für '+period(s)+' spielen wir '+s.result.category+' · '+s.result.variant+'.';
 if(!active.includes(s.phase)||now>=engine.deadline(s))return false;
 if(job.stage===s.phase+'-open')return true;
 return new RegExp('^'+s.phase+'-reminder-[1-9]$').test(job.stage)&&!hasVote(s,job.uid);
}
