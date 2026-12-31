import {beerKey,beerTotals,beerRank,beerResponsible,beerHistoryRecord} from '../functions/beer-rotation.mjs';
import identities from '../functions/forge-identities.json' with {type:'json'};

const DAY=86400000;
export const validDate=d=>typeof d==='string'&&/^2027-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
export const dayDistance=(from,to)=>Math.round((Date.parse(to)-Date.parse(from))/DAY);
export function berlinClock(t){
 const p=Object.fromEntries(new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(t)).map(x=>[x.type,x.value]));
 return {today:p.year+'-'+p.month+'-'+p.day,minute:Number(p.hour)*60+Number(p.minute)};
}
export const leagueDay=d=>validDate(d?.date)&&['scheduled','cancelled','played','completed'].includes(d.status);
const safeUid=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
export function resolveRoster(season,profiles){
 const rows=new Set((season.rows||[]).map(r=>beerKey(r.name))), result=[],missing=[],uids=new Set();
 const byId=new Map(profiles.map(p=>[p.id,p]));
 for(const r of season.roster||[]){
  const name=String(r.name||'').trim(),key=beerKey(name);if(!name||!rows.has(key))continue;
  const candidates=r.playerId?[byId.get(r.playerId)].filter(Boolean):profiles.filter(p=>beerKey(p.nickname)===key);
  const p=candidates.length===1?candidates[0]:null;
  const uid=key==='hansi'?identities.hansiUid:p?.uid;
  if(!safeUid(uid)||uid===identities.adminUid||uids.has(uid)||(key!=='hansi'&&beerKey(p?.nickname)!==key)){missing.push(name);continue;}
  uids.add(uid);result.push({uid,name});
 }
 return {members:result,missing};
}
export function normalizedAttendance(rows){
 const map=new Map();for(const r of rows){const k=beerKey(r.nickname),old=map.get(k);if(!old||String(old.uid).startsWith('manual-')&&!String(r.uid).startsWith('manual-'))map.set(k,r);}
 return [...map.values()];
}
export function computeBeer(season,history,duties,exempt,responses,volunteer,day){
 if(season.beerPlanningReady!==true||!season.beerSeed?.lottery||!Array.isArray(season.beerSeed.rows))return {ready:false,status:'unknown',name:'',volunteer:false};
 const records=history.filter(leagueDay),rank=beerRank((season.rows||[]).map(r=>r.name),exempt,beerTotals(records,duties,season.beerSeed.rows).rows,season.beerSeed.lottery,records.filter(d=>d.status!=='cancelled'&&beerHistoryRecord(d,duties).status==='done').length);
 const rec=beerHistoryRecord(day,duties),manual=duties[day.date]?.replacement===true;
 if(rec.status!=='open')return {ready:true,status:rec.status,name:rec.name||'',volunteer:false};
 const planned=(manual?rank.find(r=>beerKey(r.name)===beerKey(rec.name))?.name:'')||rank[0]?.name||'';
 const unique=normalizedAttendance(responses);
 const name=beerResponsible(planned,rank,unique,volunteer?.nickname,manual);
 return {ready:true,status:'open',name,planned,volunteer:!!name&&beerKey(name)===beerKey(volunteer?.nickname)};
}
const fmt=d=>d.split('-').reverse().join('.');
function job(date,stage,member,category,title,body,now){
 return {id:'auto-'+date+'-'+stage,uid:member.uid,name:member.name,date,stage,category,title,body,createdAt:now};
}
export function planReminders(snapshot,previous={},now){
 const {date,status,members,responses,beer}=snapshot;
 const clock=berlinClock(now),distance=dayDistance(clock.today,date),m=clock.minute;
 const state={status,slots:{...(previous.slots||{})},beer:previous.beer||null,sequence:Number(previous.sequence)||0};
 const jobs=[],make=(stage,member,category,title,body)=>jobs.push(job(date,stage,member,category,title,body,now));
 const slot=(key,fn)=>{if(!state.slots[key]){state.slots[key]=true;fn();}};
 const all=(stage,cat,title,body)=>members.forEach(p=>make(stage,p,cat,title,body));
 const uidByName=name=>members.find(x=>beerKey(x.name)===beerKey(name));
 const actual=beer?.ready&&beer.status==='open'?uidByName(beer.name):null;
 if(distance<0||distance>7)return {state,jobs};
 if(status==='cancelled'){
  if(previous.status==='scheduled')slot('cancelled',()=>all('cancelled','attendance','Spieltag fällt aus','Der Ligaspieltag am '+fmt(date)+' fällt aus.'));
  state.beer=null;return {state,jobs};
 }
 if(status!=='scheduled')return {state,jobs};
 const attend=(stage,onlyOpen)=>slot(stage,()=>{
  const text='Wie sieht’s aus? Melde dich für den Spieltag am '+fmt(date)+' an oder ab.';
  for(const p of members)if(!onlyOpen||!['yes','no'].includes(responses[beerKey(p.name)]))make(stage,p,'attendance','Spieltagsanmeldung',text);
 });
 // A 30-minute grace window tolerates a missed 5-minute cron without sending hours late.
 if(distance===4&&m>=720&&m<750)attend('attendance-fri',false);
 if(distance===1&&m>=1080&&m<1110)attend('attendance-mon',true);
 if(distance===0&&m>=720&&m<750)attend('attendance-tue',true);
 if(!beer?.ready)return {state,jobs};
 const afterMonday=(distance===1&&m>=1080)||(distance===0&&m<1170);
 const beerReminder=stage=>slot(stage,()=>{
  if(actual)make(stage,actual,'beer','Bierdienst 🍺','Du bist am '+fmt(date)+' für den Bierdienst zuständig.');
 });
 const free=()=>slot('beer-free',()=>all('beer-free','beer','Freirunde 🍺','Es ist noch genug da, Leute!'));
 if(afterMonday){
  if(beer.status==='free')free();
  if(distance===1&&m<1110)beerReminder('beer-mon');
  if(distance===0&&m>=1020&&m<1050)beerReminder('beer-tue');
  const old=previous.beer;
  if(old&&previous.status==='scheduled'&&old.ready&&old.trackedAfterMonday&&['open','free'].includes(old.status)&&beer.status==='open'&&
    (old.uid!==(actual?.uid||'')||old.status!==beer.status)){
   state.sequence++;
   const prior=members.find(p=>p.uid===old.uid),s=state.sequence;
   if(prior&&prior.uid!==actual?.uid)make('beer-relieved-'+s,prior,'beer','Bierdienst geändert','Du bist für den Spieltag am '+fmt(date)+' nicht mehr für den Bierdienst zuständig.');
   if(actual&&old.uid!==actual.uid&&!beer.volunteer)make('beer-assigned-'+s,actual,'beer','Bierdienst geändert','Du bist jetzt am '+fmt(date)+' für den Bierdienst zuständig.');
  }
 }
 state.beer={ready:true,status:beer.status,uid:actual?.uid||'',trackedAfterMonday:afterMonday};
 return {state,jobs};
}
export function stillRelevant(job,snap){
 if(!snap||snap.date!==job.date||!snap.members.some(p=>p.uid===job.uid&&beerKey(p.name)===beerKey(job.name)))return false;
 if(job.stage==='cancelled')return snap.status==='cancelled';
 if(snap.status!=='scheduled')return false;
 if(job.stage==='attendance-fri')return true;
 if(job.category==='attendance')return !['yes','no'].includes(snap.responses[beerKey(job.name)]);
 if(!snap.beer?.ready)return false;
 const assigned=snap.beer.status==='open'&&beerKey(snap.beer.name)===beerKey(job.name);
 if(job.stage==='beer-free')return snap.beer.status==='free';
 if(job.stage.startsWith('beer-relieved-'))return !assigned&&['open','free'].includes(snap.beer.status);
 if(job.stage.startsWith('beer-assigned-'))return assigned&&!snap.beer.volunteer;
 return assigned;
}
