// Link quebrado: o GitHub Pages mostrava a página de erro dele (em inglês, sem saída) para qualquer endereço errado,
// como "/ascensao/começar/", "/ascensao/Convite" ou um link do WhatsApp cortado. Agora o 404.html do app:
// 1) corrige sozinho maiúscula, acento e apelidos ("começar", "entrar") e leva para a página certa, guardando ?código e #código;
// 2) sem palpite, mostra 1 botão grande "Abrir o Ascension" (44px+, contraste AA, sem erro de console, sem gravar nada).
// Simula o Pages: tudo em /ascensao/ vem do servidor local; endereço que não existe recebe o 404.html com status 404.
// Rode com: python3 -m http.server 8000 & node qa/pagina-404.test.js
const fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const B=process.env.QA_URL||'http://localhost:8000';const P=B+'/ascensao';const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const ROOT=path.join(__dirname,'..');
async function pages(ctx){await ctx.route(P+'/**',async route=>{const u=new URL(route.request().url());const local=B+u.pathname.replace(/^\/ascensao/,'')+u.search;
  const res=await route.fetch({url:local}).catch(()=>null);
  if(res&&res.status()!==404)return route.fulfill({response:res});
  const f=path.join(ROOT,'404.html');
  if(fs.existsSync(f))return route.fulfill({status:404,contentType:'text/html; charset=utf-8',body:fs.readFileSync(f)});
  return route.fulfill({status:404,contentType:'text/html',body:'<!doctype html><title>404</title><h1>404</h1><p>File not found</p>'});});}
(async()=>{const b=await chromium.launch();
for(const [nome,vp,rm] of [['celular',{width:390,height:844},'no-preference'],['celular reduce',{width:390,height:844},'reduce'],['pequeno',{width:320,height:568},'no-preference'],['desktop',{width:1280,height:800},'no-preference']]){
  const c=await b.newContext({viewport:vp,reducedMotion:rm,timezoneId:'America/Sao_Paulo'});await pages(c);
  await c.addInitScript(()=>{if(location.pathname.includes('/comecar/')&&!localStorage.getItem('asc-u-tele'))localStorage.setItem('asc-u-tele','{"asked":1}');});
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/ERR_TUNNEL|ERR_PROXY|Failed to load resource|vibrate/.test(m.text()))errs.push(m.text());});
  const vai=async(de,para,txt)=>{await p.goto(P+de).catch(()=>{});await p.waitForURL(u=>u.href===P+para,{timeout:6000}).catch(()=>{});
    ok(nome+': '+txt,p.url()===P+para,'foi para '+p.url());};
  await vai('/Comecar/','/comecar/','"/Comecar/" leva para /comecar/');
  await vai('/come%C3%A7ar/?c=ABC12#t=k9','/comecar/?c=ABC12#t=k9','"/começar/?c=…#…" leva para /comecar/ guardando o código');
  await vai('/Convite','/convite/','"/Convite" leva para /convite/');
  await vai('/entrar','/comecar/','apelido "/entrar" leva para /comecar/');
  await vai('/comecar/pagina-velha.html','/comecar/','"/comecar/pagina-velha.html" volta para /comecar/');
  await vai('/Cardapio/Hot-Point/','/cardapio/hot-point/','"/Cardapio/Hot-Point/" acerta a letra do cardápio');
  // sem palpite: fica na página de erro, sem laço, com 1 botão grande
  for(const ruim of ['/nada-aqui','/cardapio/nao-existe/']){
    await p.goto(P+ruim);await p.evaluate(()=>localStorage.clear());const r=await p.reload();await p.waitForTimeout(1200);
    ok(nome+': "'+ruim+'" responde 404 e não fica pulando de página',r.status()===404&&p.url()===P+ruim,r.status()+' '+p.url());
    const info=await p.evaluate(()=>{const a=document.getElementById('abrir');const h=document.querySelector('h1');if(!a||!h)return null;
      const bb=a.getBoundingClientRect();const parse=s=>s.match(/[\d.]+/g).map(Number);
      const lum=([r,g,b])=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
      const cr=(x,y)=>{const a=lum(x),b=lum(y);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
      const cs=getComputedStyle(a),bg=parse(getComputedStyle(document.querySelector('main')).backgroundColor);
      const txt=[...document.querySelectorAll('main p,main h1,main a')].map(e=>cr(parse(getComputedStyle(e).color),e===a?parse(cs.backgroundColor):bg));
      return {href:a.getAttribute('href'),h:bb.height,w:bb.width,dentro:bb.bottom<=innerHeight,titulo:h.textContent,min:Math.min(...txt),
        alt:Math.min(...[...document.querySelectorAll('main a')].map(e=>e.getBoundingClientRect().height)),lat:document.documentElement.scrollWidth<=innerWidth,
        lang:document.documentElement.lang,ls:localStorage.length};});
    ok(nome+': página de erro do app (não a do GitHub)',!!info,'sem #abrir');if(!info)continue;
    ok(nome+': título em pt-BR diz que o link está quebrado',/link está quebrado/i.test(info.titulo)&&info.lang==='pt-BR',info.titulo);
    ok(nome+': botão leva para /ascensao/comecar/',info.href==='/ascensao/comecar/',info.href);
    ok(nome+': botão grande (≥44px) e visível sem rolar',info.h>=44&&info.dentro,JSON.stringify(info));
    ok(nome+': todos os links com ≥44px de toque',info.alt>=44,info.alt+'px');
    ok(nome+': contraste AA (≥4,5) em todo o texto',info.min>=4.5,info.min.toFixed(2));
    ok(nome+': sem rolagem lateral',info.lat);
    ok(nome+': não grava nada no aparelho',info.ls===0,String(info.ls));}
  // o botão funciona
  await p.goto(P+'/nada-aqui');await p.waitForTimeout(500);
  if(await p.$('#abrir')){await p.click('#abrir');await p.waitForURL(P+'/comecar/',{timeout:6000}).catch(()=>{});await p.waitForTimeout(800);
    ok(nome+': tocar no botão abre o app',p.url()===P+'/comecar/'&&!!(await p.$('body *:visible')),p.url());}
  ok(nome+': sem erro de console',!errs.length,errs.join(' | '));await c.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
