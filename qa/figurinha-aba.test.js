// ⭐ "Colar figurinha" não segue o jogador para outra aba (revisão horária 30/11 12h23).
// Antes: depois de um "Feito" na aba Hoje, o atalho fixo no rodapé ficava 8 s na tela mesmo trocando de aba e tampava
// as tarefas/cartões dela (ex.: a 1ª carta selada das Lendárias). Agora ele sai ao trocar de aba pela barra; na mesma aba segue igual.
// Desde 04/12 (#348) o atalho só aparece depois que o aviso do Feito some (um efeito por vez): o teste espera o aviso sair.
// Rode com: python3 -m http.server 8000 & node qa/figurinha-aba.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Ana',startDate:'2026-11-01',profile:{age:'18 a 29'},quests:[{id:'q1',title:'Treino de 20 min',xp:20,stat:'corpo',main:true},{id:'q2',title:'Ler 10 páginas',xp:15,stat:'mente'}]};
const base=()=>({log:{'2026-11-29':[{q:'q2',kind:'full',xp:15,stat:'mente',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},
  rpg:{cls:{id:'guerreiro',style:'fant',name:'Guerreiro',stat:'corpo'},seen:{foco:1,vendas:1,mente:1,corpo:1},cg:1},avatar:{ok:1},avAsk:1,simple:{off:'2026-11-01'},velho:'fica'});
async function abre(b,route,pre,vp,rm){const ctx=await b.newContext({viewport:vp,reducedMotion:rm?'reduce':'no-preference'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));
  await p.clock.install({time:new Date('2026-11-30T10:00:00-03:00')});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,k])=>{localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');localStorage.setItem(k+'-tele','{"asked":1}');
    localStorage.setItem('asc-d1-qa','1');localStorage.setItem(k+'-news','5');localStorage.setItem(k+'-ver','1.6.0');for(const x of ['-intro','-perm','-tip','-guide'])localStorage.setItem(k+x,'9');},[CFG,base(),pre]);
  await p.goto(U+route);await p.clock.runFor(3500);await fecha(p);await p.clock.runFor(800);return {ctx,p,errs};}
async function fecha(p){for(let i=0;i<10;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal:not([hidden]):not(#clsModal) button.go, #levelup:not([hidden]) #luClose')].find(x=>x.getClientRects().length);if(m){m.click();return 1;}return 0;});if(!n)break;await p.clock.runFor(300);}}
const chip=p=>p.evaluate(()=>{const c=document.getElementById('muChip');return !!(c&&c.getClientRects().length);});
const feito=async p=>{await p.evaluate(()=>{const c=document.querySelector('#quests .quest[data-q="q1"]');const bt=c&&[...c.querySelectorAll('button')].find(x=>/^Feito/.test(x.textContent.trim())&&x.getClientRects().length);if(bt)bt.click();});
  await p.clock.runFor(900);await fecha(p);await p.clock.runFor(300);
  // desde 04/12 (#348) o atalho espera o aviso (+XP · Desfazer) sumir: um efeito por vez
  for(let i=0;i<40&&await p.evaluate(()=>{const t=document.getElementById('toast');return !!(t&&!t.hidden);});i++){await p.clock.runFor(250);await fecha(p);}
  await p.clock.runFor(800);};
const tab=(p,t)=>p.evaluate(t=>{const b=document.querySelector('#tabbar button[data-go="'+t+'"]');if(!b)return 0;b.click();return 1;},t);
(async()=>{const b=await chromium.launch();
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']]){
 for(const [vp,rm,vt] of [[{width:390,height:844},0,'390'],[{width:390,height:844},1,'390 reduce'],[{width:1280,height:800},0,'1280']]){
  const T=tag+' '+vt+': ';let {ctx,p,errs}=await abre(b,route,pre,vp,rm);
  await feito(p);
  const s=await p.evaluate(k=>JSON.parse(localStorage.getItem(k+'-prog')),pre);
  ok(T+'tarefa marcada',(s.log['2026-11-30']||[]).some(e=>e.q==='q1'),JSON.stringify(s.log['2026-11-30']));
  ok(T+'"Colar figurinha" aparece depois do Feito',await chip(p));
  await tab(p,'hoje');await p.clock.runFor(300);
  ok(T+'tocar na aba em que já está não tira o atalho',await chip(p));
  ok(T+'troca de aba pela barra funciona',await tab(p,'prog'));await p.clock.runFor(300);
  ok(T+'na aba Progresso o atalho sumiu',!(await chip(p)));
  ok(T+'aba trocou de verdade',await p.evaluate(()=>document.body.dataset.tab==='prog'));
  await tab(p,'hoje');await p.clock.runFor(9000);
  ok(T+'não volta sozinho ao voltar para Hoje',!(await chip(p)));
  const s2=await p.evaluate(k=>JSON.parse(localStorage.getItem(k+'-prog')),pre);
  ok(T+'nada apagado (campo antigo, log de ontem e de hoje)',s2.velho==='fica'&&s2.log['2026-11-29'].length===1&&(s2.log['2026-11-30']||[]).some(e=>e.q==='q1'));
  ok(T+'console limpo',!errs.length,errs.join(' | '));await ctx.close();}
 // o atalho continua funcionando na mesma aba: toque abre a figurinha
 let {ctx,p,errs}=await abre(b,route,pre,{width:390,height:844});await feito(p);
 await p.evaluate(()=>document.getElementById('muChip').click());await p.clock.runFor(400);
 ok(tag+': na mesma aba o atalho ainda abre "Cole uma figurinha"',await p.evaluate(()=>[...document.querySelectorAll('.mumodal h3')].some(h=>/figurinha/i.test(h.textContent))));
 ok(tag+': console limpo (atalho)',!errs.length,errs.join(' | '));await ctx.close();
 // sem toque em aba, o atalho some sozinho em 8 s (igual antes)
 ({ctx,p,errs}=await abre(b,route,pre,{width:390,height:844}));await feito(p);await p.clock.runFor(8500);
 ok(tag+': sem trocar de aba some em 8 s (igual antes)',!(await chip(p)));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1)});
