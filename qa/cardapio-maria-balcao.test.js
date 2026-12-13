// Cardápio Maria Maria: balcão e painel mais rápidos + achados do QA por personas (07/12/2026).
// Público: Germano (gerente, no balcão, uma mão, correria) e Bernardo (dono, olha o resultado do dia).
// Antes: no iPhone SE a sacola flutuante cobria o "Enviar pedido no WhatsApp"; o aviso "Coloque seu nome" ficava vermelho depois de preencher;
// "Outro bairro (a combinar) · a combinar"; "Painel da dona"; link azul padrão no Painel; o cabeçalho grande da loja ocupava a tela da equipe;
// o Painel tinha 8 mil px de rolagem com configuração misturada ao resultado do dia.
// Agora: sacola some quando o formulário aparece, aviso limpa ao digitar, bairro sem repetição, "Painel da padaria", link na cor da marca,
// cabeçalho enxuto na equipe e Painel com o resultado do dia em cima e o resto em grupos que abrem e fecham.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/cardapio-maria-balcao.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const U='http://localhost:'+(process.env.QA_PORT||8000)+'/cardapio/maria-maria/';
(async()=>{const b=await chromium.launch();
for(const [w,h] of [[320,568],[390,844]]){const tag=w+'px';
  const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true});
await ctx.addInitScript(()=>{if(!localStorage.getItem('pad_perfil'))localStorage.setItem('pad_perfil','"dono"')}); /* 08/12: celular novo entra como Balcão; este teste usa a equipe inteira (perfil Dono) */

  await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text()))errs.push(m.text())});
  await p.goto(U);await p.waitForTimeout(500);
  await p.locator('#menu .item .add').first().click();await p.waitForTimeout(150);
  ok(tag+': sacola aparece no meio do cardápio',await p.isVisible('#bag'));
  await p.locator('#send').scrollIntoViewIfNeeded();await p.waitForTimeout(400);
  ok(tag+': sacola some com o formulário na tela',!(await p.isVisible('#bag')));
  const cobre=await p.evaluate(()=>{const s=document.getElementById('send').getBoundingClientRect(),bg=document.getElementById('bag');if(bg.hidden)return false;const r=bg.getBoundingClientRect();return r.top<s.bottom&&r.bottom>s.top});
  ok(tag+': nada cobre o "Enviar pedido"',!cobre);
  await p.click('#send');await p.waitForTimeout(150);
  ok(tag+': aviso do nome aparece',await p.isVisible('#cErr'));
  await p.fill('#cNome','Ana');ok(tag+': aviso some ao digitar',!(await p.isVisible('#cErr')));
  await p.click('#mEnt');const bo=await p.$$eval('#cBairro option',o=>o.map(x=>x.textContent));
  ok(tag+': bairro sem "a combinar" repetido',!bo.some(t=>/a combinar.*a combinar/i.test(t)),bo.join(' | '));
  // equipe
  await p.goto(U+'#pedidos');await p.waitForTimeout(300);
  ok(tag+': equipe com cabeçalho enxuto (sem lema e fornada)',await p.evaluate(()=>getComputedStyle(document.querySelector('.lema')).display==='none'&&getComputedStyle(document.getElementById('fornada')).display==='none'));
  const top=await p.evaluate(()=>document.getElementById('tab-pedidos').getBoundingClientRect().top);
  ok(tag+': trabalho do balcão começa na 1ª metade da tela',top<h*0.45,Math.round(top)+'');
  await p.goto(U+'#cardapio');await p.waitForTimeout(200);
  ok(tag+': cliente continua com cabeçalho completo',await p.evaluate(()=>getComputedStyle(document.querySelector('.lema')).display!=='none'));
  // painel do dono
  await p.goto(U+'#dono');await p.waitForTimeout(300);
  ok(tag+': título "Painel da padaria"',/Painel da padaria/.test(await p.textContent('#tab-dono h2')));
  const hAntes=await p.evaluate(()=>document.documentElement.scrollHeight);
  ok(tag+': Painel enxuto (configuração fechada)',hAntes<4500,hAntes+'');
  ok(tag+': 6 grupos que abrem e fecham (Encomendas e Café na Porta 08/12; Perfis e PIN 08/12)',await p.locator('details.cfg').count()===6);
  ok(tag+': "Acabou hoje" fica à vista (uso diário)',await p.evaluate(()=>!document.getElementById('outList').closest('details')));
  const cor=await p.evaluate(()=>{const a=document.querySelector('#kpis a');return a?[getComputedStyle(a).color,getComputedStyle(a).textDecorationLine]:null});
  ok(tag+': link do Painel na cor da marca, sem sublinhado azul',cor&&cor[0]!=='rgb(0, 0, 238)'&&cor[1]==='none',JSON.stringify(cor));
  const lb=await p.$$eval('#outList label',ls=>ls.map(l=>l.getBoundingClientRect().height).filter(x=>x<44));
  ok(tag+': "Acabou hoje": linha inteira tocável ≥ 44 px',lb.length===0,lb.join(','));
  await p.click('#gProd summary');await p.waitForTimeout(150);
  ok(tag+': abrir "Produtos" mostra a lista',await p.isVisible('#pList'));
  const sm=await p.$$eval('details.cfg>summary',s=>s.map(x=>x.getBoundingClientRect().height).filter(x=>x<44));
  ok(tag+': grupos com toque ≥ 44 px',sm.length===0,sm.join(','));
  ok(tag+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  ok(tag+': console limpo',errs.length===0,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length} PASS`);process.exit(f?1:0);})();
