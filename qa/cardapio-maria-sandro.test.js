// Cardápio Maria Maria: CORREÇÕES DO SANDRO (08/12/2026, prints no chat "Vacilo").
// Antes: entrega com 6 bairros e taxas de R$ 4 a R$ 6 (chute); nenhuma chave Pix em lugar nenhum;
// faltava o café coado (comum) de R$ 3 na comanda; QR e grade aceitavam mesas 1 a 12 (a padaria tem 5).
// Agora: taxa única R$ 8 para qualquer bairro (cliente escreve o bairro), chave Pix = CNPJ da padaria no pedido
// (com Copiar), na resposta de pedido aceito com Pix e nas encomendas; "Café coado" R$ 3 é o 1º botão da comanda
// e entra uma vez no cardápio salvo do aparelho; mesas 1 a 5 (QR ?m=6 não liga o modo mesa).
// Lista de bairros editada pela padaria não é trocada (só a lista de exemplo antiga).
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/cardapio-maria-sandro.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const U='http://localhost:'+(process.env.QA_PORT||8000)+'/cardapio/maria-maria/';
const OLD=[["Aparecida",4],["Centro",5],["Rosário",5],["Bela Vista",6],["São Sebastião",6],["Outro bairro (a combinar)",0]];
(async()=>{const b=await chromium.launch();
for(const [w,h] of [[390,844],[320,640]]){const tag=w+'px';
const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true});
await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:''}));
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text()))errs.push(m.text())});
let msg=null;await p.exposeFunction('__wa',u=>{msg=decodeURIComponent(u.split('text=')[1]||'')});
await p.addInitScript(()=>{window.__cp=[];try{Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{window.__cp.push(t);return Promise.resolve()}},configurable:true})}catch(e){}
  const o=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(/wa\.me/.test(this.href)){window.__wa(this.href);return}return o.apply(this,arguments)}});
