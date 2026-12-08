// Cardápio Maria Maria: PEDIR DE NOVO, RESUMO DA SEMANA e EQUIPE SÓ NO CELULAR DA PADARIA (08/12/2026, análise do app).
// Antes: (1) cliente que volta tinha de montar o pedido do zero; (2) o dono não tinha um resumo semanal para receber no WhatsApp;
// (3) qualquer cliente via o botão "Equipe" na barra e podia cair na comanda da padaria.
// Agora: (1) "🔁 Pedir de novo" no topo do cardápio repõe itens, nome e endereço com 1 toque (item que acabou fica de fora);
// (2) Painel > "📅 Copiar resumo da semana" (pedidos do app entregues, total, ticket, tipo, origem, encomendas);
// (3) o botão "Equipe" só aparece no celular que já abriu a equipe (link #comanda/#pedidos); celular do cliente não vê.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/cardapio-maria-volta.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const U='http://localhost:'+(process.env.QA_PORT||8000)+'/cardapio/maria-maria/';
(async()=>{const b=await chromium.launch();
for(const [w,h] of [[390,844],[320,640]]){const tag=w+'px';
const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true});
await ctx.addInitScript(()=>{if(!localStorage.getItem('pad_perfil'))localStorage.setItem('pad_perfil','"dono"')}); /* 08/12: celular novo entra como Balcão; este teste usa a equipe inteira (perfil Dono) */

await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:''}));
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text()))errs.push(m.text())});
const wa=[];await p.exposeFunction('__wa',u=>wa.push(decodeURIComponent(u.split('text=')[1]||'')));
await p.addInitScript(()=>{window.__cp=[];try{Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{window.__cp.push(t);return Promise.resolve()}},configurable:true})}catch(e){}
  const o=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(/wa\.me/.test(this.href)){window.__wa(this.href);return}return o.apply(this,arguments)}});
const W=(t=250)=>p.waitForTimeout(t);const C=s=>p.evaluate(s=>document.querySelector(s).scrollIntoView({block:'center'}),s);
// (3) cliente novo não vê "Equipe"
await p.goto(U);await W(500);
ok(tag+': cliente novo não vê o botão "Equipe"',await p.locator('#tabbar .sw2').count()===0);
ok(tag+': sem pedido anterior, "Pedir de novo" não aparece',await p.isHidden('#denovo'));
// faz um pedido de entrega
const add=n=>p.locator('#menu .item').filter({has:p.locator('.t b',{hasText:new RegExp('^'+n+'$')})}).locator('.add');
await add('Café coado').evaluate(e=>e.scrollIntoView({block:'center'}));await add('Café coado').click();await add('Café coado').click();
await add('Pão na chapa').evaluate(e=>e.scrollIntoView({block:'center'}));await add('Pão na chapa').click();await W();
await C('#mEnt');await p.click('#mEnt');await p.fill('#cNome','Ana Teste');await p.fill('#cBairroTx','Aparecida');await p.fill('#cEnd','Rua A, 10');
await C('#send');await p.click('#send');await W();
ok(tag+': pedido enviado',wa.length===1,wa.length);
// volta no dia seguinte
await p.goto(U+'?volta');await W(500);
ok(tag+': "Pedir de novo" aparece com os itens',await p.isVisible('#denovo')&&/2× Café coado/.test(await p.textContent('#denovo'))&&/1× Pão na chapa/.test(await p.textContent('#denovo')),await p.textContent('#denovo'));
const bh=(await p.locator('#dnBt').boundingBox()).height;ok(tag+': botão "Repetir" com 44 px ou mais',bh>=44,bh);
await p.click('#dnBt');await W(600);
ok(tag+': repõe nome, bairro e endereço',(await p.inputValue('#cNome'))==='Ana Teste'&&(await p.inputValue('#cBairroTx'))==='Aparecida'&&(await p.inputValue('#cEnd'))==='Rua A, 10');
await C('#send');await p.click('#send');await W();
const m2=wa.at(-1)||'';
ok(tag+': 2º pedido sai igual (2× café coado, 1× pão na chapa, entrega R$ 8)',/2× Café coado/.test(m2)&&/1× Pão na chapa/.test(m2)&&/Entrega: R\$ 8,00/.test(m2),m2);
// item que acabou hoje fica de fora
await p.evaluate(()=>localStorage.setItem('pad_out',JSON.stringify(['pc'])));await p.goto(U+'?volta2');await W(400);
ok(tag+': item marcado "acabou hoje" sai do "Pedir de novo"',!/Pão na chapa/.test(await p.textContent('#denovo'))&&/Café coado/.test(await p.textContent('#denovo')),await p.textContent('#denovo'));
await p.evaluate(()=>localStorage.setItem('pad_out','[]'));
// (2) resumo da semana no celular da padaria
const now=Date.now();
await p.evaluate(n=>{const ym=new Date(n).getFullYear()+'-'+String(new Date(n).getMonth()+1).padStart(2,'0');const c={};c[ym]={AA11:{v:42.5,m:'mesa',o:'mesa',d:n-864e5},BB22:{v:31,m:'ret',o:'cartaz',d:n-2*864e5},CC33:{v:58,m:'ent',o:'cartaz',d:n-3*864e5},OLD9:{v:99,m:'ret',o:'',d:n-20*864e5}};localStorage.setItem('pad_conta',JSON.stringify(c))},now);
await p.goto(U+'#dono');await W(500);
ok(tag+': ao abrir a equipe, o botão "Equipe"/"Cliente" volta a aparecer',await p.locator('#tabbar .sw2').count()===1);
await C('#semCp');const sh=(await p.locator('#semCp').boundingBox()).height;ok(tag+': botão "resumo da semana" com 44 px ou mais',sh>=44,sh);
await p.click('#semCp');await W();
const t=(await p.evaluate(()=>window.__cp.at(-1)))||'';
ok(tag+': resumo da semana: 3 pedidos e R$ 131,50 (fora o de 20 dias atrás)',/Pedidos pelo app entregues: 3/.test(t)&&/Total: R\$ 131,50/.test(t),t);
ok(tag+': resumo traz tipo e origem (Cartaz 2)',/🛵 Entrega: 1/.test(t)&&/Cartaz 2/.test(t),t);
ok(tag+': resumo traz o período "Semana DD/MM a DD/MM"',/Semana \d\d\/\d\d a \d\d\/\d\d/.test(t),t);
await p.goto(U+'#cardapio');await W(300);
ok(tag+': no celular da padaria, a barra do cliente tem o botão "Equipe"',await p.locator('#tabbar .sw2').count()===1);
const ov=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok(tag+': sem rolagem lateral',ov<=1,ov);
ok(tag+': console sem erro',!errs.length,errs.join(' | '));
await ctx.close()}
await b.close();R.forEach(x=>console.log(x));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length} PASS`);process.exit(f?1:0)})();
