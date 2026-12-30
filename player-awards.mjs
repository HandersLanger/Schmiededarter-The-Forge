// THE FORGE – private PDF certificates; no files are published in GitHub.
export const awardKey=n=>{const k=String(n||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();return ({toni:'sheriff',tobi:'twobeers',brocki:'brocksen'}[k]||k)};
export const AWARD_PART_SIZE=480000;
export const AWARD_MAX_PDF=4000000;
export const awardIdValid=id=>typeof id==='string'&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(id);
export const awardYearValid=year=>typeof year==='string'&&/^20\d\d$/.test(year);
export const awardPreviewValid=p=>typeof p==='string'&&p.length<=450000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(p);
export function awardDecode(base64){
 if(typeof base64!=='string'||base64.length>AWARD_MAX_PDF||base64.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(base64))throw Error('Ungültige PDF-Daten.');
 const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
 if(new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-')throw Error('Datei ist kein PDF.');
 return bytes;
}
export async function awardDigest(bytes){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')}
export function awardParts(pdf){const parts=[];for(let i=0;i<pdf.length;i+=AWARD_PART_SIZE)parts.push(pdf.slice(i,i+AWARD_PART_SIZE));return parts}
export async function awardBundleValidate(bundle){
 if(bundle?.format!=='forge-awards-v1'||!awardYearValid(bundle.year)||!Array.isArray(bundle.items)||!bundle.items.length||bundle.items.length>60)throw Error('Ungültiges Urkundenpaket.');
 const seen=new Set();
 for(const x of bundle.items){
  if(typeof x.name!=='string'||!x.name.trim()||x.name.length>60||typeof x.title!=='string'||!x.title.trim()||x.title.length>160||!awardIdValid(x.id)||!awardPreviewValid(x.preview)||!(/^[a-f0-9]{64}$/.test(x.sha256||'')))throw Error('Ungültige Urkunde.');
  const key=awardKey(x.name)+'|'+x.id;if(seen.has(key))throw Error('Urkunde mehrfach enthalten: '+x.name);seen.add(key);
  if(await awardDigest(awardDecode(x.pdf))!==x.sha256)throw Error('PDF-Prüfsumme stimmt nicht: '+x.name);
 }
 return bundle;
}
export function awardMatch(items,profiles){
 return items.map(x=>{const matches=profiles.filter(p=>awardKey(p.nickname)===awardKey(x.name));return {item:x,profile:matches.length===1?matches[0]:null,reason:matches.length>1?'Mehrere passende Profile':'Kein passendes Profil'}});
}

const tourNum=n=>Number.isFinite(Number(n))?Number(n):0;
function tourPoints(r,year){return Number(year)>=2027?tourNum(r.wins)+3*tourNum(r.dayWins)+5*tourNum(r.monthWins):r.originalPoints!=null?tourNum(r.originalPoints):tourNum(r.points??(tourNum(r.wins)+3*tourNum(r.dayWins)+5*tourNum(r.monthWins)))}
function tourRate(r){return r.games>0?r.wins/r.games:null}
function tourTotal(rows){if(!rows.length)return null;const t={games:0,wins:0,dayWins:0,monthWins:0,points:0};for(const r of rows){for(const k of ['games','wins','dayWins','monthWins'])t[k]+=tourNum(r[k]);t.points+=tourPoints(r,r.y)}t.losses=Math.max(0,t.games-t.wins);t.rate=tourRate(t);return t}
export function forgeTourMetrics(rows,sets,year,name){
 const total=tourTotal(rows);if(!total)return null;
 const roster=new Map();for(const set of sets)for(const r of set.rows){const key=awardKey(r.name);if(!key)continue;const list=roster.get(key)||[];list.push({...r,y:set.year});roster.set(key,list)}
 const compare=[...roster.values()].map(tourTotal).filter(Boolean);
 const explicit=year!=='all'?(rows[0].originalRank??rows[0].rank):null;
 total.rank=Number(explicit)>0?Number(explicit):1+compare.filter(x=>x.points>total.points||x.points===total.points&&(x.rate??-1)>(total.rate??-1)).length;
 return total;
}
export function forgeTourValue(row,key){const n=row?.[key];if(n==null||!Number.isFinite(n))return '—';return key==='rate'?(n*100).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1})+' %':n.toLocaleString('de-DE')}
