// Maria Maria · funciona sem internet. Página: rede primeiro (sempre a versão nova), cópia guardada se cair.
const C="mm-v23",BASE=["./","./manifest.webmanifest","./icon-192.png","./arte/capa.webp","./arte/icones.webp"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(BASE)).catch(()=>{}));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("mm-")&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);
  if(u.hostname.endsWith("script.google.com")||u.hostname.endsWith("googleusercontent.com"))return;
  if(u.hostname==="fonts.googleapis.com"||u.hostname==="fonts.gstatic.com"){e.respondWith(caches.open(C).then(c=>c.match(r).then(m=>m||fetch(r).then(x=>{if(x.ok||x.type==="opaque")c.put(r,x.clone());return x}))));return}
  if(u.origin!==location.origin)return;
  // Página guardada pelo próprio endereço (sem ?mesa=...): antes tudo virava "./", e abrir o guia planilha/ trocava
  // a cópia offline do app pelo guia (sem internet, a equipe via o passo a passo no lugar do sistema).
  const k=r.mode==="navigate"?u.origin+u.pathname:r;
  e.respondWith(fetch(r).then(x=>{if(x.ok){const y=x.clone();caches.open(C).then(c=>c.put(k,y))}return x}).catch(()=>caches.match(k).then(m=>m||caches.match("./"))))});
