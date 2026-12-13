// Cardápio Maria Maria: de onde veio o pedido (QR impresso com ?o=mesa, ?o=balcao, ?o=sacola, ?o=cartaz, ?o=status, ?o=dono...).
// Antes: o app ignorava ?o=, a mensagem não dizia de onde o cliente veio e o Painel não tinha como medir qual QR vende.
// Agora: ?o= válido fica guardado 7 dias no aparelho, a mensagem do pedido ganha "Origem: Cartão de mesa", a URL é limpa
// (link copiado não leva o ?o=), o pedido colado na aba Pedidos guarda a origem e o Painel mostra "De onde vieram os pedidos (7 dias)".
// Também confere que /?o=mesa abre sem internet depois da 1ª visita (service worker em localhost).
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/cardapio-maria-origem.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const U='http://localhost:'+(process.env.QA_PORT||8000)+'/cardapio/maria-maria/';
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
await ctx.addInitScript(()=>{if(!localStorage.getItem('pad_perfil'))localStorage.setItem('pad_perfil','"dono"')}); /* 08/12: celular novo entra como Balcão; este teste usa a equipe inteira (perfil Dono) */

await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:''}));
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text()))errs.push(m.text())});
let msg=null;await p.exposeFunction('__wa',u=>{msg=u});
await p.addInitScript(()=>{const o=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(/wa\.me/.test(this.href)){window.__wa(this.href);return}return o.apply(this,arguments)}});
const pede=async()=>{msg=null;await p.locator('#menu .item .add').first().click();await p.fill('#cNome','Teste');await p.click('#send');await p.waitForTimeout(300);return msg?decodeURIComponent(msg.split('text=')[1]):''};
// sem QR
await p.goto(U);await p.waitForTimeout(400);
let t=await pede();ok('sem ?o=: mensagem sem linha de origem',!!t&&!/Origem:/.test(t),t);
// cada valor impresso nos QRs
for(const [o,lb] of [['cartaz','Cartaz'],['balcao','Display do balcão'],['mesa','Cartão de mesa'],['sacola','Adesivo da sacola'],['status','Status do WhatsApp'],['dono','Página do dono']]){
  await p.goto(U+'?o='+o);await p.waitForTimeout(350);
  ok('?o='+o+': URL limpa (sem ?o=)',!/[?&]o=/.test(p.url()),p.url());
  t=await pede();ok('?o='+o+': mensagem diz "Origem: '+lb+'"',new RegExp('\\nOrigem: '+lb+'$').test(t),t.slice(-60));}
// origem fica guardada ao voltar sem QR; valor inválido não apaga
await p.goto(U+'?o=xyz');await p.waitForTimeout(300);t=await pede();
ok('volta sem QR (ou ?o= inválido): mantém a última origem',/Origem: Página do dono$/.test(t),t.slice(-40));
// vence depois de 7 dias
await p.evaluate(()=>{const x=JSON.parse(localStorage.getItem('pad_orig'));x.t-=8*864e5;localStorage.setItem('pad_orig',JSON.stringify(x))});
await p.goto(U);await p.waitForTimeout(300);t=await pede();ok('origem vence em 7 dias',!/Origem:/.test(t),t.slice(-40));
// equipe: cola o pedido e o Painel conta
await p.goto(U+'?o=mesa');await p.waitForTimeout(300);const t1=await pede();
await p.goto(U+'?o=sacola');await p.waitForTimeout(300);const t2=await pede();
await p.goto(U+'#pedidos');await p.waitForTimeout(300);
for(const x of [t1,t2,t]){await p.fill('#pdTxt',x);await p.click('#pdAdd');await p.waitForTimeout(200)}
const peds=JSON.parse(await p.evaluate(()=>localStorage.getItem('pad_peds')));
ok('pedido colado guarda a origem',peds.map(x=>x.o).sort().join(',')===',mesa,sacola',JSON.stringify(peds.map(x=>x.o)));
await p.goto(U+'#dono');await p.waitForTimeout(300);
const k=await p.textContent('#origKpi');
ok('Painel: "De onde vieram os pedidos" conta por QR',/Cartão de mesa\s*1/.test(k)&&/Adesivo da sacola\s*1/.test(k)&&/Sem QR \(link direto\)\s*1/.test(k),k);
ok('console limpo',errs.length===0,errs.join(' | '));
// sem internet: /?o=mesa abre depois da 1ª visita
await p.goto(U);await p.evaluate(()=>Promise.race([navigator.serviceWorker.ready,new Promise(r=>setTimeout(r,8000))]));await p.reload();await p.waitForTimeout(800);
await ctx.setOffline(true);let off=false;try{await p.goto(U+'?o=status');await p.waitForTimeout(500);off=/X-Bacon/.test(await p.textContent('#menu'))}catch(e){}
ok('sem internet: /?o=status abre o cardápio (service worker)',off);
await ctx.setOffline(false);
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length} PASS`);process.exit(f?1:0);})();
