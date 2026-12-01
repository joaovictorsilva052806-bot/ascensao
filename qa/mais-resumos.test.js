// Aba Mais: "Sincronizar com planilha", "Começar do zero", "Backup do progresso" e "Como o jogo funciona" abrem com um toque
// numa faixa de ≥ 44px (WCAG 2.5.5 / Apple HIG). Até 01/12 tinham 22px: no celular o dedo errava e o jogador desistia do backup.
// Também confere: a seta de abrir/fechar continua lá (o resumo segue list-item), o toque abre e fecha, e o teclado alcança.
// Rode com: python3 -m http.server 8000 & node qa/mais-resumos.test.js
const {chromium}=require('playwright');const B=process.env.QA_URL||'http://localhost:8000';const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
async function onboard(p){for(let i=0;i<16;i++){if(await p.$('.quest:visible'))break;
  for(const [s,v] of [['#q_name','Teste'],['#q_goal','Estudar 20 min']]){const e=await p.$(s+':visible');if(e&&!(await e.inputValue()))await e.fill(v);}
  let btn=null;for(const t of ['18 a 29','Faculdade']){btn=await p.$(`button:visible:has-text("${t}")`);if(btn)break;}
  if(!btn)for(const x of await p.$$('button:visible')){const id=(await x.getAttribute('id'))||'';if(['q_bk','q_full'].includes(id))continue;if(id.startsWith('q_')){btn=x;break;}}
  if(btn)await btn.click();await p.waitForTimeout(900);}
  for(let i=0;i<8;i++){await p.waitForTimeout(600);const m=await p.$('#clsModal button.go:visible')||await p.$('#clsModal .clsbtn:visible');if(m){await m.click();continue;}
    const bs=await p.$$('.sysmodal button.go:visible');if(!bs.length)break;await bs[bs.length-1].click();}}
const NOMES=['Sincronizar com planilha','Começar do zero','Backup do progresso','Como o jogo funciona'];
(async()=>{const b=await chromium.launch();
for(const [nome,vp] of [['celular',{width:390,height:844}],['desktop',{width:1280,height:800}]]){
  const c=await b.newContext({viewport:vp,timezoneId:'America/Sao_Paulo'});
  await c.addInitScript(()=>{if(!localStorage.getItem('asc-u-tele'))localStorage.setItem('asc-u-tele','{"asked":1}');localStorage.setItem('asc-d1-qa','1');});
  await c.clock.install({time:new Date('2026-11-26T12:00:00-03:00')});
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/ERR_TUNNEL|ERR_PROXY|Failed to load resource|vibrate/.test(m.text()))errs.push(m.text());});
  await p.goto(B+'/comecar/');await p.waitForTimeout(800);await onboard(p);await p.waitForTimeout(600);
  await p.evaluate(()=>document.querySelector('#tabbar button[data-go="mais"]').click());await p.waitForTimeout(500);
  // o painel "Ajustes e backup" começa recolhido (telas enxutas): abre pelo título
  await p.evaluate(()=>{const s=[...document.querySelectorAll('summary')].find(e=>/Backup do progresso/.test(e.textContent));const sec=s&&s.closest('section.panel.fold');
    if(sec&&!sec.classList.contains('open'))sec.querySelector('.fhd .fhdb, .fhd').click();});await p.waitForTimeout(400);
  for(const t of NOMES){const s=p.locator('summary',{hasText:t}).first();
    if(!(await s.isVisible())){ok(nome+': "'+t+'" visível',false,'não achou');continue;}
    const m=await s.evaluate(e=>{const r=e.getBoundingClientRect();return {h:Math.round(r.height),d:getComputedStyle(e).display};});
    ok(nome+': "'+t+'" com ≥ 44px de toque',m.h>=44,m.h+'px');
    ok(nome+': "'+t+'" mantém a seta de abrir',m.d==='list-item',m.d);
    // toque perto da borda de cima (onde antes não havia resumo) ainda cai nele
    await s.scrollIntoViewIfNeeded();const r=await s.boundingBox();
    const hit=await p.evaluate(([x,y,t])=>{const e=document.elementFromPoint(x,y);return !!(e&&e.closest('summary')&&e.closest('summary').textContent.includes(t));},[r.x+20,r.y+3,t]);
    ok(nome+': "'+t+'" aceita toque na borda de cima',hit);
    const det=await s.evaluateHandle(e=>e.parentElement);
    await p.mouse.click(r.x+20,r.y+r.height-4);await p.waitForTimeout(150);
    ok(nome+': "'+t+'" abre com um toque',await det.evaluate(e=>e.open));
    await s.click();await p.waitForTimeout(150);ok(nome+': "'+t+'" fecha de novo',!(await det.evaluate(e=>e.open)));}
  // teclado: Enter no resumo focado abre
  const s0=p.locator('summary',{hasText:'Backup do progresso'}).first();await s0.focus();await p.keyboard.press('Enter');await p.waitForTimeout(150);
  ok(nome+': Enter abre o "Backup do progresso"',await s0.evaluate(e=>e.parentElement.open));
  ok(nome+': sem erro de console',!errs.length,errs.join(' | '));await c.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
