// 1ª tela do /comecar/ (Despertar): o projetor de runas (190px) não encosta no texto e o HUD dos cantos cabe na tela.
// Antes de 03/12 o anel passava ~20px por cima da moldura do texto ("H" das runas sobre "nível" em 320px)
// e o HUD tinha width:100% + left/right de 14px: passava 14px da tela e cortava o "%" do "Sinal 100%" e as barras do "Link".
// Confere em 320x568, 320x640, 375x667, 390x844 e 768x1024, com e sem reduce-motion: runas acima da moldura,
// HUD inteiro dentro da tela, botão Despertar visível sem rolar, sem rolagem lateral e sem erro de JS.
// Rode com: python3 -m http.server 8000 & node qa/despertar-espaco.test.js
const {chromium}=require('playwright');const U=(process.env.QA_URL||'http://localhost:8000')+'/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
(async()=>{const b=await chromium.launch();
for(const [w,h] of [[320,568],[320,640],[375,667],[390,844],[768,1024]])for(const rm of ['no-preference','reduce']){
  const tag=w+'x'+h+(rm==='reduce'?' reduce':'');
  const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:w<700,hasTouch:true,reducedMotion:rm});
  await ctx.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(U+'privacidade/');await p.evaluate(()=>localStorage.setItem('asc-d1-qa','1'));
  await p.goto(U+'comecar/');
  try{await p.waitForSelector('#qPerm .hxorb',{timeout:6000});}catch(e){ok(tag+': tela Despertar com o projetor abre',false,'sem #qPerm .hxorb');await ctx.close();continue;}
  await p.waitForTimeout(rm==='reduce'?600:4500);
  const s=await p.evaluate(()=>{const o=document.querySelector('#qPerm .hxorb');
    // o próprio quadro do SVG (não gira) + cada runa pequena; os anéis girando têm caixa maior que o desenho
    const rs=[o,...o.querySelectorAll('*')].map(e=>e.getBoundingClientRect()).filter((r,i)=>!i||(r.width&&r.width<30&&r.height<30));
    const ring={top:Math.min(...rs.map(r=>r.top)),bottom:Math.max(...rs.map(r=>r.bottom))};
    const ty=document.getElementById('qType').getBoundingClientRect();
    const hud=[...document.querySelectorAll('#quick>.hxhud span')].map(e=>{const r=e.getBoundingClientRect();return {c:e.className,l:r.left,r:r.right,t:r.top,b:r.bottom};});
    const go=document.getElementById('q_perm').getBoundingClientRect();const q=document.getElementById('quick');
    return {ring,tyTop:ty.top,hud,go:{t:go.top,b:go.bottom},vw:innerWidth,vh:innerHeight,sw:document.documentElement.scrollWidth,qsw:q.scrollWidth,qcw:q.clientWidth};});
  ok(tag+': runas terminam acima da moldura do texto',s.ring.bottom<=s.tyTop,'anel até '+Math.round(s.ring.bottom)+' · moldura em '+Math.round(s.tyTop));
  const tl=s.hud.find(x=>x.c==='tl');
  ok(tag+": runas não invadem o \"Sistema\" do canto",!tl||s.ring.top>=tl.b-2,tl&&Math.round(s.ring.top)+' < '+Math.round(tl.b));
  ok(tag+': HUD dos 4 cantos inteiro dentro da tela',s.hud.length===4&&s.hud.every(x=>x.l>=0&&x.r<=s.vw&&x.t>=0&&x.b<=s.vh),JSON.stringify(s.hud.map(x=>x.c+':'+Math.round(x.l)+'-'+Math.round(x.r))));
  ok(tag+': botão Despertar visível sem rolar',s.go.t>=0&&s.go.b<=s.vh,JSON.stringify(s.go));
  ok(tag+': sem rolagem lateral',s.sw<=s.vw&&s.qsw<=s.qcw,s.sw+'/'+s.qsw+' > '+s.vw);
  if(w===320&&h===640&&rm!=='reduce'){const t=await p.textContent('.hxhud .br');ok(tag+': "Sinal 100%" completo',/Sinal 100%/.test(t),t);await p.screenshot({path:__dirname+'/shots-despertar-espaco.png'});}
  await p.click('#q_perm');await p.waitForTimeout(700);
  ok(tag+': Despertar segue para o cadastro',await p.evaluate(()=>document.getElementById('qPerm').hidden));
  ok(tag+': sem erro de JS',!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
