// 🎯 Aba Foco: a barra [ SISTEMA ] não repete o "FOCAR NA MISSÃO" (revisão horária 30/11 11h23).
// Antes: no topo da aba Foco apareciam 2 caixas com a mesma missão ("Próxima: X · ACEITAR" e "[ SISTEMA ] FOCAR NA MISSÃO X").
// Agora a barra some só na aba Foco e só quando repete; nas outras abas e quando diz outra coisa (ex.: "Tudo feito hoje ✓") ela fica.
// Rode com: python3 -m http.server 8000 & node qa/foco-sem-repetir.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Ana',startDate:'2026-11-01',profile:{age:'18 a 29'},quests:[{id:'q1',title:'Treino de 20 min',xp:20,stat:'corpo',main:true},{id:'q2',title:'Ler 10 páginas',xp:15,stat:'mente'}]};
const E=(q,xp,stat)=>({q,kind:'full',xp,stat,bonus:0,t:'x'});
const base=x=>Object.assign({log:{'2026-11-29':[E('q1',20,'corpo')]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},
  rpg:{cls:{id:'guerreiro',style:'fant',name:'Guerreiro',stat:'corpo'},seen:{foco:1,vendas:1,mente:1,corpo:1},cg:1},avatar:{ok:1},avAsk:1,simple:{off:'2026-11-01'},velho:'fica'},x||{});
async function abre(b,prog,route,pre,vp,rm){const ctx=await b.newContext({viewport:vp||{width:390,height:844},reducedMotion:rm?'reduce':'no-preference'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));
  await p.clock.install({time:new Date('2026-11-30T09:00:00-03:00')});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,k])=>{localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');localStorage.setItem(k+'-tele','{"asked":1}');
    localStorage.setItem(k+'-news','5');localStorage.setItem(k+'-ver','1.2.0');for(const x of ['-intro','-perm','-tip','-guide'])localStorage.setItem(k+x,'9');},[CFG,prog,pre]);
  await p.goto(U+route);await p.clock.runFor(3500);
  for(let i=0;i<8;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal:not([hidden]):not(#clsModal) button.go, #levelup:not([hidden]) #luClose')].find(x=>x.getClientRects().length);if(m){m.click();return 1;}return 0;});if(!n)break;await p.clock.runFor(300);}
  await p.clock.runFor(500);return {ctx,p,errs};}
const vis=(p,s)=>p.evaluate(s=>{const e=document.querySelector(s);return !!(e&&!e.hidden&&e.getClientRects().length);},s);
const aba=async(p,t)=>{await p.evaluate(t=>document.querySelector('#tabbar button[data-go="'+t+'"]').click(),t);await p.clock.runFor(500);};
(async()=>{const b=await chromium.launch();
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']]){
 for(const [vp,rm,vt] of [[{width:390,height:844},0,'390'],[{width:320,height:700},1,'320 reduce'],[{width:1280,height:800},0,'1280']]){
  const T=tag+' '+vt+': ';const {ctx,p,errs}=await abre(b,base(),route,pre,vp,rm);
  ok(T+'Hoje: barra [ SISTEMA ] com a próxima missão',await vis(p,'#smBar')&&/Próxima: Treino de 20 min/.test(await p.textContent('#smBar')));
  await aba(p,'foco');
  ok(T+'Foco: "FOCAR NA MISSÃO" aparece',await vis(p,'#fzTop .fzmis')&&/Treino de 20 min/.test(await p.textContent('#fzTop .fzmis')));
  ok(T+'Foco: a barra não repete a mesma missão',!(await vis(p,'#smBar')));
  const y=await p.evaluate(()=>document.querySelector('#fzTop .fzmis').getBoundingClientRect().top);
  ok(T+'Foco: a missão sobe para o topo da tela',y<(vt==='320 reduce'?260:240),'y='+y);
  if(vt!=='1280')ok(T+'sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await aba(p,'prog');ok(T+'Progresso: a barra continua (só a aba Foco mudou)',await vis(p,'#smBar'));
  await aba(p,'hoje');ok(T+'volta a Hoje: barra de novo',await vis(p,'#smBar'));
  const s=await p.evaluate(k=>JSON.parse(localStorage.getItem(k+'-prog')),pre);
  ok(T+'nada apagado (campo antigo e log ficam)',s.velho==='fica'&&s.log['2026-11-29'].length===1);
  ok(T+'console limpo',!errs.length,errs.join(' | '));await ctx.close();}
 // tudo feito: a barra diz outra coisa ("Tudo feito hoje ✓") e fica na aba Foco
 const {ctx,p,errs}=await abre(b,base({log:{'2026-11-29':[E('q1',20,'corpo')],'2026-11-30':[E('q1',20,'corpo'),E('q2',15,'mente')]}}),route,pre);
 await aba(p,'foco');const tx=(await p.textContent('#smBar'))||'';
 ok(tag+': tudo feito, a barra fica na aba Foco',await vis(p,'#smBar')&&!/Próxima:/.test(tx),tx);
 ok(tag+': console limpo (tudo feito)',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1)});
