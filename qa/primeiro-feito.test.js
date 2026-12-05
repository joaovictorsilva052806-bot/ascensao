// 1º "Feito" de um jogador novo: um efeito por vez (pedido da EVA para a 1ª impressão, #22 7401052038, 04/12).
// Antes: aviso ("Conquista", "Tasks Lendárias") subia para cima do cartão da próxima tarefa, o atalho "⭐ Colar figurinha"
// ficava ao mesmo tempo por cima do texto da tarefa e o aviso aparecia junto da janela do Sistema ("Sequência iniciada").
// Agora: janela do Sistema aberta = aviso escondido e esperando; aviso na tela = atalho escondido; aviso fica logo acima da
// barra de abas (no máximo 100 px do rodapé); o atalho aparece depois que o aviso some. Os 2,6 s do aviso contam depois da janela.
// Confere no /comecar/ e na raiz, 390x844 e 1280x800, com e sem reduce-motion, amostrando a tela a cada 150 ms por 14 s.
// Rode com: python3 -m http.server 8000 & node qa/primeiro-feito.test.js
const {chromium}=require('playwright');const U=(process.env.QA_URL||'http://localhost:8000')+'/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
(async()=>{const b=await chromium.launch();
for(const [rot,path] of [['comecar','comecar/'],['raiz','']])for(const [w,h] of [[390,844],[1280,800]])for(const rm of ['no-preference','reduce']){
  const tag=rot+' '+w+(rm==='reduce'?' reduce':'');
  const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:w<700,hasTouch:w<700,reducedMotion:rm});
  await ctx.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
  await ctx.route('https://script.google.com/**',r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
  await ctx.addInitScript(()=>{try{localStorage.setItem('asc-u-tele','{"asked":1}');localStorage.setItem('ascensao-tele','{"asked":1}');}catch(e){}});
  // 10h fixo: depois das 18h o 1º Feito de jogador novo fecha o dia e abre o Baú do dia (janela que o teste não fecha), e o teste caía pela hora
  const p=await ctx.newPage();await p.clock.install({time:new Date('2026-12-04T10:00:00-03:00')});const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(U+path);await p.waitForTimeout(600);
  if(await p.locator('#q_perm').isVisible().catch(()=>false))await p.click('#q_perm');
  await p.fill('#q_name','Lari');await p.click('#q_n0');await p.locator('#q_age button[data-v="young"]').click();await p.locator('#q_occ button[data-v="estudante"]').click();
  await p.click('#q_done');await p.waitForTimeout(3000);
  for(let i=0;i<10;i++){const m=await p.$('.sysmodal:not([hidden]) button >> nth=0');if(m){await m.evaluate(e=>e.click());await p.waitForTimeout(400);continue;}
    const l=await p.$('#levelup:not([hidden]) #luClose');if(l){await l.evaluate(e=>e.click());await p.waitForTimeout(400);continue;}break;}
  await p.waitForTimeout(3000);
  const feito=p.locator('button.go:has-text("Feito")').first();
  if(!(await feito.count())){ok(tag+': botão Feito na lista',false);await ctx.close();continue;}
  await feito.evaluate(e=>e.click());
  let both=0,chipToast=0,high=0,toastSeen=0,chipSeen=0,chipAfter=0,lastToastEnd=-1,modalSeen=0,toastAfterModal=0,wasModal=0;const ex=[];
  for(let i=0;i<94;i++){await p.waitForTimeout(150);
    const s=await p.evaluate(()=>{const vis=e=>!!(e&&!e.hidden&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');
      const m=[...document.querySelectorAll('.sysmodal,#levelup')].some(vis);const t=document.getElementById('toast');const c=document.getElementById('muChip');
      const tb=document.getElementById('tabbar');const tbH=tb&&tb.getClientRects().length?tb.getBoundingClientRect().height:0;
      return {m,t:vis(t),tGap:vis(t)?innerHeight-t.getBoundingClientRect().bottom-tbH:0,c:vis(c)};});
    if(s.m)modalSeen=1;if(s.m&&s.t){both++;ex.push('janela+aviso@'+i*150);}if(s.c&&s.t){chipToast++;ex.push('atalho+aviso@'+i*150);}
    if(s.c&&s.m){chipToast++;ex.push('atalho+janela@'+i*150);}
    if(s.t){toastSeen=1;if(s.tGap>70){high++;ex.push('aviso '+Math.round(s.tGap)+'px acima da barra@'+i*150);}if(wasModal)toastAfterModal=1;}
    if(!s.t&&toastSeen)lastToastEnd=i;if(s.c){chipSeen=1;if(lastToastEnd>=0)chipAfter=1;}
    wasModal=s.m;
    // janelas: espera 1,2 s com ela aberta (o aviso tem que esperar), depois fecha pelo 1º botão
    if(s.m&&i%8===7){const m=await p.$('.sysmodal:not([hidden]) button >> nth=0');if(m)await m.evaluate(e=>e.click());else{const l=await p.$('#luClose');if(l)await l.evaluate(e=>e.click());}}}
  ok(tag+': aviso aparece depois do 1º Feito',!!toastSeen);
  ok(tag+': aviso nunca junto com janela do Sistema aberta',both===0,ex.filter(x=>x.startsWith('janela')).slice(0,3).join(', '));
  ok(tag+': "Colar figurinha" nunca junto do aviso ou de janela',chipToast===0,ex.filter(x=>x.startsWith('atalho')).slice(0,3).join(', '));
  ok(tag+': aviso logo acima da barra de abas (não sobe para o cartão)',high===0,ex.filter(x=>x.startsWith('aviso')).slice(0,3).join(', '));
  ok(tag+': "Colar figurinha" aparece depois do aviso sumir',!!chipSeen&&!!chipAfter,'chip '+chipSeen+' depois '+chipAfter);
  if(modalSeen)ok(tag+': aviso que esperou a janela aparece quando ela fecha',!!toastAfterModal);
  ok(tag+': sem erro de JS',!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log((R.length-f.length)+'/'+R.length+' passaram');process.exit(f.length?1:0);})().catch(e=>{console.error(e);process.exit(1);});
