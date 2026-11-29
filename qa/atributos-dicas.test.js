// Atributos (aba Progresso): a dica "o que treina" aparece inteira em celular estreito (teste noturno 29/11).
// Achado: em 320px a linha cortava com reticências ("meditar, diár…"), justo a dica que diz qual tarefa sobe cada atributo.
// Agora a dica quebra em 2 linhas no celular estreito; nada muda no cálculo nem nos dados.
// Rode com: python3 -m http.server 8000 & node qa/atributos-dicas.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{name:'Ana',age:'18 a 29',wake:'07:00',sleep:'23:00'},quests:[{id:'u_agua',title:'Beber 6 copos de água',xp:10,stat:'corpo'},{id:'u_ler',title:'Ler 10 páginas',xp:10,stat:'mente'}]};
const PROG={log:{'2026-11-20':[{q:'u_agua',kind:'full',xp:10,stat:'corpo',bonus:0,t:'2026-11-20T10:00:00'},{q:'u_ler',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-11-20T11:00:00'}]},rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'}},simple:{off:'2026-11-01'},age:'18',velho:'fica'};
const DICAS=['treino, academia, esporte','sono, água, comida, remédio','estudo, leitura, prova, curso','meditar, diário, gratidão, revisão','rotina, foco, casa, horário, tela','pessoas, família, clientes, conversa','criar, desenhar, escrever, música','dinheiro, vendas, metas, trabalho'];
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const vp of [{width:320,height:640},{width:390,height:844},{width:1280,height:800}])for(const rm of [false,true]){
  if(rm&&vp.width!==320)continue;
  const N=(route?'/comecar/':'/')+' '+vp.width+(rm?' rm':'');
  const ctx=await b.newContext({viewport:vp,reducedMotion:rm?'reduce':'no-preference',timezoneId:'America/Sao_Paulo'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/docs\.google|script\.google/,r=>r.fulfill({status:200,body:'{}'}));
  await p.goto(U+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));
    for(const k of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide'])localStorage.setItem(k,'1');localStorage.setItem('asc-sm-last',String(Date.now()));},[CFG,PROG,pre]);
  await p.goto(U+route);await p.waitForTimeout(1500);
  await p.evaluate(()=>{const t=document.querySelector('#tabbar [data-go=prog]');if(t)t.click();});await p.waitForTimeout(500);
  await p.evaluate(()=>{const s=document.getElementById('atPanel');if(s){s.scrollIntoView({block:'start'});if(s.classList.contains('fold')&&!s.classList.contains('open'))s.querySelector(':scope>.fhd').click();}});await p.waitForTimeout(500);
  const m=await p.evaluate(()=>[...document.querySelectorAll('#atPanel .atnm small')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect(),row=e.closest('.atrow').getBoundingClientRect();
    return {t:e.textContent,cortada:e.scrollWidth>e.clientWidth+1,dentro:r.right<=row.right+0.5&&r.bottom<=row.bottom+0.5,fs:parseFloat(getComputedStyle(e).fontSize)};}));
  ok(N+': 8 dicas de atributo na tela',m.length===8,m.length);
  ok(N+': o texto das dicas é o mesmo de antes',DICAS.every(d=>m.some(x=>x.t===d)),m.map(x=>x.t).join(' | '));
  ok(N+': nenhuma dica cortada com reticências',m.every(x=>!x.cortada),m.filter(x=>x.cortada).map(x=>x.t).join(' | '));
  ok(N+': dica dentro do cartão do atributo',m.every(x=>x.dentro),m.filter(x=>!x.dentro).map(x=>x.t).join(' | '));
  ok(N+': dica com 11px ou mais',m.every(x=>x.fs>=11),m.map(x=>x.fs).join(','));
  ok(N+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const st=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
  ok(N+': dados antigos intactos',st.velho==='fica'&&(st.log['2026-11-20']||[]).length===2&&st.rpg.cls.id==='mago');
  ok(N+': console limpo',errs.length===0,errs.join(' | '));
  await ctx.close();}
await b.close();console.log(R.join('\n'));process.exit(R.some(x=>x.startsWith('FAIL'))?1:0);})();
