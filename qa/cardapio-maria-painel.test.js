// Cardápio Maria Maria: PAINEL DO DONO MAIS LIMPO, 08/12/2026.
// Antes: 8 cartões do mesmo tamanho, a maioria "0" (Café Fiel, encomendas, sobra "—", pedidos de hoje repetido),
// sem um número principal; "Acabou hoje" era uma lista de 35 linhas (~1.500 px de rolagem no Painel).
// Balcão: "Venda rápida" (o toque mais usado do Germano) ficava abaixo das 12 mesas; agora vem primeiro.
// Agora: 1 cartão grande "Hoje no caixa" (R$ do dia + contas, comandas abertas, pedidos pelo app, fila com link),
// cartões vazios somem até ter dado, e "Acabou hoje" vira grade de 2 colunas com o item marcado riscado.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/cardapio-maria-painel.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const U='http://localhost:'+(process.env.QA_PORT||8000)+'/cardapio/maria-maria/';
(async()=>{const b=await chromium.launch();
for(const [w,h,cs] of [[390,844,'light'],[320,640,'dark']]){const tag=w+'px '+cs;
const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,colorScheme:cs});
await ctx.addInitScript(()=>{if(!localStorage.getItem('pad_perfil'))localStorage.setItem('pad_perfil','"dono"')}); /* 08/12: celular novo entra como Balcão; este teste usa a equipe inteira (perfil Dono) */

await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:''}));await ctx.route(/wa\.me/,r=>r.abort());
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text()))errs.push(m.text())});
const W=(t=250)=>p.waitForTimeout(t);
await p.goto(U);await W(300);
await p.evaluate(()=>localStorage.setItem('pad_vend',JSON.stringify([{p:'Mesa 2',t:86.5},{p:'Balcão',t:12}])));
await p.goto(U+'?r#dono');await W(400);
const hero=p.locator('#kpis .khero');
ok(tag+': cartão grande "Hoje no caixa"',await hero.count()===1&&/Hoje no caixa/.test(await hero.textContent()));
const ht=await hero.textContent();
ok(tag+': mostra R$ 98,50 e "2 contas fechadas"',/R\$ 98,50/.test(ht)&&/2\s*contas fechadas/.test(ht),ht);
ok(tag+': traz pedidos pelo app e fila com link',/pedidos? pelo app/.test(ht)&&await hero.locator('a[href="#pedidos"]').count()===1,ht);
const fs=await hero.locator('b').first().evaluate(e=>parseFloat(getComputedStyle(e).fontSize));
ok(tag+': número do caixa em destaque (≥ 34 px)',fs>=34,fs);
const kt=await p.textContent('#kpis');
ok(tag+': sem cartões vazios (Café Fiel 0, encomendas R$ 0, sobra —)',!/Café Fiel/.test(kt)&&!/encomendas de festas/.test(kt)&&!/—/.test(kt),kt.slice(0,300));
const cols=await p.$eval('#outList',e=>getComputedStyle(e).gridTemplateColumns.split(' ').length);
ok(tag+': "Acabou hoje" em 2 colunas',cols===2,cols);
const lab=p.locator('#outList label').first();await lab.click();await W();
const st=await lab.evaluate(e=>[getComputedStyle(e.querySelector('span')).textDecorationLine,getComputedStyle(e).backgroundColor]);
ok(tag+': item marcado fica riscado e com fundo próprio',/line-through/.test(st[0]),JSON.stringify(st));
const out=JSON.parse(await p.evaluate(()=>localStorage.getItem('pad_out')));ok(tag+': marcar continua gravando "acabou"',out.length===1,JSON.stringify(out));
await lab.click();await W();
const hs=await p.$$eval('#outList label',ls=>ls.map(l=>l.getBoundingClientRect().height).filter(x=>x<44));ok(tag+': cada quadradinho ≥ 44 px',hs.length===0,hs.join(','));
await p.goto(U+'#comanda');await W(300);
const bb=await p.locator('#balcao').boundingBox(),mb=await p.locator('#mesas').boundingBox();
ok(tag+': balcão: "Venda rápida" no topo, antes das mesas e na 1ª tela',bb.y<mb.y&&bb.y+bb.height<=h,JSON.stringify([bb.y,mb.y]));
const ph=await p.$eval('#novaCom',e=>e.scrollWidth<=e.clientWidth+1);ok(tag+': campo da comanda sem texto cortado',ph);
const ov=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok(tag+': sem rolagem lateral',ov<=1,ov);
ok(tag+': console sem erro',!errs.length,errs.join(' | '));
await ctx.close()}
await b.close();R.forEach(x=>console.log(x));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length} PASS`);process.exit(f?1:0)})();
