// Pure notification routing. No Firebase, scheduling or network access.
export const categories=Object.freeze({
 attendance:'Spieltagsanmeldung',beer:'Bierdienst',results:'Spieltag & Monatsstatistik',achievements:'Persönliche Statistiken',voting:'Voting Week'
});
export const defaultPrefs=()=>({push:true,categories:Object.fromEntries(Object.keys(categories).map(k=>[k,true]))});
export function pushAllowed(prefs,notification){return Boolean(notification.push&&prefs.push&&prefs.categories[notification.category]!==false)}
const unique=list=>[...new Set((list||[]).filter(x=>typeof x==='string'&&x))];
export function route(event){
 if(!event||typeof event.id!=='string'||!event.id)return [];
 const all=unique(event.members),missing=unique(event.missing),out=[];
 const put=(recipients,category,title,body,{push=true,popup=false,details=[]}={})=>{
  for(const uid of unique(recipients))out.push({id:event.id+':'+uid,uid,category,title,body,push,popup,details:[...details],createdAt:event.at||Date.now(),read:false});
 };
 switch(event.type){
  case 'beer-reminder':
   if(event.responsible&&!event.free&&!event.done)put([event.responsible],'beer','Dein Bierdienst 🍺',event.day==='monday'?'Morgen bist du für die Bierversorgung zuständig.':'Heute bist du für die Bierversorgung zuständig.');
   break;
  case 'beer-takeover':
   if(event.previous&&event.previous!==event.responsible)put([event.previous],'beer','Bierdienst übernommen',event.responsibleName+' übernimmt deinen Bierdienst. Du bist diesmal raus.');
   break;
  case 'beer-reassign':
   if(event.previous!==event.responsible&&event.afterReminder){
    if(event.previous)put([event.previous],'beer','Bierdienst geändert','Du bist für diesen Spieltag nicht mehr zuständig.');
    if(event.responsible)put([event.responsible],'beer','Du bist jetzt dran!','Du bist der aktuelle Bierdienst für diesen Spieltag.');
   }
   break;
  case 'beer-registration':
   if(event.responsible&&event.responsible===event.registering&&!event.free&&!event.done)put([event.registering],'beer','Du bist beim nächsten Spieltag mit Bierdienst dran!','Bitte denk an die Bierversorgung.',{push:false,popup:true});
   break;
  case 'beer-free':
   put(all,'beer','Es ist noch genug da, Leute! 🍻','Für diesen Spieltag gibt es eine Freirunde. Niemand muss Bier mitbringen.');
   break;
  case 'attendance':
   if(event.day==='friday')put(all,'attendance','Next Matchday','Die Anmeldung für den nächsten Spieltag ist geöffnet.');
   else if(event.day==='monday'||event.day==='tuesday')put(missing,'attendance','Bist du dabei?','Deine Rückmeldung für den nächsten Spieltag fehlt noch.');
   break;
  case 'day-result':
   if(!event.lastOfMonth)for(const uid of all)put([uid],'results',unique(event.winners).includes(uid)?'Tagessieger! 🏆':'Spieltag abgeschlossen',unique(event.winners).includes(uid)?'Glückwunsch zu deinem Tagessieg!':'Die Ergebnisse des Spieltags sind verfügbar.');
   break;
  case 'month-result':
   for(const uid of all)put([uid],'results',unique(event.winners).includes(uid)?'Monatssieger! 🏆':'Monatsstatistik ist da',unique(event.winners).includes(uid)?'Glückwunsch zum Monatssieg!':'Der letzte Spieltag des Monats ist abgeschlossen. Die Monatsstatistik steht bereit.',{popup:true});
   break;
  case 'achievements':
   if(event.uid&&Array.isArray(event.details)&&event.details.length)put([event.uid],'achievements',event.details.length===1?'Neue persönliche Statistik':event.details.length+' neue persönliche Statistiken','Deine neuen Bestleistungen auf einen Blick.',{popup:true,details:unique(event.details)});
   break;
  case 'vote-start':
   put(all,'voting','Voting Week','Eine neue Abstimmungsphase ist geöffnet. Gib deine Stimme ab!');break;
  case 'vote-reminder':
   put(missing,'voting','Deine Stimme fehlt','Die Abstimmung endet in 24 Stunden.');break;
  case 'vote-runoff':
   put(all,'voting','IT’S A DECIDER!','Gleichstand! Die Stichwahl ist geöffnet.');break;
  case 'vote-result':
   put(all,'voting','Die Schmiede hat gewählt!','Das Ergebnis der Voting Week steht fest.');break;
  default:break;
 }
 return out;
}
export function enqueue(inbox,items,uid){
 const own=items.filter(n=>n.uid===uid),seen=new Set((inbox||[]).map(n=>n.id));
 const fresh=own.filter(n=>{if(seen.has(n.id))return false;seen.add(n.id);return true});
 return {inbox:[...fresh,...(inbox||[])].sort((a,b)=>b.createdAt-a.createdAt),fresh};
}
export function markRead(inbox,id){return inbox.map(n=>id===null||n.id===id?{...n,read:true}:n)}
export function unreadCount(inbox){return inbox.filter(n=>!n.read).length}
export const exampleScenarios=Object.freeze([
 {key:'beer-reminder',label:'Bierdienst-Erinnerung · Montag 18 Uhr',detail:'Nur der aktuelle Bierdienst erhält die Erinnerung.'},
 {key:'beer-takeover',label:'Freiwillige Bierdienstübernahme',detail:'Nur der bisherige Bierdienst wird informiert. Der Übernehmer erhält später seine Erinnerung.'},
 {key:'beer-reassign',label:'Bierdienst wechselt nach erster Erinnerung',detail:'Bisheriger und neuer Bierdienst werden informiert.'},
 {key:'beer-registration',label:'Bierdienst bei Anmeldung',detail:'Pflicht-Pop-up direkt nach der Anmeldung, keine zusätzliche Push.'},
 {key:'beer-free',label:'Freirunde',detail:'Nachricht an alle: Es ist noch genug da, Leute!'},
 {key:'attendance',label:'Spieltagsanmeldung · fehlende Antwort',detail:'Erinnerung nur an Spieler ohne abschließende Rückmeldung.'},
 {key:'day-result',label:'Spieltag abgeschlossen',detail:'Alle sehen das Tagesergebnis, Sieger erhalten eine persönliche Nachricht.'},
 {key:'month-result',label:'Letzter Spieltag im Monat',detail:'Nur die Monatsstatistik, kein zusätzliches Tagesergebnis.'},
 {key:'achievements',label:'Drei persönliche Statistiken gleichzeitig',detail:'Eine Sammelbenachrichtigung und ein Pop-up statt drei einzelner.'},
 {key:'vote-start',label:'Voting Week startet',detail:'Alle Wahlberechtigten werden informiert.'},
 {key:'vote-reminder',label:'Voting Week · 24-Stunden-Erinnerung',detail:'Nur Wahlberechtigte ohne Stimme.'},
 {key:'vote-runoff',label:'Voting Week · Stichwahl',detail:'Alle Wahlberechtigten werden informiert.'},
 {key:'vote-result',label:'Voting Week · Ergebnis',detail:'Alle Wahlberechtigten werden informiert.'}
]);
export function exampleEvent(type,uid,id,at=Date.now()){
 return {id,type,at,members:[uid,'demo-player-2','demo-player-3'],missing:[uid,'demo-player-2'],responsible:type==='beer-takeover'?'demo-player-2':uid,responsibleName:'Ein Mitspieler',previous:type==='beer-takeover'?uid:'demo-player-2',registering:uid,afterReminder:true,day:'monday',lastOfMonth:false,winners:[uid],uid,details:['Neue persönliche Bestleistung','Beste Aufnahme der Saison','Neue Bestleistung bei der Siegquote']};
}
