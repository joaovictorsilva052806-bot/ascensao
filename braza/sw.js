// BRAZA mudou de endereço: este service worker se desliga e limpa só os caches da BRAZA.
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("braza-")).map(x=>caches.delete(x)))).then(()=>self.registration.unregister()));});
