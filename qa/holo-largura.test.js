// Entrada "holo" dos painéis (tools/visual.css 34, 05/12): a inclinação 3D gira no meio do painel e a metade de baixo
// vem para a frente, mais larga que a tela. Painel alto (Estudo com os detalhes abertos) dava rolagem lateral enquanto a aba
// abria (37 px a 320, 198 px a 1280). Agora a faixa do conteúdo corta o que passa da tela: mesma animação, sem rolagem. Nada salvo muda.
// O relógio falso congela a animação no 1º quadro (o pior caso). Rode com: python3 -m http.server 8000 & node qa/holo-largura.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'18 a 29'},quests:[{id:'q1',title:'Treino de 20 min',xp:20,stat:'corpo',main:true},{id:'q2',title:'Ler 10 páginas',xp:10,stat:'mente'}]};
const base=x=>Object.assign({log:{'2026-11-24':[{q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},rpg:{cls:{id:'guerreiro',style:'fant',name:'Guerreiro',stat:'corpo'},seen:{foco:1,vendas:1,mente:1,corpo:1}},simple:{off:'2026-11-01'}},x||{});
async function abre(b,prog,route,pre,vp,rm){const ctx=await b.newContext({viewport:vp||{width:390,height:844},reducedMotion:rm?'reduce':'no-preference'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));
  await p.clock.install({time:new Date('2026-11-26T15:00:00-03:00')});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,k])=>{localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');localStorage.setItem(k+'-tele','{"asked":1}');
    for(const x of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide','ascensao-news','asc-d1-qa'])localStorage.setItem(x,'9');},[CFG,prog,pre]);
  await p.goto(U+route);await p.clock.runFor(3500);
  const drain=async()=>{for(let i=0;i<10;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal:not([hidden]):not(#clsModal):not(#tlModal) button, #levelup:not([hidden]) #luClose')].find(x=>x.getClientRects().length);if(m){m.click();return 1;}return 0;});if(!n)break;await p.clock.runFor(300);}};
  await drain();await p.evaluate(()=>{const t=document.querySelector('#tabbar [data-go="foco"]');if(t)t.click();});await p.clock.runFor(1800);await drain();
  await p.evaluate(()=>{const s=document.getElementById('arPanel');if(s&&s.classList.contains('fold')&&!s.classList.contains('open'))s.querySelector('.fhd').click();});await p.clock.runFor(400);return {ctx,p,errs,drain};}
const abreDet=p=>p.evaluate(()=>{for(const d of document.querySelectorAll('#stPanel details,#arPanel details'))d.open=true;});
const largura=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
const vai=async(p,drain,t)=>{await p.evaluate(t=>{const e=document.querySelector('#tabbar [data-go="'+t+'"]');if(e)e.click();},t);await p.clock.runFor(60);};
(async()=>{const b=await chromium.launch();
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']])
for(const [vp,rm,vt] of [[{width:320,height:640},0,'320'],[{width:390,height:844},0,'390'],[{width:320,height:640},1,'320 reduce'],[{width:1280,height:800},0,'1280']]){
  const T=tag+' '+vt+': ';
  const {ctx,p,errs,drain}=await abre(b,base({arena:{fl:10,best:9,w:9,l:0,day:{}}}),route,pre,vp,rm);
  await abreDet(p);await p.clock.runFor(300);
  let pior=0;const visto=new Set();
  for(const t of ['hoje','foco','prog','foco','amigos','mais','foco']){
    await vai(p,drain,t);await abreDet(p);
    const w=await largura(p);pior=Math.max(pior,w);if(w>0)visto.add(t+' '+w);
    await p.clock.runFor(1500);await drain();}
  ok(T+'trocar de aba com painel alto não dá rolagem lateral',pior<=0,[...visto].join(', '));
  const a=await p.evaluate(()=>{const P=document.getElementById('stPanel');const c=getComputedStyle(P);return {o:c.transformOrigin,n:c.animationName};});
  ok(T+(rm?'reduce: painel sem animação':'painel ainda tem a entrada holo'),rm?a.n==='none':/^(holo|acIn)$/.test(a.n),a.n); // 1.3: entrada acIn (acabamento.css) substitui a holo
  // 06/12: no computador a .wrap é a coluna de 720 px (não corta: a inclinação cabe na sobra); no celular ocupa a tela e corta só o que passa dela
  if(!rm)ok(T+'a faixa do conteúdo corta só o que passa da tela (celular) ou não corta (coluna do computador)',await p.evaluate(()=>{const w=document.querySelector('.wrap');const r=w.getBoundingClientRect(),cw=document.documentElement.clientWidth,o=getComputedStyle(w).overflowX;return cw>760?(o==='visible'&&r.width<=720&&r.left>0):(o==='clip'&&r.left<=0&&r.right>=cw);}));
  ok(T+(rm?'reduce: Torre sem animação':'Torre segue com a entrada dela (sem 3D)'),await p.evaluate(()=>getComputedStyle(document.getElementById('arPanel')).animationName)===(rm?'none':'arIn')||(!rm&&await p.evaluate(()=>getComputedStyle(document.getElementById('arPanel')).animationName)==='arPnIn')); // arPnIn (visual.css, #456) = entrada 2D com deslize; continua sem 3D
  ok(T+'console limpo',!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log((R.length-f.length)+'/'+R.length+' passaram');process.exit(f.length?1:0);})();
