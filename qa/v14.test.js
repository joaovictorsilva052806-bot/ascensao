// 💠 Ascension 1.4 (tools/v14.*): ícones do jogo (Adapta ONE, folha única arte/icones.webp) no lugar dos emojis dos títulos
// e dos selos do herói + moldura lendária no retrato. Rode com: python3 -m http.server 8000 & node qa/v14.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',quests:[{id:'q1',title:'Treino de 20 min',xp:20,stat:'corpo',main:true}]};
const PROG={log:{'2026-11-24':[{q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},
  rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'},seen:{foco:1,vendas:1,mente:1,corpo:1},cg:1},avatar:{ok:1},avAsk:1,simple:{off:'2026-11-01'}};
async function abre(b,route,pre,vp,block){const ctx=await b.newContext({viewport:vp||{width:390,height:844}});
  // 16/12: este perfil tem 1 dia jogado e roda sem marca de robô, então Hoje vem enxuta (tools/hoje-enxuta.js); o teste conta os
  // ícones de TODOS os títulos de Hoje, então abre "Mais coisas de hoje" (asc-ui-hj=1, preferência da sessão), como a pessoa faria.
  await ctx.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});try{sessionStorage.setItem('asc-splash','1');sessionStorage.setItem('asc-ui-hj','1')}catch(e){}});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));if(block)await ctx.route(/icones\.webp/,r=>r.fulfill({status:404,body:''}));
  await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,k])=>{localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');localStorage.setItem(k+'-tele','{"asked":1}');
    for(const x of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide','ascensao-news'])localStorage.setItem(x,'9');},[CFG,PROG,pre]);
  await p.goto(U+route);await p.waitForTimeout(1800);return {ctx,p,errs};}
(async()=>{const b=await chromium.launch();
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']]){
  let {ctx,p,errs}=await abre(b,route,pre);
  const S=await p.evaluate(()=>{const ic=[...document.querySelectorAll('.v14ic')].filter(x=>x.getClientRects().length);const h=[...document.querySelectorAll('section h2')].find(x=>/Forja/i.test(x.textContent));
    return {n:ic.length,bg:ic[0]&&getComputedStyle(ic[0]).backgroundImage,forja:h&&h.querySelector('.v14ic')&&h.querySelector('.v14ic').style.backgroundPosition,forjaTxt:h&&h.textContent.trim().slice(0,12),fs:h&&getComputedStyle(h.querySelector('.v14ic')).fontSize,
      pills:document.querySelectorAll('.status .pill .v14ic').length,w:ic[0]&&ic[0].getBoundingClientRect().width};});
  ok(tag+": títulos ganham ícones do jogo (folha icones.webp)",S.n>=8&&/icones\.webp/.test(S.bg)&&S.w>=16,JSON.stringify(S));
  ok(tag+': Forja usa a bigorna, não a chama; o emoji fica só como texto invisível',S.forja&&/^(57\.1|57.14)/.test(S.forja)&&/🔥/.test(S.forjaTxt)&&S.fs==='0px',JSON.stringify(S));
  ok(tag+': selos do herói (sequência, escudo, ouro, classe) com ícones',S.pills>=3,JSON.stringify(S));
  const fr=await p.evaluate(()=>{const a=document.getElementById('heroAv');const s=a&&getComputedStyle(a,'::after');return s&&{bg:s.backgroundImage,pe:s.pointerEvents};});
  ok(tag+': moldura lendária no retrato e não rouba o toque',fr&&/moldura\.webp/.test(fr.bg)&&fr.pe==='none',JSON.stringify(fr));
  // redesenho: ícone volta sem piscar o emoji
  const re=await p.evaluate(()=>{try{v14QA.render();}catch(e){return 'err '+e.message;}return document.querySelectorAll('.status .pill .v14ic').length;});
  ok(tag+': depois de redesenhar, os selos continuam com ícone na hora',re>=3,String(re));
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="prog"]').click());await p.waitForTimeout(500);
  ok(tag+': Progresso também com ícones',await p.evaluate(()=>[...document.querySelectorAll('section h2 .v14ic')].filter(x=>x.getClientRects().length).length>=4));
  ok(tag+': sem erros na página',errs.length===0,errs.join(' | '));await ctx.close();
  ({ctx,p,errs}=await abre(b,route,pre,null,true));
  ok(tag+': se a folha de ícones não carregar, os emojis voltam',await p.evaluate(()=>document.querySelectorAll('.v14ic').length===0&&[...document.querySelectorAll('section h2')].some(h=>/🔥|🎁|⚔/.test(h.textContent))));await ctx.close();
  ({ctx,p,errs}=await abre(b,route,pre,{width:320,height:640}));
  ok(tag+': 320 px sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=320));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(f?f+' FALHA(S)':'TUDO OK');process.exit(f?1:0);})();
