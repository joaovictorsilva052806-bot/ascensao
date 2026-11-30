// Títulos dos painéis recolhíveis continuam títulos para o leitor de tela (revisão horária 29/11 23h23).
// Achado (axe-core 4.10, aria-allowed-role): o botão de dobrar era o próprio h2 (role=button) ou um div com o h2 dentro.
// Nos dois casos o leitor de tela não via o título: a navegação por títulos não achava nenhum painel de Progresso, Amigos ou Mais.
// Agora: <h2><span class="fhdb" role="button" tabindex="0" aria-expanded>Título</span></h2> (padrão sanfona do WAI-ARIA APG).
// O toque no cabeçalho inteiro, Enter e Espaço continuam iguais. Nada é gravado: só marcação da tela.
// Rode com: python3 -m http.server 8000 & node qa/titulos-leitor.test.js
// Rode com: python3 -m http.server 8000 & node qa/sistema-sem-repetir.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Ana Teste',startDate:'2026-11-01',profile:{name:'Ana',age:'18 a 29',wake:'07:00',sleep:'23:00'},
  quests:[{id:'u_agua',title:'Beber 6 copos de água',xp:10,stat:'corpo',main:true},{id:'u_ler',title:'Ler 10 páginas do livro',xp:10,stat:'mente',main:true},{id:'u_along',title:'Alongar 5 minutos',xp:10,stat:'corpo',main:true}]};
