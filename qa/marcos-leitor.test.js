// Leitor de tela: a página tem marcos (topo = banner, conteúdo = main, abas = nav) e cada aba tem um título h1
// com o nome dela ("Lendárias", "Foco"…), invisível na tela. Em Hoje o h1 continua sendo o nome do herói (um só h1).
// Nada visual muda (sem rolagem lateral, sem deslocar o conteúdo), nada novo salvo, console limpo.
// Rode com: python3 -m http.server 8000 & node qa/marcos-leitor.test.js
const {chromium}=require('playwright');const B=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
async function close(p){for(let i=0;i<6;i++){const n=await p.evaluate(()=>{let c=0;for(const m of document.querySelectorAll('.sysmodal,#levelup')){if(m.hidden||!m.getClientRects().length)continue;const bs=[...m.querySelectorAll('button')].filter(b=>b.getClientRects().length);const b=bs.find(b=>/^(Agora não|Depois|Fechar|Continuar|Entendi|OK|Pular|Não, obrigado)$/.test(b.textContent.trim()))||bs[bs.length-1];if(b){b.click();c++;}}return c;});if(!n)break;await p.waitForTimeout(400);}}
const NOMES={hoje:'Hoje',foco:'Foco',prog:'Progresso',amigos:'Amigos',lenda:'Lendárias',mais:'Mais'};
const estado=p=>p.evaluate(()=>{const vis=e=>!!(e&&!e.hidden&&e.getClientRects().length&&getComputedStyle(e).display!=='none');
  const h1s=[...document.querySelectorAll('h1')].filter(h=>h.getClientRects().length&&!h.closest('.sysmodal,#quick,#onb,#intro'));
  const mains=[...document.querySelectorAll('main,[role="main"]')];const ban=[...document.querySelectorAll('header,[role="banner"]')];
  const h=document.getElementById('tabH1');const r=h&&h.getBoundingClientRect();
  return {tab:document.body.dataset.tab,h1:h1s.map(x=>x.textContent.trim()),mains:mains.length,mainHasTabs:mains.some(m=>!!m.querySelector('section[data-tab]')),
    ban:ban.length,banTop:ban.some(b=>b.classList.contains('hudtop')),nav:!!document.querySelector('nav#tabbar[aria-label]'),
    h1InMain:!!(h&&h.closest('[role="main"],main')),h1Tiny:!h||h.hidden||(r.width<=1&&r.height<=1),sw:document.documentElement.scrollWidth,w:innerWidth};});
