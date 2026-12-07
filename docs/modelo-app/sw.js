// ★ Troque o número a cada versão publicada, senão o usuário fica preso na versão velha.
const C="modelo-v1";const FILES=["./","manifest.webmanifest","icon.svg"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)));self.skipWaiting();});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("modelo-")&&k!==C).map(k=>caches.delete(k)))));self.clients.claim();});
// Rede primeiro, sem travar: se a rede não responder em 3,5 s (internet fraca), abre do cache.
self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;const u=new URL(e.request.url);if(u.origin!==location.origin)return;
  const doCache=()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==="navigate"?caches.match("./"):undefined));
  const rede=fetch(e.request).then(r=>{if(r&&r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));}return r;});
  e.respondWith(new Promise(res=>{let ok=false;const t=setTimeout(()=>doCache().then(r=>{if(r&&!ok){ok=true;res(r);}}),3500);
    rede.then(r=>{if(!ok){ok=true;clearTimeout(t);res(r);}}).catch(()=>doCache().then(r=>{if(!ok){ok=true;clearTimeout(t);res(r||Response.error());}}));}));});
