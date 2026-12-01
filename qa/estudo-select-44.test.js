// Foco > Estudo: as listas de escolha do formulário (tipo, peso, blocos, ritmo) mediam 42px de altura, abaixo dos 44px
// de toque (WCAG 2.5.5 / Apple HIG) que os campos de texto do mesmo formulário já têm. Agora todo select do painel tem 44px.
// Rode com: python3 -m http.server 8000 & node qa/estudo-select-44.test.js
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
  await p.click('.tabbar button:has-text("Foco")');await p.waitForTimeout(700);
  await p.$$eval('.fhd[aria-expanded="false"] .fhdb, .fhdt[aria-expanded="false"]',es=>es.forEach(e=>e.click())).catch(()=>{});await p.waitForTimeout(300);
  // o formulário fica dentro de um <details> fechado: abre como o jogador abriria
  const sm=await p.$('.stpanel details.stdet:has(#stTy)>summary');ok(nome+': formulário de estudo existe',!!sm);if(sm){await sm.scrollIntoViewIfNeeded();await sm.click();await p.waitForTimeout(400);}
  const m=await p.$$eval('.stpanel select',ss=>ss.filter(s=>s.getClientRects().length).map(s=>({id:s.id,h:Math.round(s.getBoundingClientRect().height*10)/10})));
  ok(nome+': formulário de estudo mostra as 4 listas de escolha',['stTy','stW','stBk','stCb'].every(i=>m.some(x=>x.id===i)),JSON.stringify(m));
  for(const x of m)ok(nome+': #'+x.id+' tem ≥ 44px de altura',x.h>=44,x.h+'px');
  const it=await p.$$eval('.stpanel .stform input:not([type=checkbox])',is=>is.filter(i=>i.getClientRects().length).map(i=>Math.round(i.getBoundingClientRect().height)));
  ok(nome+': listas tão altas quanto o menor campo de texto',it.length>0&&m.every(x=>x.h>=Math.min(...it)-1),JSON.stringify({sel:m.map(x=>x.h),inp:it}));
  ok(nome+': página sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const v=await p.$eval('#stTy',s=>s.value);await p.selectOption('#stTy',{index:0});ok(nome+': lista continua escolhendo',await p.$eval('#stTy',(s,v)=>s.value!==v,v));
  ok(nome+': sem erro de console',!errs.length,errs.join(' | '));await c.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
