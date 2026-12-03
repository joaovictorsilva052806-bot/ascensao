// Baú do dia sozinho na tela (revisão 02/12 20h23): no dia 2, à noite, "Fechar o dia" abre o BAÚ DO DIA (3 toques)
// e logo depois chegava o [SISTEMA] MARCO DE SEQUÊNCIA (ou DIA PERFEITO) POR CIMA dele: duas janelas empilhadas e o baú coberto
// no meio dos toques. Agora o aviso espera o baú fechar e aparece em seguida (nada se perde).
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/bau-sozinho.test.js
const {chromium}=require('playwright');const U=(process.env.QA_URL||'http://localhost:8000/')+'comecar/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
(async()=>{const b=await chromium.launch();
for(const [tag,idade,vp,rm,quando] of [['18+ 390x844','4',{width:390,height:844},false,'2026-12-03T20:10:00'],['14-17 390x844 reduce-motion','3',{width:390,height:844},true,'2026-12-03T21:30:00'],['18+ desktop','4',{width:1280,height:800},false,'2026-12-03T21:30:00']]){
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:1,isMobile:vp.width<500,hasTouch:vp.width<500,reducedMotion:rm?'reduce':'no-preference'});
  await ctx.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});try{localStorage.setItem('asc-u-tele','{"asked":1}');localStorage.setItem('asc-d1-qa','1');}catch(e){}});
  await ctx.route(/fonts/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.clock.install({time:new Date('2026-12-02T21:30:00')});
  await p.goto(U);await p.clock.runFor(500);await p.click('#q_perm');await p.fill('#q_name','Bia');await p.click('#q_n0');await p.clock.runFor(300);
  await p.click('#q_age button:nth-child('+idade+')');await p.clock.runFor(300);
  if(await p.locator('#q_occ button').count())await p.click('#q_occ button:nth-child(1)');await p.clock.runFor(300);
  for(let i=0;i<6&&!(await p.locator('#q_done:visible').count());i++){const s=p.locator('button:visible',{hasText:/Pular|Continuar|Sim/});if(await s.count())await s.first().click();await p.clock.runFor(300);}
  await p.click('#q_done');await p.clock.runFor(3000);
  // dia 1 só o cadastro; dia 2 à noite: tudo, até o baú abrir (a 1ª tarefa acende a sequência: MARCO DE SEQUÊNCIA)
  await p.clock.setSystemTime(new Date(quando));await p.reload();await p.clock.runFor(1500);
  let juntos=[],bau=0,depois=[];
  for(let i=0;i<70;i++){await p.clock.runFor(400);
    const r=await p.evaluate(()=>{const v=e=>e&&!e.hidden&&e.getClientRects().length;const bx=document.getElementById('bxModal');
      const outros=[...document.querySelectorAll('.sysmodal:not(#bxModal)')].filter(v).map(m=>(m.querySelector('.tag')||m).textContent.trim().slice(0,40));
      if(v(bx)){const f=bx.querySelector('.bxrow:not([hidden]) button:last-child');if(f&&!outros.length){f.click();return {bx:1,outros,acao:'fecha-bau'};}
        if(!outros.length){bx.querySelector('.bxbtn').click();return {bx:1,outros,acao:'toca'};}return {bx:1,outros,acao:''};}
      for(const m of document.querySelectorAll('.sysmodal,#levelup,[aria-modal="true"],#clsModal,#smSheet')){if(!v(m))continue;const bs=[...m.querySelectorAll('button')].filter(b=>b.getClientRects().length);
        const b=bs.find(b=>/^(Agora não|Depois|Fechar|Continuar|Entendi|OK|Pular|Mais tarde|Escolher depois|×|✕)$/.test(b.textContent.trim()))||bs[bs.length-1];if(b){b.click();return {bx:0,outros,acao:'fecha'};}}
      const q=[...document.querySelectorAll('#quests button')].find(e=>e.getClientRects().length&&e.textContent.trim()==='Feito'&&!e.disabled);if(q){q.click();return {bx:0,outros,acao:'feito'};}return {bx:0,outros,acao:''};});
    if(r.bx){bau=1;if(r.outros.length){juntos.push(r.outros.join('+'));// destrava como a pessoa faria: fecha o de cima
        await p.evaluate(()=>{const v=e=>e&&!e.hidden&&e.getClientRects().length;const t=[...document.querySelectorAll('.sysmodal:not(#bxModal)')].filter(v).pop();[...t.querySelectorAll('button')].pop().click();});}}
    else if(bau)depois.push(...r.outros);}
  ok(tag+': o baú do dia abriu',bau===1);
  ok(tag+': nenhum aviso do Sistema abre por cima do baú',!juntos.length,juntos.join(' | '));
  ok(tag+': o MARCO DE SEQUÊNCIA aparece depois que o baú fecha (não se perde)',depois.some(t=>/MARCO DE SEQU/.test(t)),JSON.stringify([...new Set(depois)]));
  ok(tag+': sem erro de JS',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
