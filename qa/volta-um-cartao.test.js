// 👋 Volta depois de faltar: 1 cartão por vez no topo da aba Hoje (revisão horária 30/11 8h23).
// Antes: "Que bom te ver de volta" + "🔧 Ajuste sugerido" abriam juntos, os 2 sobre a mesma tarefa, e o perfil saía da 1ª tela.
// Agora o Ajuste espera: volta depois da 1ª tarefa feita ou do "Agora não" do cartão de volta. Nada novo é salvo.
// Rode com: python3 -m http.server 8000 & node qa/volta-um-cartao.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Ana',startDate:'2026-11-01',profile:{age:'18 a 29'},quests:[{id:'q1',title:'Treino de 20 min',xp:20,stat:'corpo',main:true},{id:'q2',title:'Ler 10 páginas',xp:15,stat:'mente'}]};
const base=x=>Object.assign({log:{'2026-11-24':[{q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},
  rpg:{cls:{id:'guerreiro',style:'fant',name:'Guerreiro',stat:'corpo'},seen:{foco:1,vendas:1,mente:1,corpo:1},cg:1},avatar:{ok:1},avAsk:1,simple:{off:'2026-11-01'},velho:'fica'},x||{});
async function abre(b,prog,route,pre,vp,rm){const ctx=await b.newContext({viewport:vp||{width:390,height:844},reducedMotion:rm?'reduce':'no-preference'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));
  await p.clock.install({time:new Date('2026-11-30T09:00:00-03:00')});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,k])=>{localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');localStorage.setItem(k+'-tele','{"asked":1}');
    localStorage.setItem(k+'-news','5');localStorage.setItem(k+'-ver','1.2.0');for(const x of ['-intro','-perm','-tip','-guide'])localStorage.setItem(k+x,'9');},[CFG,prog,pre]);
  await p.goto(U+route);await p.clock.runFor(3500);
  for(let i=0;i<8;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal:not([hidden]):not(#clsModal) button.go, #levelup:not([hidden]) #luClose')].find(x=>x.getClientRects().length);if(m){m.click();return 1;}return 0;});if(!n)break;await p.clock.runFor(300);}
  await p.clock.runFor(800);return {ctx,p,errs};}
const vis=(p,s)=>p.evaluate(s=>{const e=document.querySelector(s);return !!(e&&!e.hidden&&e.getClientRects().length);},s);
const st=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k+'-prog')),k);
(async()=>{const b=await chromium.launch();
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']]){
 for(const [vp,rm,vt] of [[{width:390,height:844},0,'390'],[{width:390,height:844},1,'390 reduce'],[{width:1280,height:800},0,'1280']]){
  const T=tag+' '+vt+': ';let {ctx,p,errs}=await abre(b,base(),route,pre,vp,rm);
  ok(T+'cartão de volta aparece',await vis(p,'#ntVolta'));
  ok(T+'Ajuste sugerido espera (não abre junto)',!(await vis(p,'#adjCard')));
  ok(T+'nenhum outro cartão de aviso (Ranking, Novidades...) abre junto',await p.evaluate(()=>![...document.querySelectorAll('section.panel.tip')].some(e=>!e.hidden&&e.getClientRects().length)));
  if(vt==='390'){const y=await p.evaluate(()=>{const h=document.getElementById('titleName');return h?h.getBoundingClientRect().top:9999;});
    ok(T+'nome do jogador volta à 1ª tela',y>0&&y<844-60,'y='+y);
    ok(T+'sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
  // 1ª tarefa feita: o cartão de volta some e o Ajuste aparece. Desde 08/12 (qa/ajuste-feito-hoje) a 1ª tarefa aqui é a extra q2:
  // a principal atrasada FEITA HOJE não vira mais cartão "ficou para trás" (seria bronca na hora da vitória).
  await p.evaluate(()=>{const c=document.querySelector('#quests .quest[data-q="q2"]');const bt=c&&[...c.querySelectorAll('button')].find(x=>/^Feito/.test(x.textContent.trim())&&x.getClientRects().length);if(bt)bt.click();});
  await p.clock.runFor(1500);
  for(let i=0;i<8;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal:not([hidden]):not(#clsModal) button.go, #levelup:not([hidden]) #luClose')].find(x=>x.getClientRects().length);if(m){m.click();return 1;}return 0;});if(!n)break;await p.clock.runFor(300);}
  let s=await st(p,pre);ok(T+'tarefa marcada',(s.log['2026-11-30']||[]).some(e=>e.q==='q2'),JSON.stringify(s.log['2026-11-30']));
  ok(T+'cartão de volta some depois da 1ª tarefa',!(await vis(p,'#ntVolta')));
  ok(T+'Ajuste sugerido volta depois da 1ª tarefa',await vis(p,'#adjCard'));
  ok(T+'nada novo gravado (sem prog.adj, campo antigo fica)',!s.adj&&s.velho==='fica'&&s.log['2026-11-24'].length===1,JSON.stringify({adj:s.adj,v:s.velho}));
  ok(T+'console limpo',!errs.length,errs.join(' | '));await ctx.close();}
 // "Agora não" no cartão de volta: o Ajuste aparece na hora
 let {ctx,p,errs}=await abre(b,base(),route,pre);
 await p.evaluate(()=>[...document.querySelectorAll('#ntVolta button')].find(x=>x.textContent.trim()==='Agora não').click());await p.clock.runFor(300);
 ok(tag+': "Agora não" da volta mostra o Ajuste na hora',!(await vis(p,'#ntVolta'))&&await vis(p,'#adjCard'));
 ok(tag+': console limpo ("Agora não")',!errs.length,errs.join(' | '));await ctx.close();
 // sem volta (ontem feito): Ajuste segue como antes
 ({ctx,p,errs}=await abre(b,base({log:{'2026-11-24':[{q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'x'}],'2026-11-29':[{q:'q2',kind:'full',xp:15,stat:'mente',bonus:0,t:'x'}]}}),route,pre));
 ok(tag+': sem volta, o Ajuste aparece normal',!(await vis(p,'#ntVolta'))&&await vis(p,'#adjCard'));
 ok(tag+': console limpo (sem volta)',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1)});
