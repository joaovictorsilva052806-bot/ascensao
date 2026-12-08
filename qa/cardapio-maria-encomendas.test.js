// Cardápio Maria Maria: cardápio de ENCOMENDAS real e fim das sobras de exemplo no Painel (08/12/2026).
// Antes: a aba Encomendas tinha 6 itens e um bolo com preços inventados (por isso ficava escondida), sem antecedência por item,
// sem como a padaria colar o cardápio de encomendas, e o Painel somava encomendas e caixa de exemplo ("Dona Rosa", R$ 412,50, "+44 contas").
// Agora: Painel > Cardápio de encomendas aceita "nome | descrição | preço | antecedência | categoria" (Natal, Réveillon, Festa, Cestas, Doces),
// a aba Encomendas só aparece para o cliente quando há item real, agrupa por categoria, bloqueia data antes da antecedência,
// fecha Natal depois de 20/12 e Réveillon depois de 27/12, e o Painel não mostra mais nenhum número de exemplo.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/cardapio-maria-encomendas.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const U='http://localhost:'+(process.env.QA_PORT||8000)+'/cardapio/maria-maria/';
const LISTA=['Panetone 750 g | frutas ou gotas de chocolate | 42 | 3 | Natal','Cento de salgados fritos | coxinha, risole, bolinha de queijo | 70 | 2 | festa',
 'Cesta de café | pães, bolo e frios | 120,00 | 5 | Cestas','Chester assado | inteiro | A CONFERIR | 4 | Natal','Espumante sem álcool | 750 ml | 35 | 1 | Reveillon'].join('\n');
async function run(b,dataFake,tag){
  const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text()))errs.push(m.text())});
  if(dataFake)await p.addInitScript(t=>{const D=Date;const off=t-D.now();class F extends D{constructor(...a){super(...(a.length?a:[D.now()+off]))}static now(){return D.now()+off}};window.Date=F},dataFake);
  let msg=null;await p.exposeFunction('__wa',u=>{msg=u});
  await p.addInitScript(()=>{const o=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(/wa\.me/.test(this.href)){window.__wa(this.href);return}return o.apply(this,arguments)}});
  return {ctx,p,errs,get msg(){return msg}};}
