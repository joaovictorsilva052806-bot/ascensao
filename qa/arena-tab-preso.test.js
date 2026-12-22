// ⚔️ Arena/Torre pelo teclado (tools/dialogo.js, 13/12): a luta abre numa janela de tela cheia (#arModal, role=dialog,
// aria-modal) mas o Tab saía dela depois do 2º botão e passeava pela página escondida atrás (barra, Foco, "Lutar" de novo,
// sanfonas): quem usa teclado ou leitor de tela se perdia no meio da luta. Antes: 2 de 25 Tabs ficavam na luta.
// Agora a .armodal entra nas janelas do dialogo.js (Tab e Shift+Tab presos nela) e a janela "de cima" é a de maior
// z-index. Nada salvo muda. Rode com: python3 -m http.server 8000 & node qa/arena-tab-preso.test.js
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
// luta até acabar só com Golpe (o Golem do andar 10 derrota o herói nível 1)
async function luta(p){await p.evaluate(()=>document.getElementById('arGo').click());await p.clock.runFor(800);
  for(let t=0;t<80;t++){const s=await p.evaluate(()=>{const m=document.getElementById('arModal');if(!m)return 'gone';if(m.querySelector('.arres'))return 'end';const b=[...m.querySelectorAll('.aract')].find(x=>!x.disabled&&x.dataset.k==='g');if(b)b.click();return 'x';});if(s!=='x')break;await p.clock.runFor(900);}
  await p.clock.runFor(600);}
const foco=p=>p.evaluate(()=>{const a=document.activeElement;return a?(a.id||a.tagName):'';});
const pos=p=>p.evaluate(()=>{const a=document.activeElement,m=document.getElementById('arModal');return m&&m.contains(a)?'IN':'OUT:'+(a.id||a.tagName);});
(async()=>{const b=await chromium.launch();
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']])
for(const [vp,vt] of [[{width:390,height:844},'390'],[{width:1280,height:800},'1280']]){
  const T=tag+' '+vt+': ';
  const hoje=[{q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'2026-11-26T12:00:00.000Z'}];
  const {ctx,p,errs}=await abre(b,base({log:{'2026-11-24':[{q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'x'}],'2026-11-26':hoje},arena:{fl:10,best:9,w:9,l:0,day:{}}}),route,pre,vp);
  await p.locator('#arGo').focus();await p.keyboard.press('Enter');await p.clock.runFor(1500);
  ok(T+'luta aberta',await p.locator('#arModal').count()===1);
  let fora=[];for(let i=0;i<25;i++){await p.keyboard.press('Tab');await p.clock.runFor(30);const s=await pos(p);if(s!=='IN')fora.push(s);}
  ok(T+'25 Tabs ficam dentro da luta',!fora.length,fora.slice(0,5).join(' '));
  fora=[];for(let i=0;i<12;i++){await p.keyboard.press('Shift+Tab');await p.clock.runFor(30);const s=await pos(p);if(s!=='IN')fora.push(s);}
  ok(T+'Shift+Tab também fica dentro',!fora.length,fora.slice(0,5).join(' '));
  // golpe pelo teclado e Tab no turno do inimigo (botões desligados): não escapa para a página
  const g=await p.evaluate(()=>{const x=[...document.querySelectorAll('#arModal .aract')].find(b=>!b.disabled&&b.dataset.k==='g');if(x){x.focus();return 1;}return 0;});
  if(g){await p.keyboard.press('Enter');await p.clock.runFor(60);}
  fora=[];for(let i=0;i<6;i++){await p.keyboard.press('Tab');await p.clock.runFor(20);const s=await pos(p);if(s!=='IN'&&s!=='OUT:BODY')fora.push(s);}
  ok(T+'Tab no turno do inimigo não vai para a página de trás',!fora.length,fora.join(' '));
  await p.clock.runFor(1500);
  // Esc ainda fecha só no fim; o resto da luta pelo teclado continua igual
  await p.evaluate(()=>{const e=document.querySelector('#arModal .arflee');if(e)e.click();});await p.clock.runFor(700);
  fora=[];for(let i=0;i<6;i++){await p.keyboard.press('Tab');await p.clock.runFor(20);const s=await pos(p);if(s!=='IN')fora.push(s);}
  ok(T+'tela de resultado também prende o Tab',!fora.length,fora.join(' '));
  await p.keyboard.press('Escape');await p.clock.runFor(400);
  ok(T+'Esc fecha a luta terminada',await p.locator('#arModal').count()===0);
  ok(T+'foco volta ao Lutar',await p.evaluate(()=>document.activeElement&&document.activeElement.id)==='arGo');
  await p.keyboard.press('Tab');await p.clock.runFor(30);
  ok(T+'depois de fechar, o Tab volta a andar pela página',await p.evaluate(()=>{const a=document.activeElement;return !!a&&a!==document.body&&a.id!=='arGo';}));
  ok(T+'console limpo',!errs.length,errs.join(' | '));
  const st=await p.evaluate(k=>JSON.parse(localStorage.getItem(k+'-prog')).arena,pre);
  ok(T+'save da arena intacto',st&&st.fl>=10&&st.best>=9&&st.w>=9&&typeof st.day==='object',JSON.stringify(st));
  await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log((R.length-f.length)+'/'+R.length+' PASS');process.exit(f.length?1:0);})();
