// LAB 37 (/lab37/) respeita "reduzir movimento" do aparelho (regra 4 do projeto: toda animação tem versão sem movimento).
// Antes: o cartão de vocabulário girava em 3D (.45s), as barras deslizavam e o microfone pulsava sem parar mesmo com
// prefers-reduced-motion: reduce. Agora, com reduce: tudo muda na hora (sem giro, sem pulso) e "gravando" vira um anel parado.
// Sem reduce, nada muda (o giro e o pulso continuam).
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/lab37-movimento.test.js
const {chromium}=require('playwright');const BASE=process.env.QA_URL||'http://localhost:8000';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+x:''));
const ms=v=>Math.max(...String(v).split(',').map(s=>parseFloat(s)*(/ms$/.test(s.trim())?1:1000)));
(async()=>{const b=await chromium.launch();
for(const rm of ['reduce','no-preference'])for(const vp of [{width:390,height:844},{width:320,height:568}]){const tag=rm+' '+vp.width;
  const ctx=await b.newContext({viewport:vp,reducedMotion:rm,serviceWorkers:'block'});
  await ctx.route(/^https:\/\//,r=>r.fulfill({status:200,body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(BASE+'/lab37/');await p.waitForTimeout(800);
  // peças reais do app, com as classes do próprio CSS dele (cartão que vira, barra de progresso, microfone gravando)
  const m=await p.evaluate(()=>{const box=document.createElement('div');box.id='qaMov';
    box.innerHTML='<div class="flip"><div><div class="f">cat</div><div class="b">gato</div></div></div><div class="bar"><i style="width:10%"></i></div><button class="mic rec">🎤</button>';
    document.body.append(box);const inner=box.querySelector('.flip>div'),bar=box.querySelector('.bar>i'),mic=box.querySelector('.mic');
    const cs=e=>getComputedStyle(e);
    return {flipT:cs(inner).transitionDuration,barT:cs(bar).transitionDuration,micA:cs(mic).animationName,micIt:cs(mic).animationIterationCount,micDur:cs(mic).animationDuration,micSh:cs(mic).boxShadow,
      run:document.getAnimations().filter(a=>a.playState==='running'&&a.effect&&a.effect.getComputedTiming().iterations===Infinity).length};});
  const toast=await p.evaluate(()=>{const t=document.querySelector('.toast');return t?getComputedStyle(t).transitionDuration:'0s';});
  if(rm==='reduce'){
    ok(`${tag}: cartão vira na hora (sem giro 3D)`,ms(m.flipT)<=1,m.flipT);
    ok(`${tag}: barra de progresso sem deslizar`,ms(m.barT)<=1,m.barT);
    ok(`${tag}: aviso (toast) aparece sem esmaecer`,ms(toast)<=1,toast);
    ok(`${tag}: microfone gravando não pulsa`,m.micA==='none'||(ms(m.micDur)<=1&&m.micIt==='1'),m.micA+' '+m.micDur+' '+m.micIt);
    ok(`${tag}: nenhuma animação infinita rodando`,m.run===0,m.run);
    ok(`${tag}: "gravando" continua visível (anel parado)`,m.micSh&&m.micSh!=='none',m.micSh);
  }else{
    ok(`${tag}: sem reduce, o cartão ainda gira`,ms(m.flipT)>=300,m.flipT);
    ok(`${tag}: sem reduce, o microfone ainda pulsa`,m.micA==='pulse'&&m.micIt==='infinite',m.micA+' '+m.micIt);
  }
  ok(`${tag}: sem erro de JS`,!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} passaram`);process.exit(f?1:0);})();
