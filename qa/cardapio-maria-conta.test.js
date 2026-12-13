// Cardápio Maria Maria: PEDIDOS PELO APP NO MÊS (Painel), 08/12/2026.
// Antes: o Painel só mostrava pedidos de hoje e 7 dias, e a fila apaga o pedido entregue depois de 2 dias,
// então ninguém sabia quanto o app vendeu no mês (base de qualquer conversa sobre o app com o dono).
// Agora: todo pedido #XXXX marcado "entregue" entra numa conta mensal guardada à parte (chave pad_conta, vai pra planilha),
// o Painel mostra total, nº de pedidos, ticket médio, por mesa/retirada/entrega e os meses anteriores,
// e "Copiar resumo do mês" gera o texto pro WhatsApp. Não conta duas vezes e não conta exemplo.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/cardapio-maria-conta.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const U='http://localhost:'+(process.env.QA_PORT||8000)+'/cardapio/maria-maria/';
(async()=>{const b=await chromium.launch();
for(const [w,h] of [[390,844],[320,640]]){const tag=w+'px';
const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true});
await ctx.addInitScript(()=>{if(!localStorage.getItem('pad_perfil'))localStorage.setItem('pad_perfil','"dono"')}); /* 08/12: celular novo entra como Balcão; este teste usa a equipe inteira (perfil Dono) */

await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:''}));
await ctx.route(/wa\.me/,r=>r.abort());
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text()))errs.push(m.text())});
await p.addInitScript(()=>{window.__cp=[];try{Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{window.__cp.push(t);return Promise.resolve()}},configurable:true})}catch(e){}});
const W=(t=250)=>p.waitForTimeout(t);
await p.goto(U);await W(300);
await p.evaluate(()=>localStorage.setItem('pad_conta',JSON.stringify({'2026-11':{OLD1:{v:50,m:'ret',o:''},OLD2:{v:30,m:'ent',o:''}}})));
await p.reload();await W(300);
await p.goto(U+'#dono');await W(300);
let t=await p.textContent('#contaApp');
ok(tag+': Painel tem "Pedidos pelo app no mês"',await p.isVisible('#contaApp'));
ok(tag+': mês sem pedido explica quando aparece',/Aparece quando o 1º pedido/.test(t),t);
ok(tag+': mostra mês anterior (novembro R$ 80,00 com 2)',/novembro de 2026: R\$ 80,00 \(2\)/.test(t),t);
const pedidos=[['ZZ21','7,00','🏪 Retirar no balcão · agora'],['ZZ22','12,50','🏪 Retirar no balcão · agora']];
await p.goto(U+'#pedidos');await W(300);
for(const [id,v,m] of pedidos){await p.fill('#pdTxt',`*Pedido #${id} · Maria Maria Padaria*\n1× Café expresso · R$ ${v}\n\n${m}\nPagamento: Pix\n*Total: R$ ${v}*\nNome: Ana`);await p.click('#pdAdd');await W(150)}
// leva só o 1º até entregue
for(let i=0;i<6;i++){const bt=p.locator('#pdList .ped').filter({hasText:'ZZ21'}).locator('[data-pn]');if(!await bt.count())break;await bt.click();await W(150)}
let c=JSON.parse(await p.evaluate(()=>localStorage.getItem('pad_conta')));
const ym=await p.evaluate(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')});
ok(tag+': entregue entra na conta do mês',c[ym]&&c[ym].ZZ21&&c[ym].ZZ21.v===7,JSON.stringify(c));
ok(tag+': pedido ainda aberto não entra',!(c[ym]||{}).ZZ22,JSON.stringify(c));
ok(tag+': mês anterior preservado',c['2026-11']&&c['2026-11'].OLD1.v===50);
await p.reload();await W(300);
c=JSON.parse(await p.evaluate(()=>localStorage.getItem('pad_conta')));
ok(tag+': recarregar não conta duas vezes',Object.keys(c[ym]).length===1,JSON.stringify(c));
await p.goto(U+'#dono');await W(300);
t=await p.textContent('#contaApp');
ok(tag+': Painel mostra R$ 7,00 e "1 pedido entregue"',/R\$ 7,00/.test(t)&&/1 pedido entregue/.test(t),t);
ok(tag+': separa por tipo (Retirada · 1)',/Retirada · 1/.test(t),t);
const cp=p.locator('#contaCp');const bh=(await cp.boundingBox()).height;
ok(tag+': botão copiar com 44 px ou mais',bh>=44,bh);
await cp.click();await W(300);
const txt=(await p.evaluate(()=>window.__cp))[0]||'';
ok(tag+': resumo copiado traz mês, total e regra',/Pedidos pelo app · dezembro de 2026/.test(txt)&&/Total: R\$ 7,00/.test(txt)&&/Balcão não entra/.test(txt),txt);
const ov=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
ok(tag+': sem rolagem lateral',ov<=1,ov);
await p.screenshot({path:`/tmp/conta-${w}.png`,fullPage:false});
ok(tag+': console sem erro',!errs.length,errs.join(' | '));
await ctx.close()}
await b.close();R.forEach(x=>console.log(x));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length} PASS`);process.exit(f?1:0)})();
