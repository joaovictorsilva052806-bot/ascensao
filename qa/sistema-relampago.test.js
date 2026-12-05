// Nada liberado agora, mas há desafio relâmpago pendente: o Sistema oferece a vitória rápida em vez de um beco sem saída.
// A barra diz "Agora: ⚡ 1 desafio relâmpago"; a janela tem o botão do relâmpago (com foco) e ele abre o desafio.
// Com os 3 relâmpagos feitos, volta o "Nada liberado agora" + "Descanse sem culpa". Nada de dado novo salvo.
// Rode com: python3 -m http.server 8000 & node qa/sistema-relampago.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
async function close(p){for(let i=0;i<8;i++){const n=await p.evaluate(()=>{let c=0;for(const m of document.querySelectorAll('.sysmodal,#levelup')){if(m.hidden||!m.getClientRects().length)continue;const bs=[...m.querySelectorAll('button')].filter(b=>b.getClientRects().length);const b=bs.find(b=>/^(Agora não|Depois|Fechar|Continuar|Entendi|OK|Pular|Não, obrigado|Fechou)$/.test(b.textContent.trim()))||bs[bs.length-1];if(b){b.click();c++;}}return c;});if(!n)break;await p.clock.runFor(400);}}
const bar=p=>p.evaluate(()=>{const b=document.getElementById('smBar');return b?b.textContent:'';});
const sheet=p=>p.evaluate(()=>{const m=document.getElementById('smSheet');return m&&!m.hidden?m.textContent:'';});
async function openBar(p){await close(p);await p.evaluate(()=>document.getElementById('smBar').click());await p.clock.runFor(400);}
(async()=>{const b=await chromium.launch();
for(const [w,h] of [[390,844],[320,568]]){const tag=w+'px';
const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true});
await ctx.route(/fonts/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
await ctx.addInitScript(()=>{try{localStorage.setItem('asc-d1-qa','1');localStorage.setItem('asc-u-tele',JSON.stringify({asked:1}));}catch(e){}});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-12-01T10:30:00')});
await p.goto(U+'comecar/');await p.clock.runFor(500);await p.click('#q_perm');await p.fill('#q_name','Bia');await p.click('#q_n0');await p.clock.runFor(300);
await p.click('#q_age button:nth-child(3)');await p.clock.runFor(300);
if(await p.locator('#q_occ button').count())await p.click('#q_occ button:nth-child(3)');await p.clock.runFor(300);
for(let i=0;i<6&&!(await p.locator('#q_done:visible').count());i++){const s=p.locator('button:visible',{hasText:/Pular|Continuar|Sim/});if(await s.count())await s.first().click();await p.clock.runFor(300);}
await p.click('#q_done');await p.clock.runFor(1500);await close(p);
// faz tudo o que está liberado às 10h30 até a barra não ter "Próxima"
for(let k=0;k<12&&/Próxima:|1ª vitória:/.test(await bar(p));k++){await openBar(p);const g=p.locator('#smSheet .smgo').first();
  if(await g.count()){await g.click();await p.clock.runFor(500);}
  const f=p.locator('#msSheet button:visible',{hasText:/Feito|Concluir|Terminei|Fiz/}).first();if(await f.count()){await f.click({force:true});await p.clock.runFor(1200);}
  await close(p);await p.keyboard.press('Escape');await p.clock.runFor(400);await close(p);
  if(/Próxima:|1ª vitória:/.test(await bar(p))){const id=await p.evaluate(()=>{const q=document.querySelector('.quest:not(.done) .btns .go:not(:disabled)');return q&&q.closest('.quest').dataset.q;});
    if(id){await p.locator(`.quest[data-q="${id}"] .btns .go`).first().dispatchEvent('click');await p.clock.runFor(1200);await close(p);}}}
await p.clock.runFor(800);await close(p);
const left=await p.evaluate(()=>document.querySelectorAll('.quest:not(.done)').length);
const zaps=await p.evaluate(()=>[...document.querySelectorAll('#zapPanel .zapc')].map(c=>({id:c.dataset.id,d:c.classList.contains('done')})));
const b1=await bar(p);
ok(tag+': cenário: tarefas travadas e relâmpago pendente',left>0&&zaps.length===3&&zaps.every(z=>!z.d),left+' · '+JSON.stringify(zaps));
ok(tag+': barra diz "Agora: ⚡ 1 desafio relâmpago" (não "Nada liberado")',/Agora: ⚡ 1 desafio relâmpago/.test(b1),b1);
await openBar(p);const s1=await sheet(p);
ok(tag+': janela ainda diz "Nada liberado agora." e oferece 1 vitória rápida',/Nada liberado agora\./.test(s1)&&/1 vitória rápida/.test(s1)&&!/Descanse sem culpa/.test(s1),s1.slice(0,200));
const zb=p.locator('#smSheet .smzap');
ok(tag+': botão do relâmpago com o desafio e o XP',await zb.count()===1&&/\+10 XP/.test(await zb.textContent()),await zb.count()?await zb.textContent():'sem botão');
const foc=await p.evaluate(()=>document.activeElement&&document.activeElement.classList.contains('smzap'));ok(tag+': o foco cai no relâmpago',foc);
const bx=await zb.count()?await zb.boundingBox():null;ok(tag+': botão com 44 px ou mais e dentro da tela',bx&&bx.height>=44&&bx.x>=0&&bx.x+bx.width<=w+0.5,JSON.stringify(bx));
ok(tag+': "Ver a lista" continua lá',await p.locator('#smSheet button',{hasText:'Ver a lista'}).count()===1);
const before=await p.evaluate(()=>localStorage.getItem('asc-u-prog'));
if(await zb.count())await zb.click();await p.clock.runFor(500);
const zs=await p.evaluate(()=>{const m=document.getElementById('zapSheet');return m&&!m.hidden?m.getAttribute('aria-label'):'';});
ok(tag+': toque abre o desafio relâmpago',/^Desafio relâmpago: /.test(zs),zs);
ok(tag+': janela do Sistema fecha',!(await sheet(p)));
ok(tag+': abrir o desafio não grava nada no progresso',before===await p.evaluate(()=>localStorage.getItem('asc-u-prog')));
await p.keyboard.press('Escape');await p.clock.runFor(400);
// com os 3 relâmpagos feitos: volta o descanso sem culpa
const k=await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('asc-u-prog'));return Object.keys(s.log||{}).sort().pop();});
await p.evaluate(([k,ids])=>{const s=JSON.parse(localStorage.getItem('asc-u-prog'));s.zap=s.zap||{};s.zap[k]={};for(const i of ids)s.zap[k][i]=1;localStorage.setItem('asc-u-prog',JSON.stringify(s));},[k,zaps.map(z=>z.id)]);
await p.reload();await p.clock.runFor(1500);await close(p);
const z2=await p.evaluate(()=>[...document.querySelectorAll('#zapPanel .zapc')].every(c=>c.classList.contains('done')));
const b2=await bar(p);ok(tag+': relâmpagos feitos: barra volta a "Nada liberado agora"',z2&&/Nada liberado agora/.test(b2),z2+' · '+b2);
await openBar(p);const s2=await sheet(p);
ok(tag+': janela sem botão de relâmpago e com "Descanse sem culpa"',!(await p.locator('#smSheet .smzap').count())&&/Descanse sem culpa/.test(s2),s2.slice(0,200));
const f2=await p.evaluate(()=>document.activeElement&&document.activeElement.textContent);ok(tag+': foco em "Ver a lista"',/Ver a lista/.test(f2||''),f2);
const ov=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok(tag+': sem rolagem lateral',ov<=0,ov);
ok(tag+': sem erro de JS',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
