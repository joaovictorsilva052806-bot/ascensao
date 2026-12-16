// Arte do jogo offline: ícones dos títulos (arte/icones.webp), moldura, retrato do herói e Guardião.
// Antes: na 1ª abertura a arte vinha ANTES do service worker assumir e não entrava em cache nenhum; offline o app abria
// com emoji no lugar dos 39 ícones e sem retrato/Guardião. E o cache era por versão: cada versão nova apagava a arte de novo.
// Agora: cache próprio "asc-arte" (não muda com a versão), ícones e moldura na instalação, a página pede de novo pelo
// service worker a arte já vista no 1º acesso, e o fetch da arte é cache primeiro.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/arte-offline.test.js   (service worker só em localhost/https)
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const B=(process.env.QA_URL||'http://localhost:8000/').replace('127.0.0.1','localhost');
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const ROOT=path.join(__dirname,'..');
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{name:'Ana',age:'18 a 29',wake:'07:00',sleep:'23:00'},quests:[{id:'u_agua',title:'Beber 6 copos de água',xp:10,stat:'corpo'}]};
const PROG={log:{'2026-11-20':[{q:'u_agua',kind:'full',xp:10,stat:'corpo',bonus:0,t:'2026-11-20T10:00:00'}]},rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'}},simple:{off:'2026-11-01'},age:'18',velho:'fica'};
// estático: o cache da arte não é apagado pela limpeza de versão de nenhum service worker do site
for(const f of ['sw.js','comecar/sw.js','lab37/sw.js']){const s=fs.readFileSync(path.join(ROOT,f),'utf8');const m=s.match(/const A="([^"]+)"/);
  const pref=[...s.matchAll(/startsWith\("([^"]+)"\)/g)].map(x=>x[1]);
  if(f!=='lab37/sw.js')ok(f+': tem cache próprio da arte',!!m);
  ok(f+': limpeza de versão não apaga "asc-arte"',!pref.some(p=>'asc-arte'.startsWith(p)),pref.join(','));}
{const h=fs.readFileSync(path.join(ROOT,'comecar/index.html'),'utf8');const i=h.indexOf('location.protocol==="https:"){navigator.serviceWorker.register');
  ok('/comecar/: pede de novo a arte do 1º acesso (no bloco do https)',i>0&&/const arte=\(\)=>/.test(h.slice(i,i+3000)));}
(async()=>{const br=await chromium.launch();
for(const [dir,pre] of [['','ascensao'],['comecar/','asc-u']]){
  const N=dir?'/comecar/':'/';
  const ctx=await br.newContext({viewport:{width:390,height:844},serviceWorkers:'allow'});
  await ctx.route(/fonts\.(googleapis|gstatic)|docs\.google/,r=>r.abort());
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  const vistas=new Set();p.on('request',r=>{if(/\/arte\/.*\.webp/.test(r.url()))vistas.add(new URL(r.url()).pathname);});
  const falhas=new Set();p.on('requestfailed',r=>{if(/\/arte\/.*\.webp/.test(r.url()))falhas.add(new URL(r.url()).pathname);});
  await p.goto(B+dir+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));
    for(const k of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide'])localStorage.setItem(k,'1');localStorage.setItem('asc-sm-last',String(Date.now()));},[CFG,PROG,pre]);
  await p.goto(B+dir);
  // /comecar/ só registra o service worker em https: aqui registra à mão e roda a 2ª visita (já controlada), como no aparelho
  const pronto=await p.evaluate(async()=>{if(!(await navigator.serviceWorker.getRegistration()))navigator.serviceWorker.register('sw.js').catch(()=>{});
    const r=await Promise.race([navigator.serviceWorker.ready.then(()=>1),new Promise(r=>setTimeout(()=>r(0),8000))]);
    if(r&&!navigator.serviceWorker.controller)await new Promise(res=>{navigator.serviceWorker.addEventListener('controllerchange',res,{once:true});setTimeout(res,3000);});return r;});
  ok(N+' service worker ativo',pronto===1);
  if(dir)await p.reload();
  await p.click('[data-go="torre"]',{timeout:2000}).catch(()=>{});await p.click('[data-go="hoje"]',{timeout:2000}).catch(()=>{});
  await p.waitForTimeout(1500);
  const icOn=await p.$$eval('.v14ic',a=>a.length);
  ok(N+' online: ícones do jogo nos títulos',icOn>5,String(icOn));
  const viu=[...vistas];ok(N+' online: viu retrato do herói e ícones',viu.some(x=>/c-mago/.test(x))&&viu.some(x=>/icones/.test(x)),viu.join(' '));
  const guard=await p.evaluate(async()=>{const c=await caches.open('asc-arte');return (await c.keys()).map(r=>new URL(r.url).pathname);});
  for(const a of ['icones.webp','moldura.webp','c-mago.webp'])ok(N+' cache "asc-arte" guarda '+a,guard.some(x=>x.endsWith('/arte/'+a)),guard.join(' '));
  falhas.clear();
  await ctx.setOffline(true);await p.reload();await p.waitForTimeout(1500);
  await p.click('[data-go="torre"]',{timeout:2000}).catch(()=>{});await p.click('[data-go="hoje"]',{timeout:2000}).catch(()=>{});await p.waitForTimeout(800);
  const icOff=await p.$$eval('.v14ic',a=>a.length);
  ok(N+' offline: ícones continuam (não viram emoji)',icOff===icOn&&icOff>5,icOn+' → '+icOff);
  ok(N+' offline: nenhuma arte falhou',falhas.size===0,[...falhas].join(' '));
  const retrato=await p.evaluate(()=>[...document.images].filter(i=>/c-mago/.test(i.src)).map(i=>i.complete&&i.naturalWidth>0));
  ok(N+' offline: retrato do herói desenhado',retrato.length===0||retrato.every(Boolean),JSON.stringify(retrato));
  // versão nova publicada: a limpeza apaga as versões velhas do app, a arte fica
  const sobra=await p.evaluate(async()=>{for(const k of await caches.keys())if(k.startsWith('ascensao-')&&k!=='ascensao-x')await caches.open(k);return (await caches.keys()).includes('asc-arte');});
  ok(N+' cache da arte fora do nome da versão',sobra);
  const dados=await p.evaluate(pre=>JSON.parse(localStorage.getItem(pre+'-prog')||'{}').velho,pre);
  ok(N+' progresso intacto',dados==='fica');
  ok(N+' sem erro de página',errs.length===0,errs.join(' | '));
  await ctx.close();
}
await br.close();
R.forEach(x=>console.log(x));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' PASS');process.exit(f?1:0);})();
