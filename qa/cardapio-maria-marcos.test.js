// Cardápio Maria Maria: regiões e lista dos destaques para leitor de tela (08/12/2026, revisão 17h23).
// Antes: depois do redesenho (#491/#492) a página não tinha região principal (axe "landmark-one-main" e
// 41 trechos fora de região, "region") e "Destaques da casa" era role="list" com botões soltos dentro, sem
// nenhum listitem (axe "aria-required-children"): o leitor anunciava "lista, 0 itens" e pulava os produtos.
// Agora: <main> em volta das abas (cabeçalho fica fora, como banner de topo) e os destaques são um grupo comum.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/cardapio-maria-marcos.test.js
// (axe-core opcional: AXE=/caminho/axe.min.js roda também as 4 regras do axe)
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const U='http://localhost:'+(process.env.QA_PORT||8000)+'/cardapio/maria-maria/';
const marcos=p=>p.evaluate(()=>{
  const mains=[...document.querySelectorAll('main,[role=main]')];const m=mains[0];
  const hd=document.querySelector('.wrap>header');
  const ruins=[...document.querySelectorAll('[role=list]')].filter(l=>[...l.children].some(c=>c.getAttribute('role')!=='listitem'&&c.tagName!=='LI')).map(l=>l.className||l.id);
  const fora=[...document.querySelectorAll('.wrap section[data-tab]:not([hidden]) *')].filter(e=>e.childElementCount===0&&e.textContent.trim()&&e.getClientRects().length&&!e.closest('main,[role=main],header,nav,footer,aside,dialog,[role=dialog]')).length;
  return {n:mains.length,abas:m?[...document.querySelectorAll('section[data-tab]')].every(s=>m.contains(s)):false,
    hdFora:!!hd&&!(m&&m.contains(hd)),ruins,fora};
});
(async()=>{const b=await chromium.launch();
for(const [w,h] of [[390,844],[320,640]]){const tag=w+'px';
  const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true});
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text()))errs.push(m.text())});
  await p.goto(U);await p.waitForTimeout(600);
  ok(tag+': destaques aparecem',await p.isVisible('#destBox .dest .item'));
  let r=await marcos(p);
  ok(tag+': uma região principal',r.n===1,'main='+r.n);
  ok(tag+': todas as abas dentro da região principal',r.abas);
  ok(tag+': cabeçalho fora da principal (banner de topo)',r.hdFora);
  ok(tag+': nenhuma lista sem itens de lista',!r.ruins.length,r.ruins.join(','));
  ok(tag+': nenhum texto da aba fora de região',r.fora===0,r.fora+' trechos');
  await p.locator('#destBox .item').first().locator('.add').click();await p.waitForTimeout(200);
  r=await marcos(p);
  ok(tag+': depois do + nos destaques, lista continua certa',!r.ruins.length,r.ruins.join(','));
  if(process.env.AXE){await p.addScriptTag({path:process.env.AXE});
    const v=await p.evaluate(async()=>(await axe.run(document,{runOnly:{type:'rule',values:['landmark-one-main','region','aria-required-children','landmark-banner-is-top-level']}})).violations.map(x=>x.id));
    ok(tag+': axe (4 regras) sem violações',!v.length,v.join(','));}
  ok(tag+': console sem erro',!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();
const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log(`\n${R.length-f.length}/${R.length} PASS`);process.exit(f.length?1:0);})();
