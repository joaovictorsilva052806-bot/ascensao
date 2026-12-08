// Linha do dia na aba Hoje (revisão horária 30/11 9h23).
// Antes: só com o check-in feito, a linha dizia "Nenhuma tarefa ainda" com 3 tarefas logo abaixo (parecia lista vazia).
// Agora: "Nenhuma tarefa feita ainda"; depois da 1ª, "Hoje: 1 tarefa feita". Nada novo é salvo.
// Rode com: python3 -m http.server 8000 & node qa/dia-nenhuma-feita.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Ana',startDate:'2026-11-01',profile:{age:'18 a 29'},quests:[{id:'q1',title:'Treino de 20 min',xp:20,stat:'corpo',main:true},{id:'q2',title:'Ler 10 páginas',xp:15,stat:'mente'}]};
const T0=new Date('2026-11-30T09:30:00-03:00');
const log={};for(let d=20;d<30;d++)log['2026-11-'+d]=[{q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'x'}];
const base=()=>({log,extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},
  rpg:{cls:{id:'guerreiro',style:'fant',name:'Guerreiro',stat:'corpo'},seen:{foco:1,vendas:1,mente:1,corpo:1},cg:1},avatar:{ok:1},avAsk:1,simple:{off:'2026-11-01'},velho:'fica'});
const fecha=async p=>{for(let i=0;i<10;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal:not([hidden]):not(#clsModal) button.go, #levelup:not([hidden]) #luClose')].find(x=>x.getClientRects().length);if(m){m.click();return 1;}return 0;});if(!n)break;await p.clock.runFor(300);}};
(async()=>{const b=await chromium.launch();
for(const [route,k,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']]){
  const ctx=await b.newContext({viewport:{width:390,height:844},timezoneId:'America/Sao_Paulo'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));
  await p.clock.install({time:T0});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,k])=>{localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');localStorage.setItem(k+'-tele','{"asked":1}');
    localStorage.setItem(k+'-news','5');localStorage.setItem(k+'-ver','1.6.0');for(const x of ['-intro','-perm','-tip','-guide'])localStorage.setItem(k+x,'9');},[CFG,base(),k]);
  await p.goto(U+route);await p.clock.runFor(3500);await fecha(p);await p.clock.runFor(800);
  const tx=()=>p.evaluate(()=>{const e=document.getElementById('dayxp');return e?e.textContent.trim():'';});
  let s=await p.evaluate(k=>JSON.parse(localStorage.getItem(k+'-prog')),k);const hoje=s.log['2026-11-30']||[];
  ok(tag+': check-in do dia gravado (sem tarefa feita)',hoje.length>0&&!hoje.some(e=>e.q==='q1'||e.q==='q2'),JSON.stringify(hoje));
  let t=await tx();
  ok(tag+': linha diz "Nenhuma tarefa feita ainda"',/^Nenhuma tarefa feita ainda · \+\d+ XP/.test(t),t);
  ok(tag+': tarefas aparecem na lista logo abaixo',await p.evaluate(()=>[...document.querySelectorAll('#quests .quest')].filter(x=>x.getClientRects().length).length)>=1);
  await p.evaluate(()=>{const c=document.querySelector('#quests .quest[data-q="q1"]');const bt=c&&[...c.querySelectorAll('button')].find(x=>/^Feito/.test(x.textContent.trim())&&x.getClientRects().length);if(bt)bt.click();});
  await p.clock.runFor(1500);await fecha(p);await p.clock.runFor(500);
  t=await tx();ok(tag+': depois da 1ª tarefa, "Hoje: 1 tarefa feita"',/^Hoje: 1 tarefa feita · \+\d+ XP no dia/.test(t),t);
  s=await p.evaluate(k=>JSON.parse(localStorage.getItem(k+'-prog')),k);
  ok(tag+': campo antigo fica e histórico intacto',s.velho==='fica'&&Object.keys(s.log).filter(d=>d<'2026-11-30').length===10);
  ok(tag+': console limpo',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1)});
