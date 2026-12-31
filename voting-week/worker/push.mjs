// FCM HTTP v1 only. There is deliberately no multicast or scheduled push in this module.
export const PROJECT='schmiededarter-the-forge';
const OAUTH='https://oauth2.googleapis.com/token';
const FCM='https://fcm.googleapis.com/v1/projects/'+PROJECT+'/messages:send';
const WEB_URL='https://handerslanger.github.io/Schmiededarter-The-Forge/';
const b64url=bytes=>btoa(String.fromCharCode(...bytes)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
const encodeJson=o=>b64url(new TextEncoder().encode(JSON.stringify(o)));
export const validDeviceId=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
export const validFcmToken=x=>typeof x==='string'&&x.length>=40&&x.length<=4096&&/^[A-Za-z0-9_.:\-]+$/.test(x);
export async function deviceId(token){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token)))].map(b=>b.toString(16).padStart(2,'0')).join('')}
export function pushConfig(env){
 let account=null;try{account=JSON.parse(env.FORGE_FCM_SERVICE_ACCOUNT||'null')}catch{}
 const vapid=String(env.FORGE_FCM_VAPID_KEY||'').trim();
 const enabled=env.FORGE_PUSH_TEST_ENABLED==='true'&&/^[A-Za-z0-9_-]{87}$/.test(vapid)&&account?.project_id===PROJECT&&typeof account.client_email==='string'&&account.client_email.endsWith('.gserviceaccount.com')&&typeof account.private_key==='string'&&account.private_key.includes('-----BEGIN PRIVATE KEY-----');
 return {enabled:!!enabled,vapidKey:enabled?vapid:null};
}
export class PushError extends Error{constructor(code){super(code);this.code=code}}
export function createPushDelivery({fetcher=fetch,now=()=>Date.now()}={}){
 let cache=null;
 async function accessToken(env){
  if(!pushConfig(env).enabled)throw new PushError('not-configured');
  const account=JSON.parse(env.FORGE_FCM_SERVICE_ACCOUNT),at=Math.floor(now()/1000);
  const identity=account.client_email+':'+(account.private_key_id||'');
  if(cache?.identity===identity&&cache.until>at)return cache.token;
  let assertion;
  try{
   const pem=account.private_key.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,'');
   const key=await crypto.subtle.importKey('pkcs8',Uint8Array.from(atob(pem),c=>c.charCodeAt(0)),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
   const body=encodeJson({alg:'RS256',typ:'JWT'})+'.'+encodeJson({iss:account.client_email,scope:'https://www.googleapis.com/auth/firebase.messaging',aud:OAUTH,iat:at,exp:at+3600});
   assertion=body+'.'+b64url(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,new TextEncoder().encode(body))));
  }catch{throw new PushError('credential-invalid')}
  const res=await fetcher(OAUTH,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion}).toString()});
  let data;try{data=await res.json()}catch{throw new PushError('oauth-failed')}
  if(!res.ok||typeof data.access_token!=='string')throw new PushError('oauth-failed');
  cache={identity,token:data.access_token,until:at+Math.max(0,Number(data.expires_in||0)-120)};return cache.token;
 }
 async function sendTest(env,token,tag,targetApp='player'){
  const access=await accessToken(env);
  const app=targetApp==='admin'?'admin':'player';
  const noticeTag=app==='admin'?tag+'--admin':tag;
  const link=WEB_URL+(app==='admin'?'?app=admin&notifications=1':'?notifications=1');
  const message={token,notification:{title:'THE FORGE · Push-Test 🔔',body:'Die Schmiede hat dich erreicht! Dein persönlicher Push-Test ist angekommen.'},data:{kind:'forge-push-test',tag:noticeTag,forgeRoute:'test',forgeApp:app},webpush:{headers:{TTL:'120',Urgency:'high'},notification:{icon:WEB_URL+'forge-push-icon.png',badge:WEB_URL+'forge-push-badge.png',tag:noticeTag},fcm_options:{link}}};
  const res=await fetcher(FCM,{method:'POST',headers:{Authorization:'Bearer '+access,'Content-Type':'application/json'},body:JSON.stringify({message})});
  let data;try{data=await res.json()}catch{throw new PushError('fcm-failed')}
  if(res.ok&&typeof data.name==='string')return {accepted:true};
  if(data?.error?.details?.some(d=>d.errorCode==='UNREGISTERED'))throw new PushError('unregistered');
  if(res.status===401){cache=null;throw new PushError('credential-invalid')}
  if(res.status===403)throw new PushError('fcm-permission');
  throw new PushError('fcm-failed');
 }
 async function sendNotice(env,token,job){
  if(env.FORGE_AUTO_NOTIFY_ENABLED!=='true'||!['attendance','beer','voting','results'].includes(job.category)||job.category==='voting'&&env.FORGE_VOTING_NOTIFY_ENABLED!=='true'||job.category==='results'&&env.FORGE_RESULTS_NOTIFY_ENABLED!=='true')throw new PushError('not-configured');
  const access=await accessToken(env),tag='forge-'+job.category+'-'+job.id;
  const message={token,notification:{title:job.title,body:job.body},data:{kind:'forge-notification',forgeRoute:job.category,forgeApp:'player',tag},webpush:{headers:{TTL:'300',Urgency:'normal'},notification:{icon:WEB_URL+'forge-push-icon.png',badge:WEB_URL+'forge-push-badge.png',tag},fcm_options:{link:WEB_URL+'?notifications=1&forgeRoute='+job.category}}};
  const res=await fetcher(FCM,{method:'POST',headers:{Authorization:'Bearer '+access,'Content-Type':'application/json'},body:JSON.stringify({message})});
  let data;try{data=await res.json()}catch{throw new PushError('fcm-failed')}
  if(res.ok&&typeof data.name==='string')return {accepted:true};
  if(data?.error?.details?.some(d=>d.errorCode==='UNREGISTERED'))throw new PushError('unregistered');
  if(res.status===401)cache=null;
  throw new PushError('fcm-failed');
 }
 return {sendTest,sendNotice};
}
