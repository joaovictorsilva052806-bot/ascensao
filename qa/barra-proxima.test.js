// Barra [ SISTEMA ] em Hoje (29/11): o nome da próxima missão aparece inteiro no celular.
// Antes: 1 linha com reticências ("Próxima: Mexer o co…" em 390x844). Agora: até 2 linhas, sem corte, e a barra continua baixa.
// Rode com: python3 -m http.server 8000 & node qa/barra-proxima.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
(async()=>{const b=await chromium.launch();
for(const [tag,w,h] of [['390x844',390,844],['360x740',360,740],['320x640',320,640]]){
  const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  await ctx.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});try{localStorage.setItem('asc-u-tele','{"asked":1}');}catch(e){}});
  await ctx.route(/fonts/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.clock.install({time:new Date('2026-11-28T19:30:00')});
  await p.goto(U+'comecar/');await p.clock.runFor(500);await p.click('#q_perm');await p.fill('#q_name','Bia');await p.click('#q_n0');await p.clock.runFor(300);
  await p.click('#q_age button:nth-child(3)');await p.clock.runFor(300);
  if(await p.locator('#q_occ button').count())await p.click('#q_occ button:nth-child(3)');await p.clock.runFor(300);
  for(let i=0;i<6&&!(await p.locator('#q_done:visible').count());i++){const s=p.locator('button:visible',{hasText:/Pular|Continuar|Sim/});if(await s.count())await s.first().click();await p.clock.runFor(300);}
  await p.click('#q_done');await p.clock.runFor(2500);
  const m=await p.evaluate(()=>{const b=document.getElementById('smBar'),n=b&&b.querySelector('.smbn');if(!n||!b.getClientRects().length)return null;
    const lh=parseFloat(getComputedStyle(n).lineHeight)||20;
    return {txt:n.textContent,sw:n.scrollWidth,cw:n.clientWidth,sh:n.scrollHeight,ch:n.clientHeight,lines:Math.round(n.clientHeight/lh),bh:Math.round(b.getBoundingClientRect().height),
      bw:Math.round(b.getBoundingClientRect().right),vw:innerWidth};});
  ok(tag+': barra do Sistema visível com a próxima missão',!!m&&/^(Próxima|1ª vitória): \S/.test(m.txt),JSON.stringify(m));
  if(m){ok(tag+': nome inteiro, sem corte na largura ('+m.txt+')',m.sw<=m.cw+1,m.sw+'>'+m.cw);
    ok(tag+': nome inteiro, sem corte na altura ('+m.lines+' linha(s))',m.sh<=m.ch+1,m.sh+'>'+m.ch);
    ok(tag+': no máximo 2 linhas',m.lines<=2,String(m.lines));
    ok(tag+': barra continua baixa (≤ 80px, tem '+m.bh+')',m.bh<=80,String(m.bh));
    ok(tag+': barra dentro da tela',m.bw<=m.vw,m.bw+'>'+m.vw);}
  // nome enorme: no máximo 2 linhas (reticências só aí) e a barra não estoura
  const g=await p.evaluate(()=>{const b=document.getElementById('smBar'),n=b.querySelector('.smbn');n.textContent='Próxima: '+'Organizar a mochila e separar o material de amanhã '.repeat(3);
    const lh=parseFloat(getComputedStyle(n).lineHeight)||20;return {lines:Math.round(n.clientHeight/lh),bh:Math.round(b.getBoundingClientRect().height)};});
  ok(tag+': nome enorme fica em 2 linhas e a barra ≤ 80px',g.lines<=2&&g.bh<=80,JSON.stringify(g));
  ok(tag+': sem erro de JS',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
