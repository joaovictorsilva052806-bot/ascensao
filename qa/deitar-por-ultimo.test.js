// "Deitar até 23h" é a última coisa da noite (revisão horária 02/12 16h23, tools/slot.js: slotBed/slotBedEarly).
// Caso real (cadastro novo no /comecar/, 18+, às 21h, 390x844): "Deitar até 23h, sem tela na cama" liberava às 21h e virava a
// PRÓXIMA no topo de Hoje e na barra do Sistema, acima do "Fechar o dia" e do "Mexer o corpo 20 min" (dá para fazer agora),
// com o próprio gatilho dizendo "Às 22h30". Agora, antes da hora do gatilho (30 min antes de dormir), deitar vai para o fim
// da noite; da hora do gatilho em diante volta a ser a PRÓXIMA. Nada salvo muda; XP igual.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/deitar-por-ultimo.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const NO=/^(Agora não|Depois|Fechar|Continuar|Entendi|OK|Ok|Pular|Mais tarde|×|✕)$/;
const calm=p=>p.evaluate(NO=>{NO=new RegExp(NO);for(const m of document.querySelectorAll('.sysmodal,#levelup')){if(m.hidden||!m.getClientRects().length)continue;
  const bs=[...m.querySelectorAll('button')].filter(b=>b.getClientRects().length);const b=bs.find(b=>NO.test(b.textContent.trim()))||bs[bs.length-1];if(b)b.click();}},NO.source);
const leia=p=>p.evaluate(()=>({bar:((document.querySelector('#smBar .smbn')||{}).textContent||''),
  next:((document.querySelector('#quests .quest.next')||{}).dataset||{}).q||'',
  order:[...document.querySelectorAll('#quests .quest[data-q]')].filter(e=>e.getClientRects().length&&!e.classList.contains('done')).map(e=>e.dataset.q)}));
async function cadastro(b,vp,rm,hora){
  const ctx=await b.newContext({viewport:vp,reducedMotion:rm,timezoneId:'America/Sao_Paulo'});
  await ctx.addInitScript(()=>{localStorage.setItem('asc-u-tele',JSON.stringify({asked:1}));localStorage.setItem('asc-d1-qa','1');});
  await ctx.route(/fonts/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.clock.install({time:new Date('2026-12-02T'+hora+':00-03:00')});
  await p.goto(U+'comecar/');await p.clock.runFor(500);await p.click('#q_perm');await p.fill('#q_name','Bia');await p.click('#q_n0');await p.clock.runFor(300);
  await p.click('#q_age button:nth-child(3)');await p.clock.runFor(300);
  if(await p.locator('#q_occ button').count())await p.click('#q_occ button:nth-child(3)');await p.clock.runFor(300);
  for(let i=0;i<6&&!(await p.locator('#q_done:visible').count());i++){const s=p.locator('button:visible',{hasText:/Pular|Continuar|Sim/});if(await s.count())await s.first().click();await p.clock.runFor(300);}
  await p.click('#q_done');for(let i=0;i<10;i++){await p.clock.runFor(300);await calm(p);}
  return {ctx,p,errs};}
(async()=>{const b=await chromium.launch();
for(const [tag,vp,rm] of [['390',{width:390,height:844},'no-preference'],['390 reduce',{width:390,height:844},'reduce'],['1280',{width:1280,height:800},'no-preference']]){
  // 21h: deitar acabou de liberar, gatilho só às 22h30
  let {ctx,p,errs}=await cadastro(b,vp,rm,'21:00');let s=await leia(p);
  ok(tag+' 21h: cadastro tem "Deitar até 23h" liberado na lista',s.order.includes('s_sono'),s.order.join(','));
  ok(tag+' 21h: PRÓXIMA não é deitar',s.next&&s.next!=='s_sono',s.next);
  ok(tag+' 21h: barra do Sistema não manda deitar 2h antes',s.bar.length>0&&!/Deitar/.test(s.bar),s.bar);
  const nm=await p.evaluate(q=>{const e=document.querySelector('#quests .quest[data-q="'+q+'"]');if(!e)return '??';const L=e.innerText.split('\n').map(x=>x.replace(/[›▶]/g,'').trim()).filter(x=>x&&x!=='PRÓXIMA');return L[0]||'??';},s.next);
  ok(tag+' 21h: Sistema e lista concordam',s.bar.includes(nm),s.bar+' / '+nm);
  ok(tag+' 21h: deitar é a última da noite (depois do Fechar o dia)',s.order.indexOf('s_sono')>s.order.indexOf('s_fech')&&s.order.indexOf('s_fech')>=0,s.order.join(','));
  // o XP e o toque continuam iguais: marcar deitar às 21h ainda vale
  const before=await p.evaluate(()=>JSON.parse(localStorage.getItem('asc-u-prog')||'{}'));
  ok(tag+' 21h: progresso salvo existe',before&&before.log&&typeof before.log==='object');
  // 22h40: hora do gatilho passou, deitar volta a ser a PRÓXIMA
  await p.clock.runFor(100*60*1000);await p.evaluate(()=>{const e=document.querySelector('#tabbar [data-go="hoje"]');if(e)e.click();});await p.clock.runFor(800);await calm(p);
  await p.reload();for(let i=0;i<8;i++){await p.clock.runFor(300);await calm(p);}s=await leia(p);
  ok(tag+' 22h40: hora do gatilho, deitar volta a ser a PRÓXIMA',s.next==='s_sono'&&/Deitar/.test(s.bar),s.next+' / '+s.bar);
  const after=await p.evaluate(()=>JSON.parse(localStorage.getItem('asc-u-prog')||'{}'));
  ok(tag+' nada salvo some depois de recarregar',Object.keys(before).every(k=>k in after),Object.keys(before).filter(k=>!(k in after)).join(','));
  ok(tag+' sem erro de JS',!errs.length,errs.join(' | '));await ctx.close();
  // 19h: deitar ainda trancado, nada muda (Mexer o corpo é a PRÓXIMA como antes)
  ({ctx,p,errs}=await cadastro(b,vp,rm,'19:00'));s=await leia(p);
  ok(tag+' 19h: PRÓXIMA continua sendo a de agora',s.next&&s.next!=='s_sono'&&s.next!=='s_fech',s.next);await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
