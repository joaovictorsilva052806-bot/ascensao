// Cardápio Maria Maria: modo enxuto (07/12/2026). Pedido da padaria: o estoque não serve (mercadoria chega toda hora e a conferência é no balcão);
// o foco é o pedido online chegando pronto no WhatsApp. Antes: a Equipe abria na Comanda, a aba Estoque ficava sempre visível,
// a comanda dava baixa em lote e cadastrar produto era um por um.
// Agora: Equipe abre em Pedidos, Estoque desligado por padrão (religa no Painel, nada apagado) e "Colar lista" cadastra vários de uma vez.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/cardapio-maria-enxuto.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const U='http://localhost:'+(process.env.QA_PORT||8000)+'/cardapio/maria-maria/';
(async()=>{const b=await chromium.launch();
for(const [w,h] of [[390,844],[320,640]]){const tag=w+'px';
  const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true});
await ctx.addInitScript(()=>{if(!localStorage.getItem('pad_perfil'))localStorage.setItem('pad_perfil','"dono"')}); /* 08/12: celular novo entra como Balcão; este teste usa a equipe inteira (perfil Dono) */

  await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text()))errs.push(m.text())});
  await p.goto(U+'#comanda');await p.waitForTimeout(300);await p.goto(U+'#cardapio');await p.waitForTimeout(600); // celular da padaria (já abriu a equipe): botão Equipe aparece
  await p.click('.tabs .sw2');await p.waitForTimeout(300);
  ok(tag+': Equipe abre em Pedidos',await p.evaluate(()=>location.hash==='#pedidos'&&!document.getElementById('tab-pedidos').hidden));
  const labels=await p.$$eval('#tabbar button',bs=>bs.map(b=>b.textContent.trim()));
  ok(tag+': aba Estoque escondida por padrão',!labels.some(t=>/Estoque/.test(t)),labels.join(','));
  ok(tag+': 1ª aba da Equipe é Pedidos',/Pedidos/.test(labels[0]||''),labels[0]);
  await p.goto(U+'#validades');await p.waitForTimeout(300);
  ok(tag+': link #validades com estoque desligado cai no Painel',await p.evaluate(()=>!document.getElementById('tab-dono').hidden&&document.getElementById('tab-validades').hidden));
  ok(tag+': Painel sem cartão de vencimento',await p.evaluate(()=>!/vencem em até 3 dias/.test(document.getElementById('kpis').textContent)));
  // comanda não mexe em lote com estoque desligado
  const antes=await p.evaluate(()=>localStorage.getItem('pad_lotes'));
  // cadastro em lista
  await p.evaluate(()=>document.querySelectorAll('details.cfg').forEach(d=>d.open=true));await p.click('#pLote');
  await p.fill('#plTxt','Coxinha de costela 8,50\nPão de queijo R$ 4,50\n• Suco de laranja - 9\nsem preço aqui');
  await p.selectOption('#plCat',{index:0});await p.click('#plAdd');await p.waitForTimeout(300);
  const toast=await p.textContent('#toast');
  ok(tag+': lista cadastrou 3 e avisou da linha sem preço',/3 novos|novo/.test(toast)&&/sem preço/.test(toast),toast);
  const menu=JSON.parse(await p.evaluate(()=>localStorage.getItem('pad_menu'))||'[]');const all=menu.flatMap(c=>c.itens);
  const f=n=>all.find(i=>i[1]===n);
  ok(tag+': preço lido com vírgula',f('Coxinha de costela')&&f('Coxinha de costela')[3]===8.5);
  ok(tag+': "R$" no meio é ignorado',f('Pão de queijo')&&f('Pão de queijo')[3]===4.5&&f('Pão de queijo')[4]==='🧀');
  ok(tag+': marcador e traço saem do nome',f('Suco de laranja')&&f('Suco de laranja')[3]===9&&f('Suco de laranja')[4]==='🧃');
  await p.click('#pLote');await p.fill('#plTxt','Pão de queijo 5');await p.click('#plAdd');await p.waitForTimeout(200);
  const m2=JSON.parse(await p.evaluate(()=>localStorage.getItem('pad_menu'))).flatMap(c=>c.itens).filter(i=>i[1]==='Pão de queijo');
  ok(tag+': nome repetido só atualiza o preço',m2.length===1&&m2[0][3]===5,JSON.stringify(m2));
  await p.click('.tabs .sw2');await p.waitForTimeout(200);await p.click('#tabbar [data-go=cardapio]').catch(()=>{});
  await p.goto(U+'#cardapio');await p.waitForTimeout(300);
  ok(tag+': produto da lista aparece no cardápio do cliente',await p.evaluate(()=>/Coxinha de costela/.test(document.getElementById('tab-cardapio').textContent)));
  // form de produto sem campos de estoque
  await p.goto(U+'#dono');await p.waitForTimeout(300);await p.evaluate(()=>document.querySelectorAll('details.cfg').forEach(d=>d.open=true));await p.click('#pNovo');
  ok(tag+': formulário do produto sem estoque/validade',await p.evaluate(()=>document.getElementById('pEstRow').hidden));
  await p.click('#pCancelar');
  // religar
  await p.check('#estqOn');await p.waitForTimeout(200);
  const l2=await p.$$eval('#tabbar button',bs=>bs.map(b=>b.textContent.trim()));
  ok(tag+': religar no Painel traz a aba Estoque',l2.some(t=>/Estoque/.test(t)),l2.join(','));
  ok(tag+': dados de estoque intactos ao religar',(await p.evaluate(()=>localStorage.getItem('pad_lotes')))===antes);
  ok(tag+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  ok(tag+': console limpo',errs.length===0,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length} PASS`);process.exit(f?1:0);})();
