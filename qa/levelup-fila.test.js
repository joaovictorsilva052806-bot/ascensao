// Fim do timer da missão: o LEVEL UP e a janela "Tempo cumprido" do Sistema abriam AO MESMO TEMPO, uma por cima
// da outra (dois "Continuar", a comemoração apagada atrás, e o Continuar do LEVEL UP não recebia o toque). Agora é uma
// janela por vez: primeiro o "Tempo cumprido" (a causa), depois o LEVEL UP (a comemoração). Nada novo é salvo; XP e regras iguais.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/levelup-fila.test.js
const {chromium}=require('playwright');const B='http://localhost:8000';const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
async function onboard(p){for(let i=0;i<16;i++){if(await p.$('.quest:visible'))break;
  for(const [s,v] of [['#q_name','Teste'],['#q_goal','Estudar 20 min']]){const e=await p.$(s+':visible');if(e&&!(await e.inputValue()))await e.fill(v);}
  let btn=null;for(const t of ['18 a 29','Faculdade']){btn=await p.$(`button:visible:has-text("${t}")`);if(btn)break;}
  if(!btn)for(const x of await p.$$('button:visible')){const id=(await x.getAttribute('id'))||'';if(['q_bk','q_full'].includes(id))continue;if(id.startsWith('q_')){btn=x;break;}}
  if(btn)await btn.click();await p.waitForTimeout(900);}
  for(let i=0;i<8;i++){await p.waitForTimeout(600);const m=await p.$('#clsModal button.go:visible')||await p.$('#clsModal .clsbtn:visible');if(m){await m.click();continue;}
    const bs=await p.$$('.sysmodal button.go:visible');if(!bs.length)break;await bs[bs.length-1].click();}}
const abertas=p=>p.evaluate(()=>[...document.querySelectorAll('.sysmodal,#levelup')].filter(e=>!e.hidden&&e.getClientRects().length).map(e=>e.id==='levelup'?'LEVELUP':(e.querySelector('h3')||{}).textContent||'sysmodal'));
(async()=>{const b=await chromium.launch();
for(const [nome,vp,rm] of [['390',{width:390,height:844},'no-preference'],['390 reduce',{width:390,height:844},'reduce'],['1280',{width:1280,height:800},'no-preference']]){
  const c=await b.newContext({viewport:vp,timezoneId:'America/Sao_Paulo',reducedMotion:rm});
  await c.addInitScript(()=>{if(!localStorage.getItem('asc-u-tele'))localStorage.setItem('asc-u-tele','{"asked":1}');});
  await c.clock.install({time:new Date('2026-11-29T10:00:00-03:00')});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/ERR_TUNNEL|ERR_PROXY|Failed to load resource|vibrate/.test(m.text()))errs.push(m.text());});
  await p.goto(B+'/comecar/');await p.waitForTimeout(800);await onboard(p);await p.waitForTimeout(2500);
  const play=await p.$('#quests .quest:not(.qtlock) button:has-text("▶")');
  if(!play){ok(nome+': há missão com ▶',false);await c.close();continue;}
  await play.click();await p.waitForTimeout(1000);
  const tm=await p.$('button:visible:has-text("Timer de")');if(!tm){ok(nome+': botão Timer',false);await c.close();continue;}
  const lv0=await p.evaluate(()=>(JSON.parse(localStorage.getItem('asc-u-prog')||'{}').log||{}));
  await tm.click();await p.waitForTimeout(800);
  await p.clock.runFor(21*60*1000);await p.waitForTimeout(1200);
  const a1=await abertas(p);
  ok(nome+': fim do timer abre o "Tempo cumprido"',a1.some(x=>/Tempo cumprido/.test(x)),JSON.stringify(a1));
  ok(nome+': uma janela por vez (LEVEL UP não fica por baixo)',a1.length===1,JSON.stringify(a1));
  ok(nome+': foco dentro da janela do Sistema',await p.evaluate(()=>!!(document.activeElement&&document.activeElement.closest('.sysmodal'))));
  // aceita os avisos do Sistema (Tempo cumprido, Sequência iniciada…): sempre uma janela por vez, e o LEVEL UP vem por último
  let a2=[],sozinha=true;for(let i=0;i<6;i++){a2=await abertas(p);if(a2.length!==1)sozinha=false;if(a2.includes('LEVELUP')||!a2.length)break;
    await p.click('.sysmodal button.go');await p.waitForTimeout(800);}
  ok(nome+': avisos do Sistema saem um de cada vez',sozinha,JSON.stringify(a2));
  ok(nome+': depois dos avisos vem o LEVEL UP, sozinho',a2.length===1&&a2[0]==='LEVELUP',JSON.stringify(a2));
  ok(nome+': LEVEL UP mostra o nível novo',/Nível 2/.test(await p.textContent('#luLevel')));
  try{await p.click('#luClose',{timeout:4000});ok(nome+': Continuar do LEVEL UP recebe o toque',true);}catch(e){ok(nome+': Continuar do LEVEL UP recebe o toque',false,'outra janela por cima');await c.close();continue;}
  await p.waitForTimeout(800);
  const a3=await abertas(p); // depois pode vir a escolha de classe (fluxo normal do 1º dia), mas não de novo as mesmas janelas
  ok(nome+': LEVEL UP fecha e nenhuma das duas volta',!a3.some(x=>/Tempo cumprido|LEVELUP/.test(x)),JSON.stringify(a3));
  const pr=await p.evaluate(()=>JSON.parse(localStorage.getItem('asc-u-prog')||'{}'));
  const d=Object.values(pr.log||{}).some(x=>x&&typeof x==='object'&&Object.keys(x).length);
  ok(nome+': missão ficou marcada no progresso',d,JSON.stringify(pr.log).slice(0,200));
  ok(nome+': nenhum dia antigo do log sumiu',Object.keys(lv0).every(k=>k in (pr.log||{})));
  ok(nome+': sem erro de console',!errs.length,errs.join(' | '));await c.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
