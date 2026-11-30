// Caixas com rolagem lateral (tabela da Privacidade, galeria do Lançamento) precisam rolar pelo TECLADO.
// Antes (até a main f37dbb6) a tabela "O que sai do aparelho" e a galeria de telas não recebiam foco:
// quem usa teclado ou leitor de tela não via as colunas cortadas (axe-core: scrollable-region-focusable, "serious").
// Agora: tabindex=0 + role=region + nome; Tab chega nela e a seta → rola. Sem erro de console, sem rolagem lateral da página.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/rolagem-teclado.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
(async()=>{const b=await chromium.launch();
for(const [route,sel] of [['privacidade/','.tw'],['lancamento/','.gal']])for(const vp of [{width:390,height:844},{width:1280,height:800}]){
  const ctx=await b.newContext({viewport:vp});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|Content Security/.test(m.text()))errs.push(m.text())});
  await p.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/,r=>r.abort());
  await p.goto(U+route);await p.waitForTimeout(600);const tag=route+' '+vp.width+'px: ';
  const a=await p.evaluate(s=>{const e=document.querySelector(s);return e&&{ti:e.getAttribute('tabindex'),role:e.getAttribute('role'),nome:(e.getAttribute('aria-label')||'').trim(),
    rola:e.scrollWidth>e.clientWidth+2,pag:document.documentElement.scrollWidth-innerWidth};},sel);
  ok(tag+'caixa existe',!!a);if(!a){await ctx.close();continue;}
  ok(tag+'recebe foco pelo Tab (tabindex=0)',a.ti==='0',String(a.ti));
  ok(tag+'é uma região com nome para o leitor de tela',a.role==='region'&&a.nome.length>3,a.role+' / '+a.nome);
  ok(tag+'página sem rolagem lateral',a.pag<=1,String(a.pag));
  if(a.rola){ // percorre a página no Tab até cair na caixa e rola com a seta
    let achou=false;for(let i=0;i<40&&!achou;i++){await p.keyboard.press('Tab');achou=await p.evaluate(s=>document.activeElement===document.querySelector(s),sel);}
    ok(tag+'Tab chega na caixa',achou);
    if(achou){const x0=await p.$eval(sel,e=>e.scrollLeft);for(let i=0;i<4;i++)await p.keyboard.press('ArrowRight');await p.waitForTimeout(400);
      const x1=await p.$eval(sel,e=>e.scrollLeft);ok(tag+'seta → rola a caixa ('+x0+'→'+x1+')',x1>x0);
      const anel=await p.$eval(sel,e=>{const c=getComputedStyle(e);return c.outlineStyle!=='none'&&parseFloat(c.outlineWidth)>=2;});ok(tag+'contorno de foco visível',anel);}}
  ok(tag+'console sem erro',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} passaram`);process.exit(f?1:0);})();
