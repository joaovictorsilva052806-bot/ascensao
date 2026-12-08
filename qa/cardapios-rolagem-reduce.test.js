// Cardápios (vizinhos do Ascension): "reduzir movimento" também na rolagem (08/12, revisão horária).
// Problema: os 9 cardápios em cardapio/*/ rolam até o formulário, a sacola, a categoria ou o campo que falta com
// scrollIntoView({behavior:"smooth"}). O CSS "scroll-behavior:auto" do @media reduce NÃO desliga rolagem smooth pedida pelo JS,
// então quem liga "reduzir movimento" ainda via a tela deslizar (regra 4 do CLAUDE.md).
// Antes: com reduce, a rolagem smooth não saía do lugar no mesmo instante (animava). Agora: salta direto, como tools/rolagem.js.
// Confere também que, SEM reduce, a rolagem animada continua (nada muda para quem não pediu).
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/cardapios-rolagem-reduce.test.js
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const B=process.env.QA_URL||'http://localhost:8000';const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+JSON.stringify(x).slice(0,300):''));
const APPS=fs.readdirSync(path.join(__dirname,'..','cardapio')).filter(d=>fs.existsSync(path.join(__dirname,'..','cardapio',d,'index.html'))).sort();
// rola até o fim da página por scrollIntoView, scrollTo (janela) e scrollIntoView de um elemento; mede a posição no MESMO instante
const MEDE=()=>{const el=document.scrollingElement,alvo=[...document.body.querySelectorAll('*')].filter(e=>e.offsetParent&&e.getClientRects().length&&e.getBoundingClientRect().top>innerHeight+200)[0]||document.body.lastElementChild;
  const r={};el.scrollTop=0;alvo.scrollIntoView({behavior:'smooth',block:'end'});r.intoView=el.scrollTop;
  el.scrollTop=0;window.scrollTo({top:99999,behavior:'smooth'});r.janela=el.scrollTop;
  el.scrollTop=0;window.scrollBy({top:400,behavior:'smooth'});r.by=el.scrollTop;el.scrollTop=0;
  r.alto=el.scrollHeight-innerHeight;return r;};
(async()=>{const b=await chromium.launch();
  ok('achou os cardápios',APPS.length>=9,APPS);
  for(const reduce of [true,false]){
    const ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:reduce?'reduce':'no-preference'});
    await ctx.route(u=>!u.href.startsWith(B),r=>r.abort());
    for(const a of APPS){const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
      await p.goto(B+'/cardapio/'+a+'/');await p.waitForTimeout(400);
      const m=await p.evaluate(MEDE);
      if(m.alto<300){ok(a+': página alta o bastante para rolar',false,m);await p.close();continue;}
      if(reduce)ok(a+' (reduce): rolagem smooth vira salto direto (scrollIntoView, scrollTo e scrollBy)',m.intoView>0&&m.janela>0&&m.by>0,m);
      else ok(a+' (sem reduce): rolagem animada continua igual',m.intoView===0&&m.janela===0&&m.by===0,m);
      ok(a+(reduce?' (reduce)':'')+': sem erro de JS',!errs.length,errs);await p.close();}
    await ctx.close();}
  // ação real: Maria Maria, tocar numa categoria do topo com reduce rola sem animação
  {const ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});await ctx.route(u=>!u.href.startsWith(B),r=>r.abort());
   const p=await ctx.newPage();await p.goto(B+'/cardapio/maria-maria/');await p.waitForTimeout(600);
   const r=await p.evaluate(()=>{const a=[...document.querySelectorAll('#cats a')].pop();if(!a)return null;a.click();return document.scrollingElement.scrollTop;});
   ok('Maria Maria (reduce): tocar na última categoria leva direto até ela',r!==null&&r>0,r);await ctx.close();}
  await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log(`\n${R.length-f.length}/${R.length} PASS`);process.exit(f.length?1:0);})().catch(e=>{console.error(e);process.exit(1);});
