import {categories,defaultPrefs,pushAllowed,route,enqueue,markRead,unreadCount,exampleScenarios,exampleEvent} from './notification-model.mjs';
const $=id=>document.getElementById(id);
let uid='demo-local',isLoggedIn=false,prefs=defaultPrefs(),inbox=[],onlyUnread=false,popupId=null;
const storageKey=()=> 'forge-test-notifications-v1:'+uid;
const create=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e};
function save(){try{localStorage.setItem(storageKey(),JSON.stringify({prefs,inbox}))}catch{/* local storage unavailable; session still works */}}
function load(){
 prefs=defaultPrefs();inbox=[];
 try{const x=JSON.parse(localStorage.getItem(storageKey())||'null');if(x&&typeof x.prefs?.push==='boolean')prefs={push:x.prefs.push,categories:{...prefs.categories,...x.prefs.categories}};if(Array.isArray(x?.inbox))inbox=x.inbox.filter(n=>n.uid===uid&&typeof n.id==='string'&&typeof n.title==='string'&&Object.hasOwn(categories,n.category)).slice(0,200)}catch{/* reset invalid local state */}
 render();
}
function renderSettings(){
 $('master').checked=prefs.push;$('disableAll').hidden=!prefs.push;
 const root=$('categorySettings');root.replaceChildren();
 for(const [k,name] of Object.entries(categories)){
  const row=create('div',undefined,'setting'),label=create('div'),strong=create('strong',name);label.append(strong);
  const control=create('label',undefined,'switch'),input=create('input');input.type='checkbox';input.checked=prefs.categories[k]!==false;input.disabled=!prefs.push;input.setAttribute('aria-label',name+' Push');input.onchange=()=>{prefs.categories[k]=input.checked;save();renderSettings()};control.append(input,create('span'));row.append(label,control);root.append(row);
 }
}
function renderInbox(){
 const count=unreadCount(inbox);$('unreadBadge').textContent=String(count);$('unreadBadge').setAttribute('aria-label',count+' ungelesene Nachrichten');$('readAll').disabled=count===0;
 $('all').setAttribute('aria-pressed',String(!onlyUnread));$('unread').setAttribute('aria-pressed',String(onlyUnread));
 const root=$('messages');root.replaceChildren();const rows=onlyUnread?inbox.filter(n=>!n.read):inbox;
 if(!rows.length){root.append(create('p',onlyUnread?'Keine ungelesenen Nachrichten.':'Noch keine Testnachrichten. Löse unten eines der Testszenarien aus.','empty'));return;}
 for(const n of rows){
  const btn=create('button',undefined,'message');btn.type='button';const dot=create('span',undefined,'dot'+(n.read?' read':''));dot.setAttribute('aria-hidden','true');
  const box=create('div',undefined,'message-text');box.append(create('p',n.title,'message-title'),create('p',n.body,'message-body'),create('span',categories[n.category]+' · '+new Intl.DateTimeFormat('de-DE',{dateStyle:'short',timeStyle:'short'}).format(n.createdAt),'metadata'));
  btn.setAttribute('aria-label',(n.read?'Gelesen: ':'Ungelesen: ')+n.title);btn.append(dot,box);
  btn.onclick=()=>{inbox=markRead(inbox,n.id);save();renderInbox();if(n.popup||n.details?.length)showPopup(n,false)};
  root.append(btn);
 }
}
function render(){renderSettings();renderInbox()}
function showPopup(n,mandatory){
 popupId=n.id;$('popupTitle').textContent=n.title;$('popupBody').textContent=n.body;
 $('popupDetails').replaceChildren();for(const line of n.details||[])$('popupDetails').append(create('li',line));$('popupDetails').hidden=!(n.details||[]).length;
 $('popup').dataset.mandatory=String(mandatory);if(!$('popup').open)$('popup').showModal();
}
$('popup').addEventListener('cancel',e=>{if($('popup').dataset.mandatory==='true')e.preventDefault()});
$('popup').addEventListener('close',()=>{if(popupId){inbox=markRead(inbox,popupId);popupId=null;save();renderInbox()}});
$('confirmPopup').onclick=()=>$('popup').close();
$('master').onchange=()=>{prefs.push=$('master').checked;save();renderSettings()};
$('disableAll').onclick=()=>{prefs.push=false;save();renderSettings()};
$('readAll').onclick=()=>{inbox=markRead(inbox,null);save();renderInbox()};
$('all').onclick=()=>{onlyUnread=false;renderInbox()};
$('unread').onclick=()=>{onlyUnread=true;renderInbox()};
for(const s of exampleScenarios){const option=create('option',s.label);option.value=s.key;$('scenario').append(option)}
function scenarioInfo(){$('scenarioDetail').textContent=exampleScenarios.find(s=>s.key===$('scenario').value)?.detail||''}
$('scenario').onchange=scenarioInfo;scenarioInfo();
$('simulate').onclick=()=>{
 const type=$('scenario').value,event=exampleEvent(type,uid,crypto.randomUUID());
 const all=route(event),result=enqueue(inbox,all,uid);inbox=result.inbox.slice(0,200);save();renderInbox();
 const n=result.fresh[0],root=$('pushPreview');root.replaceChildren(create('strong','Push-Vorschau'));
 if(!n){root.append(create('p','Keine Nachricht an dieses Profil.'));return}
 const allowed=pushAllowed(prefs,n);
 root.append(create('p',allowed?n.title:'Keine Push vorgesehen oder Push deaktiviert.',allowed?'success':''));if(allowed)root.append(create('p',n.body));
 $('delivery').textContent='Test: '+all.length+' Empfänger, davon 1 Nachricht in deinem Postfach. '+(allowed?'Push wäre zugelassen.':'Push wird nicht versendet.')+' Nur Simulation.';
 if(n.popup)showPopup(n,true);
};
$('reset').onclick=()=>{if(confirm('Nur die lokalen Testdaten und Testeinstellungen zurücksetzen?')){try{localStorage.removeItem(storageKey())}catch{}load();$('delivery').textContent='Testdaten zurückgesetzt.';$('pushPreview').replaceChildren(create('strong','Push-Vorschau'),create('p','Noch kein Test ausgelöst.'))}};
load();
try{
 const {app}=await import('../../firebase-config.js'),{getAuth,onAuthStateChanged}=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js');
 onAuthStateChanged(getAuth(app),u=>{if($('popup').open)$('popup').close();uid=u?.uid||'demo-local';isLoggedIn=!!u;$('accountStatus').textContent=isLoggedIn?'Forge-Anmeldung erkannt · separate lokale Testeinstellungen.':'Gast-Testmodus · keine Anmeldung erforderlich.';load()},()=>{$('accountStatus').textContent='Gast-Testmodus · Firebase-Anmeldung nicht verfügbar.'});
}catch{$('accountStatus').textContent='Gast-Testmodus · Firebase-Anmeldung nicht verfügbar.'}
