// LAB 37: página da aula grátis para alunos (/lab37/aula/).
// Problema: o LAB 37 só tinha o app e o convite do Dudu. Não havia uma página para um ALUNO chegar, entender a oferta
// (aula grátis de 20 min + 7 dias de app + turma fundadora) e chamar o professor no WhatsApp em 1 toque.
// Antes: /lab37/aula/ dava 404 (todos os testes abaixo falham). Agora: a página existe, lê professor, WhatsApp e
// turma fundadora do missoes.js, mostra o botão do WhatsApp só quando há número e leva "quem indicou" (?de=) na mensagem.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/lab37-aula.test.js
const {chromium}=require('playwright');const BASE=process.env.QA_URL||'http://localhost:8000';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+x:''));
(async()=>{const b=await chromium.launch();
for(const caso of ['sem-numero','com-numero']){
  const ctx=await b.newContext({viewport:{width:360,height:740},reducedMotion:'reduce',serviceWorkers:'block'});
  await ctx.route(/^https:\/\//,r=>r.fulfill({status:200,body:''}));
  if(caso==='com-numero')await ctx.route('**/lab37/missoes.js',async r=>{const res=await r.fetch();const t=(await res.text()).replace('whatsappProfessor: ""','whatsappProfessor: "5537999990000"');r.fulfill({status:200,contentType:'application/javascript',body:t});});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  const res=await p.goto(BASE+'/lab37/aula/?de=Ana%20<b>');await p.waitForTimeout(400);
  ok(`${caso}: página existe (200)`,res&&res.status()===200,res&&res.status());
  if(!res||res.status()!==200){await ctx.close();continue;}
  const d=await p.evaluate(()=>{const q=document.getElementById('quero');const vis=e=>!!e&&!e.hidden&&e.offsetParent!==null;
    return {h1:document.querySelector('h1').textContent,prof:document.getElementById('prof').textContent,qv:vis(q),href:q.href,
      fund:document.getElementById('fundT').textContent,bolinhas:document.querySelectorAll('#vagas i').length,
      menor:Math.min(...[...document.querySelectorAll('a.btn')].filter(vis).map(a=>a.getBoundingClientRect().height)),
      larg:document.documentElement.scrollWidth,
      inf:document.getAnimations().filter(a=>a.effect&&a.effect.getComputedTiming().iterations===Infinity).length};});
  ok(`${caso}: título fala de aula grátis`,/grátis/.test(d.h1),d.h1);
  ok(`${caso}: nome do professor vem do missoes.js`,d.prof==='Dudu',d.prof);
  ok(`${caso}: turma fundadora lida do missoes.js`,/R\$ 29\/mês nos 3/.test(d.fund)&&d.bolinhas===6,d.fund+' '+d.bolinhas);
  ok(`${caso}: botões com 44 px ou mais`,d.menor>=44,d.menor);
  ok(`${caso}: sem rolagem lateral em 360 px`,d.larg<=360,d.larg);
  ok(`${caso}: reduzir movimento sem animação infinita`,d.inf===0,d.inf);
  if(caso==='sem-numero'){
    ok('sem número: botão do WhatsApp escondido (não abre wa.me vazio)',!d.qv,d.href);
  }else{
    const msg=decodeURIComponent((d.href.split('text=')[1]||''));
    ok('com número: botão do WhatsApp visível',d.qv);
    ok('com número: abre o wa.me do professor',d.href.startsWith('https://wa.me/5537999990000?text='),d.href);
    ok('com número: mensagem leva quem indicou, sem HTML',/Quem me indicou: Ana b\./.test(msg)&&!/</.test(msg),msg);
  }
  ok(`${caso}: sem erro de JS`,!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} PASS`);process.exit(f?1:0);})();