const W=(t=250)=>p.waitForTimeout(t);
// aparelho antigo: lista de exemplo de bairros + cardápio salvo sem café coado (menuv 2)
await p.goto(U);await W(300);
await p.evaluate(o=>{localStorage.setItem('pad_bairros',JSON.stringify(o));const m=JSON.parse(localStorage.getItem('pad_menu'));m.forEach(c=>c.itens=c.itens.filter(i=>i[0]!=='cco'));localStorage.setItem('pad_menu',JSON.stringify(m));localStorage.setItem('pad_menuv','2')},OLD);
await p.reload();await W(400);
const bz=JSON.parse(await p.evaluate(()=>localStorage.getItem('pad_bairros')));
ok(tag+': lista de exemplo antiga vira "Qualquer bairro" R$ 8',bz.length===1&&bz[0][1]===8,JSON.stringify(bz));
const mn=JSON.parse(await p.evaluate(()=>localStorage.getItem('pad_menu'))).flatMap(c=>c.itens).filter(i=>i[0]==='cco');
ok(tag+': café coado R$ 3 entra no cardápio salvo do aparelho (1 vez)',mn.length===1&&mn[0][3]===3,JSON.stringify(mn));
await p.reload();await W(300);
const mn2=JSON.parse(await p.evaluate(()=>localStorage.getItem('pad_menu'))).flatMap(c=>c.itens).filter(i=>i[0]==='cco');
ok(tag+': recarregar não duplica o café coado',mn2.length===1);
// cliente: café coado no cardápio, entrega
ok(tag+': cliente vê "Café coado" a R$ 3,00',/Café coado[\s\S]{0,120}R\$ 3,00/.test(await p.textContent('#menu')));
{const a=p.locator('#menu .item').filter({has:p.locator('.t b',{hasText:/^Café coado$/})}).locator('.add');await a.evaluate(e=>e.scrollIntoView({block:'center'}));await a.click();}await W();
await p.evaluate(()=>{const e=document.getElementById('mEnt');e.scrollIntoView({block:'center'})});await p.click('#mEnt');await W();
ok(tag+': entrega mostra "R$ 8,00 para qualquer bairro"',/R\$ 8,00 para qualquer bairro/.test(await p.textContent('#taxaUnica'))&&await p.isVisible('#taxaUnica'));
ok(tag+': sem lista de bairros, com campo "Bairro" para escrever',await p.isHidden('#lBairroSel')&&await p.isVisible('#cBairroTx'));
await p.fill('#cNome','Ana');await p.fill('#cEnd','Rua A, 10');
msg=null;await p.evaluate(()=>document.getElementById('send').scrollIntoView({block:'center'}));await p.click('#send');await W();
ok(tag+': sem bairro não envia e pede o bairro',!msg&&/bairro/i.test(await p.textContent('#cErr')),await p.textContent('#cErr'));
await p.fill('#cBairroTx','Aparecida');await p.click('#send');await W();
ok(tag+': mensagem traz "Bairro: Aparecida" e "Entrega: R$ 8,00"',/Bairro: Aparecida/.test(msg||'')&&/Entrega: R\$ 8,00/.test(msg||''),msg);
ok(tag+': total soma a entrega (R$ 11,00)',/Total: R\$ 11,00/.test(msg||''),msg);
// Pix
ok(tag+': com Pix, mostra a chave CNPJ 26.969.109/0001-25',await p.isVisible('#pixBox')&&/26\.969\.109\/0001-25/.test(await p.textContent('#pixBox')));
const pb=(await p.locator('#pixCp').boundingBox()).height;ok(tag+': botão Copiar da chave com 44 px ou mais',pb>=44,pb);
await p.click('#pixCp');await W();
ok(tag+': Copiar leva só os números do CNPJ',(await p.evaluate(()=>window.__cp.at(-1)))==='26969109000125');
await p.selectOption('#cPag','Dinheiro');await W(100);ok(tag+': com Dinheiro, a chave some',await p.isHidden('#pixBox'));
await p.selectOption('#cPag','Pix');
// equipe: aceitar pedido com Pix devolve a chave
const ped=msg;await p.goto(U+'#pedidos');await W(300);
await p.fill('#pdTxt',ped);await p.click('#pdAdd');await W();
await p.locator('#pdList .ped [data-pn]').first().click();await W();
const cp=await p.evaluate(()=>window.__cp.at(-1));
ok(tag+': resposta "confirmado" com Pix traz a chave',/confirmado/.test(cp)&&/Pix \(CNPJ\): 26\.969\.109\/0001-25/.test(cp),cp);
// comanda: café coado é o 1º botão; mesas 1 a 5
await p.goto(U+'#comanda');await W(300);
await p.evaluate(()=>document.getElementById('balcao').scrollIntoView({block:'center'}));await p.click('#balcao');await W();
const q1=await p.$eval('#quick button',e=>e.textContent);
ok(tag+': 1º botão da comanda é "Café coado"',/Café coado/.test(q1),q1);
const ms=await p.$$eval('#mesas [data-m]',a=>a.map(x=>x.dataset.m).filter(x=>/^Mesa \d/.test(x)));
ok(tag+': grade com Mesa 1 a Mesa 5',ms.join(',')==='Mesa 1,Mesa 2,Mesa 3,Mesa 4,Mesa 5',ms.join(','));
await p.goto(U+'?o=mesa&m=6');await W(300);ok(tag+': QR da mesa 6 não liga o modo mesa',await p.isHidden('#mesaBar'));
await p.goto(U+'?o=mesa&m=5');await W(300);ok(tag+': QR da mesa 5 liga o modo mesa',await p.isVisible('#mesaBar'));
// lista de bairros editada pela padaria fica como está
await p.evaluate(()=>{localStorage.setItem('pad_bairros',JSON.stringify([["Centro",7],["Rural",15]]));localStorage.removeItem('pad_mesa')});await p.goto(U+'?k');await W(300);
const bz2=JSON.parse(await p.evaluate(()=>localStorage.getItem('pad_bairros')));
ok(tag+': lista editada pela padaria não é trocada',bz2.length===2&&bz2[1][1]===15,JSON.stringify(bz2));
const ov=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok(tag+': sem rolagem lateral',ov<=1,ov);
ok(tag+': console sem erro',!errs.length,errs.join(' | '));
await ctx.close()}
await b.close();R.forEach(x=>console.log(x));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length} PASS`);process.exit(f?1:0)})();
