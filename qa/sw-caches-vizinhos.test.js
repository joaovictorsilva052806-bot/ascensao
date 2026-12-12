// Cada service worker só apaga as PRÓPRIAS versões velhas de cache.
// O site inteiro (/ascensao/, /comecar/, /lab37/, cardápios, /braza/) é UMA origem no GitHub Pages: o CacheStorage é compartilhado.
// Antes: abrir o /lab37/ apagava o cache do app (e das fontes) e o app deixava de abrir offline; raiz e /comecar/ apagavam um ao outro.
// 07/12 16h23: a lista de service workers era fixa (raiz, /comecar/, /lab37/); o do Maria Maria (#437), o da BRAZA (#438/#439)
// e o do modelo de app nasceram sem cobertura. Agora o teste acha TODO sw.js do repositório sozinho: app novo já nasce vigiado.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/sw-caches-vizinhos.test.js
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const B=process.env.QA_URL||'http://127.0.0.1:8000/';const res=[];const ok=(n,c)=>{res.push([n,!!c]);};
const ROOT=path.join(__dirname,'..');
const nomeC=f=>{const m=fs.readFileSync(path.join(ROOT,f),'utf8').match(/const C="([^"]+)"/);return m&&m[1];};
// todo sw.js do repositório (fora de node_modules, nativo/ e pastas ocultas)
const acha=(d,o=[])=>{for(const e of fs.readdirSync(path.join(ROOT,d),{withFileTypes:true})){if(/^(\.|node_modules$|nativo$)/.test(e.name))continue;
  const r=d?d+'/'+e.name:e.name;if(e.isDirectory())acha(r,o);else if(e.name==='sw.js')o.push(r);}return o;};
const prefixo=f=>{const c=nomeC(f);if(c)return c.replace(/\d+$/,'');const m=fs.readFileSync(path.join(ROOT,f),'utf8').match(/startsWith\("([^"]+)"\)/);return m&&m[1];};
const CASOS=acha('').sort().map(sw=>({nome:path.dirname(sw)==='.'?'raiz':path.dirname(sw),sw,atual:nomeC(sw),pre:prefixo(sw)}));
for(const c of CASOS)c.velho=(c.pre||'?')+'0';
const CONHECIDOS=['sw.js','comecar/sw.js','lab37/sw.js','cardapio/maria-maria/sw.js','braza/sw.js','docs/modelo-app/sw.js'];
ok('acha os '+CONHECIDOS.length+' service workers conhecidos ('+CASOS.map(c=>c.sw).join(', ')+')',CONHECIDOS.every(k=>CASOS.some(c=>c.sw===k)));
for(const c of CASOS)ok(c.nome+': tem prefixo próprio de cache ('+c.pre+')',!!c.pre);
// prefixos não podem se sobrepor (ex.: "ascensao-v" x "ascensao-u-v" ok; "asc" engoliria os outros)
for(const a of CASOS)for(const b of CASOS)if(a!==b&&a.pre&&b.pre)ok(a.nome+' x '+b.nome+': prefixos não se engolem',!b.pre.startsWith(a.pre)&&!(b.atual||'').startsWith(a.pre));
(async()=>{
const br=await chromium.launch();
for(const c of CASOS){
  const atual=c.atual;if(atual)ok(c.nome+': nome do cache encontrado ('+atual+')',true);
  // vizinhos = caches de TODOS os outros apps (versão atual e velha) + fontes compartilhadas
  const VIZINHOS=['asc-fonts',...CASOS.filter(o=>o!==c).flatMap(o=>[o.velho,o.atual].filter(Boolean))];
  const ctx=await br.newContext({serviceWorkers:'allow'});
  await ctx.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  // página do mesmo site fora do app: cria os caches dos "vizinhos" e só então registra o SW
  await p.goto(B+'privacidade/');
  await p.evaluate(async(ns)=>{for(const n of ns){const k=await caches.open(n);await k.put('/marca-'+n,new Response('x'));}},[...VIZINHOS,c.velho]);
  const ativo=await p.evaluate(async(sw)=>{const r=await navigator.serviceWorker.register('/'+sw);const w=r.installing||r.waiting||r.active;
    if(w&&w.state!=='activated')await Promise.race([new Promise(s=>w.addEventListener('statechange',()=>{if(w.state==='activated')s();})),new Promise(s=>setTimeout(s,15000))]);
    return (r.active&&r.active.state)||'';},c.sw);
  ok(c.nome+': service worker ativo',ativo==='activated'||(!atual&&ativo!=='redundant'));
  await p.waitForTimeout(500);
  const ks=await p.evaluate(()=>caches.keys());
  if(atual)ok(c.nome+': cache atual existe',ks.includes(atual));
  ok(c.nome+': apagou a própria versão velha ('+c.velho+')',!ks.includes(c.velho));
  for(const v of VIZINHOS.filter(v=>v!==c.velho))ok(c.nome+': NÃO apagou o cache vizinho '+v,ks.includes(v));
  ok(c.nome+': sem erro de página',errs.length===0);if(errs.length)console.log(errs);
  await ctx.close();
}
await br.close();
const bad=res.filter(r=>!r[1]);for(const [n,c] of res)console.log((c?'✓':'✗')+' '+n);
console.log(`\n${res.length-bad.length}/${res.length} passaram`);process.exit(bad.length?1:0);
})();
