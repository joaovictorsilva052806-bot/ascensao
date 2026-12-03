// Cofre das Tasks Lendárias (tools/tasks.js): o atalho do desafio relâmpago dizia "⚡ Abrir agora: Beber 1 copo d'água agora"
// ("agora" duas vezes, leitura a mais para quem tem TDAH). Agora o rótulo tira o "agora" do fim do nome do desafio.
// Cadastro real no /comecar/ (18+), aba Lendárias trancada: rótulo com 1 "agora", o toque abre o desafio na aba Hoje, sem erro de JS.
// Rode com: python3 -m http.server 8000 & node qa/lendarias-abrir-agora.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const NO=/^(Agora não|Depois|Fechar|Continuar|Entendi|OK|Ok|Pular|Mais tarde|×|✕)$/;
const calm=p=>p.evaluate(NO=>{NO=new RegExp(NO);for(const m of document.querySelectorAll('.sysmodal,#levelup')){if(m.hidden||!m.getClientRects().length)continue;
  const bs=[...m.querySelectorAll('button')].filter(b=>b.getClientRects().length);const b=bs.find(b=>NO.test(b.textContent.trim()))||bs[bs.length-1];if(b)b.click();}},NO.source);
(async()=>{const b=await chromium.launch();
for(const [tag,vp,rm] of [['390',{width:390,height:844},'no-preference'],['390 reduce',{width:390,height:844},'reduce'],['1280',{width:1280,height:800},'no-preference']]){
  const ctx=await b.newContext({viewport:vp,reducedMotion:rm});
  await ctx.addInitScript(()=>{localStorage.setItem('asc-u-tele',JSON.stringify({asked:1}));localStorage.setItem('asc-d1-qa','1');});
  await ctx.route(/fonts/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.clock.install({time:new Date('2026-12-02T10:00:00')});
  await p.goto(U+'comecar/');await p.clock.runFor(500);await p.click('#q_perm');await p.fill('#q_name','Bia');await p.click('#q_n0');await p.clock.runFor(300);
  await p.click('#q_age button:nth-child(3)');await p.clock.runFor(300);
  if(await p.locator('#q_occ button').count())await p.click('#q_occ button:nth-child(3)');await p.clock.runFor(300);
  for(let i=0;i<6&&!(await p.locator('#q_done:visible').count());i++){const s=p.locator('button:visible',{hasText:/Pular|Continuar|Sim/});if(await s.count())await s.first().click();await p.clock.runFor(300);}
  await p.click('#q_done');for(let i=0;i<10;i++){await p.clock.runFor(300);await calm(p);}
  await p.evaluate(()=>{const e=document.querySelector('#tabbar [data-go="lenda"]');if(e)e.click();});await p.clock.runFor(600);await calm(p);
  const z=p.locator('#tpPanel .tpzap');ok(tag+': cofre trancado mostra o atalho do desafio',await z.count()===1&&await z.isVisible());
  const t=(await z.textContent()||'').trim();
  ok(tag+': rótulo sem "agora" repetido ('+t+')',(t.match(/agora/gi)||[]).length===1&&/^⚡ Abrir agora: \S/.test(t),t);
  ok(tag+': rótulo ainda diz qual é o desafio',/Beber 1 copo d'água$/.test(t),t);
  await z.click();await p.clock.runFor(800);
  ok(tag+': o toque abre o desafio na aba Hoje',await p.evaluate(()=>{const s=document.getElementById('zapSheet');return document.body.dataset.tab==='hoje'&&!!s&&!s.hidden&&s.getClientRects().length>0;}));
  const st=await p.evaluate(()=>JSON.parse(localStorage.getItem('asc-u-prog')||'{}'));
  ok(tag+': progresso segue salvo',!!st&&typeof st==='object'&&Object.keys(st).length>0);
  ok(tag+': sem erro de JS',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
