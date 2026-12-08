// Arena/Torre pelo teclado: o foco não pode cair no topo da página depois de cada ataque.
// Antes: o botão tocado (Golpe, Arcano...) fica desligado durante o turno do inimigo; o navegador tirava o foco dele
// e jogava no <body>. Quem joga pelo teclado ou leitor de tela perdia o lugar a cada turno (Enter de novo não fazia nada).
// Agora (tools/arena.js arDraw): quando a vez volta, o foco volta para a mesma ação ou para a primeira ligada.
// Rode com: python3 -m http.server 8000 & node qa/arena-foco-turno.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'18 a 29'},quests:[{id:'q1',title:'Treino de 20 min',xp:20,stat:'corpo',main:true}]};
const base=x=>Object.assign({log:{'2026-11-24':[{q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},rpg:{cls:{id:'guerreiro',style:'fant',name:'Guerreiro',stat:'corpo'},seen:{foco:1,vendas:1,mente:1,corpo:1}},simple:{off:'2026-11-01'}},x||{});
async function abre(b,prog,route,pre,rm){const ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:rm?'reduce':'no-preference'});
  await ctx.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});let s=7;Math.random=()=>{s=(s*9301+49297)%233280;return s/233280;};});
  const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts\.g|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));
  await p.clock.install({time:new Date('2026-11-26T15:00:00-03:00')});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,k])=>{localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');localStorage.setItem(k+'-tele','{"asked":1}');
    for(const x of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide','ascensao-news'])localStorage.setItem(x,'9');},[CFG,prog,pre]);
  await p.goto(U+route);await p.clock.runFor(3500);
  for(let i=0;i<8;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal:not([hidden]):not(#clsModal) button, #levelup:not([hidden]) #luClose')].find(x=>x.getClientRects().length);if(m){m.click();return 1;}return 0;});if(!n)break;await p.clock.runFor(300);}
  await p.evaluate(()=>{const t=document.querySelector('#tabbar [data-go="foco"]');if(t)t.click();});await p.clock.runFor(500);return {ctx,p,errs};}
const onde=p=>p.evaluate(()=>{const a=document.activeElement,m=document.getElementById('arModal');
  return {modal:!!m,over:!!(m&&m.querySelector('.arres')),dentro:!!(m&&m.contains(a)),acao:!!(a&&a.classList&&a.classList.contains('aract')),tag:a?a.tagName+'.'+(a.className||'')+':'+(a.textContent||'').trim().slice(0,20):'-'};});
(async()=>{const b=await chromium.launch();
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']])
 for(const [fl,nome,rm] of [[3,'andar comum',true],[10,"Guardião",true],[10,"Guardião com a entrada",false]]){
  const {ctx,p,errs}=await abre(b,base({arena:{fl,best:fl-1}}),route,pre,rm);
  await p.evaluate(()=>{const s=document.getElementById('smSheet');if(s)s.hidden=true;document.getElementById('arGo').focus();});
  await p.keyboard.press('Enter');await p.clock.runFor(rm?300:2500);
  let w=await onde(p);ok(tag+' '+nome+': a luta abre com o foco numa ação',w.modal&&w.acao,JSON.stringify(w));
  let turnos=0,bom=0,ruim='';
  for(let i=0;i<4;i++){w=await onde(p);if(!w.modal||w.over)break;
    await p.keyboard.press('Enter');await p.clock.runFor(2500);w=await onde(p);turnos++;
    if(w.over?w.dentro:w.acao)bom++;else ruim=JSON.stringify(w);}
  ok(tag+' '+nome+': depois de cada turno o foco volta para uma ação ('+bom+'/'+turnos+')',turnos>0&&bom===turnos,ruim);
  ok(tag+' '+nome+': sem erros na página',errs.length===0,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' PASS');process.exit(f?1:0);})();
