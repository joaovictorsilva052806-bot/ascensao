// Ficha do personagem (Hoje): o próximo destrave ("nv 2: acessório Fone HUD") aparece inteiro, sem cortar em "aces…",
// no celular de 390 e 375 px, logo depois da 1ª missão do usuário novo. O botão continua com 44px+ e sem rolagem lateral.
// Rode com: python3 -m http.server 8000 & node qa/ficha-proximo.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
(async()=>{const b=await chromium.launch();
for(const [w,h] of [[390,844],[375,667]]){
  const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,timezoneId:'America/Sao_Paulo'});
  await ctx.addInitScript(()=>{try{localStorage.setItem('asc-d1-qa','1');}catch(e){}});
  await ctx.route(/fonts/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.clock.install({time:new Date('2026-12-04T09:20:00-03:00')});
  await p.goto(U+'comecar/');await p.clock.runFor(1600);await p.click('#q_perm');await p.fill('#q_name','Bia');await p.click('#q_n0');await p.clock.runFor(300);
  await p.click('#q_age button:nth-child(3)');await p.clock.runFor(300);
  if(await p.locator('#q_occ button').count())await p.click('#q_occ button:nth-child(3)');await p.clock.runFor(300);
  for(let i=0;i<6&&!(await p.locator('#q_done:visible').count());i++){const s=p.locator('button:visible',{hasText:/Pular|Continuar|Sim/});if(await s.count())await s.first().click();await p.clock.runFor(300);}
  await p.click('#q_done');await p.clock.runFor(2000);
  await p.locator('.quest:not(.done):not(.qtlock) .btns .go').first().dispatchEvent('click');await p.clock.runFor(2000);
  const m=await p.evaluate(()=>{const t=document.querySelector('.hrtog'),n=t&&t.querySelector('.hrnx');if(!n)return null;const r=t.getBoundingClientRect(),nr=n.getBoundingClientRect();
    return {txt:n.textContent,cut:n.scrollWidth>n.clientWidth+1,vis:!!n.getClientRects().length&&nr.width>0,inside:nr.right<=r.right+1&&nr.left>=r.left-1,h:Math.round(r.height),hs:document.documentElement.scrollWidth>innerWidth};});
  ok(w+'px: ficha mostra o próximo destrave',m&&m.vis&&/^nv \d+:/.test(m.txt),JSON.stringify(m));
  ok(w+'px: texto inteiro, sem cortar com "…"',m&&!m.cut&&m.inside,JSON.stringify(m));
  ok(w+'px: botão da ficha com 44px ou mais e no máximo 3 linhas',m&&m.h>=44&&m.h<=90,JSON.stringify(m));
  ok(w+'px: sem rolagem lateral',m&&!m.hs);
  await p.click('.hrtog');await p.clock.runFor(500);ok(w+'px: tocar abre a ficha',await p.evaluate(()=>/Fechar ficha/.test(document.querySelector('.hrtog').textContent)));
  ok(w+'px: sem erro de JS',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
