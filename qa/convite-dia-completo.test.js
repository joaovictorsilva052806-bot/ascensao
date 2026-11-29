// Dia completo = convite: com todas as tarefas de hoje feitas, a barra do Sistema diz "Tudo feito hoje ✓" e a janela
// ganha "📨 Chamar 1 amigo para jogar junto", que abre o compartilhar do celular (nunca envia sozinho). Até 13: sem o botão.
// Rode com: python3 -m http.server 8000 & node qa/convite-dia-completo.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
async function close(p){for(let i=0;i<8;i++){const n=await p.evaluate(()=>{let c=0;for(const m of document.querySelectorAll('.sysmodal,#levelup')){if(m.hidden||!m.getClientRects().length)continue;const bs=[...m.querySelectorAll('button')].filter(b=>b.getClientRects().length);const b=bs.find(b=>/^(Agora não|Depois|Fechar|Continuar|Entendi|OK|Pular|Não, obrigado|Fechou)$/.test(b.textContent.trim()))||bs[bs.length-1];if(b){b.click();c++;}}return c;});if(!n)break;await p.clock.runFor(400);}}
async function clear(p){let calm=0;for(let i=0;i<30&&calm<3;i++){const v=await p.evaluate(()=>[...document.querySelectorAll('.sysmodal,#levelup,[aria-modal="true"]')].some(m=>!m.hidden&&m.getClientRects().length));if(!v){calm++;await p.clock.runFor(800);continue;}calm=0;await close(p);await p.keyboard.press('Escape');await p.clock.runFor(500);}}
const bar=p=>p.evaluate(()=>{const b=document.getElementById('smBar');return b?b.textContent:'';});
(async()=>{const b=await chromium.launch();
for(const [tag,age] of [['adulto',3],['14-17',2],['até 13',1]]){
const ctx=await b.newContext({viewport:{width:375,height:667},isMobile:true,hasTouch:true});
await ctx.route(/fonts/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
await ctx.addInitScript(()=>{window.__sh=[];navigator.share=d=>{window.__sh.push(d);return Promise.resolve();};});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-11-29T21:30:00')});
await p.goto(U+'comecar/');await p.clock.runFor(500);await p.click('#q_perm');await p.fill('#q_name','Bia');await p.click('#q_n0');await p.clock.runFor(300);
await p.click(`#q_age button:nth-child(${age})`);await p.clock.runFor(300);
if(await p.locator('#q_occ button').count())await p.click('#q_occ button:nth-child(3)');await p.clock.runFor(300);
for(let i=0;i<6&&!(await p.locator('#q_done:visible').count());i++){const s=p.locator('button:visible',{hasText:/Pular|Continuar|Sim/});if(await s.count())await s.first().click();await p.clock.runFor(300);}
await p.click('#q_done');await p.clock.runFor(1500);await close(p);
const b1=await bar(p);ok(tag+': com tarefa faltando, a barra não diz "Tudo feito"',!/Tudo feito hoje/.test(b1),b1);
for(let k=0;k<15;k++){const id=await p.evaluate(()=>{const q=document.querySelector('.quest:not(.done) .btns .go');return q&&q.closest('.quest').dataset.q;});if(!id)break;
  await p.locator(`.quest[data-q="${id}"] .btns .go`).first().dispatchEvent('click');await p.clock.runFor(1200);await close(p);}
await close(p);for(let i=0;i<4;i++){if(!(await p.evaluate(()=>{const m=document.getElementById('clsModal');return !!(m&&!m.hidden&&m.getClientRects().length);})))break;await p.keyboard.press('Escape');await p.clock.runFor(400);}await p.clock.runFor(800);
const left=await p.evaluate(()=>document.querySelectorAll('.quest:not(.done)').length);
const b2=await bar(p);ok(tag+': tudo feito: barra "Tudo feito hoje ✓"',left===0&&/Tudo feito hoje ✓/.test(b2),left+' faltando · '+b2);
for(let i=0;i<6;i++){await clear(p);try{await p.click('#smBar',{timeout:1500});break;}catch(e){}}await p.clock.runFor(500);
const sh=await p.evaluate(()=>{const m=[...document.querySelectorAll('.smsheet,.mssheet,[role="dialog"]')].find(e=>!e.hidden&&e.getClientRects().length&&/Tudo feito hoje/.test(e.textContent));return m?m.textContent:'';});
ok(tag+': a janela diz "Tudo feito hoje."',/Tudo feito hoje\./.test(sh),sh.slice(0,160));
const inv=p.locator('.sminv');const has=await inv.count()&&await inv.isVisible();
if(age===1){ok(tag+': sem botão de convite',!has);}
else{ok(tag+': botão "Chamar 1 amigo para jogar junto"',has);
  const focus=await p.evaluate(()=>document.activeElement&&document.activeElement.textContent);ok(tag+': o foco fica em "Ver a lista" (o convite não é o padrão)',/Ver a lista/.test(focus||''),focus);
  await inv.click();await p.clock.runFor(500);const s=await p.evaluate(()=>window.__sh);
  ok(tag+': abre o compartilhar com o link do app',s.length===1&&/github\.io\/ascensao/.test((s[0].url||'')+(s[0].text||'')),JSON.stringify(s).slice(0,200));
  ok(tag+': janela fecha depois do toque',!(await p.evaluate(()=>[...document.querySelectorAll('[role="dialog"]')].some(e=>!e.hidden&&e.getClientRects().length&&/Tudo feito hoje\./.test(e.textContent)))));}
ok(tag+': sem erro de JS',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
