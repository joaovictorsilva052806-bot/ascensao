// Quem toca "⚡ Abrir agora" no cofre trancado das Lendárias e conclui o desafio relâmpago volta sozinho
// para a aba Lendárias, já aberta na 1ª task que paga (sem caçar a aba). Quem abre por outro caminho
// (missão normal em Hoje, ou fechou o desafio sem concluir) continua em Hoje com o aviso de sempre.
// Rode com: python3 -m http.server 8000 & node qa/lendarias-volta.test.js
const {chromium}=require('playwright');const U=(process.env.QA_URL||'http://localhost:8000/')+'comecar/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
async function close(p){for(let i=0;i<6;i++){const n=await p.evaluate(()=>{let c=0;for(const m of document.querySelectorAll('.sysmodal,#levelup')){if(m.hidden||!m.getClientRects().length)continue;const bs=[...m.querySelectorAll('button')].filter(b=>b.getClientRects().length);const b=bs.find(b=>/^(Agora não|Depois|Fechar|Continuar|Entendi|OK|Pular|Não, obrigado)$/.test(b.textContent.trim()))||bs[bs.length-1];if(b){b.click();c++;}}return c;});if(!n)break;await p.clock.runFor(400);}}
// 06/12 (qa/aviso-folha): aviso que esperou uma janela fecha a fila por 2,6 s e o seguinte vem depois: amostra 6,4 s
const toasts=async p=>{const a=[];for(let i=0;i<16;i++){a.push(await p.evaluate(()=>[...document.querySelectorAll('.toast,#toast,[role="status"]')].map(e=>e.textContent).join(' | ')));await p.clock.runFor(400);}return a.join(' / ');};
const tab=p=>p.evaluate(()=>document.body.dataset.tab);
async function novo(b,vp,rm){const ctx=await b.newContext({viewport:vp,isMobile:vp.width<500,hasTouch:vp.width<500,reducedMotion:rm?'reduce':'no-preference'});
  await ctx.route(/fonts/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
  await ctx.addInitScript(()=>{try{localStorage.setItem('asc-d1-qa','1');localStorage.setItem('asc-u-tele',JSON.stringify({asked:1}));}catch(e){}});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_FAILED|vibrate/.test(m.text()))errs.push(m.text());});
  await p.clock.install({time:new Date('2026-11-29T10:00:00')});
  await p.goto(U);await p.clock.runFor(500);await p.click('#q_perm');await p.fill('#q_name','Bia');await p.click('#q_n0');await p.clock.runFor(300);
  await p.click('#q_age button:nth-child(3)');await p.clock.runFor(300);
  if(await p.locator('#q_occ button').count())await p.click('#q_occ button:nth-child(3)');await p.clock.runFor(300);
  for(let i=0;i<6&&!(await p.locator('#q_done:visible').count());i++){const s=p.locator('button:visible',{hasText:/Pular|Continuar|Sim/});if(await s.count())await s.first().click();await p.clock.runFor(300);}
  await p.click('#q_done');await p.clock.runFor(1500);await close(p);return {ctx,p,errs};}
async function fazZap(p){for(let i=0;i<20;i++){const t=p.locator('#zapSheet .zaptap');if(await t.count()&&await t.isVisible())await t.click();else break;}
  const st=p.locator('#zapSheet .go',{hasText:/Começar/});if(await st.count()){await st.click();await p.clock.runFor(61000);}
  await p.locator('#zapSheet .msend .go').click({force:true});await p.clock.runFor(300);}
async function abreCofre(p){await close(p);if(await tab(p)!=='lenda'){await p.locator('#tpLine button').click();await p.clock.runFor(400);}await close(p);}
(async()=>{const b=await chromium.launch();
for(const [tag,vp,rm] of [['390',{width:390,height:844},0],['390 reduce',{width:390,height:844},1],['1280',{width:1280,height:800},0]]){
  // A) cofre → ⚡ Abrir agora → conclui → volta para a 1ª Lendária
  {const {ctx,p,errs}=await novo(b,vp,rm);await abreCofre(p);
   await p.locator('#tpPanel .tpzap').click();await p.clock.runFor(400);
   ok(tag+' A: o desafio abre por cima de Hoje',await tab(p)==='hoje'&&await p.locator('#zapSheet').isVisible());
   await fazZap(p);const t=await toasts(p);await close(p);await p.clock.runFor(300);
   ok(tag+' A: volta sozinho para a aba Lendárias',await tab(p)==='lenda',await tab(p));
   ok(tag+' A: aviso diz para começar por esta',/Tasks Lendárias abertas\. Comece por esta/.test(t),t.slice(0,200));
   const st=await p.evaluate(()=>{const c=document.querySelector('#tpPanel .tpm[open]');const a=document.activeElement;
     return {open:c?c.dataset.tp:'',vis:!!(c&&c.getClientRects().length),foco:!!(c&&a&&c.contains(a)),cofre:!!document.querySelector('#tpPanel .tpvault'),
       tabOn:(document.querySelector('#tabbar [aria-current="page"]')||{}).textContent||''};});
   ok(tag+' A: a 1ª task que paga já está aberta e visível',!!st.open&&st.vis&&!st.cofre,JSON.stringify(st));
   ok(tag+' A: foco do teclado/leitor entra na task aberta',st.foco,JSON.stringify(st));
   ok(tag+' A: aba Lendárias marcada como atual',/Lendárias/.test(st.tabOn),st.tabOn);
   const pr=await p.evaluate(()=>localStorage.getItem('asc-u-prog')||'');ok(tag+' A: nada novo salvo no progresso',!/tpZapBack/.test(pr)&&pr.length>10);
   await p.reload();await p.clock.runFor(2500);await close(p);const t2=await toasts(p);
   ok(tag+' A: ao reabrir não pula de aba nem repete o aviso',!/Tasks Lendárias abertas/.test(t2));
   ok(tag+' A: sem erro de console',!errs.length,errs.join(' | '));await ctx.close();}
  // B) cofre → ⚡ Abrir agora → Fechar sem concluir → missão normal em Hoje → fica em Hoje
  {const {ctx,p,errs}=await novo(b,vp,rm);await abreCofre(p);
   await p.locator('#tpPanel .tpzap').click();await p.clock.runFor(400);
   await p.locator('#zapSheet button',{hasText:/^Fechar$/}).first().click();await p.clock.runFor(400);await close(p);
   if(await tab(p)!=='hoje'){await p.locator('#tabbar [data-go="hoje"]').click();await p.clock.runFor(300);}
   const f=p.locator('button:visible',{hasText:/^Feito$/}).first();await f.click({force:true});await p.clock.runFor(400);
   const t=await toasts(p);await close(p);await p.clock.runFor(300);
   ok(tag+' B: missão normal abre as Lendárias e fica em Hoje',await tab(p)==='hoje',await tab(p));
   ok(tag+' B: aviso de sempre (aponta a aba)',/Veja o que paga na aba Lendárias/.test(t),t.slice(0,200));
   ok(tag+' B: sem erro de console',!errs.length,errs.join(' | '));await ctx.close();}
}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
