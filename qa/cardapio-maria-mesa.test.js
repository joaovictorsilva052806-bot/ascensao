// Cardápio Maria Maria: PEDIDO NA MESA NUMERADA (cartões impressos das mesas 1 a 12, QR ?o=mesa&m=N), 08/12/2026.
// Antes: o QR da mesa abria o cardápio comum (retirar/entregar, horário, endereço), a mensagem não dizia a mesa,
// a equipe não sabia que era cliente sentado esperando e aceitar abria uma comanda "Pedido #XXXX" separada da mesa.
// Agora: modo mesa por 3 h (faixa "🪑 Mesa 3", sem retirar/entregar/horário/endereço, pagamento "No caixa ao sair", nome opcional),
// mensagem começa com "🪑 *MESA 3* · Pedido #XXXX", botões "Chamar atendente" e "Pedir a conta", na equipe o pedido de mesa
// ganha selo e vai pro topo da fila, aceitar soma na comanda "Mesa 3" (que já existe na grade), cancelar tira só o que entrou,
// grade com mesas 1 a 12 e Painel com ticket médio mesa × retirada × entrega.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/cardapio-maria-mesa.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const U='http://localhost:'+(process.env.QA_PORT||8000)+'/cardapio/maria-maria/';
(async()=>{const b=await chromium.launch();
for(const [w,h] of [[390,844],[320,640]]){const tag=w+'px';
const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true});
await ctx.addInitScript(()=>{if(!localStorage.getItem('pad_perfil'))localStorage.setItem('pad_perfil','"dono"')}); /* 08/12: celular novo entra como Balcão; este teste usa a equipe inteira (perfil Dono) */

await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:''}));
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text()))errs.push(m.text())});
let msg=null;await p.exposeFunction('__wa',u=>{msg=decodeURIComponent(u.split('text=')[1]||'')});
await p.addInitScript(()=>{const o=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(/wa\.me/.test(this.href)){window.__wa(this.href);return}return o.apply(this,arguments)}});
const W=(t=250)=>p.waitForTimeout(t);
await p.goto(U+'?o=mesa&m=3');await W(400);
ok(tag+': URL limpa (sem ?o= nem m=)',!/[?&](o|m)=/.test(p.url()),p.url());
ok(tag+': faixa "🪑 Mesa 3" aparece',await p.isVisible('#mesaBar')&&/Mesa 3/.test(await p.textContent('#mesaTit')));
ok(tag+': esconde retirar/entregar, horário e endereço',!(await p.isVisible('#mRet'))&&!(await p.isVisible('#lHora'))&&!(await p.isVisible('#entBox')));
ok(tag+': pagamento "No caixa ao sair"',(await p.$eval('#cPag',s=>s.value))==='No caixa ao sair');
const bt=await p.$$eval('#mesaBar button',a=>a.map(x=>x.getBoundingClientRect().height));
ok(tag+': botões da mesa com 44 px ou mais',bt.every(v=>v>=44),bt.join(','));
{const a=p.locator('#menu .item .add').first();await a.evaluate(e=>e.scrollIntoView({block:'center'}));await a.click();}await W();
const nomeItem=await p.$eval('#menu .item .t b',e=>e.textContent);
msg=null;await p.click('#send');await W();
ok(tag+': nome é opcional na mesa (envia sem nome)',!!msg,await p.textContent('#cErr'));
ok(tag+': mensagem começa com "🪑 *MESA 3* · Pedido #"',/^🪑 \*MESA 3\* · Pedido #[A-Z0-9]{4}/.test(msg||''),msg);
ok(tag+': mensagem sem retirada/entrega/horário',!/Retirar|Entregar|agendado/.test(msg||''),msg);
ok(tag+': mensagem traz "Origem: Cartão de mesa (Mesa 3)"',/Origem: Cartão de mesa \(Mesa 3\)$/.test(msg||''),msg);
const pedMesa=msg;
msg=null;await p.click('#mesaConta');await W();ok(tag+': "Pedir a conta" manda "Mesa 3 pediu a conta"',/Mesa 3\* pediu a conta/.test(msg||''),msg);
msg=null;await p.click('#mesaChama');await W();ok(tag+': "Chamar atendente" manda "Mesa 3 chamou"',/Mesa 3\* chamou o atendente/.test(msg||''),msg);
// expira em 3 h: pedido de casa volta ao normal
await p.evaluate(()=>{const x=JSON.parse(localStorage.getItem('pad_mesa'));x.t-=3.1*36e5;localStorage.setItem('pad_mesa',JSON.stringify(x))});
await p.goto(U);await W(400);
ok(tag+': depois de 3 h, modo mesa some (retirar/entregar de volta)',await p.isHidden('#mesaBar')&&await p.isVisible('#mRet'));
ok(tag+': depois de 3 h, pagamento normal',(await p.$eval('#cPag',s=>s.value))==='Pix');
// equipe
await p.goto(U+'?o=mesa&m=3');await W(300);
await p.goto(U+'#comanda');await W(300);
const mesas=await p.$$eval('#mesas [data-m]',a=>a.map(x=>x.dataset.m));
ok(tag+': grade com Mesa 1 a Mesa 5 (a padaria tem 5 mesas, Sandro 08/12)',mesas.includes('Mesa 5')&&!mesas.includes('Mesa 6'),mesas.join(','));
await p.click('[data-m="Mesa 3"]');await W();
await p.goto(U+'#pedidos');await W(300);
await p.fill('#pdTxt','*Pedido #ZZ11 · Maria Maria Padaria*\n1× Café expresso · R$ 7,00\n\n🏪 Retirar no balcão · agora\nPagamento: Pix\n*Total: R$ 7,00*\nNome: Ana');await p.click('#pdAdd');await W();
await p.fill('#pdTxt',pedMesa);await p.click('#pdAdd');await W();
const first=await p.$eval('#pdList .ped',e=>e.textContent);
ok(tag+': pedido de mesa vai pro topo com selo "🪑 MESA 3"',/🪑 MESA 3/.test(first),first.slice(0,80));
await p.locator('#pdList .ped.pmesa [data-pn]').click();await W();
const com=JSON.parse(await p.evaluate(()=>localStorage.getItem('pad_com')));
ok(tag+': aceitar soma na comanda "Mesa 3"',!!com['Mesa 3']&&Object.values(com['Mesa 3'].i).reduce((a,b)=>a+b,0)===1&&!Object.keys(com).some(k=>/^Pedido #/.test(k)),JSON.stringify(com));
// cancelar tira só o que entrou
await p.locator('#pdList .ped.pmesa [data-pc]').click();await W(100);await p.locator('#pdList .ped.pmesa [data-pc]').click();await W();
const com2=JSON.parse(await p.evaluate(()=>localStorage.getItem('pad_com')));
ok(tag+': cancelar tira o pedido da comanda da mesa',!com2['Mesa 3']||!Object.keys(com2['Mesa 3'].i).length,JSON.stringify(com2));
await p.goto(U+'#dono');await W(300);
const k=await p.textContent('#kpis');
ok(tag+': Painel mostra ticket médio mesa × retirada × entrega',/Ticket médio/.test(k)&&/Mesa/.test(k)&&/Retirada · 1 pedido/.test(k),k.slice(0,300));
ok(tag+': console limpo',errs.length===0,errs.join(' | '));
await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length} PASS`);process.exit(f?1:0);})();
