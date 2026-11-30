// A 1ª vitória do dia não vem com um zero do lado (revisão horária 30/11 13h23).
// Achado: jogador novo em /comecar/ às 13h30 fazia a 1ª tarefa (uma extra, "Almoçar sem celular", que a ordem pela
// hora põe no topo) e o contador do cartão aparecia logo em seguida dizendo "0/3 principais". Agora, com tarefa da
// lista feita e nenhuma principal ainda, o contador espera: volta em "1/N" na 1ª principal. Antes de fazer qualquer
// coisa (só check-in/conquista no log), o "0/N principais" segue na tela como meta. Nada é gravado: só a tela.
// Rode com: python3 -m http.server 8000 & node qa/contador-zero.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Ana Teste',startDate:'2026-11-01',profile:{name:'Ana',age:'18 a 29',wake:'07:00',sleep:'23:00'},
  quests:[{id:'u_agua',title:'Beber 6 copos de água',xp:10,stat:'corpo',main:true},{id:'u_ler',title:'Ler 10 páginas do livro',xp:10,stat:'mente',main:true},{id:'u_cha',title:'Tomar um chá sem tela',xp:10,stat:'foco'}]};
const PROG={log:{'2026-11-28':[{q:'u_agua',kind:'full',xp:10,stat:'corpo',bonus:0,t:'2026-11-28T10:00:00'}],'2026-11-29':[{q:'u_agua',kind:'full',xp:10,stat:'corpo',bonus:0,t:'2026-11-29T10:00:00'}],
  '2026-11-30':[{q:'checkin:2026-11-30',kind:'checkin',xp:10,stat:'foco',bonus:0,t:'2026-11-30T09:00:00'}]},
  rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'}},simple:{off:'2026-11-01'},age:'18',velho:'fica'};
const pill=p=>p.evaluate(()=>{const e=document.getElementById('dayPill');return {t:e?e.textContent:'',on:!!(e&&e.getClientRects().length)};});
const fecha=async p=>{for(let i=0;i<8;i++){const m=p.locator('.sysmodal:not(#tlModal):visible button.go, #levelup:visible #luClose');if(!(await m.count()))break;await m.first().dispatchEvent('click');await p.waitForTimeout(300);}};
async function abre(b,route,pre,w,rm){const ctx=await b.newContext({viewport:{width:w,height:844},timezoneId:'America/Sao_Paulo',reducedMotion:rm?'reduce':'no-preference'});
  await ctx.route(/fonts\.g/,r=>r.abort());
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.clock.install({time:new Date('2026-11-30T13:30:00-03:00')});
  await p.goto(U+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));
    for(const k of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide'])localStorage.setItem(k,'1');localStorage.setItem('asc-sm-last',String(Date.now()));localStorage.setItem('asc-d1-qa','1');},[CFG,PROG,pre]);
  await p.goto(U+route);await p.waitForTimeout(1800);await fecha(p);await p.waitForTimeout(300);return {ctx,p,errs};}
const feito=async(p,id)=>{await p.locator(`#quests .quest[data-q="${id}"] .btns .go`).first().dispatchEvent('click');await p.waitForTimeout(1200);await fecha(p);await p.waitForTimeout(300);};
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const [w,rm] of [[390,false],[390,true],[1280,false]]){
  const N=(route?'/comecar/':'/')+' '+w+(rm?' rm':'');
  const {ctx,p,errs}=await abre(b,route,pre,w,rm);
  let s=await pill(p);
  ok(N+': só check-in no log: "0/2 principais" segue como meta',s.on&&s.t==='0/2 principais',JSON.stringify(s));
  await feito(p,'u_cha');s=await pill(p);
  const dx=await p.evaluate(()=>{const e=document.getElementById('dayxp');return e?e.textContent:'';});
  ok(N+': 1ª tarefa (extra) feita: sem "0/2" do lado da vitória',!s.on,JSON.stringify(s));
  ok(N+': a linha do dia conta a tarefa feita',/1 tarefa feita/.test(dx),dx);
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="prog"]').click());await p.waitForTimeout(300);
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="hoje"]').click());await p.waitForTimeout(500);s=await pill(p);
  ok(N+': trocar de aba e voltar: contador segue esperando',!s.on,JSON.stringify(s));
  await feito(p,'u_agua');s=await pill(p);
  ok(N+': 1ª principal feita: contador volta com "1/2 principais"',s.on&&s.t==='1/2 principais',JSON.stringify(s));
  await feito(p,'u_ler');s=await pill(p);
  ok(N+': todas as principais: "2/2 principais" aceso',s.on&&s.t==='2/2 principais'&&await p.evaluate(()=>document.getElementById('dayPill').classList.contains('full')),JSON.stringify(s));
  const st=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
  ok(N+': dados antigos intactos',st.velho==='fica'&&st.log['2026-11-28'].length===1&&st.rpg.cls.id==='mago'&&st.log['2026-11-30'].some(e=>e.q==='checkin:2026-11-30'),JSON.stringify(st).slice(0,160));
  ok(N+': as 3 tarefas gravadas',['u_cha','u_agua','u_ler'].every(q=>st.log['2026-11-30'].some(e=>e.q===q)),JSON.stringify(st.log['2026-11-30']));
  ok(N+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  ok(N+': sem erro de console',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log((R.length-f.length)+'/'+R.length+' passaram');process.exit(f.length?1:0);})().catch(e=>{console.error(e);process.exit(1);});
