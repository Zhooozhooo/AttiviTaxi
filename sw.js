const CACHE_NAME='attivitaxi-v6.0.6';
const FILES=["./", "index.html", "app.js", "styles.css", "shift-data.js", "test-data.js", "sw.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "logo-attivitaxi.png", "turni-ufficiali-2026.pdf"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('attivitaxi-')&&k!==CACHE_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))});