(async()=>{const b=await chromium.launch();
{const {ctx,p,errs}=await run(b,null);
  await p.goto(U);await p.waitForTimeout(400);
  ok('sem item real: aba Encomendas escondida do cliente',!(await p.$$eval('#tabbar button',a=>a.map(x=>x.textContent))).some(t=>/Encomendas/.test(t)));
  await p.goto(U+'#encomendas');await p.waitForTimeout(300);
  ok('sem item real: #encomendas cai no cardápio',!(await p.isHidden('#tab-cardapio')));
  await p.goto(U+'#dono');await p.waitForTimeout(400);
  const k=await p.textContent('#tab-dono');
  ok('Painel sem encomenda de exemplo',!/Dona Rosa|Carlos \(igreja\)|Ana P\./.test(k));
  ok('Painel sem selo/aviso de exemplo',!/exemplo/i.test(k.replace(/Começar sem exemplos|Apaga os exemplos/g,'')),(k.match(/.{30}exemplo.{30}/i)||[''])[0]);
  ok('Painel: caixa começa em R$ 0 (sem R$ 412,50 inventado)',/R\$\s*0/.test(await p.textContent('#kpis'))&&!/746|412/.test(await p.textContent('#kpis')),await p.textContent('#kpis'));
  await p.goto(U+'#comanda');await p.waitForTimeout(300);
  ok('Caixa do dia sem valores de exemplo',!/412|238|exemplo/.test(await p.textContent('#caixa')),await p.textContent('#caixa'));
  await p.goto(U+'#salgados');await p.waitForTimeout(300);
  ok('Sobra da semana sem número inventado nem NaN',!/NaN|exemplo/i.test(await p.textContent('#perdaHero')),await p.textContent('#perdaHero'));
  // colar o cardápio de encomendas
  await p.goto(U+'#dono');await p.waitForTimeout(300);await p.click('#gEnc summary');
  await p.fill('#ecTxt',LISTA);await p.click('#ecAdd');await p.waitForTimeout(300);
  const enc=JSON.parse(await p.evaluate(()=>localStorage.getItem('pad_encm')));
  ok('colar lista: 4 itens com preço (A CONFERIR fica de fora)',enc.length===4,JSON.stringify(enc.map(i=>i[1])));
  ok('colar lista: preço, antecedência e categoria certos',JSON.stringify(enc.map(i=>[i[3],i[6],i[7]]))==='[[42,3,"Natal"],[70,2,"Festa"],[120,5,"Cestas"],[35,1,"Réveillon"]]',JSON.stringify(enc.map(i=>[i[3],i[6],i[7]])));
  ok('colar lista: aviso diz quantos ficaram de fora',/1 sem preço/.test(await p.textContent('#toast').catch(()=>'')||''),'');
  await p.fill('#ecTxt','Panetone 750 g | frutas | 45 | 3 | Natal');await p.click('#ecAdd');await p.waitForTimeout(200);
  const e2=JSON.parse(await p.evaluate(()=>localStorage.getItem('pad_encm')));
  ok('mesmo nome atualiza o preço (não duplica)',e2.length===4&&e2[0][3]===45);
  await p.goto(U+'#cardapio');await p.waitForTimeout(300);
  ok('aba Encomendas aparece para o cliente',(await p.$$eval('#tabbar button',a=>a.map(x=>x.textContent))).some(t=>/Encomendas/.test(t)));
  await p.goto(U+'#encomendas');await p.waitForTimeout(400);
  ok('aba Encomendas abre com itens reais',!(await p.isHidden('#tab-encomendas'))&&/Panetone 750 g/.test(await p.textContent('#encList')));
  const cats=await p.$$eval('#encList .ecat',a=>a.map(x=>x.textContent.replace(/^\S+\s/,'')));
  ok('agrupado por categoria na ordem Natal, Réveillon, Festa, Cestas',cats.join('|')==='Natal|Réveillon|Festa|Cestas',cats.join('|'));
  ok('item mostra a antecedência',/Pedir com 5 dias de antecedência/.test(await p.textContent('#encList')));
  ok('sem bolo com preço inventado',await p.isHidden('#bBox'));
  // antecedência: cesta (5 dias) → 1ª data ≥ hoje+5
  await p.locator('#encList .item',{hasText:'Cesta de café'}).locator('.add').click();await p.waitForTimeout(200);
  const v=await p.$eval('#eDia',s=>s.options[0].value);const [dd,mm]=v.split('/').map(Number);
  const hoje=new Date();hoje.setHours(0,0,0,0);let d=new Date(hoje.getFullYear(),mm-1,dd);if(d<hoje)d.setFullYear(d.getFullYear()+1);
  ok('1ª data de retirada respeita 5 dias de antecedência',(d-hoje)/864e5>=5,v);
  await p.fill('#eNome','Teste');await p.click('#eSend');await p.waitForTimeout(300);
  ok('console limpo',errs.length===0,errs.join(' | '));await ctx.close();}
// depois de 20/12: Natal encerrado, Réveillon aberto
{const {ctx,p,errs}=await run(b,new Date(new Date().getFullYear(),11,22,10).getTime());
  await p.goto(U+'planilha/');
  await p.evaluate(()=>{localStorage.setItem('pad_menuv','2');localStorage.setItem('pad_encm',JSON.stringify([["k1","Panetone","",42,"🎄","",3,"Natal"],["k2","Espumante","",35,"🥂","",1,"Réveillon"]]))});
  await p.goto(U+'#encomendas');await p.waitForTimeout(400);
  const t=await p.textContent('#encList');
  ok('22/12: Natal aparece como "Encomendas encerradas"',/Panetone\s*Encomendas encerradas/.test(t),t);
  ok('22/12: Natal sem botão de pôr',await p.locator('#encList .item',{hasText:'Panetone'}).locator('.add').count()===0);
  ok('22/12: Réveillon segue aberto',await p.locator('#encList .item',{hasText:'Espumante'}).locator('.add').count()===1);
  ok('22/12: faixa de prazo só com Réveillon até 27/12',/Réveillon até 27\/12/.test(await p.textContent('#prazoNatal'))&&!/Natal até/.test(await p.textContent('#prazoNatal')),await p.textContent('#prazoNatal'));
  ok('22/12: console limpo',errs.length===0,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length} PASS`);process.exit(f?1:0);})();
