// 1.8 (13/12): acabamento de Hoje e Torre (tools/v18-*.css, só CSS).
// Antes: nas linhas dobráveis da Hoje o ícone ficava numa linha e o título na outra (Desafios relâmpago, Quebrar correntes),
// "Quadro de missões" quebrava em 2 linhas e as linhas tinham alturas diferentes; na Torre o retrato do Guardião tinha ~56 px
// e o cabeçalho quebrava em 2 linhas. Agora: título de linha em 1 linha, linhas fechadas com a mesma altura (≥44 px),
// Guardião com retrato grande e cabeçalho em 1 linha. 320 px sem rolagem lateral.
const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'18 a 29'},quests:[{id:'q1',title:'Treino de 20 min',xp:20,stat:'corpo',main:true}]};
const PROG={log:{'2026-11-24':[{q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},rpg:{cls:{id:'guerreiro',style:'fant',name:'Guerreiro',stat:'corpo'},seen:{foco:1,vendas:1,mente:1,corpo:1}},simple:{off:'2026-11-01'},arena:{fl:40,best:39}};
async function abre(b,route,pre,w){const ctx=await b.newContext({viewport:{width:w,height:844},reducedMotion:'reduce'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));
  await p.clock.install({time:new Date('2026-11-26T15:00:00-03:00')});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,k])=>{localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');localStorage.setItem(k+'-tele','{"asked":1}');
    for(const x of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide','ascensao-news'])localStorage.setItem(x,'9');},[CFG,PROG,pre]);
  await p.goto(U+route);await p.clock.runFor(3500);
  for(let i=0;i<8;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal:not([hidden]):not(#clsModal) button, #levelup:not([hidden]) #luClose')].find(x=>x.getClientRects().length);if(m){m.click();return 1;}return 0;});if(!n)break;await p.clock.runFor(300);}
  return {ctx,p,errs};}
const linhas=p=>p.evaluate(()=>[...document.querySelectorAll('#tab-hoje .panel.fold:not(.open)>.fhd>h2, .panel.fold:not(.open)>.fhd>h2')].filter(h=>h.getClientRects().length).map(h=>{const lh=Math.max(parseFloat(getComputedStyle(h).fontSize)*1.6,26);const pan=h.closest('.panel');return {t:h.textContent.trim().slice(0,22),h:Math.round(h.getBoundingClientRect().height),max:Math.round(lh),ph:Math.round(pan.getBoundingClientRect().height)};}));
(async()=>{const b=await chromium.launch();
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']]){
  let {ctx,p,errs}=await abre(b,route,pre,390);
  const L=await linhas(p);
  ok(tag+': há linhas dobráveis na Hoje',L.length>=5,JSON.stringify(L));
  const dupla=L.filter(x=>x.h>x.max);
  ok(tag+': título de cada linha em 1 linha só (ícone e texto juntos)',dupla.length===0,JSON.stringify(dupla));
  const hs=L.map(x=>x.ph);ok(tag+': linhas fechadas com a mesma altura e toque ≥44 px',Math.min(...hs)>=44&&Math.max(...hs)-Math.min(...hs)<=4,JSON.stringify(hs));
  await p.evaluate(()=>{const t=document.querySelector('#tabbar [data-go="foco"]');if(t)t.click();});await p.clock.runFor(600);
  const T=await p.evaluate(()=>{const ico=document.querySelector('#arPanel .arnext .arico'),hd=document.querySelector('#arPanel .arhd>.mono'),go=document.querySelector('#arPanel .arGo');
    return {ico:ico&&Math.round(ico.getBoundingClientRect().width),hd:hd&&Math.round(hd.getBoundingClientRect().height),fs:hd&&parseFloat(getComputedStyle(hd).fontSize),go:go&&Math.round(go.getBoundingClientRect().height)};});
  ok(tag+': Torre: retrato do Guardião grande (≥140 px)',T.ico>=140,JSON.stringify(T));
  ok(tag+': Torre: cabeçalho de status em 1 linha',T.hd&&T.hd<=T.fs*1.8,JSON.stringify(T));
  ok(tag+': Torre: Lutar é a ação principal (≥56 px)',T.go>=56,JSON.stringify(T));
  ok(tag+': sem erros na página',errs.length===0,errs.join(' | '));await ctx.close();
  ({ctx,p,errs}=await abre(b,route,pre,320));
  ok(tag+': 320 px sem rolagem lateral na Hoje',await p.evaluate(()=>document.documentElement.scrollWidth<=320));
  await p.evaluate(()=>{const t=document.querySelector('#tabbar [data-go="foco"]');if(t)t.click();});await p.clock.runFor(600);
  ok(tag+': 320 px sem rolagem lateral na Torre',await p.evaluate(()=>document.documentElement.scrollWidth<=320));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' PASS');process.exit(f?1:0);})();
