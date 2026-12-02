// Efeitos 2.0 (tools/fx2.js), item 1 do recado da EVA de 02/12: partículas ao concluir tarefa e explosão no level up.
// Confere: aparecem (8 a 22 + onda), somem sozinhas, teto de partículas, nada com reduce-motion, console limpo, sem rolagem lateral.
// Rode com: python3 -m http.server 8000 & node qa/efeitos.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const cfg={version:3,name:'Ana Teste',startDate:'2026-11-30',profile:{name:'Ana',age:'18 a 29',wake:'07:00',sleep:'23:00'},
  quests:[{id:'u_agua',title:'Beber 6 copos de água',xp:10,stat:'corpo',main:true},{id:'u_ler',title:'Ler 10 páginas',xp:10,stat:'mente',main:true}]};
// 72 XP + check-in e 1ª conquista da abertura (+20) = 92: a próxima tarefa (+10) passa de nível (100 XP = nível 2)
const prog={log:{'2026-11-30':[{q:'u_bonus',kind:'full',xp:72,stat:'foco',bonus:0,t:'2026-11-30T09:00:00'}]},rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'}},simple:{off:'2026-11-01'},avatar:{s:1,h:2,hc:1,c:0,a:0,f:0,y:0,r:0,o:0,bt:1,ok:1}};
async function abre(b,route,pre,vp,rm){const ctx=await b.newContext({viewport:vp,timezoneId:'America/Sao_Paulo',reducedMotion:rm?'reduce':'no-preference'});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.clock.install({time:new Date('2026-11-30T10:00:00-03:00')});
  await p.goto(U+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));
    for(const k of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide'])localStorage.setItem(k,'1');localStorage.setItem('asc-sm-last',String(Date.now()));localStorage.setItem('asc-d1-qa','1');},[cfg,prog,pre]);
  await p.goto(U+route);await p.waitForTimeout(1800);
  for(let i=0;i<8;i++){const m=p.locator('.sysmodal:not(#tlModal):visible button.go, #levelup:visible #luClose');if(!(await m.count()))break;await m.first().dispatchEvent('click');await p.waitForTimeout(300);}
  await p.waitForTimeout(400);return {ctx,p,errs};}
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const [nome,vp,rm] of [['celular',{width:390,height:844},false],['desktop',{width:1280,height:800},false],['celular reduce-motion',{width:390,height:844},true]]){
  const N=(route?'/comecar/ ':'/ ')+nome;const {ctx,p,errs}=await abre(b,route,pre,vp,rm);
  await p.evaluate(()=>{window.__fx={max:0,ring:0,rays:0,em:0};new MutationObserver(()=>{const n=document.querySelectorAll('.fx2p:not(.fx2ring):not(.fx2em)').length;window.__fx.max=Math.max(window.__fx.max,n);
    if(document.querySelector('.fx2ring'))window.__fx.ring=1;if(document.querySelector('.fx2em'))window.__fx.em=1;if(document.querySelector('.lvav .fx2rays.on'))window.__fx.rays=1;}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});});
  const q=p.locator('#quests .quest:not(.qtlock) .btns button.go').first();await q.scrollIntoViewIfNeeded();await q.click();await p.waitForTimeout(400);
  const lv=await p.locator('#levelup').isVisible().catch(()=>false);
  ok(N+': concluir a tarefa passou de nível (cenário do teste)',lv);
  await p.waitForTimeout(300);const F=await p.evaluate(()=>window.__fx);
  if(rm){ok(N+': reduce-motion: nenhuma partícula, onda, raio ou brasa',F.max===0&&!F.ring&&!F.em&&!F.rays,JSON.stringify(F));}
  else{ok(N+': partículas ao concluir (8 a 22 na tela, dentro do teto de 70)',F.max>=8&&F.max<=70,JSON.stringify(F));
    ok(N+': onda de choque aparece',!!F.ring);
    ok(N+': level up com raios atrás do avatar e brasas subindo',!!F.rays&&!!F.em,JSON.stringify(F));}
  await p.waitForTimeout(1900);
  ok(N+': tudo some sozinho em menos de 2 s',await p.evaluate(()=>document.querySelectorAll('.fx2p').length===0));
  if(nome==='celular'&&route)await p.screenshot({path:process.env.QA_SHOT||'/tmp/fx-levelup.png'});
  ok(N+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  ok(N+': sem erro de console',!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
