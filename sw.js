self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  if(event.request.mode==='navigate' && new URL(event.request.url).origin===self.location.origin){
    event.respondWith(fetch(event.request,{cache:'no-store'}));
  }
});

 // Existing navigation behavior is preserved. FCM uses this same service worker scope.
let forgePushReady=false;
self.addEventListener('message',event=>{
 if(event.data?.type==='FORGE_PUSH_STATUS'&&event.ports?.[0])event.ports[0].postMessage({forgePushReady});
});
// Handle only Forge notifications before FCM registers its own click handler.
const forgeRoutes=new Set(['test','attendance','beer','voting','results','achievements']);
function forgeClickTarget(notification){
 const data=notification.data||{};
 const tag=String(notification.tag||'');
 const match=/^forge-(test|attendance|beer|voting|results|achievements)-[a-zA-Z0-9_-]+$/.exec(tag);
 const route=data.forgeTest===true?'test':forgeRoutes.has(data.forgeRoute)?data.forgeRoute:match?.[1];
 if(!route)return null;
 const app=tag.endsWith('--admin')||data.forgeApp==='admin'?'admin':'player';
 return {route,app};
}
function forgeMainWindow(client){
 try{const u=new URL(client.url),scope=new URL(self.registration.scope);
 return u.origin===scope.origin&&(u.pathname===scope.pathname||u.pathname===scope.pathname+'index.html');}catch{return false;}
}
function forgeProbe(client){
 return new Promise(resolve=>{
  const channel=new MessageChannel(),done=value=>{clearTimeout(timer);channel.port1.close();resolve(value);};
  const timer=setTimeout(()=>done(null),350);
  channel.port1.onmessage=e=>done(e.data||null);
  try{client.postMessage({type:'FORGE_PUSH_WINDOW_PROBE'},[channel.port2]);}catch{done(null);}
 });
}
async function forgeOpenPush(target){
 const url=new URL('./',self.registration.scope);
 if(target.app==='admin')url.searchParams.set('app','admin');
 url.searchParams.set('notifications','1');url.searchParams.set('forgeRoute',target.route);
 const clients=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(forgeMainWindow);
 const windows=await Promise.all(clients.map(async client=>({client,state:await forgeProbe(client)})));
 // Only a positively identified standalone client takes priority over opening a
 // scoped URL. This avoids selecting an ordinary browser tab over a closed PWA.
 const installed=windows.find(x=>x.state?.standalone===true&&x.state?.app===target.app)
  ||windows.find(x=>x.state?.standalone===true&&x.state?.accountApp===target.app);
 if(installed){
  try{await installed.client.focus();installed.client.postMessage({type:'FORGE_PUSH_OPEN_ROUTE',route:target.route});return;}catch{/* use platform launch fallback */}
 }
 try{const opened=await self.clients.openWindow(url.href);if(opened){await opened.focus().catch(()=>{});return;}}catch{}
 // Last resort when platform does not allow opening a new window.
 const existing=windows.find(x=>x.state?.app===target.app)||windows[0];
 if(existing){await existing.client.navigate(url.href);await existing.client.focus();}
}
self.addEventListener('notificationclick',event=>{
 const target=forgeClickTarget(event.notification);if(!target)return;
 event.stopImmediatePropagation();event.notification.close();event.waitUntil(forgeOpenPush(target));
});
try{
 importScripts('https://www.gstatic.com/firebasejs/13.4.0/firebase-app-compat.js','https://www.gstatic.com/firebasejs/13.4.0/firebase-messaging-compat.js');
 firebase.initializeApp({apiKey:"AIzaSyDE7otX77vWRA7YVDfb4cSx0i7tdGau1ng",authDomain:"schmiededarter-the-forge.firebaseapp.com",projectId:"schmiededarter-the-forge",storageBucket:"schmiededarter-the-forge.firebasestorage.app",messagingSenderId:"4368833590",appId:"1:4368833590:web:d7cf5f8e745e2b6c528c97"});
 // FCM's notification payload is displayed automatically in the background.
 // No custom background display: that would produce duplicates.
 firebase.messaging().onBackgroundMessage(()=>{});forgePushReady=true;
}catch(e){console.warn('Forge push unavailable; navigation worker remains available.')}
