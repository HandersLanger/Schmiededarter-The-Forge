import {STORAGE_KEY,empty,readConfig,saveEntry,removeEntry,summary,demo,event} from './control.mjs?v=dev1';
const $=id=>document.getElementById(id);
const node=(tag,text='',cls='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;return el;};
let state=empty(),storageOK=true,editing=null;
function status(text,error=false){$('actionStatus').textContent=text;$('actionStatus').className='message '+(error?'error':'muted');}
function storageStatus(text,error=false){$('storageStatus').textContent=text;$('storageStatus').className='message '+(error?'error':'muted');}
try{const raw=localStorage.getItem(STORAGE_KEY);if(raw)state=readConfig(JSON.parse(raw));storageStatus('Testkonfiguration lokal auf diesem Gerät.');}
catch(e){storageOK=false;storageStatus('Lokale Sicherung konnte nicht gelesen werden. Sie wird nicht automatisch überschrieben. Bitte JSON importieren oder Testdaten zurücksetzen.',true);}
function commit(next,{replace=false}={}){
 const safe=readConfig(next);
 if(!storageOK&&!replace){throw Error('Lokale Speicherung ist blockiert. Bitte zuerst eine gültige JSON-Sicherung importieren oder Testdaten zurücksetzen.');}
 try{localStorage.setItem(STORAGE_KEY,JSON.stringify(safe));storageOK=true;}
 catch{throw Error('Lokale Speicherung fehlgeschlagen. Die Änderung wurde nicht übernommen.');}
 state=safe;storageStatus('Testkonfiguration lokal gespeichert.');render();
}
function render(){
 const s=summary(state);$('boardCount').textContent=s.enabled+' / '+s.boards;$('playerCount').textContent=s.mapped+' / '+s.players;
 for(const type of ['boards','players']){
  const root=$(type);root.replaceChildren();
  if(!state[type].length){const p=node('p',type==='boards'?'Noch kein Testboard eingerichtet.':'Noch keine Testprofile angelegt.','empty');p.style.gridColumn='1/-1';root.append(p);continue;}
  for(const entry of state[type]){
   const card=node('article','','entry'),top=node('div','','entry-top'),title=node('h3',entry.name),flag=node('span',type==='boards'?(entry.enabled?'EINGEPLANT':'PAUSIERT'):(entry.externalId?'ID ERFASST':'ID OFFEN'),'status');
   if(type==='players'&&entry.externalId||type==='boards'&&entry.enabled)flag.classList.add('good');
   top.append(title,flag);card.append(top);
   if(type==='players'&&entry.alias)card.append(node('p','Autodarts-Anzeigename: '+entry.alias,'muted'));
   const idline=node('p',entry.externalId?'Externe ID: ':'Externe ID noch offen','muted');if(entry.externalId)idline.append(node('code',entry.externalId));card.append(idline);
   if(type==='boards')card.append(node('p','Verbindung nicht getestet','muted'));
   const actions=node('div','','entryActions'),edit=node('button','Bearbeiten','secondary'),remove=node('button','Entfernen','danger');edit.type=remove.type='button';
   edit.onclick=()=>openEditor(type,entry);
   remove.onclick=()=>{if(!confirm(entry.name+' aus den Testdaten entfernen?'))return;try{commit(removeEntry(state,type,entry.id));status('Eintrag entfernt.');}catch(e){status(e.message,true);}};
   actions.append(edit,remove);card.append(actions);root.append(card);
  }
 }
 const log=$('log');log.replaceChildren();if(!state.log.length)log.append(node('li','Noch keine lokalen Änderungen.','muted'));else for(const item of state.log){const li=node('li'),date=node('time',new Date(item.at).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'}));date.dateTime=new Date(item.at).toISOString();li.append(date,node('span',item.text));log.append(li);}
}
function openEditor(type,entry=null){
 editing={type,id:entry?.id||crypto.randomUUID()};
 $('editorTitle').textContent=(type==='boards'?'Board':'Spieler')+(entry?' bearbeiten':' anlegen');$('name').maxLength=type==='boards'?50:60;$('name').value=entry?.name||'';
 $('externalId').value=entry?.externalId||'';$('alias').value=entry?.alias||'';$('enabled').checked=entry?.enabled??true;
 $('aliasLabel').hidden=type!=='players';$('enabledLabel').hidden=type!=='boards';$('editError').textContent='';
 $('editor').showModal();$('name').focus();
}
$('addBoard').onclick=()=>openEditor('boards');$('addPlayer').onclick=()=>openEditor('players');
$('cancel').onclick=()=>$('editor').close();
$('editor').addEventListener('close',()=>editing=null);
$('editForm').onsubmit=e=>{e.preventDefault();if(!editing)return;
 try{const entry={id:editing.id,name:$('name').value,externalId:$('externalId').value,alias:$('alias').value,enabled:$('enabled').checked};
 commit(saveEntry(state,editing.type,entry));$('editor').close();status('Testkonfiguration gespeichert.');}
 catch(e){$('editError').textContent=e.message;}
};
$('examples').onclick=()=>{if((state.boards.length||state.players.length||state.log.length)&&!confirm('Vorhandene lokale Testdaten durch fiktive Beispiele ersetzen?'))return;try{commit(demo(),{replace:true});status('Fiktive Beispiele geladen. Keine echte Verbindung.');}catch(e){status(e.message,true);}};
$('export').onclick=()=>{try{const json=JSON.stringify(readConfig(state),null,2),url=URL.createObjectURL(new Blob([json],{type:'application/json'}));const a=node('a');a.href=url;a.download='THE-FORGE-autodarts-test-dev1.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);status('JSON-Sicherung erstellt.');}catch(e){status(e.message,true);}};
$('import').onclick=()=>$('file').click();
$('file').onchange=async()=>{const f=$('file').files[0];$('file').value='';if(!f)return;
 try{if(f.size>150000)throw Error('Sicherung ist zu groß.');const imported=readConfig(JSON.parse(await f.text()));
 if(!confirm(imported.boards.length+' Boards und '+imported.players.length+' Testprofile importieren? Bestehende Testdaten werden ersetzt.'))return;
 commit(event(imported,'Lokale JSON-Sicherung importiert.'),{replace:true});status('JSON-Sicherung importiert.');
 }catch(e){status('Import abgebrochen: '+e.message,true);}
};
$('reset').onclick=()=>{if(!confirm('Nur die lokalen Autodarts-Testdaten auf diesem Gerät löschen?'))return;try{localStorage.removeItem(STORAGE_KEY);storageOK=true;state=empty();render();storageStatus('Lokale Testkonfiguration zurückgesetzt.');status('Testdaten gelöscht. Ligadaten unverändert.');}catch(e){status('Lokaler Reset fehlgeschlagen.',true);}};
window.addEventListener('storage',e=>{if(e.key!==STORAGE_KEY)return;try{state=e.newValue?readConfig(JSON.parse(e.newValue)):empty();storageOK=true;render();storageStatus('Testkonfiguration von anderem Tab aktualisiert.');if($('editor').open)$('editor').close();}catch{storageOK=false;storageStatus('Änderung aus anderem Tab ungültig. Speicherung blockiert.',true);}});
render();
