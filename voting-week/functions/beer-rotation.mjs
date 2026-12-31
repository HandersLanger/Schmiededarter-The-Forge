// THE FORGE – Variante B: historische Startwerte, faire dynamische Rangfolge.
export const beerKey=n=>{const k=String(n||'').normalize('NFKC').trim().toLowerCase();return ({toni:'sheriff',brocki:'brocksen',tobi:'twobeers'}[k]||k)};
const played=d=>['played','completed'].includes(d.status);
const valid=d=>played(d)||d.status==='scheduled';
const realName=n=>!!n&&!/^(freirunde|ersatz!?|gast(?:\s|$)|[-–]+)$/i.test(String(n).trim());
export function beerHistoryRecord(d,duties={}){
 const raw=d.beer||{},saved=duties[d.date],name=String(raw.replacement||raw.planned||'').trim();
 return saved||{name,status:/freirunde/i.test(name)?'free':String(raw.checked).trim().toLowerCase()==='ja'?'done':'open'};
}
export function beerTotals(history,duties={},base=[]){
 const map=new Map();
 const ensure=name=>{const k=beerKey(name);if(!realName(name)||!k)return null;if(!map.has(k))map.set(k,{name:String(name),t:0,ist:0,last:''});return map.get(k)};
 for(const p of base){const x=ensure(p.name);if(x){x.t=Number(p.t)||0;x.ist=Number(p.ist)||0;x.last=p.last||''}}
 const unresolved=[];
 for(const d of history){
  if(played(d)){
   const seen=new Set();for(const g of d.groups||[])for(const p of g.players||[]){if(p.guest||p.guestCandidate)continue;const x=ensure(p.name);if(x&&!seen.has(beerKey(p.name))){x.t++;seen.add(beerKey(p.name))}}
  }
  if(!valid(d))continue;
  const rec=beerHistoryRecord(d,duties);
  if(rec.status==='done'){const x=ensure(rec.name);if(x){x.ist++;if(d.date>x.last)x.last=d.date}else unresolved.push(d.date+' · Erledigt ohne eindeutigen Spieler')}
  else if(played(d)&&rec.status!=='free')unresolved.push(d.date+' · '+(rec.name||'kein Spieler')+' · '+(rec.status==='failed'?'nicht erfüllt':'nicht bestätigt'));
 }
 return {rows:[...map.values()],unresolved};
}
function lottery(seed,k){let h=2166136261;for(const c of seed+'|'+k){h=Math.imul(h^c.charCodeAt(0),16777619)}h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;return h>>>0}
export function beerRank(roster,exempt,totals,seed,epoch=0){
 const map=new Map(totals.map(p=>[beerKey(p.name),p])), keys=new Set(exempt.map(beerKey)),seen=new Set();
 const rows=roster.filter(n=>{const k=beerKey(n);if(!k||keys.has(k)||seen.has(k))return false;seen.add(k);return true}).map(name=>({name,t:map.get(beerKey(name))?.t||0,ist:map.get(beerKey(name))?.ist||0,last:map.get(beerKey(name))?.last||''}));
 const t=rows.reduce((a,p)=>a+p.t,0),b=rows.reduce((a,p)=>a+p.ist,0);
 for(const p of rows){p.soll=t?p.t/t*b:0;p.diff=p.soll-p.ist;p.priority=t?p.t*b-p.ist*t:-p.ist}
 return rows.sort((a,b)=>b.priority-a.priority||lottery(seed+'|'+epoch,beerKey(a.name))-lottery(seed+'|'+epoch,beerKey(b.name))||beerKey(a.name).localeCompare(beerKey(b.name)));
}
export function beerResponsible(planned,ranked,attendance,volunteer,manual=false){
 const eligible=new Map(ranked.map(p=>[beerKey(p.name),p.name]));
 if(volunteer&&eligible.has(beerKey(volunteer)))return eligible.get(beerKey(volunteer));
 const yes=new Set(attendance.filter(a=>a.status==='yes').map(a=>beerKey(a.nickname)));
 if(manual&&eligible.has(beerKey(planned)))return eligible.get(beerKey(planned));
 return [planned,...ranked.map(p=>p.name)].find(n=>eligible.has(beerKey(n))&&yes.has(beerKey(n)))||'';
}

