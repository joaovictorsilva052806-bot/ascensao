// Abrir o app não espera a rede quando a página já está guardada.
// Antes: toda abertura ia primeiro à rede e só caía no cache após 3,5 s sem resposta. Com internet fraca o app
// demorava até 3,5 s para aparecer, e online baixava de novo a página inteira (1,4 MB) antes de mostrar qualquer coisa.
// Agora: a página guardada no cache do próprio SW abre na hora e a versão nova baixa por trás (vale na próxima abertura).
// Teste sem navegador: roda sw.js e comecar/sw.js num service worker de mentira (Node). Antes da mudança: 8 de 12 falhavam.
// Rode com: node qa/sw-abre-na-hora.test.js
const fs=require('fs'),path=require('path'),vm=require('vm');
const res=[];const ok=(n,c,d)=>{res.push([n,!!c]);console.log((c?'PASS ':'FAIL ')+n+(c||!d?'':' · '+d));};
const ORIG='https://exemplo.test';
function montar(arq,base){
  const store={};const handlers={};const redeLog=[];let redeAtraso=0,redeFalha=false,corpoRede='nova';
  const cacheDe=n=>{store[n]=store[n]||new Map();const m=store[n];return {
    match:async k=>m.get(typeof k==='string'?k:k.url),put:async(k,r)=>{m.set(typeof k==='string'?k:k.url,r);},addAll:async()=>{}};};
  const caches={open:async n=>cacheDe(n),keys:async()=>Object.keys(store),delete:async n=>delete store[n],
    match:async(k)=>{for(const n in store){const r=store[n].get(typeof k==='string'?k:k.url);if(r)return r;}}};
  class Resp{constructor(b,o={}){this.body=b;this.ok=(o.status||200)<400;this.redirected=false;}clone(){return new Resp(this.body);}static error(){return new Resp('erro',{status:500});}}
  const fetch=req=>{redeLog.push(req.url);return new Promise((ok,no)=>setTimeout(()=>redeFalha?no(new Error('sem rede')):ok(new Resp(corpoRede)),redeAtraso));};
  const self={addEventListener:(t,f)=>{handlers[t]=f;},skipWaiting(){},clients:{claim(){},matchAll:async()=>[]}};
  const ctx={self,caches,fetch,Response:Resp,URL,setTimeout,clearTimeout,Promise,importScripts(){},location:{origin:ORIG}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..',arq),'utf8'),ctx);
  const C=fs.readFileSync(path.join(__dirname,'..',arq),'utf8').match(/const C="([^"]+)"/)[1];
  async function navegar(url,mode='navigate'){let resp,espera=[];const ini=Date.now();
    handlers.fetch({request:{url,method:'GET',mode},respondWith:p=>{resp=p;},waitUntil:p=>espera.push(p)});
    const r=await resp;return {r,ms:Date.now()-ini,fim:()=>Promise.all(espera)};}
  return {C,store,cacheDe,redeLog,navegar,set:(o)=>{if('atraso' in o)redeAtraso=o.atraso;if('falha' in o)redeFalha=o.falha;if('corpo' in o)corpoRede=o.corpo;}};
}
(async()=>{
for(const [arq,base] of [['sw.js','/ascensao/'],['comecar/sw.js','/ascensao/comecar/']]){
  const t=arq+': ';
  // 1) página guardada + rede lenta (2 s): abre na hora com a cópia guardada
  let S=montar(arq,base);await S.cacheDe(S.C).put(ORIG+base,{body:'guardada',ok:true,clone(){return this;}});
  S.set({atraso:2000,corpo:'nova'});
  let n=await S.navegar(ORIG+base+'?src=pwa');
  ok(t+'abre com a página guardada',n.r&&n.r.body==='guardada','veio: '+(n.r&&n.r.body));
  ok(t+'abre em menos de 300 ms com rede lenta',n.ms<300,n.ms+' ms');
  await n.fim();
  ok(t+'versão nova baixada por trás fica guardada para a próxima abertura',(await S.cacheDe(S.C).match(ORIG+base)).body==='nova');
  // 2) página guardada + sem internet: abre igual
  S.set({falha:true,atraso:0});n=await S.navegar(ORIG+base);await n.fim();
  ok(t+'sem internet abre a cópia guardada na hora',n.r&&n.r.body==='nova'&&n.ms<300,(n.r&&n.r.body)+' '+n.ms+' ms');
  // 3) sem cópia desta página (ex.: /privacidade/): vai à rede, não troca pela página do app
  S=montar(arq,base);await S.cacheDe(S.C).put(ORIG+base,{body:'app',ok:true,clone(){return this;}});
  S.set({atraso:10,corpo:'privacidade'});n=await S.navegar(ORIG+base+'privacidade/');
  ok(t+'página sem cópia vem da rede (não mostra o app no lugar)',n.r&&n.r.body==='privacidade',n.r&&n.r.body);
  // 4) cópia guardada por OUTRO app (cache vizinho) não é usada
  S=montar(arq,base);await S.cacheDe('lab37-v0').put(ORIG+base,{body:'vizinho',ok:true,clone(){return this;}});
  S.set({atraso:10,corpo:'rede'});n=await S.navegar(ORIG+base);
  ok(t+'não abre cópia do cache de outro app',n.r&&n.r.body==='rede',n.r&&n.r.body);
}
const f=res.filter(r=>!r[1]).length;console.log((res.length-f)+'/'+res.length+' PASS');process.exit(f?1:0);
})().catch(e=>{console.error('FAIL erro',e);process.exit(1);});
