// Cardápio Maria Maria: cardápio REAL da padaria (foto do cardápio impresso, 07/12/2026) e fim do modo demonstração.
// Antes: itens e preços de exemplo, faixa "Demonstração", pedidos/comandas/números de exemplo, aba Encomendas com itens inventados
// e pedido indo para o WhatsApp do JV.
// Agora: 30 itens e preços exatos do cardápio impresso, sem faixa nem números inventados, pedido vai para o WhatsApp da padaria
// wa.me/553733314970, o do botão do site deles (ok do JV 07/12), salgados do controle de estufa só na equipe, e quem já tinha aberto o app ganha o cardápio novo
// (o antigo fica guardado em pad_menu-pre-real).
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/cardapio-maria-real.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const U='http://localhost:'+(process.env.QA_PORT||8000)+'/cardapio/maria-maria/';
const REAL={"Pão com manteiga":4,"Pão na chapa":5,"Misto frio":7,"Misto quente":8,"Queijo quente":8,"Bauru":9,"Pão com ovo":7,
 "X-Bacon":22.5,"X-Burger":22.5,"X-Salada":20.5,"A sua moda":18.5,
 "Hambúrguer":10,"Bacon":4,"Cebola caramelizada":3,"Cream cheese":5,"Frango":4,"Ovo":4,"Requeijão":3,"Presunto":2.5,"Salada":2.5,"Muçarela":4,
 "Café expresso":7,"Café com leite":6,"Cappuccino":12,"Chocolate quente":12,"Suco de laranja":12,"Vitaminas":12,
 "Omelete":12,"Crepioca":14,"Recheio especial: carne seca (50 g)":8};
const brl=v=>'R$ '+v.toFixed(2).replace('.',',');
(async()=>{const b=await chromium.launch();
for(const [w,h] of [[390,844],[320,640]]){const tag=w+'px';
  const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true});
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text()))errs.push(m.text())});
  let msg=null;await p.exposeFunction('__wa',u=>{msg=u});
  await p.addInitScript(()=>{const o=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(/wa\.me/.test(this.href)){window.__wa(this.href);return}return o.apply(this,arguments)}});
  await p.goto(U);await p.waitForTimeout(500);
  const its=await p.$$eval('#menu .item',a=>a.map(i=>[i.querySelector('.t b').textContent,i.querySelector('.price').textContent.trim()]));
  ok(tag+': 31 itens no cardápio (30 do impresso + café coado R$ 3, Sandro 08/12)',its.length===31,its.length+'');
  const errados=Object.entries(REAL).filter(([n,v])=>!its.some(([a,pr])=>a===n&&pr===brl(v)));
  ok(tag+': todos os itens e preços do cardápio impresso',errados.length===0,errados.map(x=>x[0]).join(', '));
  const cats=await p.$$eval('#cats a',a=>a.map(x=>x.textContent));
  ok(tag+': categorias do cardápio impresso (ordem muda pela hora; Adicionais fica dentro dos lanches desde 08/12)',[...cats].sort().join('|')==='Bebidas quentes|Burgers|Lanches|Omeletes e crepiocas|Sucos'&&await p.locator('details.adic').count()===1,cats.join('|'));
  ok(tag+': sem faixa de demonstração',!/Demonstração/i.test(await p.textContent('body')));
  ok(tag+': salgados de exemplo fora do cardápio do cliente',!its.some(([n])=>/Coxinha|Enroladinho/.test(n)));
  ok(tag+': aba Encomendas só com itens reais (08/12: cardápio de encomendas do Sandro)',!/Panetone|Rosca de Natal|Pavê/.test(await p.textContent('#tab-encomendas')));
  await p.locator('#menu .item .add').first().click();await p.fill('#cNome','Teste');await p.click('#send');await p.waitForTimeout(300);
  ok(tag+': pedido vai para o WhatsApp da padaria',!!msg&&/wa\.me\/553733314970\?/.test(msg),msg);
  await p.goto(U+'#pedidos');await p.waitForTimeout(300);
  ok(tag+': fila de pedidos começa vazia (sem exemplo)',!/exemplo/.test(await p.textContent('#tab-pedidos')));
  await p.goto(U+'#salgados');await p.waitForTimeout(300);
  ok(tag+': controle de salgados segue funcionando',/Coxinha/.test(await p.textContent('#tab-salgados')));
  await p.goto(U+'#dono');await p.waitForTimeout(300);
  ok(tag+': Painel sem selo "exemplo" nos números',!/exemplo/i.test(await p.textContent('#kpis')),await p.textContent('#kpis'));
  ok(tag+': console limpo',errs.length===0,errs.join(' | '));await ctx.close();}
// aparelho que já tinha o cardápio de exemplo salvo
{const ctx=await b.newContext({viewport:{width:390,height:844}});await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:''}));const p=await ctx.newPage();
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(U+'planilha/');const velho=JSON.stringify([{cat:"Pães",itens:[["pf","Pão francês (10 un.)","",8.5,"🥖"]]}]);
  await p.evaluate(v=>{localStorage.setItem('pad_menu',v);localStorage.setItem('pad_cfg',JSON.stringify({nome:"Maria Maria Padaria",wpp:"5537991972904"}))},velho);
  await p.goto(U);await p.waitForTimeout(500);
  ok('save antigo: ganha o cardápio real',/X-Bacon/.test(await p.textContent('#menu'))&&!/Pão francês/.test(await p.textContent('#menu')));
  ok('save antigo: cardápio antigo guardado em pad_menu-pre-real',(await p.evaluate(()=>localStorage.getItem('pad_menu-pre-real')))===velho);
  ok('save antigo: número antigo do JV vira o da padaria',JSON.parse(await p.evaluate(()=>localStorage.getItem('pad_cfg'))).wpp==='553733314970');
  await p.reload();await p.waitForTimeout(400);
  await p.evaluate(()=>{const m=JSON.parse(localStorage.getItem('pad_menu'));m[0].itens[0][3]=4.5;localStorage.setItem('pad_menu',JSON.stringify(m))});await p.reload();await p.waitForTimeout(400);
  ok('virada roda 1 vez só (preço editado depois fica)',/R\$ 4,50/.test(await p.textContent('#menu .item[data-id="pm"]')));
  ok('save antigo: console limpo',errs.length===0,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length} PASS`);process.exit(f?1:0);})();