(async()=>{const b=await chromium.launch();
for(const [rota,chave] of [['comecar/','asc-u'],['','ascensao']])
for(const [tag,vp,rm] of [['390',{width:390,height:844},0],['390 reduce',{width:390,height:844},1],['1280',{width:1280,height:800},0]]){
  const T=(rota||'/')+' '+tag;
  const ctx=await b.newContext({viewport:vp,isMobile:vp.width<500,hasTouch:vp.width<500,reducedMotion:rm?'reduce':'no-preference'});
  await ctx.route(/fonts/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_|vibrate/.test(m.text()))errs.push(m.text());});
  if(rota==='comecar/'){ // usuário novo de verdade: onboarding pelo toque
    await p.addInitScript(()=>{try{localStorage.setItem('asc-d1-qa','1');localStorage.setItem('asc-u-tele',JSON.stringify({asked:1}));}catch(e){}});
    await p.goto(B+rota);await p.waitForTimeout(700);await p.click('#q_perm');await p.fill('#q_name','Bia');await p.click('#q_n0');await p.waitForTimeout(300);
    await p.click('#q_age button:nth-child(3)');await p.waitForTimeout(300);
    if(await p.locator('#q_occ button').count())await p.click('#q_occ button:nth-child(3)');await p.waitForTimeout(300);
    for(let i=0;i<6&&!(await p.locator('#q_done:visible').count());i++){const s=p.locator('button:visible',{hasText:/Pular|Continuar|Sim/});if(await s.count())await s.first().click();await p.waitForTimeout(300);}
    await p.click('#q_done');await p.waitForTimeout(1500);await close(p);
    // campo antigo gravado fora do app (mesma origem) e app reaberto
    await p.goto(B+'privacidade/');await p.evaluate(()=>{const o=JSON.parse(localStorage.getItem('asc-u-prog'));o.campoVelho='fica';localStorage.setItem('asc-u-prog',JSON.stringify(o));});
  }else{
    await p.goto(B+'privacidade/');
    await p.evaluate(()=>{localStorage.setItem('ascensao-prog',JSON.stringify({xp:120,log:{'2026-11-28':{}},rpg:{cls:'guerreiro'},campoVelho:'fica'}));localStorage.setItem('ascensao-season','2');localStorage.setItem('ascensao-tele',JSON.stringify({asked:1}));localStorage.setItem('asc-d1-qa','1');
      localStorage.setItem('ascensao-cfg',JSON.stringify({version:3,quests:[{id:'q1',name:'Ler 10 min',xp:20,stat:'mente'}]}));});
  }
  await p.goto(B+rota);await p.waitForTimeout(1800);await close(p);
  ok(T+': app aberto (fora do onboarding)',!(await p.evaluate(()=>document.body.classList.contains('onboarding'))));
  const antes=await p.evaluate(k=>localStorage.getItem(k+'-prog'),chave);
  let s=await estado(p);
  ok(T+': um conteúdo principal (main) com as abas dentro',s.mains===1&&s.mainHasTabs,JSON.stringify(s));
  ok(T+': topo é banner e a barra de abas é nav com nome',s.banTop&&s.nav,JSON.stringify(s));
  const abas=await p.evaluate(()=>[...document.querySelectorAll('#tabbar button')].filter(b=>b.getClientRects().length).map(b=>b.dataset.go));
  for(const t of abas){if(!NOMES[t])continue;
    await p.locator(`#tabbar [data-go="${t}"]`).click();await p.waitForTimeout(500);await close(p);s=await estado(p);
    if(t==='hoje')ok(T+' Hoje: um só h1 (o nome do herói)',s.h1.length===1&&!s.h1.includes('Hoje'),JSON.stringify(s.h1));
    else ok(T+' '+NOMES[t]+': um só h1 com o nome da aba',s.h1.length===1&&s.h1[0]===NOMES[t],JSON.stringify(s.h1));
    const pulo=await p.evaluate(()=>{const hs=[...document.querySelectorAll('h1,h2,h3,h4,h5,h6,[role="heading"]')].filter(h=>h.getClientRects().length&&!h.closest('.sysmodal,[aria-hidden="true"]'));
      let prev=0;for(const h of hs){const l=+(h.getAttribute('aria-level')||h.tagName.slice(1));if(prev&&l>prev+1)return h.textContent.trim().slice(0,30)+' h'+l+' depois de h'+prev;prev=l;}return '';});
    ok(T+' '+NOMES[t]+': títulos sem pular nível (h1 → h3)',!pulo,pulo);
    ok(T+' '+NOMES[t]+': título invisível na tela e sem rolagem lateral',s.h1InMain&&s.h1Tiny&&s.sw<=s.w,JSON.stringify(s));}
  await p.reload();await p.waitForTimeout(1500);await close(p);s=await estado(p);
  ok(T+': ao reabrir na última aba o título acompanha',s.tab==='hoje'?s.h1.length===1:s.h1[0]===NOMES[s.tab],JSON.stringify(s));
  const depois=await p.evaluate(k=>localStorage.getItem(k+'-prog'),chave);
  ok(T+': dados antigos intactos e nada de marco salvo',/"campoVelho":"fica"/.test(depois)&&!/tabH1|marcos/.test(depois),String(depois).slice(0,120));
  ok(T+': sem erro de console',!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
