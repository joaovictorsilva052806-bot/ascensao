// Forno da Helê · Painel da Helê (#painel) (08/12/2026).
// Antes: os pedidos chegavam só no WhatsApp e ela tinha que somar no papel quantos bolos de cada sabor fazer em cada dia.
// Agora: "Área da Helê" no rodapé → PIN de 4 números (só o hash fica no aparelho) → cola a mensagem do cliente → a encomenda
// vira cartão (nome, código, itens, dia, Pix pago, entregue), o topo soma bolos/vendido/no Pix e "O que fazer em cada dia"
// soma por sabor e avisa quem ainda não pagou. Colar o mesmo pedido 2x não duplica; cancelar pede 2 toques e não apaga o dado.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/cardapio-forno-da-hele-painel.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const U='http://localhost:'+(process.env.QA_PORT||8000)+'/cardapio/forno-da-hele/';
const M1="Oi! Quero encomendar no Forno da Helê 🎄\n\nPedido #H-AB12\n• 2x Bolo da Ceia Chocolate com brigadeiro · R$ 220\n• 1x Bolo da Ceia Ninho com morango · R$ 110\nTotal: R$ 330\n\nBuscar: qua 23/12 · Tarde · 14h às 18h\nNome: Ana Teste\nPedido especial: sem coco\n\nPode me mandar a chave Pix? 💚";
const M2="Pedido #H-CD34\n• 1x Bolo da Ceia Chocolate com brigadeiro · R$ 110\nTotal: R$ 110\n\nBuscar: qua 23/12 · Manhã · 9h às 12h\nNome: Bia";
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:''}));
const p=await ctx.newPage();
// data fixa antes do prazo (CONFIG.prazo = 20/12/2026): depois dele o site fecha as encomendas de propósito e este teste ficava vermelho pela data
await p.clock.setFixedTime(new Date('2026-12-15T10:00:00-03:00'));
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
await p.goto(U);await p.waitForTimeout(300);
ok('rodapé tem "Área da Helê"',await p.isVisible('#linkPainel'));
await p.click('#linkPainel');await p.waitForTimeout(200);
ok('painel pede para criar PIN',await p.isVisible('#pin')&&/Crie um PIN/.test(await p.textContent('#pinTxt')));
ok('cliente some no modo painel',await p.isHidden('#cardPedido')&&await p.isHidden('.hero'));
await p.fill('#pin','12');await p.click('#pinOk');
ok('PIN curto é recusado',/4 números/.test(await p.textContent('#pinDica'))&&await p.isHidden('#painelIn'));
await p.fill('#pin','2412');await p.click('#pinOk');await p.waitForTimeout(200);
ok('PIN criado abre o painel',await p.isVisible('#painelIn'));
const h=await p.evaluate(()=>localStorage.getItem('fh-pin'));
ok('PIN guardado só como hash',/^[0-9a-f]{64}$/.test(h)&&!h.includes('2412'));
ok('painel vazio explica',/primeira encomenda/.test(await p.textContent('#producao')));
await p.fill('#cola',M1);await p.click('#colaOk');
ok('colar guarda a encomenda',/Guardada: Ana Teste · 3 bolo\(s\) · R\$ 330/.test(await p.textContent('#colaMsg')),await p.textContent('#colaMsg'));
await p.fill('#cola',M1);await p.click('#colaOk');
ok('mesmo pedido 2x não duplica',/já está guardada/.test(await p.textContent('#colaMsg'))&&(await p.$$('.enc')).length===1);
await p.fill('#cola','oi tudo bem?');await p.click('#colaOk');
ok('mensagem sem pedido avisa',/Não achei/.test(await p.textContent('#colaMsg')));
await p.fill('#cola',M2);await p.click('#colaOk');
ok('topo soma 4 bolos e R$ 440',(await p.textContent('#kBolos'))==='4'&&(await p.textContent('#kTotal'))==='R$ 440');
const pr=await p.textContent('#producao');
ok('produção soma por sabor no dia',/qua 23\/12 · 4 bolo\(s\)/.test(pr)&&/3× Chocolate com brigadeiro/.test(pr)&&/1× Ninho com morango/.test(pr),pr);
ok('avisa quem ainda não pagou',/2 ainda sem Pix/.test(pr),pr);
ok('cartão mostra dia, horário e pedido especial',/Buscar: qua 23\/12 · Tarde · 14h às 18h/.test(await p.textContent('#lista'))&&/sem coco/.test(await p.textContent('#lista')));
const bb=await p.$$('.enc');const primeiro=await bb[0].textContent();
await p.click('.enc >> nth=0 >> text=✓ Pix pago');
ok('Pix pago soma no topo',(await p.textContent('#kPago'))!=='R$ 0',await p.textContent('#kPago'));
ok('aviso de Pix cai para 1',/1 ainda sem Pix/.test(await p.textContent('#producao')));
await p.click('.enc >> nth=1 >> text=Cancelar');
ok('cancelar pede confirmação',(await p.$$('.enc')).length===2&&/Toque de novo/.test(await p.textContent('#lista')));
await p.click('.enc >> nth=1 >> text=Toque de novo para cancelar');
ok('cancelada some da lista',(await p.$$('.enc')).length===1);
ok('cancelada continua no aparelho (não apaga dado)',JSON.parse(await p.evaluate(()=>localStorage.getItem('fh-enc'))).length===2);
await p.click('#sair');await p.waitForTimeout(200);
ok('sair volta para o cliente',await p.isVisible('#cardPedido'));
await p.goto(U+'#painel');await p.waitForTimeout(200);
ok('voltar pede o PIN',/Digite seu PIN/.test(await p.textContent('#pinTxt'))&&await p.isHidden('#painelIn'));
await p.fill('#pin','0000');await p.click('#pinOk');
ok('PIN errado não entra',/não confere/.test(await p.textContent('#pinDica'))&&await p.isHidden('#painelIn'));
await p.fill('#pin','2412');await p.click('#pinOk');await p.waitForTimeout(150);
ok('PIN certo entra e encomendas continuam',(await p.$$('.enc')).length===1);
const alvos=await p.$$eval('#painel button',a=>a.filter(x=>x.offsetParent).map(x=>x.getBoundingClientRect().height));
ok('botões do painel com 44 px ou mais',alvos.every(v=>v>=44),JSON.stringify(alvos));
await p.screenshot({path:'qa/shots-forno-da-hele-painel.png',fullPage:true});
ok('console sem erro',errs.length===0,errs.join(' | '));
await b.close();const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(R.join('\n'));console.log(`${R.length-f}/${R.length} PASS`);process.exit(f?1:0);})();
