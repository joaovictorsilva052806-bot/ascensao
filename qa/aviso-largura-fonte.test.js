// Aviso do Feito com fonte larga em 320-360 px (revisão horária 12/12; achado do QA de hora em hora, issue #464, desde 08/12).
// Antes: no runner do Actions (fonte DejaVu Sans, comum em Android/Linux) o aviso "Check-in feito: +10 XP / ✓ Bloco de estudo
// de 50 min · Desfazer" quebrava em 3 linhas (104 px) e cobria a lista. Aqui a fonte Inter do contêiner escondia o problema.
// Agora: nome e "Desfazer" ficam numa linha só; o nome encolhe com "…" e o leitor de tela continua ouvindo o nome inteiro.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/aviso-largura-fonte.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
process.on('unhandledRejection',e=>{console.log(R.join('\n'));console.log('ERRO',String(e.message).split('\n')[0]);process.exit(1);});
const NOME='Bloco de estudo de 50 min';
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{name:'Ana',age:'18 a 29',wake:'07:00',sleep:'23:00'},quests:[{id:'s_bloco',title:NOME,xp:40,stat:'corpo',main:true},{id:'s_agua',title:'Água',xp:10,stat:'corpo',main:true}]};
const PROG=()=>({log:{'2026-11-20':[{q:'s_agua',kind:'full',xp:10,stat:'corpo',bonus:0,t:'2026-11-20T10:00:00'}]},ach:{a_first:'2026-11-20'},rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'},cg:1},simple:{off:'2026-11-01'},age:'18',velho:'fica'});
const fecha=async p=>{for(let i=0;i<8;i++){await p.clock.runFor(1200);const c=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal,#levelup')].filter(e=>e.getClientRects().length).pop();if(!m)return 0;
  if(m.id==='tlModal'){const g=m.querySelector('button.ghost');g&&g.click();return 1;}const g=m.querySelector('#luClose,button.go');g&&g.click();return 1;});if(!c)break;}};
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const w of [320,360])for(const rnd of [0.01,0.99]){
  const N=(route?'/comecar/':'/')+' '+w+(rnd<0.5?' baú':'');
  const ctx=await b.newContext({viewport:{width:w,height:640},timezoneId:'America/Sao_Paulo',serviceWorkers:'block'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.addInitScript(r=>{Math.random=()=>r;document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='*{font-family:"DejaVu Sans"!important}';document.head.appendChild(s);});},rnd);
  await p.clock.install({time:new Date('2026-11-28T15:00:00-03:00')});await p.goto(U+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));
    for(const k of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide'])localStorage.setItem(k,'1');localStorage.setItem('asc-sm-last',String(Date.now()));},[CFG,PROG(),pre]);
  await p.goto(U+route);await p.clock.runFor(2500);await fecha(p);
  await p.evaluate(()=>{const q=document.querySelector('#quests .quest[data-q="s_bloco"] .btns button.go');q&&q.click();});await p.clock.runFor(400);
  const m=await p.evaluate(()=>{const t=document.getElementById('toast');if(!t||t.hidden)return null;const u=t.querySelector('.ntundo');if(!u)return null;const r=t.getBoundingClientRect(),ru=u.getBoundingClientRect(),row=u.closest('.ntrow').getBoundingClientRect();
    return {txt:t.textContent.trim(),h:r.height,l:r.left,r:r.right,vw:innerWidth,row:row.height,u:{l:ru.left,r:ru.right,h:ru.height},label:u.getAttribute('aria-label')};});
  ok(N+' aviso com Desfazer aparece',!!m,JSON.stringify(m));
  if(m){
    ok(N+' aviso baixo: 2 linhas no máximo (<= 96px)',m.h<=96,'altura '+Math.round(m.h)+' · '+m.txt);
    ok(N+' nome e Desfazer numa linha só (<= 48px)',m.row<=48,'linha '+Math.round(m.row));
    ok(N+' Desfazer inteiro dentro do aviso e com 44px',m.u.l>=m.l&&m.u.r<=m.r+0.5&&m.u.h>=43.5,JSON.stringify(m.u));
    ok(N+' aviso dentro da tela',m.l>=0&&m.r<=m.vw+0.5,JSON.stringify(m));
    ok(N+' leitor de tela ouve o nome inteiro',m.label==='Desfazer: '+NOME,m.label);
    await p.evaluate(()=>document.querySelector('#toast .ntundo').click());await p.clock.runFor(300);
    const st=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
    ok(N+' Desfazer ainda desfaz e nada antigo some',!(st.log['2026-11-28']||[]).some(e=>e.q==='s_bloco')&&st.velho==='fica'&&(st.log['2026-11-20']||[]).length===1,JSON.stringify(st.log));}
  ok(N+' console sem erro',!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log((R.length-f.length)+'/'+R.length+' PASS');process.exit(f.length?1:0);})();
