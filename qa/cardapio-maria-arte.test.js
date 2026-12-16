// Cardápio Maria Maria: ARTE DO ADAPTA ONE (08/12/2026). JV: "caprichando na arte do site da Maria... lindo, impecável".
// Antes: topo verde liso e produtos com emoji num quadrado verde (cara de app genérico).
// Agora: capa em gravura dourada (trigo, pão, croissant, café) à direita do topo e ícones na mesma gravura no lugar dos emojis.
// É ilustração, não foto de IA fingindo ser o pão da casa; foto real enviada pela padaria continua mandando (📷 no Painel).
// Rodada 2: fonte sem travar a tela, A+ na capa, abas com ícone de traço, Café Fiel e Encomendas com arte, "Acabou hoje" sem estourar.
// Rodada 3: Café Fiel sem código de exemplo e com selos em gravura, carrinho com ícones, "0 na fila" com espaço.
// 16/12: o 1º item da tela virou Café coado (destaques da casa); o teste mira o Pão com manteiga pelo data-id "pm" (antes clicava o 1º e falhava na main 7d07020).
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
// RODADA 2 (08/12, JV: "o mais bonito possível... desempenho máximo"): antes, fonte do Google travava a 1ª pintura,
// o A+ ocupava uma faixa vazia acima da capa, as abas eram emojis e a lista "Acabou hoje" estourava no celular.
{const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
await ctx.route(/fonts\.(googleapis|gstatic)\.com/,async r=>{await new Promise(z=>setTimeout(z,2500));r.fulfill({status:200,body:''})});
const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));const t0=Date.now();await p.goto(U,{waitUntil:'commit'});
const fcp=await p.evaluate(()=>new Promise(r=>{const o=new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.name==='first-contentful-paint')r(e.startTime)});o.observe({type:'paint',buffered:true});setTimeout(()=>r(99999),6000)}));
ok('fonte lenta (2,5 s) não segura a 1ª pintura (abaixo de 1,5 s)',fcp<1500,Math.round(fcp)+' ms');
await p.waitForTimeout(800);
const ab=await p.evaluate(()=>{const a=document.getElementById('bigBtn').getBoundingClientRect(),m=document.querySelector('.mast').getBoundingClientRect();return a.top>=m.top&&a.bottom<=m.bottom});ok('botão A+ fica dentro da capa (sem faixa vazia)',ab);
const ti=await p.$$eval('.tabs button',a=>a.map(x=>!!x.querySelector('svg')&&!/\p{Extended_Pictographic}/u.test(x.textContent)));ok('abas com ícone de traço, sem emoji',ti.length>=3&&ti.every(Boolean),ti.join(','));
ok('Café Fiel com a xícara em gravura',await p.locator('#tab-fidelidade .fhero .pic.ic').count()===1);
ok('Encomendas com o bolo em gravura',await p.locator('.natal .natic').count()===1);
await p.goto(U+'#dono');await p.waitForTimeout(500);
ok('equipe: A+ dentro da capa compacta',await p.evaluate(()=>{const a=document.getElementById('bigBtn').getBoundingClientRect(),m=document.querySelector('.mast').getBoundingClientRect();return a.bottom<=m.bottom+1}));
const ov=await p.$$eval('#outList input',a=>a.filter(x=>{const r=x.getBoundingClientRect(),c=x.closest('.sw').getBoundingClientRect();return r.right>c.right+1}).length);ok('"Acabou hoje": nenhuma caixinha sai do cartão',ov===0,ov);
ok('"Acabou hoje" com ícones em gravura',await p.locator('#outList .mini.ic').count()>20);
await ctx.close()}
// RODADA 3 (08/12): antes, o Café Fiel abria com código de exemplo "KFP7QX" que dava "não encontrado", os selos eram emoji,
// o carrinho era só texto e o Painel mostrava "0na fila".
{const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:''}));
const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.goto(U+'#fidelidade');await p.waitForTimeout(500);
ok('Café Fiel não vem com código inventado',(await p.inputValue('#fCode'))==='',await p.inputValue('#fCode'));
ok('Café Fiel mostra o cartão vazio de 10 selos como convite',await p.locator('#fCard .cardf.vazio .cup').count()===10);
await p.evaluate(()=>localStorage.setItem('pad_cards',JSON.stringify({AB12CD:{s:7,last:Date.now()-864e5}})));await p.reload();await p.waitForTimeout(400);
await p.fill('#fCode','AB12CD');await p.click('#fVer');await p.waitForTimeout(300);
ok('selos ganhos viram xícara em gravura (7 de 10)',await p.locator('#fCard .cup.on.ic').count()===7);
await p.goto(U);await p.waitForTimeout(400);await p.locator('#menu .item[data-id="pm"] .add').click();await p.waitForTimeout(200);
ok('carrinho com o ícone do item',await p.locator('#sum .li .mini.ic').count()===1&&/1× Pão com manteiga/.test(await p.textContent('#sum')));
await p.goto(U+'#dono');await p.waitForTimeout(400);
ok('Painel: "0 na fila" com espaço',/\d\s+na fila/.test(await p.$eval('.kmini a',e=>e.innerText)),await p.$eval('.kmini a',e=>e.innerText));
await ctx.close()}
ok('console sem erro',!errs.length,errs.join(' | '));
await b.close();R.forEach(x=>console.log(x));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length} PASS`);process.exit(f?1:0)})();
