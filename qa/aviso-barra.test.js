// 🎯 Aviso por cima da barra [ SISTEMA ] (revisão horária 30/11 10h23).
// Antes: ao concluir uma tarefa, o aviso "+XP · ✓ tarefa · Desfazer" e o "⭐ Colar figurinha" (fixos no rodapé) caíam em cima de
// "Próxima: … ACEITAR": o nome da próxima missão sumia e o toque na barra podia cair no "Desfazer" (desmarcava a tarefa feita).
// Agora os dois sobem para logo acima da barra enquanto estão na tela. Nada novo é salvo.
// Rode com: python3 -m http.server 8000 & node qa/aviso-barra.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Ana',startDate:'2026-11-01',profile:{age:'18 a 29'},quests:[{id:'q1',title:'Treino de 20 min',xp:20,stat:'corpo',main:true},{id:'q2',title:'Ler 10 páginas',xp:15,stat:'mente'},{id:'q3',title:'Água 2L',xp:10,stat:'corpo'}]};
const base=()=>({log:{'2026-11-29':[{q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},
  rpg:{cls:{id:'guerreiro',style:'fant',name:'Guerreiro',stat:'corpo'},seen:{foco:1,vendas:1,mente:1,corpo:1},cg:1},avatar:{ok:1},avAsk:1,simple:{off:'2026-11-01'},velho:'fica'});
async function abre(b,route,pre,vp,rm){const ctx=await b.newContext({viewport:vp,reducedMotion:rm?'reduce':'no-preference'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));
  await p.clock.install({time:new Date('2026-11-30T10:00:00-03:00')});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,k])=>{localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');localStorage.setItem(k+'-tele','{"asked":1}');
    localStorage.setItem(k+'-news','5');localStorage.setItem(k+'-ver','1.2.0');for(const x of ['-intro','-perm','-tip','-guide'])localStorage.setItem(k+x,'9');},[CFG,base(),pre]);
  await p.goto(U+route);await p.clock.runFor(3500);await fecha(p);await p.clock.runFor(800);return {ctx,p,errs};}
async function fecha(p){for(let i=0;i<8;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal:not([hidden]):not(#clsModal) button.go, #levelup:not([hidden]) #luClose')].find(x=>x.getClientRects().length);if(m){m.click();return 1;}return 0;});if(!n)break;await p.clock.runFor(300);}}
const feito=(p,id)=>p.evaluate(id=>{const c=document.querySelector('#quests .quest[data-q="'+id+'"]');const bt=c&&[...c.querySelectorAll('button')].find(x=>/^Feito/.test(x.textContent.trim())&&x.getClientRects().length);if(bt)bt.click();return !!bt;},id);
// a barra inteira continua tocável (nada fixo por cima) e o aviso/figurinha não encostam nela
const mede=p=>p.evaluate(()=>{const bar=document.getElementById('smBar');if(!bar||!bar.getClientRects().length)return {bar:0};const B=bar.getBoundingClientRect();
  const hit=[];for(const fx of [.1,.3,.5,.7,.9])for(const fy of [.2,.5,.8]){const x=B.left+B.width*fx,y=B.top+B.height*fy;if(y<0||y>innerHeight)continue;const e=document.elementFromPoint(x,y);if(!e||!e.closest('#smBar'))hit.push(fx+','+fy+'→'+(e?(e.id||e.className):'nada'));}
  const cruza=[];for(const id of ['toast','muChip']){const e=document.getElementById(id);if(!e||e.hidden||!e.getClientRects().length)continue;const r=e.getBoundingClientRect();
    if(r.bottom>B.top&&r.top<B.bottom&&r.right>B.left&&r.left<B.right)cruza.push(id+' '+Math.round(r.top)+'-'+Math.round(r.bottom));}
  return {bar:1,top:Math.round(B.top),bot:Math.round(B.bottom),hit,cruza};});
const vis=(p,s)=>p.evaluate(s=>{const e=document.querySelector(s);return !!(e&&!e.hidden&&e.getClientRects().length);},s);
const st=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k+'-prog')),k);
(async()=>{const b=await chromium.launch();
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']]){
 for(const [vp,rm,vt] of [[{width:390,height:844},0,'390'],[{width:390,height:844},1,'390 reduce'],[{width:320,height:640},0,'320x640'],[{width:1280,height:800},0,'1280']]){
  const T=tag+' '+vt+': ';const {ctx,p,errs}=await abre(b,route,pre,vp,rm);
  // barra na zona do rodapé (onde o aviso aparece): o caso que quebrava
  await p.evaluate(()=>{const bar=document.getElementById('smBar');if(!bar)return;const B=bar.getBoundingClientRect();scrollBy(0,B.bottom-(innerHeight-110));});await p.clock.runFor(300);
  ok(T+'barra [ SISTEMA ] na tela',(await mede(p)).bar===1);
  ok(T+'tarefa concluída pela lista',await feito(p,'q2'));await p.clock.runFor(400);
  ok(T+'aviso com "Desfazer" aparece',await vis(p,'#toast .ntundo'));
  let m=await mede(p);ok(T+'aviso e figurinha não cobrem a barra',m.bar&&!m.cruza.length,JSON.stringify(m));
  ok(T+'barra inteira tocável (nenhum toque cai no Desfazer)',m.bar&&!m.hit.length,JSON.stringify(m.hit));
  await p.clock.runFor(1800);await fecha(p);await p.clock.runFor(300);m=await mede(p);
  ok(T+'continua livre 2 s depois',m.bar&&!m.cruza.length&&!m.hit.length,JSON.stringify(m));
  // o Desfazer continua funcionando onde subiu
  if(await vis(p,'#toast .ntundo')){await p.click('#toast .ntundo');await p.clock.runFor(400);}
  let s=await st(p,pre);ok(T+'Desfazer desmarca a tarefa',!(s.log['2026-11-30']||[]).some(e=>e.q==='q2'),JSON.stringify(s.log['2026-11-30']));
  ok(T+'nada novo gravado (campo antigo fica, sem chave de posição)',s.velho==='fica'&&!JSON.stringify(s).includes('ntdg')&&s.log['2026-11-29'].length===1);
  // sumiu o aviso e a figurinha: nada fica deslocado
  await p.clock.runFor(9000);ok(T+'sem aviso, nada fica deslocado',await p.evaluate(()=>!document.documentElement.style.getPropertyValue('--ntdg')));
  // barra longe do rodapé: o aviso fica no lugar de sempre
  await p.evaluate(()=>{const bar=document.getElementById('smBar');const B=bar.getBoundingClientRect();scrollBy(0,B.top-120);});await p.clock.runFor(300);
  await feito(p,'q3');await p.clock.runFor(400);
  ok(T+'barra longe: aviso no lugar de sempre',await p.evaluate(()=>{const t=document.getElementById('toast');return !t.hidden&&getComputedStyle(t).marginBottom==='0px';}));
  if(vt==='390')ok(T+'sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  ok(T+'console limpo',!errs.length,errs.join(' | '));await ctx.close();}}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1)});
