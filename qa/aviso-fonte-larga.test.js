// Aviso "✓ tarefa · Desfazer" com fonte larga (revisão horária 12/12/2026).
// Achado do QA de hora em hora (issue #464, 08/12 e 11/12): no runner do Actions a fonte do sistema é a DejaVu, mais larga que a Inter
// daqui. Em 320px o "Desfazer" não cabia ao lado do nome da tarefa, caía para uma 3ª linha e o aviso subia para 104px (cobria a lista).
// Antes: 48/56 (8 falhas a 320px: "aviso baixo" e "Desfazer na mesma linha"). Depois: 56/56. Agora a linha do aviso é flex: o nome quebra ao lado do Desfazer.
// Só CSS (tools/noite.css): XP, textos e dados iguais.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/aviso-fonte-larga.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
process.on('unhandledRejection',e=>{console.log(R.join('\n'));console.log('ERRO',String(e.message).split('\n')[0]);process.exit(1);});
const BLOCO={id:'s_bloco',title:'Bloco de estudo de 50 min',xp:40,stat:'corpo',main:true};
const AGUA={id:'s_agua',title:'Água',xp:10,stat:'corpo',main:true};
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{name:'Ana',age:'18 a 29',wake:'07:00',sleep:'23:00'},quests:[BLOCO,AGUA]};
const PROG=()=>({log:{'2026-11-20':[{q:'s_agua',kind:'full',xp:10,stat:'corpo',bonus:0,t:'2026-11-20T10:00:00'}]},ach:{a_first:'2026-11-20'},rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'},cg:1},simple:{off:'2026-11-01'},age:'18',velho:'fica'});
const LARGA='html body *,html body .toast{font-family:"DejaVu Sans","Verdana",sans-serif!important}';
const fecha=async p=>{for(let i=0;i<8;i++){await p.clock.runFor(1200);const c=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal,#levelup')].filter(e=>e.getClientRects().length).pop();if(!m)return 0;
  if(m.id==='tlModal'){const g=m.querySelector('button.ghost');g&&g.click();return 1;}const g=m.querySelector('#luClose,button.go');g&&g.click();return 1;});if(!c)break;}};
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const vp of [{width:320,height:640},{width:360,height:740}])for(const rm of [false,true]){
  const N=(route?'/comecar/':'/')+' '+vp.width+(rm?' rm':'');
  const ctx=await b.newContext({viewport:vp,reducedMotion:rm?'reduce':'no-preference',timezoneId:'America/Sao_Paulo',serviceWorkers:'block'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.addInitScript(css=>{document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=css;document.head.appendChild(s);});},LARGA);
  await p.clock.install({time:new Date('2026-11-28T15:00:00-03:00')});await p.goto(U+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));
    for(const k of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide'])localStorage.setItem(k,'1');localStorage.setItem('asc-sm-last',String(Date.now()));},[CFG,PROG(),pre]);
  await p.goto(U+route);await p.addStyleTag({content:LARGA});await p.clock.runFor(2500);await fecha(p);
  await p.evaluate(()=>{const q=document.querySelector('#quests .quest[data-q="s_bloco"] .btns button.go');q&&q.click();});await p.clock.runFor(400);
  const m=await p.evaluate(()=>{const t=document.getElementById('toast');if(!t||t.hidden||!t.getClientRects().length)return null;const r=t.getBoundingClientRect();const row=t.querySelector('.ntrow');const u=t.querySelector('.ntundo');
    const rr=row&&row.getBoundingClientRect(),ur=u&&u.getBoundingClientRect();const fam=getComputedStyle(t).fontFamily;
    return {txt:t.textContent.trim(),h:r.height,l:r.left,r:r.right,vw:innerWidth,fam,row:rr&&{t:rr.top,b:rr.bottom,h:rr.height},u:ur&&{l:ur.left,r:ur.right,t:ur.top,b:ur.bottom,h:ur.height}};});
  ok(N+' fonte larga aplicada no aviso',!!m&&/DejaVu/.test(m.fam),m&&m.fam);
  ok(N+' aviso com Desfazer aparece ao concluir',!!(m&&m.u),JSON.stringify(m));
  if(m&&m.u){
    ok(N+' aviso baixo: no máximo 2 linhas + Desfazer (<= 96px)',m.h<=96,'altura '+Math.round(m.h)+' · '+m.txt);
    ok(N+' Desfazer na mesma linha do nome (linha da tarefa = altura do botão)',m.row.h<=m.u.h+1,JSON.stringify(m.row)+' '+JSON.stringify(m.u));
    ok(N+' Desfazer inteiro dentro do aviso, 44px, aviso dentro da tela',m.u.l>=m.l&&m.u.r<=m.r&&m.u.h>=43.5&&m.l>=15.5&&m.r<=m.vw-15.5,JSON.stringify(m));
    // o Desfazer continua funcionando
    await p.evaluate(()=>document.querySelector('#toast .ntundo').click());await p.clock.runFor(300);}
  const st=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
  ok(N+' Desfazer tira a tarefa e nada antigo some',!(st.log['2026-11-28']||[]).some(e=>e.q==='s_bloco')&&st.velho==='fica'&&st.log['2026-11-20'].length===1&&st.rpg.cls.id==='mago',JSON.stringify(st).slice(0,200));
  ok(N+' sem erro de console',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log((R.length-f.length)+'/'+R.length+' passaram');process.exit(f.length?1:0);})();
