/* THE FORGE – official league season recap, independent of THE GRAND SCORE. */
export const recapYear='2026';
export const berlinDay=(now=new Date())=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
const dayNumber=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')?Date.parse(d+'T00:00:00Z'):NaN;
const validDate=d=>Number.isFinite(dayNumber(d))&&new Date(dayNumber(d)).toISOString().slice(0,10)===d;
export const daysUntil=(date,today=berlinDay())=>validDate(date)&&validDate(today)?Math.max(0,Math.round((dayNumber(date)-dayNumber(today))/86400000)):null;
const canon=name=>({toni:'sheriff',brocki:'brocksen',tobi:'twobeers'}[String(name||'').normalize('NFKC').trim().toLowerCase()]||String(name||'').normalize('NFKC').trim().toLowerCase());
export function recapRows(rows){
 if(!Array.isArray(rows)||!rows.length)return [];
 return rows.map(r=>({name:String(r?.name||'').trim(),games:Number(r?.games),wins:Number(r?.wins),dayWins:Number(r?.dayWins),monthWins:Number(r?.monthWins),originalRank:Number(r?.originalRank),originalPoints:Number(r?.originalPoints)}))
  .filter(r=>r.name&&Number.isInteger(r.originalRank)&&r.originalRank>0&&['games','wins','dayWins','monthWins','originalPoints'].every(k=>Number.isFinite(r[k])&&r[k]>=0)&&r.wins<=r.games)
  .sort((a,b)=>a.originalRank-b.originalRank||a.name.localeCompare(b.name,'de'));
}
// Firestore maps have no guaranteed property enumeration order. Compare
// normalized reviewed league data, not the serialization of raw documents.
export function recapCanonical(value){
 if(Array.isArray(value))return value.map(recapCanonical);
 if(value!==null&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(key=>[key,recapCanonical(value[key])]));
 return value;
}
export function recapSame(a,b){return JSON.stringify(recapCanonical(a))===JSON.stringify(recapCanonical(b));}
export function recapReviewFingerprint(rows,payload){
 const history=(payload?.history||[]).map(e=>({date:e.date,status:e.date==='2026-12-29'&&e.status==='scheduled'?'seasonClosing':e.status,mode:e.mode,groups:e.groups,manualMonthWinner:e.manualMonthWinner})).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
 return JSON.stringify(recapCanonical({rows:recapRows(rows),history,confirmedGuestNames:[...new Set(payload?.confirmedGuestNames||[])].sort(),decemberWinner:payload?.decemberClosure?.winner||null}));
}
// A Firestore array may contain maps, but not another array directly.
// Keep the award's UI tuple format separate from its persisted representation.
export function encodeRecapAward(award){
 const decoded=decodeRecapAward(award);
 if(!decoded)return null;
 return {label:decoded.label,winners:decoded.winners,wins:decoded.wins,rate:decoded.rate,points:decoded.points,decider:decoded.decider,days:decoded.days.map(([date,winners])=>({date,winners}))};
}
export function decodeRecapAward(award){
 if(!award||typeof award!=='object')return null;
 const names=values=>Array.isArray(values)?values.filter(n=>typeof n==='string'):[];
 const days=Array.isArray(award.days)?award.days.map(day=>Array.isArray(day)?[day[0],names(day[1])]:[day?.date,names(day?.winners)]).filter(([date])=>typeof date==='string'):[];
 return {label:typeof award.label==='string'?award.label:'Dezember 2026',winners:names(award.winners),wins:typeof award.wins==='number'&&Number.isFinite(award.wins)?award.wins:typeof award.wins==='string'?award.wins:'—',rate:typeof award.rate==='string'?award.rate:'—',points:typeof award.points==='string'?award.points:'—',decider:names(award.decider),days};
}
export function recapModel(rows,ownName){
 const ranked=recapRows(rows),champions=ranked.filter(r=>r.originalRank===1);
 const leaders=key=>{const sorted=ranked.filter(r=>r[key]>0).sort((a,b)=>b[key]-a[key]||a.name.localeCompare(b.name,'de'));return sorted.map((r,i)=>({...r,rank:1+sorted.filter(x=>x[key]>r[key]).length,value:r[key]})).filter(r=>r.rank<=3)};
 return {ranked,champions,podium:ranked.filter(r=>r.originalRank<=3),own:ranked.find(r=>canon(r.name)===canon(ownName)),daily:leaders('dayWins'),monthly:leaders('monthWins')};
}
export function recapCloseIssue(data,history,nextDate,today=berlinDay(),{allowUnknownNextDate=false}={}){
 if(!data||data.liveMatch?.status==='live')return 'Zuerst den laufenden Spieltag abschließen.';
 if(data.seasonRecap?.closed)return 'Diese Saison ist bereits veröffentlicht.';
 const rows=recapRows(data.rows);
 if(!rows.length||rows.length!==data.rows?.length||!rows.some(r=>r.originalRank===1)||new Set(rows.map(r=>canon(r.name))).size!==rows.length)return 'Die Ligatabelle ist nicht vollständig oder enthält doppelte Spieler.';
 if(!Array.isArray(history)||!history.some(e=>['played','completed'].includes(e.status)))return 'Keine offizielle Spieltagshistorie verfügbar.';
 const scheduled=history.filter(e=>e.status==='scheduled');
 if(scheduled.length)return 'Noch nicht abgeschlossene Spieltage: '+scheduled.map(e=>e.date).join(', ');
 if(history.some(e=>['played','completed'].includes(e.status)&&(!Array.isArray(e.groups)||!e.groups.length||e.groups.some(g=>!g.winner))))return 'Mindestens ein Tagessieger ist noch offen.';
 if(!(allowUnknownNextDate&&!nextDate)&&(!validDate(nextDate)||!nextDate.startsWith('2027-')||nextDate<=today))return 'Bitte den ersten Spieltag 2027 (zukünftiges Datum) festlegen.';
 return '';
}
export function recapVisible({recap,selectedYear,activeYear,currentData,today=berlinDay()}){
 if(!recap?.closed||!recapRows(recap.rows).length||String(selectedYear)!==String(activeYear)||!['2026','2027'].includes(String(activeYear)))return false;
 if(currentData?.liveMatch?.status==='live')return false;
 if(String(activeYear)==='2027'&&(currentData?.rows||[]).some(r=>Number(r.games)>0||Number(r.wins)>0))return false;
 return !validDate(recap.nextMatchDate)||today<recap.nextMatchDate;
}
const glyphs={
 trophy:'M7 3h10v7a5 5 0 0 1-10 0zM7 5H3v3a4 4 0 0 0 4 4M17 5h4v3a4 4 0 0 1-4 4M12 15v6M7 21h10',
 crown:'M3 6l5 5 4-7 4 7 5-5-2 13H5Z',
 table:'M3 4h18v16H3zM3 9h18M10 9v11M16 9v11',
 calendar:'M3 6h18v15H3zM7 3v6M17 3v6M3 11h18',
 archive:'M3 4h18v4H3zM5 8v12h14V8M9 12h6',
 flame:'M12 2c2 5 5 7 5 11 2-1 2-3 2-3 4 7-1 12-7 12S2 17 6 10c0 3 2 4 2 4C7 8 11 6 12 2Z'
};
const svg=key=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+glyphs[key]+'"/></svg>';
const fmt=n=>Number(n).toLocaleString('de-DE',{maximumFractionDigits:1});
const formatDate=d=>validDate(d)?d.split('-').reverse().join('.'):'Noch nicht festgelegt';
export function renderSeasonRecap(root,{rows,ownName,nextMatchDate,closedAt,preview=false,labelName,onArchive,onTable,today=berlinDay()}){
 const d=root.ownerDocument||document,model=recapModel(rows,ownName);
 root.replaceChildren();
 const node=(tag,cls='',str=null,parent=root)=>{const n=d.createElement(tag);if(cls)n.className=cls;if(str!==null)n.textContent=str;parent.append(n);return n};
 const named=(parent,name,tag='strong')=>{const n=node(tag,'sr-name',null,parent);if(labelName)labelName(n,name);else n.textContent=name;return n};
 const icon=(parent,key)=>{const n=node('span','sr-icon',null,parent);n.innerHTML=svg(key);return n};
 const heading=(parent,key,label)=>{const h=node('header','sr-section-head',null,parent);icon(h,key);node('h3','',label,h)};
 const button=(parent,key,label,fn)=>{const b=node('button','sr-nav',null,parent);b.type='button';icon(b,key);node('strong','',label,b);if(fn)b.onclick=fn;else b.disabled=true;return b};
 const hero=node('header','sr-hero');
 node('small','sr-kicker','SCHMIEDEDARTER · SAISON '+recapYear,hero);
 icon(hero,'trophy');
 node('h2','sr-title',model.champions.length>1?'THE CHAMPIONS':'THE CHAMPION',hero);
 if(model.champions.length)for(const p of model.champions){named(hero,p.name,'h3');node('p','sr-champ-points',fmt(p.originalPoints)+' Ligapunkte',hero)}
 else node('p','','Noch kein bestätigter Meister',hero);
 node('small','sr-title-label',model.champions.length>1?'GETEILTER 1. PLATZ':'SAISONMEISTER '+recapYear,hero);
 if(preview)node('p','sr-preview','VORSCHAU · NICHT VERÖFFENTLICHT',hero);
 else if(closedAt)node('p','sr-closed','Saison offiziell abgeschlossen',hero);
 const podium=node('section','sr-panel');heading(podium,'crown','SAISONPODIUM');
 const grid=node('div','sr-podium',null,podium);
 for(const rank of [2,1,3]){
  const slot=node('div','sr-place sr-place-'+rank,null,grid),players=model.podium.filter(r=>r.originalRank===rank);
  icon(slot,rank===1?'crown':'trophy');
  for(const p of players){named(slot,p.name);node('small','',fmt(p.originalPoints)+' Pkt.',slot)}
  if(!players.length)node('small','','—',slot);
  node('b','sr-step',String(rank),slot);
 }
 const actions=node('div','sr-nav-grid');
 button(actions,'table','Abschlusstabelle',onTable);button(actions,'archive','Saisonarchiv',onArchive);
 const own=node('section','sr-panel');heading(own,'table','MEINE SAISONBILANZ');
 if(model.own){
  const me=model.own,head=node('div','sr-own-head',null,own);named(head,me.name);node('b','sr-rank','#'+me.originalRank,head);
  const fields=[[me.originalPoints,'Ligapunkte'],[me.games,'Spiele'],[me.wins,'Einzelsiege'],[me.games?fmt(100*me.wins/me.games)+' %':'—','Siegquote'],[me.dayWins,'Tagessiege'],[me.monthWins,'Monatssiege']];
  const metrics=node('div','sr-metrics',null,own);for(const [v,k] of fields){const cell=node('div','',null,metrics);node('b','',typeof v==='number'?fmt(v):v,cell);node('small','',k,cell)}
 }else node('p','sr-muted','Für dieses Profil liegen keine Ligadaten vor.',own);
 const awards=node('section','sr-panel');heading(awards,'trophy','DIE SIEGER DER SAISON');
 for(const [title,players,unit] of [['Tagessiege',model.daily,'Tagessiege'],['Monatssiege',model.monthly,'Monatssiege']]){
  const box=node('div','sr-award-list',null,awards);node('h4','',title,box);
  for(const p of players){const line=node('div','sr-award',null,box);node('b','sr-award-rank',String(p.rank),line);named(line,p.name);node('small','',p.value+' '+unit,line);}
  if(!players.length)node('p','sr-muted','Noch keine Sieger erfasst.',box);
 }
 const next=node('section','sr-panel sr-next');next.id=preview?'srPreviewMatch':'srNextMatch';heading(next,'calendar','SAISON 2027');
 if(today<='2026-12-29')node('p','sr-muted','29.12.2026 · Abschlussturnier (keine Ligawertung)',next);
 const days=daysUntil(nextMatchDate,today);node('b','sr-countdown',days===null?'Termin folgt':days===0?'HEUTE':String(days),next);
 if(days!==null&&days>0)node('small','',days===1?'Tag bis zum Saisonstart':'Tage bis zum Saisonstart',next);
 node('p','',days===null?'Erster Spieltag noch nicht festgelegt':'Erster Spieltag: '+formatDate(nextMatchDate),next);
 return model;
}
