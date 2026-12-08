// Forno da Helê (cardapio/forno-da-hele/): página de encomenda do bolo da ceia de Natal (08/12/2026).
// Antes: não existia (404). Agora: bolo da ceia R$ 110 com 3 sabores, dia (23 ou 24/12) e horário, nome, total na hora,
// pedido com código #H-XXXX que abre o WhatsApp dela (JV 08/12); sem WhatsApp configurado mostra a mensagem em vez de abrir (modo prévia);
// depois de dom 20/12 23h59 as encomendas de Natal fecham sozinhas. Toque de 44 px, reduce-motion e console sem erro.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/cardapio-forno-da-hele.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const U='http://localhost:'+(process.env.QA_PORT||8000)+'/cardapio/forno-da-hele/';
async function abrir(b,dataFake,rm){
  const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:rm||'no-preference'});
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  if(dataFake)await p.addInitScript(t=>{const D=Date;const off=t-D.now();class F extends D{constructor(...a){super(...(a.length?a:[D.now()+off]))}static now(){return D.now()+off}};window.Date=F},dataFake);
  p._wa=[];await p.exposeFunction('__wa',u=>p._wa.push(u));
  await p.addInitScript(()=>{const o=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(/wa\.me/.test(this.href)){window.__wa(this.href);return}return o.apply(this,arguments)}});
  const res=await p.goto(U);await p.waitForTimeout(400);return {ctx,p,errs,res};}
(async()=>{const b=await chromium.launch();
{const {ctx,p,errs,res}=await abrir(b,new Date('2026-12-10T12:00:00-03:00').getTime());
  ok('página abre (200)',res.status()===200);
  ok('nome da marca no topo',(await p.textContent('h1')).includes('Forno da Helê'));
  ok('preço do bolo R$ 110',(await p.textContent('#prodPreco')).trim()==='R$ 110');
  ok('prazo mostra quantos dias faltam',/até dom 20\/12 · faltam \d+ dias/.test(await p.textContent('#prazo')),await p.textContent('#prazo'));
  ok('com WhatsApp configurado: sem faixa de prévia',await p.isHidden('#previa'));
  ok('botão começa travado pedindo o sabor',await p.isDisabled('#enviar')&&/Escolha um sabor/.test(await p.textContent('#enviar')));
  const alvos=await p.$$eval('.qtd button,.chip,.cta',a=>a.filter(x=>x.offsetParent).map(x=>Math.min(x.getBoundingClientRect().width,x.getBoundingClientRect().height)));
  ok('todo toque tem 44 px ou mais',alvos.length>0&&alvos.every(v=>v>=44),JSON.stringify(alvos));
  await p.click('.sabor:nth-of-type(1) .mais');await p.click('.sabor:nth-of-type(1) .mais');await p.click('.sabor:nth-of-type(2) .mais');
  ok('total soma na hora (3 × 110 = R$ 330)',(await p.textContent('#total')).trim()==='R$ 330',await p.textContent('#total'));
  ok('barra fixa aparece com bolo escolhido',await p.isVisible('#barra'));
  ok('ainda pede o dia',/dia de buscar/.test(await p.textContent('#enviar')));
  await p.click('#dias .chip >> nth=1');await p.click('#horas .chip >> nth=0');
  ok('ainda pede o nome',/nome/.test(await p.textContent('#enviar')));
  await p.fill('#nome','Ana Teste');await p.fill('#obs','sem coco');
  ok('botão libera com o total',!(await p.isDisabled('#enviar'))&&/R\$ 330/.test(await p.textContent('#enviar')));
  await p.click('#enviar');await p.waitForTimeout(200);
  const wa=p._wa[0]||'';const m=decodeURIComponent((wa.split('text=')[1]||''));
  ok('abre o WhatsApp da Helenice',wa.startsWith('https://wa.me/5537991941270?text='),wa.slice(0,60));
  ok('mensagem tem código, itens, total, dia, nome e pedido especial',/Pedido #H-[A-Z0-9]{4}/.test(m)&&/2x Bolo da Ceia Chocolate com brigadeiro · R\$ 220/.test(m)&&/1x Bolo da Ceia Ninho com morango · R\$ 110/.test(m)&&/Total: R\$ 330/.test(m)&&/Buscar: qui 24\/12 · Manhã/.test(m)&&/Nome: Ana Teste/.test(m)&&/Pedido especial: sem coco/.test(m),m);
  ok('nome fica guardado para a próxima vez',JSON.parse(await p.evaluate(()=>localStorage.getItem('fh-ult'))).nome==='Ana Teste');
  ok('console sem erro',errs.length===0,errs.join(' | '));
  await p.screenshot({path:'qa/shots-forno-da-hele.png',fullPage:true});await ctx.close();}
{const {ctx,p}=await abrir(b,new Date('2026-12-10T12:00:00-03:00').getTime());
  await p.evaluate(()=>{});for(let i=0;i<7;i++)await p.click('.sabor:nth-of-type(3) .mais');
  ok('limite de 6 bolos por pedido, com dica',(await p.textContent('#q2'))==='6'&&/WhatsApp/.test(await p.textContent('#dica')));await ctx.close();}
{const {ctx,p,errs}=await abrir(b,new Date('2026-12-21T08:00:00-03:00').getTime());
  ok('depois de 20/12: pedido some e aparece "fecharam"',await p.isHidden('#cardPedido')&&await p.isVisible('#cardFechado'));
  ok('depois de 20/12: selo diz encerradas',/encerradas/.test(await p.textContent('#prazo')));
  ok('console sem erro (fechado)',errs.length===0,errs.join(' | '));await ctx.close();}
{const {ctx,p,errs}=await abrir(b,null,'reduce');
  ok('reduce-motion: ilustração parada',(await p.$eval('.ilus',e=>getComputedStyle(e).animationName))==='none');
  ok('console sem erro (reduce)',errs.length===0,errs.join(' | '));await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(R.join('\n'));console.log(`${R.length-f}/${R.length} PASS`);process.exit(f?1:0);})();
