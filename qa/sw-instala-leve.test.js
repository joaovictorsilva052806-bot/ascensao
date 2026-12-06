// O service worker baixa a página do app UMA vez na instalação (antes: "./" e "index.html", o mesmo 1,3 MB duas vezes a cada versão nova).
// E continua abrindo offline por "./" e por "index.html" (o fetch cai no "./" quando é navegação).
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/sw-instala-leve.test.js
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const B=process.env.QA_URL||'http://127.0.0.1:8000/';const res=[];const ok=(n,c)=>{res.push([n,!!c]);};
const ROOT=path.join(__dirname,'..');
(async()=>{
for(const [nome,sw] of [['raiz','sw.js'],['comecar','comecar/sw.js']]){
  const src=fs.readFileSync(path.join(ROOT,sw),'utf8');const m=src.match(/const FILES=(\[[^\]]*\])/);
  const files=m?JSON.parse(m[1]):[];
  ok(nome+': lista FILES encontrada',files.length>0);
  ok(nome+': precache tem "./"',files.includes('./'));
  ok(nome+': precache NÃO baixa index.html de novo',!files.includes('index.html'));
  ok(nome+': sem arquivo repetido',new Set(files).size===files.length);
}
const br=await chromium.launch();
for(const [nome,dir,marca] of [['raiz','','ascensao-v'],['comecar','comecar/','ascensao-u-v']]){
  const ctx=await br.newContext({viewport:{width:390,height:844},serviceWorkers:'allow'});
  await ctx.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());
  await ctx.addInitScript(()=>{try{localStorage.setItem('asc-u-tele','{"asked":1}');localStorage.setItem('ascensao-tele','{"asked":1}');}catch(e){}});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  let html=0;ctx.on('request',r=>{if(!r.serviceWorker())return;const u=new URL(r.url());const sc=new URL(B+dir).pathname;if(u.pathname===sc||u.pathname===sc+'index.html')html++;});
  await p.goto(B+dir);
  const pronto=await p.evaluate(async()=>{/* /comecar/ só registra em https: registra aqui como o app faz */if(!(await navigator.serviceWorker.getRegistration()))navigator.serviceWorker.register('sw.js').catch(()=>{});const r=await Promise.race([navigator.serviceWorker.ready.then(()=>1),new Promise(s=>setTimeout(()=>s(0),15000))]);return r;});
  ok(nome+': service worker ativo',pronto===1);
  await p.waitForTimeout(800);
  const keys=await p.evaluate(async(mk)=>{const ks=await caches.keys();const k=ks.find(x=>x.startsWith(mk));if(!k)return null;const c=await caches.open(k);return (await c.keys()).map(r=>new URL(r.url).pathname);},marca);
  ok(nome+': cache do app criado',Array.isArray(keys)&&keys.length>0);
  ok(nome+': página guardada para offline',keys&&keys.some(k=>k.endsWith('/'+dir)||k===new URL(B+dir).pathname));
  ok(nome+': instalação baixou a página 1 vez só (vieram '+html+')',html===1);
  await ctx.setOffline(true);
  for(const alvo of ['','index.html']){
    const r=await p.goto(B+dir+alvo).catch(e=>null);await p.waitForTimeout(600);
    const tem=await p.evaluate(()=>!!document.querySelector('#streak,#q_perm,#heroAv,.wrap')).catch(()=>false);
    ok(nome+': offline abre '+(alvo||'./'),r&&r.ok()&&tem);
  }
  ok(nome+': sem erro de página',errs.length===0);if(errs.length)console.log(errs);
  await ctx.close();
}
await br.close();
let f=0;for(const [n,c] of res){console.log((c?'PASS':'FAIL')+' '+n);if(!c)f++;}
console.log(`${res.length-f}/${res.length}`);process.exit(f?1:0);})();
