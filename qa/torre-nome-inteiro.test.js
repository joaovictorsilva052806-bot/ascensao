// 1.8 (13/12, teste noturno): na Torre o nome do Guardião e a linha de status cortavam com "…".
// Antes: a 320 px (iPhone SE) "GUARDIÃO · Vaelgor, o Adiador" virava "GUARDIÃO · Vaelgor, o Adi…" e, com fonte
// larga (Android/DejaVu), "andar 40 de 100 · rank C · recorde 39 · 🎁 andar 40" perdia o fim a 390 px.
// Agora: o texto quebra em 2 linhas só quando não cabe; com a fonte padrão a 390 px o status segue em 1 linha.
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
const cortes=p=>p.evaluate(()=>[...document.querySelectorAll('#arPanel .arhd>.mono, #arPanel .arnext .artx b')].filter(e=>e.getClientRects().length&&(e.scrollWidth>e.clientWidth+1||getComputedStyle(e).textOverflow==='ellipsis'&&getComputedStyle(e).whiteSpace==='nowrap'&&e.scrollWidth>e.clientWidth)).map(e=>e.textContent.trim().slice(0,50)));
(async()=>{const b=await chromium.launch();
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']])for(const w of [320,390])for(const larga of [0,1]){
  const {ctx,p,errs}=await abre(b,route,pre,w);const nm=tag+' '+w+'px'+(larga?' fonte larga':'');
  if(larga)await p.addStyleTag({content:'html body *{font-family:"DejaVu Sans"!important}'});
  await p.evaluate(()=>{const t=document.querySelector('#tabbar [data-go="foco"]');if(t)t.click();});await p.clock.runFor(600);
  const T=await p.evaluate(()=>{const b=document.querySelector('#arPanel .arnext .artx b'),hd=document.querySelector('#arPanel .arhd>.mono'),go=document.querySelector('#arPanel .arGo');
    return {nome:b&&b.textContent.trim(),hd:hd&&Math.round(hd.getBoundingClientRect().height),fs:hd&&parseFloat(getComputedStyle(hd).fontSize),go:go&&Math.round(go.getBoundingClientRect().height),ow:document.documentElement.scrollWidth}});
  ok(nm+': Torre aberta com o Guardião',!!T.nome,JSON.stringify(T));
  const c=await cortes(p);ok(nm+': nome do Guardião e status inteiros (sem "…")',c.length===0,JSON.stringify(c));
  if(w===390&&!larga)ok(nm+': status segue em 1 linha com a fonte padrão',T.hd<=T.fs*1.8,JSON.stringify(T));
  ok(nm+': Lutar segue ≥56 px',T.go>=56,JSON.stringify(T));
  ok(nm+': sem rolagem lateral',T.ow<=w,JSON.stringify(T));
  ok(nm+': sem erros na página',errs.length===0,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' PASS');process.exit(f?1:0);})();
