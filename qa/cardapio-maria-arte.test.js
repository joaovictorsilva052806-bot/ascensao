// Cardápio Maria Maria: ARTE DO ADAPTA ONE (08/12/2026). JV: "caprichando na arte do site da Maria... lindo, impecável".
// Antes: topo verde liso e produtos com emoji num quadrado verde (cara de app genérico).
// Agora: capa em gravura dourada (trigo, pão, croissant, café) à direita do topo e ícones na mesma gravura no lugar dos emojis.
// É ilustração, não foto de IA fingindo ser o pão da casa; foto real enviada pela padaria continua mandando (📷 no Painel).
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/cardapio-maria-arte.test.js
const {chromium}=require('playwright');const fs=require('fs');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const U='http://localhost:'+(process.env.QA_PORT||8000)+'/cardapio/maria-maria/';const D='cardapio/maria-maria/';
(async()=>{const b=await chromium.launch();const errs=[];
const kb=f=>fs.existsSync(D+f)?Math.round(fs.statSync(D+f).size/1024):-1;
ok('arte/capa.webp existe e é leve (até 80 KB)',kb('arte/capa.webp')>0&&kb('arte/capa.webp')<=80,kb('arte/capa.webp'));
ok('arte/icones.webp existe e é leve (até 100 KB)',kb('arte/icones.webp')>0&&kb('arte/icones.webp')<=100,kb('arte/icones.webp'));
const sw=fs.readFileSync(D+'sw.js','utf8');ok('as duas artes entram no cache offline',/arte\/capa\.webp/.test(sw)&&/arte\/icones\.webp/.test(sw));
for(const [w,cs] of [[390,'light'],[320,'dark'],[1280,'light']]){const tag=w+'px '+cs;
const ctx=await b.newContext({viewport:{width:w,height:800},colorScheme:cs});await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:''}));
const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_/.test(m.text()))errs.push(m.text())});
const got=new Set();p.on('response',r=>{if(/arte\//.test(r.url())&&r.status()===200)got.add(r.url().split('/').pop())});
await p.goto(U);await p.waitForTimeout(700);
ok(tag+': capa no topo',/arte\/capa\.webp/.test(await p.$eval('.mast',e=>getComputedStyle(e).backgroundImage))&&got.has('capa.webp'),[...got].join(','));
const ic=await p.$$eval('#menu .pic',a=>[a.length,a.filter(x=>x.classList.contains('ic')).length,a.filter(x=>x.classList.contains('ic')&&x.textContent.trim()).length]);
ok(tag+': todos os produtos do cardápio com ícone em gravura (sem emoji)',ic[0]>20&&ic[1]===ic[0]&&ic[2]===0,ic.join('/'));
ok(tag+': folha de ícones carregou',got.has('icones.webp'));
const pos=await p.$$eval('#menu .pic.ic',a=>new Set(a.map(x=>x.style.cssText)).size);ok(tag+': ícones variados (10 ou mais diferentes)',pos>=10,pos);
const tx=await p.$eval('.mast .nm',e=>{const r=e.getBoundingClientRect();return r.right<=innerWidth});ok(tag+': nome no topo inteiro na tela',tx);
const ov=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok(tag+': sem rolagem lateral',ov<=1,ov);
await ctx.close()}
ok('console sem erro',!errs.length,errs.join(' | '));
await b.close();R.forEach(x=>console.log(x));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length} PASS`);process.exit(f?1:0)})();
