// /jogar/ (convite com prévia no WhatsApp): o botão "ACEITAR O CHAMADO" precisa dar para tocar em qualquer tela.
// Antes: body{overflow:hidden} + main{height:100%}. Com o celular deitado (568x320, 667x375) o conteúdo
// passava da tela, o botão ficava cortado, a linha "Grátis · sem conta" sumia e não dava para rolar.
// Agora: a página rola quando não cabe; em tela normal (390x844) nada muda.
// Rode com: python3 -m http.server 8000 & node qa/jogar-tela-baixa.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/jogar/';const R=[];
const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
(async()=>{const b=await chromium.launch();
for(const [w,h] of [[390,844],[320,568],[568,320],[667,375],[844,390],[195,422]])for(const rm of ['reduce','no-preference']){
  const ctx=await b.newContext({viewport:{width:w,height:h},reducedMotion:rm});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text()))errs.push(m.text())});
  const res=await p.goto(U);await p.waitForTimeout(rm==='reduce'?300:2900);
  const n=`${w}x${h} ${rm}`;
  ok(n+' abre sem erro',res.status()===200&&errs.length===0,errs.join(' | '));
  // rola até o fim, como o dedo faria
  await p.mouse.wheel(0,2000);await p.waitForTimeout(150);
  const r=await p.evaluate(()=>{const g=document.querySelector('.go').getBoundingClientRect(),f=document.querySelector('.fine').getBoundingClientRect();
    return {gt:g.top,gb:g.bottom,gh:g.height,fb:f.bottom,vh:innerHeight,sx:Math.max(...[...document.querySelectorAll('main *')].map(e=>e.getBoundingClientRect().right)),vw:innerWidth};});
  ok(n+' botão inteiro na tela',r.gt>=0&&r.gb<=r.vh+0.5,JSON.stringify(r));
  ok(n+' botão com 44px+',r.gh>=44,'altura '+r.gh);
  ok(n+' "Grátis · sem conta" visível',r.fb<=r.vh+0.5,JSON.stringify(r));
  ok(n+' texto não sai pela lateral',r.sx<=r.vw,JSON.stringify(r));
  if(w===568&&rm==='reduce'){
    const el=await p.$('.go');await el.click();await p.waitForURL(/\/comecar\//,{timeout:5000}).catch(()=>{});
    ok('toque no botão leva ao /comecar/',/\/comecar\//.test(p.url()),p.url());}
  await ctx.close();}
await b.close();const pass=R.filter(x=>x.startsWith('PASS')).length;
console.log(R.join('\n'));console.log(`${pass}/${R.length} PASS`);process.exit(pass===R.length?0:1);})();
