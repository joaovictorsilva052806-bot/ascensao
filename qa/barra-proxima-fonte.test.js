// Barra [ SISTEMA ] em Hoje com fonte larga (08/12): o nome da próxima missão continua inteiro em 360/375/384 px.
// Problema: o QA de hora em hora (Actions, Ubuntu, fonte reserva DejaVu Sans, sem Inter) pegou "barra-proxima" vermelho em 360x740:
// o nome ficava com 137 px ao lado do selo e do "ACEITAR ›" e "1ª vitória: Mexer o corpo 20 min" ia a 3 linhas, cortado na 2ª.
// Mesmo com Inter a folga era de 6 px; aparelho com fonte do sistema maior ou nome um pouco maior cortava.
// Antes: o selo só ia para cima em ≤ 359 px. Agora vai em ≤ 389 px e o nome usa a largura toda.
// Rode com: python3 -m http.server 8000 & node qa/barra-proxima-fonte.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const LARGA='body,#smBar,#smBar *{font-family:"DejaVu Sans","Verdana",sans-serif !important}';
// [nome, tem de caber inteiro]; o 3º é comprido de propósito: em 360 px com fonte larga pode ganhar reticências, mas fica em 2 linhas
const NOMES=[[null,1],['Próxima: Beber 2 L de água ao longo do dia',1],['Próxima: Ler 10 páginas do livro de anatomia',0]];
(async()=>{const b=await chromium.launch();
for(const [tag,w,h] of [['360x740',360,740],['375x667',375,667],['384x832',384,832],['390x844',390,844]]){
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
  await p.addStyleTag({content:LARGA});await p.clock.runFor(200);
  for(const [nome,cabe] of NOMES){
    const m=await p.evaluate(nm=>{const b=document.getElementById('smBar'),n=b&&b.querySelector('.smbn'),t=b&&b.querySelector('.smbt');if(!n||!b.getClientRects().length)return null;
      if(nm)n.textContent=nm;const lh=parseFloat(getComputedStyle(n).lineHeight)||20,br=b.getBoundingClientRect(),tr=t.getBoundingClientRect();
      return {txt:n.textContent,sw:n.scrollWidth,cw:n.clientWidth,sh:n.scrollHeight,ch:n.clientHeight,lines:Math.round(n.clientHeight/lh),bh:Math.round(br.height),
        selo:tr.width>0&&tr.right<=br.right+1,right:Math.round(br.right),vw:innerWidth};},nome);
    const k=tag+' "'+(m?m.txt:'?')+'"';
    ok(k+': barra visível',!!m,'sem #smBar');if(!m)continue;
    if(cabe||w>=375)ok(k+': nome inteiro, sem corte ('+m.lines+' linha(s), '+m.cw+' px)',m.sh<=m.ch+1&&m.sw<=m.cw+1,m.sh+'>'+m.ch+' (largura do nome '+m.cw+' px)');
    ok(k+': no máximo 2 linhas',m.lines<=2,String(m.lines));
    ok(k+': barra baixa (≤ 80px, tem '+m.bh+')',m.bh<=80,String(m.bh));
    ok(k+': selo [ SISTEMA ] e barra dentro da tela',m.selo&&m.right<=m.vw,JSON.stringify(m));}
  ok(tag+': sem erro de JS',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
