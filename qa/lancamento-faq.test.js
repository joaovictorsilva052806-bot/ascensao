// /lancamento/ (página pública da 1.0): as 6 perguntas do "Perguntas rápidas" ("É grátis?", "Como instalo no iPhone?"...)
// mediam 28 px de altura: alvo de toque pequeno para dedo (pedimos 44 px, como no resto do app).
// Agora cada pergunta tem 44 px, abre e fecha pelo toque e pelo teclado (Enter), e a resposta aberta não cola na borda.
// 390x844 e 1280x800, com e sem reduce-motion; sem rolagem lateral; console limpo. Página fora do service worker.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/lancamento-faq.test.js
const {chromium}=require('playwright');const U=process.env.BASE||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
process.on('unhandledRejection',e=>{console.log(R.join('\n'));console.log('ERRO',String(e.message).split('\n')[0]);process.exit(1);});
(async()=>{const b=await chromium.launch();
for(const [vw,vh,rm] of [[390,844,'no-preference'],[390,844,'reduce'],[1280,800,'no-preference']]){
  const ctx=await b.newContext({viewport:{width:vw,height:vh},reducedMotion:rm});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await p.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
  await p.goto(U+'lancamento/');await p.waitForTimeout(300);
  const tag=vw+' '+rm+': ';
  const sums=await p.evaluate(()=>[...document.querySelectorAll('details>summary')].map(s=>({t:s.textContent.trim(),h:s.getBoundingClientRect().height,w:s.getBoundingClientRect().width})));
  ok(tag+'há perguntas no FAQ',sums.length>=6,String(sums.length));
  const peq=sums.filter(s=>s.h<44||s.w<44);
  ok(tag+'toda pergunta tem 44 px de toque',peq.length===0,peq.map(s=>s.t+' '+Math.round(s.h)+'px').join(', '));
  // toque abre e fecha
  const i=2;const aberto=()=>p.evaluate(i=>document.querySelectorAll('details')[i].open,i);
  await p.locator('details>summary').nth(i).click();await p.waitForTimeout(150);
  ok(tag+'toque na pergunta abre a resposta',await aberto());
  const gap=await p.evaluate(i=>{const d=document.querySelectorAll('details')[i],pp=d.querySelector('p');if(!pp)return -1;return d.getBoundingClientRect().bottom-pp.getBoundingClientRect().bottom;},i);
  ok(tag+'resposta aberta tem respiro embaixo (≥ 8 px)',gap>=8,String(gap));
  await p.locator('details>summary').nth(i).click();await p.waitForTimeout(150);
  ok(tag+'segundo toque fecha',!(await aberto()));
  // teclado
  await p.locator('details>summary').nth(0).focus();await p.keyboard.press('Enter');await p.waitForTimeout(150);
  ok(tag+'Enter abre pela tecla',await p.evaluate(()=>document.querySelectorAll('details')[0].open));
  const d=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:innerWidth}));
  ok(tag+'sem rolagem lateral',d.sw<=d.iw,d.sw+'>'+d.iw);
  ok(tag+'console limpo',!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
