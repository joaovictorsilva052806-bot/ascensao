// Cardápio Maria Maria: busca e destaques da casa (07/12/2026), padrão dos apps de pedido (iFood, Anota AI, Goomer).
// Antes: cardápio longo só com rolagem e abas de categoria; nada em destaque e nenhum jeito de procurar um item.
// Agora: campo "Buscar" (ignora acento e maiúscula), "⭐ Destaques da casa" no topo (a padaria escolhe no Painel, sincroniza),
// e o + do destaque e o do cardápio ficam iguais.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/cardapio-maria-busca.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const U='http://localhost:'+(process.env.QA_PORT||8000)+'/cardapio/maria-maria/';
(async()=>{const b=await chromium.launch();
for(const [w,h] of [[390,844],[320,640]]){const tag=w+'px';
  const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true});
await ctx.addInitScript(()=>{if(!localStorage.getItem('pad_perfil'))localStorage.setItem('pad_perfil','"dono"')}); /* 08/12: celular novo entra como Balcão; este teste usa a equipe inteira (perfil Dono) */

  await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text()))errs.push(m.text())});
  await p.goto(U);await p.waitForTimeout(500);
  ok(tag+': destaques da casa no topo',await p.isVisible('#destBox .dest .item'));
  const n0=await p.locator('#menu .item').count();
  await p.fill('#busca','CAFE COM LEITE');await p.waitForTimeout(150);
  const nomes=await p.$$eval('#menu .item .t b',b=>b.map(x=>x.textContent));
  ok(tag+': busca sem acento e em maiúscula acha "Café com leite"',nomes.some(t=>/Café com leite/.test(t)),nomes.join(','));
  ok(tag+': busca filtra o resto',nomes.length<n0&&nomes.length>0,nomes.length+'/'+n0);
  ok(tag+': destaques somem durante a busca',!(await p.isVisible('#destBox .dest')));
  ok(tag+': categorias só das que têm resultado',(await p.locator('#cats a').count())>=1&&(await p.locator('#cats a').count())<6);
  await p.fill('#busca','xyzabc');await p.waitForTimeout(150);
  ok(tag+': busca sem resultado explica',/Nada com “xyzabc”/.test(await p.textContent('#menu')));
  await p.fill('#busca','');await p.waitForTimeout(150);
  ok(tag+': limpar a busca volta tudo',(await p.locator('#menu .item').count())===n0);
  // + no destaque atualiza o item do cardápio também
  const id=await p.locator('#destBox .item').first().getAttribute('data-id');
  await p.locator('#destBox .item').first().locator('.add').click();await p.waitForTimeout(150);
  const qs=await p.$$eval(`.item[data-id="${id}"] .n`,n=>n.map(x=>x.textContent));
  ok(tag+': + do destaque soma igual nos dois lugares',qs.length===2&&qs.every(x=>x==='1'),qs.join(','));
  ok(tag+': sacola mostra 1 item',/1 item/.test(await p.textContent('#bagQ')));
  // painel: marcar destaque
  await p.goto(U+'#dono');await p.waitForTimeout(300);await p.evaluate(()=>document.querySelectorAll('details.cfg').forEach(d=>d.open=true));
  const pe=p.locator('#pList [data-pe]').nth(4);const pid=await pe.getAttribute('data-pe');await pe.click();
  await p.check('#pDest');await p.click('#pSalvar');await p.waitForTimeout(200);
  ok(tag+': destaque salvo',JSON.parse(await p.evaluate(()=>localStorage.getItem('pad_dest'))).includes(pid));
  await p.goto(U+'#cardapio');await p.waitForTimeout(300);
  ok(tag+': novo destaque aparece no topo',await p.locator(`#destBox .item[data-id="${pid}"]`).count()===1);
  const bb=await p.locator('#busca').boundingBox();ok(tag+': busca com toque ≥ 44 px',bb.height>=44);
  ok(tag+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  ok(tag+': console limpo',errs.length===0,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length} PASS`);process.exit(f?1:0);})();
