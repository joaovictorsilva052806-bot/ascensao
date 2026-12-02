// Hoje: os cabeçalhos "Extras de hoje (N)" e "Concluídas (N)", que abrem e fecham as listas de tarefas, mediam 43px de altura,
// abaixo dos 44px de toque (WCAG 2.5.5 / Apple HIG) do resto da tela. Agora cada um tem pelo menos 44px e continua abrindo e fechando.
// Rode com: python3 -m http.server 8000 & node qa/extras-44.test.js
const {chromium}=require('playwright');const B=process.env.QA_URL||'http://localhost:8000';const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
async function onboard(p){for(let i=0;i<16;i++){if(await p.$('.quest:visible'))break;
  for(const [s,v] of [['#q_name','Teste'],['#q_goal','Estudar 20 min']]){const e=await p.$(s+':visible');if(e&&!(await e.inputValue()))await e.fill(v);}
  let btn=null;for(const t of ['18 a 29','Faculdade']){btn=await p.$(`button:visible:has-text("${t}")`);if(btn)break;}
  if(!btn)for(const x of await p.$$('button:visible')){const id=(await x.getAttribute('id'))||'';if(['q_bk','q_full'].includes(id))continue;if(id.startsWith('q_')){btn=x;break;}}
  if(btn)await btn.click();await p.waitForTimeout(900);}
  for(let i=0;i<8;i++){await p.waitForTimeout(600);const m=await p.$('#clsModal button.go:visible')||await p.$('#clsModal .clsbtn:visible');if(m){await m.click();continue;}
    const bs=await p.$$('.sysmodal button.go:visible');if(!bs.length)break;await bs[bs.length-1].click();}}
(async()=>{const b=await chromium.launch();
for(const [nome,vp,rm] of [['celular',{width:390,height:844},'no-preference'],['celular reduce',{width:390,height:844},'reduce'],['desktop',{width:1280,height:800},'no-preference']]){
  const c=await b.newContext({viewport:vp,timezoneId:'America/Sao_Paulo',reducedMotion:rm});
  await c.addInitScript(()=>{if(!localStorage.getItem('asc-u-tele'))localStorage.setItem('asc-u-tele','{"asked":1}');localStorage.setItem('asc-d1-qa','1');});
  await c.clock.install({time:new Date('2026-12-01T12:00:00-03:00')});
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/ERR_TUNNEL|ERR_PROXY|Failed to load resource|vibrate/.test(m.text()))errs.push(m.text());});
  await p.goto(B+'/comecar/');await p.waitForTimeout(800);await onboard(p);
  const s3=await p.$('.s3off:visible');if(s3){await s3.click();await p.waitForTimeout(600);}
  for(let i=0;i<5;i++){const bs=await p.$$('.sysmodal button.go:visible');if(!bs.length)break;await bs[bs.length-1].click().catch(()=>{});await p.waitForTimeout(400);}
  const alt=()=>p.$$eval('#quests details>summary',ss=>ss.filter(s=>s.getClientRects().length).map(s=>({t:s.textContent.trim(),h:Math.round(s.getBoundingClientRect().height*10)/10})));
  let m=await alt();ok(nome+': "Extras de hoje" aparece',m.some(x=>/^Extras de hoje/.test(x.t)),JSON.stringify(m));
  // marca uma tarefa para aparecer também o "Concluídas"
  const fe=await p.$('#quests .quest:not(.qtlock) .btns button.go');ok(nome+': há tarefa para marcar',!!fe);
  if(fe){await fe.dispatchEvent('click');await p.waitForTimeout(900);}
  for(let i=0;i<6;i++){const bs=await p.$$('.sysmodal button.go:visible, #luClose:visible');if(!bs.length)break;await bs[bs.length-1].dispatchEvent('click');await p.waitForTimeout(400);}
  m=await alt();ok(nome+': "Concluídas" aparece depois de marcar',m.some(x=>/^Concluídas/.test(x.t)),JSON.stringify(m));
  for(const x of m)ok(nome+': "'+x.t+'" tem ≥ 44px de altura',x.h>=44,x.h+'px');
  // continua abrindo e fechando pelo toque
  const sm=await p.$('#quests details>summary');await sm.scrollIntoViewIfNeeded();
  const a0=await sm.evaluate(s=>s.parentElement.open);await sm.click({force:true});await p.waitForTimeout(300);
  ok(nome+': toque no cabeçalho alterna a lista',(await sm.evaluate(s=>s.parentElement.open))!==a0);
  ok(nome+': página sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  ok(nome+': sem erro de console',!errs.length,errs.join(' | '));await c.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
