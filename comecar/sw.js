const C="ascensao-u-v1088";const A="asc-arte";const FILES=["./","manifest.webmanifest","../icon-192.png","../icon-512.png","../icon-180.png","../fonts/inter.woff2","../fonts/hud.woff2","../fonts/chakra-500.woff2","../fonts/chakra-600.woff2","../fonts/chakra-700.woff2","../fonts/jbmono.woff2","../arte/abertura-logo.webp","../arte/torre.webp"];
// a página entra só como "./": "index.html" era o MESMO arquivo baixado 2x a cada versão (offline: navegação para index.html cai no "./" abaixo)
try{importScripts("../sw-push.js");}catch(e){} // aviso diário com o app fechado (Web Push)
// arte do jogo (ícones, moldura, retrato do herói, Guardiões) num cache próprio que NÃO muda a cada versão:
// antes ela só entrava no cache da versão quando já havia service worker, então a 1ª abertura offline (e a 1ª depois de cada versão nova) vinha sem ícones nem retrato.
self.addEventListener("install",e=>{e.waitUntil(Promise.all([caches.open(C).then(c=>c.addAll(FILES)),caches.open(A).then(c=>c.addAll(["../arte/icones.webp","../arte/moldura.webp"])).catch(()=>{})]));self.skipWaiting();});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C&&k.startsWith("ascensao-u-v")).map(k=>caches.delete(k)))));self.clients.claim();});
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET")return;
  // fontes do Google: cache primeiro e atualiza por trás (carrega instantâneo e funciona offline)
  if(u.host==="fonts.googleapis.com"||u.host==="fonts.gstatic.com"){e.respondWith(caches.open("asc-fonts").then(c=>c.match(e.request).then(hit=>{const net=fetch(e.request).then(r=>{if(r&&(r.ok||r.type==="opaque"))c.put(e.request,r.clone());return r;}).catch(()=>hit);return hit||net;})));return;}
  if(u.origin!==location.origin)return;
  if(/\/arte\/[^/]+(\/[^/]+)?\.webp$/.test(u.pathname)){e.respondWith(caches.open(A).then(c=>c.match(e.request,{ignoreSearch:true}).then(h=>h||caches.match(e.request,{ignoreSearch:true})).then(hit=>{const net=fetch(e.request).then(r=>{if(r&&r.ok)c.put(e.request,r.clone());return r;}).catch(()=>hit||Response.error());return hit||net;})));return;} // arte: cache primeiro, atualiza por trás
  // rede primeiro, mas sem travar: se a rede não responder em 3,5 s, abre do cache (internet fraca)
  const fromCache=()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==="navigate"?caches.match("./",{ignoreSearch:true}):undefined));
  const rede=()=>{const net=fetch(e.request).then(r=>{if(r&&r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));}return r;});
  return new Promise(res=>{let done=false;const t=setTimeout(()=>fromCache().then(r=>{if(r&&!done){done=true;res(r);}}),3500);
    net.then(r=>{if(!done){done=true;clearTimeout(t);res(r);}}).catch(()=>fromCache().then(r=>{if(!done){done=true;clearTimeout(t);res(r||Response.error());}}));});};
  // abrir o app: a página já guardada NESTE cache abre na hora (sem esperar a rede) e a versão nova baixa por trás,
  // valendo na próxima abertura. Sem cópia exata desta página (1ª visita, /privacidade/ etc.), segue o caminho de rede acima.
  if(e.request.mode==="navigate"){const k=u.origin+u.pathname;const hitP=caches.open(C).then(c=>c.match(k)).catch(()=>undefined);
    e.respondWith(hitP.then(hit=>hit||rede()));
    e.waitUntil(hitP.then(hit=>{if(hit)return fetch(e.request).then(r=>{if(r&&r.ok&&!r.redirected)return caches.open(C).then(c=>c.put(k,r));}).catch(()=>{});}));return;}
  e.respondWith(rede());});
// toque no aviso local (ranking do dia / desafio da noite): abre ou traz o app para frente
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(cs=>{for(const c of cs)if("focus" in c)return c.focus();return self.clients.openWindow("./");}));});
