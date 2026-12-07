// Cadastro rápido (#quick) em tela pequena: a barra de SINCRONIA e o texto do percentual não podem sumir.
// Antes, na última pergunta ("o que vamos melhorar?") o conteúdo passava da altura da tela e a coluna flex
// espremia a barra para 0 px e cortava o "SINCRONIA 75%": o jogador perdia o feedback de progresso
// justo no passo final. 320x568, 360x640 e 390x844, com e sem reduce-motion. Nada salvo muda.
// Rode com: python3 -m http.server 8000 & node qa/onb-barra.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
(async()=>{const b=await chromium.launch();
for(const [w,h] of [[320,568],[360,640],[390,844]])for(const rm of ['reduce','no-preference']){const tag=w+'x'+h+(rm==='reduce'?' reduce':'');
  const ctx=await b.newContext({viewport:{width:w,height:h},reducedMotion:rm,serviceWorkers:'block'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());
  await p.goto(U+'privacidade/');await p.evaluate(()=>{localStorage.setItem('asc-u-tele',JSON.stringify({asked:1}));localStorage.setItem('asc-d1-qa','1');});
  await p.goto(U+'comecar/');await p.waitForTimeout(900);
  const med=()=>p.evaluate(()=>{const b=document.querySelector('#quick .qbar'),s=document.getElementById('qSync');
    return {bar:b.getBoundingClientRect().height,fill:document.getElementById('qBar').getBoundingClientRect().width,sh:s.scrollHeight,ch:s.clientHeight,txt:s.textContent};});
  const clk=async re=>{await p.getByRole('button',{name:re}).first().click();await p.waitForTimeout(rm==='reduce'?350:700);};
  await clk(/Despertar/);await p.fill('#quick input','Ana');await clk(/Bora/);
  const passos=[[/18 a 29/,'idade'],[/Faculdade|Estudante/,'rotina']];let m=await med();
  ok(tag+' passo nome→idade: barra visível',m.bar>=3,JSON.stringify(m));
  for(const [re,n] of passos){await clk(re);m=await med();
    ok(tag+' depois de '+n+': barra com altura ('+m.txt+')',m.bar>=3,JSON.stringify(m));
    ok(tag+' depois de '+n+': percentual inteiro, sem corte',m.sh<=m.ch+1,JSON.stringify(m));
    ok(tag+' depois de '+n+': barra preenchida',m.fill>0,JSON.stringify(m));}
  ok(tag+' último passo mostra 75%',/75%/.test(m.txt),m.txt);
  ok(tag+' sem erro de console',!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