const PROG={log:{'2026-11-28':[{q:'u_agua',kind:'full',xp:10,stat:'corpo',bonus:0,t:'2026-11-28T10:00:00'}],'2026-11-29':[{q:'u_agua',kind:'full',xp:10,stat:'corpo',bonus:0,t:'2026-11-29T10:00:00'}]},
  rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'}},simple:{off:'2026-11-01'},age:'18',velho:'fica'};
const leia=p=>p.evaluate(()=>{const l=document.getElementById('sysLine');const b=document.querySelector('#smBar .smbn');
  return {line:l?(l.dataset.t||l.textContent):'',bar:b?b.textContent:'',barOn:!!(b&&b.getClientRects().length)};});
async function abre(b,route,pre,hora,rm,prog){const ctx=await b.newContext({viewport:{width:390,height:844},timezoneId:'America/Sao_Paulo',reducedMotion:rm?'reduce':'no-preference'});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.clock.install({time:new Date('2026-11-30T'+hora+':00-03:00')});
  await p.goto(U+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));
    for(const k of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide'])localStorage.setItem(k,'1');localStorage.setItem('asc-sm-last',String(Date.now()));localStorage.setItem('asc-d1-qa','1');},[CFG,prog||PROG,pre]);
  await p.goto(U+route);await p.waitForTimeout(1800);
  for(let i=0;i<8;i++){const m=p.locator('.sysmodal:not(#tlModal):visible button.go, #levelup:visible #luClose');if(!(await m.count()))break;await m.first().dispatchEvent('click');await p.waitForTimeout(300);}
  await p.waitForTimeout(400);return {ctx,p,errs};}
// ---- checagens ----
const est=p=>p.evaluate(()=>{const vis=x=>x.getClientRects().length>0;
  const fold=[...document.querySelectorAll('.wrap>section.panel.fold')].filter(s=>vis(s));
  return {n:fold.length,
    semTitulo:fold.filter(s=>{const h=s.firstElementChild;const t=h&&(h.matches('h2,h3')?h:h.querySelector(':scope>h2,:scope>h3'));return !t||t.hasAttribute('role');}).map(s=>s.id||s.dataset.tab),
    semBotao:fold.filter(s=>{const b=s.querySelector(':scope>.fhd .fhdb');return !b||b.getAttribute('role')!=='button'||b.tabIndex!==0||b.getAttribute('aria-expanded')!==String(s.classList.contains('open'))||!b.textContent.trim();}).map(s=>s.id||s.dataset.tab),
    tituloDentroDeBotao:[...document.querySelectorAll('[role=button] h2,[role=button] h3,button h2,button h3')].filter(vis).length,
    h2ComPapel:[...document.querySelectorAll('h2[role],h3[role]')].filter(vis).map(x=>x.textContent.trim().slice(0,30))};});
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']]){
  const N=route?'/comecar/':'/';const {ctx,p,errs}=await abre(b,route,pre,'10:00',false);
  const antes=await p.evaluate(pre=>localStorage.getItem(pre+'-prog'),pre);
  let total=0;
  for(const t of ['hoje','foco','prog','amigos','lend','mais']){const tb=p.locator('#tabbar [data-go="'+t+'"]');if(!(await tb.count()))continue;
    await tb.first().dispatchEvent('click');await p.waitForTimeout(700);
    const e=await est(p);total+=e.n;
    ok(N+' '+t+': painel recolhível continua com título h2/h3 sem papel trocado',!e.semTitulo.length,e.semTitulo.join(','));
    ok(N+' '+t+': botão de dobrar dentro do título (role, foco, aria-expanded certo)',!e.semBotao.length,e.semBotao.join(','));
    ok(N+' '+t+': nenhum título escondido dentro de botão',e.tituloDentroDeBotao===0,String(e.tituloDentroDeBotao));
    ok(N+' '+t+': nenhum h2/h3 com role (era role=button)',!e.h2ComPapel.length,e.h2ComPapel.join(' | '));}
  ok(N+': achou painéis recolhíveis para conferir',total>=8,String(total));
  // a árvore de acessibilidade lista os títulos de Mais (antes: 0 títulos de painel na aba)
  await p.locator('#tabbar [data-go="mais"]').first().dispatchEvent('click');await p.waitForTimeout(600);
  const hs=await p.getByRole('heading',{level:2}).filter({visible:true}).count();
  ok(N+' mais: leitor de tela acha 5+ títulos de nível 2',hs>=5,String(hs));
  // Enter no botão abre e fecha; o toque no cabeçalho inteiro continua valendo
  const sec=p.locator('#calPanel');const bt=sec.locator(':scope>.fhd .fhdb');
  await bt.focus();await p.keyboard.press('Enter');await p.waitForTimeout(400);
  ok(N+' Lembretes: Enter abre e aria-expanded=true',await sec.evaluate(s=>s.classList.contains('open'))&&await bt.getAttribute('aria-expanded')==='true');
  await p.keyboard.press(' ');await p.waitForTimeout(400);
  ok(N+' Lembretes: Espaço fecha',!(await sec.evaluate(s=>s.classList.contains('open')))&&await bt.getAttribute('aria-expanded')==='false');
  await sec.locator(':scope>.fhd').click({position:{x:4,y:10}});await p.waitForTimeout(400);
  ok(N+' Lembretes: toque no cabeçalho abre',await sec.evaluate(s=>s.classList.contains('open'))&&await bt.getAttribute('aria-expanded')==='true');
  // outro módulo reescreve o título: o botão volta sozinho, com o estado certo
  await p.evaluate(()=>{document.querySelector('#calPanel>.fhd').textContent='Lembretes na agenda';});await p.waitForTimeout(300);
  const re=await p.evaluate(()=>{const b=document.querySelector('#calPanel>.fhd .fhdb');return b&&[b.getAttribute('role'),b.getAttribute('aria-expanded'),b.textContent].join('|');});
  ok(N+' título reescrito ganha o botão de novo',re==='button|true|Lembretes na agenda',String(re));
  const depois=await p.evaluate(pre=>localStorage.getItem(pre+'-prog'),pre);
  {const A=JSON.parse(antes),D=JSON.parse(depois);const some=Object.keys(A).filter(k=>!(k in D));ok(N+': nada salvo sumiu e o histórico ficou igual (só tela)',!some.length&&JSON.stringify(A.log)===JSON.stringify(D.log)&&JSON.stringify(A.rpg)===JSON.stringify(D.rpg),some.join(','));}
  ok(N+': sem erro de JS',!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
