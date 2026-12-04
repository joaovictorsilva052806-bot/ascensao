// ⚔️ Arena/Torre (tools/arena.js, 03/12): ao fechar a luta (Voltar ou Esc), o foco volta ao botão "Lutar" do painel
// (ou ao próprio painel quando o fôlego acabou). Antes caía no <body>, no topo da página, e quem usa teclado/leitor
// de tela perdia o lugar. "Fugir" com 44x44 de toque. Nada salvo muda. Rode com: python3 -m http.server 8000 & node qa/arena-foco-volta.test.js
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
(async()=>{const b=await chromium.launch();
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']])
for(const [vp,rm,vt] of [[{width:390,height:844},0,'390'],[{width:390,height:844},1,'390 reduce'],[{width:1280,height:800},0,'1280']]){
  const T=tag+' '+vt+': ';
  // 1) com fôlego sobrando: Voltar devolve o foco ao Lutar
  // 2 tarefas feitas hoje = 3 lutas de fôlego (fugir, lutar e ainda sobra 1)
  const hoje=[{q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'2026-11-26T12:00:00.000Z'},{q:'q2',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-11-26T12:05:00.000Z'}];
  let {ctx,p,errs}=await abre(b,base({log:{'2026-11-24':[{q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'x'}],'2026-11-26':hoje},arena:{fl:10,best:9,w:9,l:0,day:{}}}),route,pre,vp,rm);
  ok(T+'painel com botão Lutar',await p.locator('#arGo').count()===1);
  await p.evaluate(()=>document.getElementById('arGo').click());await p.clock.runFor(800);
  const fg=await p.evaluate(()=>{const e=document.querySelector('#arModal .arflee');if(!e)return null;const r=e.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)];});
  ok(T+'Fugir com 44x44 de toque',fg&&fg[0]>=44&&fg[1]>=44,JSON.stringify(fg));
  await p.evaluate(()=>document.querySelector('#arModal .arflee').click());await p.clock.runFor(600);
  ok(T+'fugir mostra o resultado (recuou)',/RECUOU/.test(await p.evaluate(()=>{const r=document.querySelector('#arModal .arres');return r?r.textContent:''})));
  await p.evaluate(()=>[...document.querySelectorAll('#arModal .arres button')].find(x=>/Voltar/.test(x.textContent)).click());await p.clock.runFor(400);
  ok(T+'Voltar fecha a luta',await p.locator('#arModal').count()===0);
  ok(T+'Voltar devolve o foco ao Lutar',await foco(p)==='arGo',await foco(p));
  ok(T+'Lutar visível na tela depois de voltar',await p.evaluate(()=>{const r=document.getElementById('arGo').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}));
  // 2) Esc depois da luta: mesmo destino
  await luta(p);
  ok(T+'luta terminou',await p.locator('#arModal .arres').count()===1);
  await p.keyboard.press('Escape');await p.clock.runFor(400);
  ok(T+'Esc fecha a luta terminada',await p.locator('#arModal').count()===0);
  ok(T+'Esc devolve o foco ao Lutar',await foco(p)==='arGo',await foco(p));
  ok(T+'console limpo',!errs.length,errs.join(' | '));
  const st=await p.evaluate(k=>JSON.parse(localStorage.getItem(k+'-prog')).arena,pre);
  ok(T+'save da arena intacto (campos antigos mantidos)',st&&st.fl>=10&&st.best>=9&&st.w>=9&&typeof st.day==='object'&&st.day['2026-11-26']===2,JSON.stringify(st));
  await ctx.close();
  // 3) última luta do dia: botão desabilitado, foco vai para o painel
  ({ctx,p,errs}=await abre(b,base({arena:{fl:10,best:9,w:9,l:0,day:{'2026-11-26':0}}}),route,pre,vp,rm));
  await luta(p);
  ok(T+'sem fôlego, só Voltar',await p.evaluate(()=>{const bs=[...document.querySelectorAll('#arModal .arres button')];return bs.length===1&&/Voltar/.test(bs[0].textContent);}));
  await p.evaluate(()=>document.querySelector('#arModal .arres button').click());await p.clock.runFor(400);
  ok(T+'sem fôlego: foco no painel da Torre',await foco(p)==='arPanel',await foco(p));
  ok(T+'console limpo (sem fôlego)',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log((R.length-f.length)+'/'+R.length+' passaram');process.exit(f.length?1:0);})();
