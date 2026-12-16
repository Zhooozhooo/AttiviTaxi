const CACHE='attivitaxi-v7.0.6-kpi-r1';
const ASSETS=['./','./index.html','./styles.css','./shift-data.js','./test-data.js','./app.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./logo-attivitaxi.png','./turni-ufficiali-2026.pdf'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
  event.respondWith(fetch(event.request).then(response=>{const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(event.request,copy));return response;}).catch(()=>caches.match(event.request).then(hit=>hit||(event.request.mode==='navigate'?caches.match('./index.html'):Response.error()))));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(windows=>{
    const expenseId=event.notification.data?.expenseId;
    const existing=windows.find(client=>'focus' in client && new URL(client.url).origin===self.location.origin);
    if(existing)return existing.focus().then(client=>{if(expenseId)client.postMessage({type:'attivitaxi-open-expense',expenseId});});
    return clients.openWindow(expenseId?'./?expense='+encodeURIComponent(expenseId):'./');
  }));
});
