// Cada service worker só apaga as PRÓPRIAS versões velhas de cache.
// O site inteiro (/ascensao/, /comecar/, /lab37/, cardápios) é UMA origem no GitHub Pages: o CacheStorage é compartilhado.
// Antes: abrir o /lab37/ apagava o cache do app (e das fontes) e o app deixava de abrir offline; raiz e /comecar/ apagavam um ao outro.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/sw-caches-vizinhos.test.js
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const B=process.env.QA_URL||'http://127.0.0.1:8000/';const res=[];const ok=(n,c)=>{res.push([n,!!c]);};
const ROOT=path.join(__dirname,'..');
const nomeC=f=>{const m=fs.readFileSync(path.join(ROOT,f),'utf8').match(/const C="([^"]+)"/);return m&&m[1];};
const CASOS=[
  {nome:'raiz',sw:'sw.js',velho:'ascensao-v1'},
  {nome:'comecar',sw:'comecar/sw.js',velho:'ascensao-u-v1'},
  {nome:'lab37',sw:'lab37/sw.js',velho:'lab37-v0'},
];
const VIZINHOS=['ascensao-v1','ascensao-u-v1','lab37-v0','asc-fonts','cardapio-maria-v1'];
(async()=>{
const br=await chromium.launch();
for(const c of CASOS){
  const atual=nomeC(c.sw);ok(c.nome+': nome do cache encontrado ('+atual+')',!!atual);
  const ctx=await br.newContext({serviceWorkers:'allow'});
  await ctx.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  // página do mesmo site fora do app: cria os caches dos "vizinhos" e só então registra o SW
  await p.goto(B+'privacidade/');
  await p.evaluate(async(ns)=>{for(const n of ns){const k=await caches.open(n);await k.put('/marca-'+n,new Response('x'));}},VIZINHOS);
  const ativo=await p.evaluate(async(sw)=>{const r=await navigator.serviceWorker.register('/'+sw);const w=r.installing||r.waiting||r.active;
    if(w&&w.state!=='activated')await Promise.race([new Promise(s=>w.addEventListener('statechange',()=>{if(w.state==='activated')s();})),new Promise(s=>setTimeout(s,15000))]);
    return (r.active&&r.active.state)||'';},c.sw);
  ok(c.nome+': service worker ativo',ativo==='activated');
  await p.waitForTimeout(500);
  const ks=await p.evaluate(()=>caches.keys());
  ok(c.nome+': cache atual existe',ks.includes(atual));
  ok(c.nome+': apagou a própria versão velha ('+c.velho+')',!ks.includes(c.velho));
  for(const v of VIZINHOS.filter(v=>v!==c.velho))ok(c.nome+': NÃO apagou o cache vizinho '+v,ks.includes(v));
  ok(c.nome+': sem erro de página',errs.length===0);if(errs.length)console.log(errs);
  await ctx.close();
}
await br.close();
const bad=res.filter(r=>!r[1]);for(const [n,c] of res)console.log((c?'✓':'✗')+' '+n);
console.log(`\n${res.length-bad.length}/${res.length} passaram`);process.exit(bad.length?1:0);
})();
