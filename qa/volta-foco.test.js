// Cartão "Amanhã te espera" (tools/volta.js) e o foco do teclado/leitor de tela (06/12, revisão horária).
// Antes: (1) ✕ fechava o cartão e o foco caía no topo da página; (2) Esc na oferta do aviso aberta pelo "Me chama amanhã"
// jogava o foco no topo; (3) a cada render o tools/heroi.js levava o cartão para baixo das tarefas e o volta.js o trazia
// de volta (vai-e-vem no DOM que tirava o foco dos botões do cartão). Agora o cartão fica parado logo abaixo da barra do
// Sistema, só redesenha quando o conteúdo muda e o ✕ entrega o foco à barra do Sistema. Nada salvo some; o ✕ só grava prog.volta.x (já existia).
// Rode com: python3 -m http.server 8000 & node qa/volta-foco.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
async function close(p){for(let i=0;i<8;i++){const n=await p.evaluate(()=>{for(const m of document.querySelectorAll('.sysmodal,#levelup')){if(m.hidden||!m.getClientRects().length||m.id==='smSheet'||m.id==='zapSheet'||m.id==='lembOffer')continue;const bs=[...m.querySelectorAll('button')].filter(b=>b.getClientRects().length);const b=bs.find(b=>/^(Agora não|Depois|Fechar|Continuar|Entendi|OK|Pular|Não, obrigad)/i.test(b.textContent.trim()))||bs.find(b=>b.classList.contains('ghost'))||bs.find(b=>b.classList.contains('go'));if(b){b.click();return 1;}}return 0;});if(!n)break;await p.clock.runFor(400);}}
const foco=p=>p.evaluate(()=>{const a=document.activeElement;if(!a||a===document.body)return 'body';return a.id?'#'+a.id:'.'+(a.className||a.tagName).split(' ')[0];});
(async()=>{const b=await chromium.launch();
for(const [w,h,rm] of [[390,844,'no-preference'],[320,568,'reduce']]){const tag=w+'px '+rm;
const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,reducedMotion:rm});
await ctx.route(/fonts/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
await ctx.addInitScript(()=>{try{localStorage.setItem('asc-d1-qa','1');localStorage.setItem('asc-u-tele',JSON.stringify({asked:1}));}catch(e){}});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|vibrate|Content Security/.test(m.text()))errs.push(m.text());});
await p.clock.install({time:new Date('2026-12-01T10:30:00')});
await p.goto(U+'comecar/');await p.clock.runFor(500);await p.click('#q_perm');await p.fill('#q_name','Bia');await p.click('#q_n0');await p.clock.runFor(300);
await p.click('#q_age button:nth-child(3)');await p.clock.runFor(300);
if(await p.locator('#q_occ button').count())await p.click('#q_occ button:nth-child(3)');await p.clock.runFor(300);
for(let i=0;i<6&&!(await p.locator('#q_done:visible').count());i++){const s=p.locator('button:visible',{hasText:/Pular|Continuar|Sim/});if(await s.count())await s.first().click();await p.clock.runFor(300);}
await p.click('#q_done');await p.clock.runFor(1500);await close(p);
// 1ª vitória pela barra do Sistema
await p.evaluate(()=>document.getElementById('smBar').click());await p.clock.runFor(500);
await p.locator('#smSheet .smgo').first().click();await p.clock.runFor(500);await p.locator('#smSheet .smgo').first().click();await p.clock.runFor(1500);
await close(p);await p.keyboard.press('Escape');await p.clock.runFor(400);await close(p);
const vis=await p.evaluate(()=>{const c=document.getElementById('vtCard');return !!c&&!c.hidden&&c.getClientRects().length>0;});
ok(tag+': cartão "Amanhã te espera" aparece',vis);
const st0=await p.evaluate(()=>{const o=JSON.parse(localStorage.getItem('asc-u-prog'));delete o.volta;return JSON.stringify([o.log,o.rpg&&o.rpg.cls,JSON.parse(localStorage.getItem('asc-u-cfg')||'{}').quests]);});
// (3) render com o foco no cartão: o cartão não sai do lugar e o foco fica
await p.evaluate(()=>{window._mv=0;new MutationObserver(ms=>{for(const r of ms)for(const x of r.removedNodes)if(x.id==='vtCard')window._mv++;}).observe(document.querySelector('.wrap')||document.body,{childList:true,subtree:true});});
await p.focus('#vtCard .vtgo');
for(let i=0;i<3;i++){await p.evaluate(()=>document.querySelector('#tabbar [data-go="hoje"]').click());await p.clock.runFor(300);}
ok(tag+': render não tira o cartão do lugar (sem vai-e-vem no DOM)',await p.evaluate(()=>window._mv)===0,'removido '+await p.evaluate(()=>window._mv)+'x');
ok(tag+': render não tira o foco do "Me chama amanhã"',await foco(p)==='.vtgo',await foco(p));
ok(tag+': cartão segue logo abaixo da barra do Sistema',await p.evaluate(()=>document.getElementById('smBar').nextElementSibling.id==='vtCard'));
// (2) Esc na oferta do aviso devolve o foco ao botão que a abriu
await p.keyboard.press('Enter');await p.clock.runFor(500);
ok(tag+': Enter no "Me chama amanhã" abre a oferta do aviso',await p.evaluate(()=>!!document.getElementById('lembOffer')));
await p.keyboard.press('Escape');await p.clock.runFor(500);
ok(tag+': Esc fecha a oferta',await p.evaluate(()=>!document.getElementById('lembOffer')));
ok(tag+': Esc devolve o foco ao "Me chama amanhã"',await foco(p)==='.vtgo',await foco(p));
await p.keyboard.press('Enter');await p.clock.runFor(500);
await p.evaluate(()=>{const b=document.getElementById('lembNo');b&&b.focus();});await p.keyboard.press('Enter');await p.clock.runFor(500);
ok(tag+': "Agora não" devolve o foco ao "Me chama amanhã"',await foco(p)==='.vtgo',await foco(p));
// (1) ✕ pelo teclado: foco vai para a barra do Sistema
await p.focus('#vtCard .vtx');await p.keyboard.press('Enter');await p.clock.runFor(400);
ok(tag+': ✕ fecha o cartão',await p.evaluate(()=>{const c=document.getElementById('vtCard');return !c||c.hidden||!c.getClientRects().length;}));
ok(tag+': depois do ✕ o foco vai para a barra do Sistema (não cai no topo)',await foco(p)==='#smBar',await foco(p));
const st1=await p.evaluate(()=>{const o=JSON.parse(localStorage.getItem('asc-u-prog'));const v=o.volta;delete o.volta;return [JSON.stringify([o.log,o.rpg&&o.rpg.cls,JSON.parse(localStorage.getItem('asc-u-cfg')||'{}').quests]),v];});
{const A=JSON.parse(st0),B=JSON.parse(st1[0]);const keep=Object.keys(A[0]).every(d=>A[0][d].every(e=>(B[0][d]||[]).some(x=>JSON.stringify(x)===JSON.stringify(e))));
ok(tag+': nada salvo sumiu (log, classe e tarefas) e o ✕ só grava prog.volta.x',keep&&JSON.stringify(A[1])===JSON.stringify(B[1])&&JSON.stringify(A[2])===JSON.stringify(B[2])&&st1[1]&&st1[1].x==='2026-12-01',JSON.stringify(st1[1]));}
ok(tag+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
ok(tag+': sem erro de JS',!errs.length,errs.join(' | '));
await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
