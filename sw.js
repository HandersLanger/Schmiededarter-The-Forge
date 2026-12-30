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
// A foreground push is displayed by the app via showNotification; its click opens the inbox.
self.addEventListener('notificationclick',event=>{
 if(event.notification.data?.forgeTest!==true)return;
 event.stopImmediatePropagation();event.notification.close();
 const target=new URL('./?notifications=1',self.registration.scope).href;
 event.waitUntil((async()=>{const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});const client=windows.find(c=>c.url.startsWith(self.registration.scope));if(client){await client.navigate(target);await client.focus()}else await self.clients.openWindow(target)})());
});
try{
 importScripts('https://www.gstatic.com/firebasejs/13.4.0/firebase-app-compat.js','https://www.gstatic.com/firebasejs/13.4.0/firebase-messaging-compat.js');
 firebase.initializeApp({apiKey:"AIzaSyDE7otX77vWRA7YVDfb4cSx0i7tdGau1ng",authDomain:"schmiededarter-the-forge.firebaseapp.com",projectId:"schmiededarter-the-forge",storageBucket:"schmiededarter-the-forge.firebasestorage.app",messagingSenderId:"4368833590",appId:"1:4368833590:web:d7cf5f8e745e2b6c528c97"});
 // FCM's notification payload is displayed automatically in the background.
 // No custom background display: that would produce duplicates.
 firebase.messaging().onBackgroundMessage(()=>{});forgePushReady=true;
}catch(e){console.warn('Forge push unavailable; navigation worker remains available.')}
