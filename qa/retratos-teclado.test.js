// Retratos do herói (1.5, tools/v15.js) pelo teclado e leitor de tela.
// Problema (08/12): a galeria .v15gal se dizia aria-modal mas ficava fora de tools/dialogo.js: o Tab escapava para a tela
// escura de trás, escolher um retrato reconstruía a grade e jogava o foco no <body> (aí o Esc não fechava mais), e ao
// fechar o foco não voltava para o botão "Retratos ✦". Antes: foco preso, foco após escolher, Esc após escolher e foco
// ao fechar falhavam nas 2 rotas. Rode com: python3 -m http.server 8000 & node qa/retratos-teclado.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',quests:[{id:'q1',title:'Treino de 20 min',xp:20,stat:'corpo',main:true}]};
const PROG={log:{'2026-11-24':[{q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},
  rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'},seen:{foco:1,vendas:1,mente:1,corpo:1},cg:1},avatar:{ok:1},avAsk:1,simple:{off:'2026-11-01'}};
(async()=>{const b=await chromium.launch();
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']]){
  const ctx=await b.newContext({viewport:{width:390,height:844}});
  await ctx.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});try{sessionStorage.setItem('asc-splash','1')}catch(e){}});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,k])=>{localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');localStorage.setItem(k+'-tele','{"asked":1}');
    for(const x of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide','ascensao-news'])localStorage.setItem(x,'9');},[CFG,PROG,pre]);
  await p.goto(U+route);await p.waitForTimeout(1600);await p.evaluate(()=>{const s=document.getElementById('smSheet');if(s)s.hidden=true;});
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="prog"]').click());await p.waitForTimeout(400);
  await p.locator('#avPanel .v15btn').focus();await p.keyboard.press('Enter');await p.waitForTimeout(500);
  ok(tag+': Enter no "Retratos" abre a galeria com o foco dentro',await p.evaluate(()=>{const g=document.querySelector('.v15gal');return !!g&&g.contains(document.activeElement);}));
  let fora=0;for(let i=0;i<30;i++){await p.keyboard.press('Tab');if(await p.evaluate(()=>{const g=document.querySelector('.v15gal');return !g||!g.contains(document.activeElement);}))fora++;}
  ok(tag+': Tab não escapa para a tela de trás (30 Tabs)',fora===0,fora+' fora');
  fora=0;for(let i=0;i<5;i++){await p.keyboard.press('Shift+Tab');if(await p.evaluate(()=>!document.querySelector('.v15gal').contains(document.activeElement)))fora++;}
  ok(tag+': Shift+Tab também fica dentro',fora===0,fora+' fora');
  await p.locator('.v15opt:not(.lock):not(.v15mk)').first().focus();await p.keyboard.press('Enter');await p.waitForTimeout(300);
  const F=await p.evaluate(k=>{const a=document.activeElement;return {pt:JSON.parse(localStorage.getItem(k+'-prog')).avatar.pt,on:!!(a&&a.classList.contains('v15opt')&&a.classList.contains('on')),tag:a&&a.tagName};},pre);
  ok(tag+': escolher pelo Enter grava e o foco fica no retrato escolhido',F.pt==='h1'&&F.on,JSON.stringify(F));
  await p.keyboard.press('Escape');await p.waitForTimeout(400);
  ok(tag+': Esc depois de escolher fecha a galeria',await p.evaluate(()=>!document.querySelector('.v15gal')));
  await p.evaluate(()=>{const x=document.querySelector('.v15gal .v15x');if(x)x.click();});await p.waitForTimeout(400);
  ok(tag+': ao fechar, o foco volta ao botão "Retratos"',await p.evaluate(()=>{const a=document.activeElement;return !!(a&&a.classList.contains('v15btn'));}),await p.evaluate(()=>document.activeElement&&(document.activeElement.className||document.activeElement.tagName)));
  await p.locator('#avPanel .v15btn').click();await p.waitForTimeout(400);
  await p.locator('.v15gal .v15x').click();await p.waitForTimeout(500);
  ok(tag+': fechar pelo ✕ também devolve o foco ao botão',await p.evaluate(()=>{const a=document.activeElement;return !!(a&&a.classList.contains('v15btn'));}));
  ok(tag+': sem erros de console',errs.length===0,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' PASS');process.exit(f?1:0);})();
