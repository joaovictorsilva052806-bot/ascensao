// Atalho até o que paga: quem chega pelo "missões que pagam" (18+) vê no cofre trancado das Lendárias
// que 1 desafio relâmpago já abre, toca "⚡ Abrir agora", conclui o desafio e as Lendárias abrem com aviso.
// 14-17 não vê as Tasks que pagam (só as Provas Lendárias, 1.2). Rode com: python3 -m http.server 8000 & node qa/lendarias-atalho.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
async function close(p){for(let i=0;i<6;i++){const n=await p.evaluate(()=>{let c=0;for(const m of document.querySelectorAll('.sysmodal,#levelup')){if(m.hidden||!m.getClientRects().length)continue;const bs=[...m.querySelectorAll('button')].filter(b=>b.getClientRects().length);const b=bs.find(b=>/^(Agora não|Depois|Fechar|Continuar|Entendi|OK|Pular|Não, obrigado)$/.test(b.textContent.trim()))||bs[bs.length-1];if(b){b.click();c++;}}return c;});if(!n)break;await p.clock.runFor(400);}}
(async()=>{const b=await chromium.launch();
for(const [tag,age] of [['adulto',3],['14-17',2]]){
const ctx=await b.newContext({viewport:{width:375,height:667},isMobile:true,hasTouch:true});
await ctx.route(/fonts/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-11-29T10:00:00')});
await p.goto(U+'comecar/');await p.clock.runFor(500);await p.click('#q_perm');await p.fill('#q_name','Bia');await p.click('#q_n0');await p.clock.runFor(300);
await p.click(`#q_age button:nth-child(${age})`);await p.clock.runFor(300);
if(await p.locator('#q_occ button').count())await p.click('#q_occ button:nth-child(3)');await p.clock.runFor(300);
for(let i=0;i<6&&!(await p.locator('#q_done:visible').count());i++){const s=p.locator('button:visible',{hasText:/Pular|Continuar|Sim/});if(await s.count())await s.first().click();await p.clock.runFor(300);}
await p.click('#q_done');await p.clock.runFor(1500);await close(p);
if(tag==='14-17'){const v=await p.evaluate(()=>{const l=document.getElementById('tpLine');const t=document.getElementById('tpPanel');return !!(l&&!l.hidden)||!!(t&&!t.hidden&&(!t.classList.contains('pvsolo')||t.querySelector('.tpm,.tpwallet,a,.tpzap')||/pagam|R\$|Pix/.test(t.textContent)));});ok(tag+': sem Tasks que pagam (só as Provas 14+)',!v);ok(tag+': sem erro de JS',!errs.length,errs.join(' | '));await ctx.close();continue;}
const line=await p.evaluate(()=>{const l=document.getElementById('tpLine');return l&&!l.hidden?l.textContent:'';});
ok(tag+': linha trancada em Hoje diz que 1 desafio relâmpago já vale',/Um desafio relâmpago já vale/.test(line),line);
await p.locator('#tpLine button').click();await p.clock.runFor(400);
const vault=await p.evaluate(()=>{const v=document.querySelector('#tpPanel .tpvault');return v&&v.getClientRects().length?v.textContent:'';});
ok(tag+': cofre mostra o atalho',/um desafio relâmpago já vale/.test(vault)&&/⚡ Abrir agora: /.test(vault),vault);
const zt=await p.locator('#tpPanel .tpzap').textContent();
ok(tag+': atalho escolhe um desafio curto (não "Ler 5 páginas")',!/Ler 5 páginas/.test(zt),zt);
await p.locator('#tpPanel .tpzap').click();await p.clock.runFor(400);
const sheet=await p.evaluate(()=>{const s=document.getElementById('zapSheet');return !!(s&&!s.hidden&&s.getClientRects().length);});
ok(tag+': o desafio abre na hora',sheet);
// completa: toques, timer ou 1 toque
for(let i=0;i<20;i++){const t=p.locator('#zapSheet .zaptap');if(await t.count()&&await t.isVisible())await t.click();else break;}
const st=p.locator('#zapSheet .go',{hasText:/Começar/});if(await st.count()){await st.click();await p.clock.runFor(61000);}
await p.locator('#zapSheet .msend .go').click();await p.clock.runFor(300);
const toasts=[];for(let i=0;i<8;i++){toasts.push(await p.evaluate(()=>[...document.querySelectorAll('.toast,#toast,[role="status"]')].map(e=>e.textContent).join(' | ')));await p.clock.runFor(400);}
ok(tag+': aviso "Tasks Lendárias abertas"',toasts.some(t=>/Tasks Lendárias abertas/.test(t)),toasts.join(' / ').slice(0,300));
await close(p);const open=await p.evaluate(()=>{const l=document.getElementById('tpLine');return l&&!l.hidden?l.textContent:'';});
ok(tag+': Hoje agora mostra o 1º passo que paga',/Abrir ›/.test(open)&&!/Falta 1 missão/.test(open),open);
await p.reload();await p.clock.runFor(2500);const again=[];for(let i=0;i<5;i++){again.push(await p.evaluate(()=>[...document.querySelectorAll('.toast,#toast,[role="status"]')].map(e=>e.textContent).join(' | ')));await p.clock.runFor(400);}
ok(tag+': o aviso não repete ao reabrir',!again.some(t=>/Tasks Lendárias abertas/.test(t)));
ok(tag+': sem erro de JS',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
