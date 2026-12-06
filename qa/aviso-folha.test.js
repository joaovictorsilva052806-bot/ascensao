// Aviso atrás da folha de missão (06/12): no 1º "Comecei" o app avisa "Sequência iniciada" e "Tasks Lendárias abertas",
// mas a folha do Sistema ("Embalou?" e a próxima missão, .smsheet z-index 80) cobre o #toast, que vencia escondido.
// Agora o aviso espera a folha fechar (como já fazia com as janelas .sysmodal), fica os 2,6 s inteiros na tela e o
// aviso seguinte ("Check-in do dia 1") entra na fila em vez de apagá-lo. 390x844 e 320x568. Sem erro de JS.
// Rode com: python3 -m http.server 8000 & node qa/aviso-folha.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
async function close(p){for(let i=0;i<8;i++){const n=await p.evaluate(()=>{let c=0;for(const m of document.querySelectorAll('.sysmodal,#levelup')){if(m.hidden||!m.getClientRects().length||m.id==='smSheet')continue;const bs=[...m.querySelectorAll('button')].filter(b=>b.getClientRects().length);const b=bs.find(b=>/^(Agora não|Depois|Fechar|Continuar|Entendi|OK|Pular|Não, obrigado|Fechou|Escolher depois)$/.test(b.textContent.trim()))||m.querySelector('[data-esc]');if(b){b.click();c++;}}return c;});if(!n)break;await p.clock.runFor(400);}}
// o aviso está de fato à vista (o #toast tem pointer-events:none: liga só para medir): não escondido, visível pelo CSS e é ele (não a folha) que está no ponto onde aparece
const seen=p=>p.evaluate(()=>{const t=document.getElementById('toast');if(!t||t.hidden)return '';const r=t.getBoundingClientRect();if(!r.width||getComputedStyle(t).visibility!=='visible')return '';const pe=t.style.pointerEvents;t.style.pointerEvents='auto';const e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);t.style.pointerEvents=pe;return e&&t.contains(e)?t.textContent:'';});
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
await p.evaluate(()=>document.getElementById('smBar').click());await p.clock.runFor(500);
await p.locator('#smSheet .smgo').first().click();await p.clock.runFor(500);
await p.locator('#smSheet .smgo').first().click();
// a folha fica aberta ("Embalou?" e depois a próxima missão) por 8 s: antes, os avisos expiravam aqui, escondidos
await p.clock.runFor(1500);const cov=await p.evaluate(()=>{const s=document.getElementById('smSheet');return !!(s&&!s.hidden);});
ok(tag+': folha do Sistema segue aberta depois do "Comecei"',cov);
await p.clock.runFor(6500);
ok(tag+': com a folha aberta, nenhum aviso fica "à vista" atrás dela',!(await seen(p)));
await p.keyboard.press('Escape');await p.clock.runFor(300);
const s0=await p.evaluate(()=>{const s=document.getElementById('smSheet');return !s||s.hidden;});ok(tag+': Esc fecha a folha',s0);
const t1=await seen(p);ok(tag+': ao fechar a folha, "Tasks Lendárias abertas" aparece',/Tasks Lendárias abertas/.test(t1),t1||'(nada à vista)');
await p.clock.runFor(1900);const t2=await seen(p);ok(tag+': o aviso fica ~2 s na tela (o check-in não o apaga)',/Tasks Lendárias abertas/.test(t2),t2||'(nada à vista)');
let t3='';for(let i=0;i<12&&!/Check-in/.test(t3);i++){await p.clock.runFor(500);await close(p);t3=await seen(p)||t3;}
ok(tag+': o aviso que esperou na fila ("Check-in") aparece depois',/Check-in/.test(t3),t3||'(nada)');
await p.clock.runFor(4000);await close(p);const end=await p.evaluate(()=>document.getElementById('toast').hidden);ok(tag+': a fila acaba e o aviso some',end);
const sr=await p.evaluate(()=>document.getElementById('toastSr')?1:0);ok(tag+': região de leitor de tela segue no DOM',sr===1);
ok(tag+': sem erro de JS',!errs.length,errs.join(' | '));
await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(r=>r.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
