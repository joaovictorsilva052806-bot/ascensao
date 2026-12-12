// O aviso (toast) usa a largura da tela (revisão horária 28/11 17h23).
// Caso real em 390x844: ao concluir uma tarefa, o aviso "✓ Bloco de estudo de 50 min · Desfazer" saía num quadro de 195px
// (left:50% deixava só metade da tela para o texto), quebrava em 3-4 linhas e o "Desfazer" ficava espremido no meio.
// Agora o aviso cresce até a largura do texto, com margem de 16px de cada lado. Só CSS: XP, textos e dados iguais.
// 12/12: no Actions (Ubuntu, fonte DejaVu Sans, mais larga que a daqui) o /comecar/ em 320px dava 104px: com "Check-in feito: +10 XP" em cima,
// o nome quebrava e empurrava o Desfazer (44px) para uma 3ª linha. Agora o nome quebra AO LADO do Desfazer. Variante "dj" força a DejaVu.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/aviso-largura.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
process.on('unhandledRejection',e=>{console.log(R.join('\n'));console.log('ERRO',String(e.message).split('\n')[0]);process.exit(1);});
const BLOCO={id:'s_bloco',title:'Bloco de estudo de 50 min',xp:40,stat:'corpo',main:true};
const AGUA={id:'s_agua',title:'Água',xp:10,stat:'corpo',main:true};
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{name:'Ana',age:'18 a 29',wake:'07:00',sleep:'23:00'},quests:[BLOCO,AGUA]};
const PROG=()=>({log:{'2026-11-20':[{q:'s_agua',kind:'full',xp:10,stat:'corpo',bonus:0,t:'2026-11-20T10:00:00'}]},ach:{a_first:'2026-11-20'},rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'},cg:1},simple:{off:'2026-11-01'},age:'18',velho:'fica'});
async function abre(b,vp,rm,route,pre){
  const ctx=await b.newContext({viewport:{width:vp.width,height:vp.height},reducedMotion:rm?'reduce':'no-preference',timezoneId:'America/Sao_Paulo',serviceWorkers:'block'});const p=await ctx.newPage();const errs=[];
  if(vp.dj)await p.addInitScript(()=>addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent="*{font-family:'DejaVu Sans'!important}";document.head.appendChild(s);}));
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.clock.install({time:new Date('2026-11-28T15:00:00-03:00')});await p.goto(U+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));
    for(const k of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide'])localStorage.setItem(k,'1');localStorage.setItem('asc-sm-last',String(Date.now()));},[CFG,PROG(),pre]);
  await p.goto(U+route);await p.clock.runFor(2500);await fecha(p);
  return {ctx,p,errs};}
// fecha as janelas do Sistema pelo botão (sem tirar do DOM, para a fila andar)
const fecha=async p=>{for(let i=0;i<8;i++){await p.clock.runFor(1200);const c=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal,#levelup')].filter(e=>e.getClientRects().length).pop();if(!m)return 0;
  if(m.id==='tlModal'){const g=m.querySelector('button.ghost');g&&g.click();return 1;}const g=m.querySelector('#luClose,button.go');g&&g.click();return 1;});if(!c)break;}};
const mede=p=>p.evaluate(()=>{const t=document.getElementById('toast');if(!t||t.hidden||!t.getClientRects().length)return null;const r=t.getBoundingClientRect();const u=t.querySelector('.ntundo');const ur=u&&u.getBoundingClientRect();
  return {txt:t.textContent.trim(),w:r.width,h:r.height,l:r.left,r:r.right,vw:innerWidth,u:ur?{l:ur.left,r:ur.right,h:ur.height,t:ur.top,b:ur.bottom}:null};});
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const vp of [{width:390,height:844},{width:320,height:640},{width:320,height:640,dj:1},{width:360,height:740,dj:1},{width:1280,height:800}])for(const rm of [false,true]){
  const N=(route?'/comecar/':'/')+' '+vp.width+(vp.dj?' DejaVu':'')+(rm?' rm':'');
  const {ctx,p,errs}=await abre(b,vp,rm,route,pre);
  await p.evaluate(()=>{const q=document.querySelector('#quests .quest[data-q="s_bloco"] .btns button.go');q&&q.click();});await p.clock.runFor(400);
  let m=await mede(p);
  ok(N+' aviso com Desfazer aparece ao concluir',!!(m&&m.u),JSON.stringify(m));
  if(m&&m.u){
    ok(N+' aviso dentro da tela (margem de 16px)',m.l>=15.5&&m.r<=m.vw-15.5,JSON.stringify(m));
    ok(N+' aviso usa mais que metade da tela quando o texto pede',m.vw>=700||m.w>m.vw/2+20,'largura '+Math.round(m.w)+' de '+m.vw);
    ok(N+' aviso baixo: no máximo 2 linhas de texto + Desfazer (<= 96px)',m.h<=96,'altura '+Math.round(m.h)+' · '+m.txt);
    ok(N+' Desfazer inteiro dentro do aviso e com 44px',m.u.l>=m.l&&m.u.r<=m.r&&m.u.h>=43.5,JSON.stringify(m.u));}
  // a tarefa foi gravada e nada antigo sumiu (o Desfazer atrás das janelas fica com qa/desfazer-janela.test.js)
  await fecha(p);const st=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
  ok(N+' Feito grava a tarefa',(st.log['2026-11-28']||[]).some(e=>e.q==='s_bloco'),JSON.stringify(st.log['2026-11-28']||[]));
  ok(N+' dados antigos intactos',st.velho==='fica'&&st.log['2026-11-20'].length===1&&st.rpg.cls.id==='mago',JSON.stringify(st).slice(0,160));
  // aviso curto continua compacto (não vira faixa de tela inteira)
  await p.evaluate(()=>{const t=document.getElementById('toast');t.querySelectorAll('.ntrow').forEach(x=>x.remove());t.firstChild?t.firstChild.textContent='Salvo':t.textContent='Salvo';t.hidden=false;});
  m=await mede(p);
  ok(N+' aviso curto continua compacto',m&&m.w<m.vw*0.6&&m.w<300,JSON.stringify(m));
  ok(N+' sem erro de console',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log((R.length-f.length)+'/'+R.length+' passaram');process.exit(f.length?1:0);})();
