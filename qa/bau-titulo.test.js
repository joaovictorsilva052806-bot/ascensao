// Baú do dia: o título não diz "aberto" antes de abrir (revisão horária 28/11 21h23).
// Caso real (onboarding em 390x844, 21h30): ao fechar o dia, a janela dizia "Baú de madeira aberto" e, logo abaixo,
// "Toque 3 vezes para abrir". Agora o título é só "Baú de madeira" enquanto está fechado e vira "Baú de madeira aberto"
// depois dos toques, junto com o prêmio. XP, prêmio e dados iguais.
// Rode com: python3 -m http.server 8000 & node qa/bau-titulo.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const QS=[{id:'q1',title:'Ler 10 páginas',xp:20,stat:'mente',main:true},{id:'s_fech',title:'Antes de dormir: marcar o que fiz hoje',xp:15,stat:'foco',main:true}];
const CFG={version:3,name:'Teste',startDate:'2026-11-20',profile:{name:'Ana',age:'18 a 29'},quests:QS};
const PROG=()=>({log:{'2026-11-25':[{q:'q1',kind:'full',xp:20,stat:'mente',bonus:0,t:'2026-11-25T10:00:00'}]},rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'}},simple:{off:'2026-11-01'},velho:'fica'});
async function drain(p){for(let k=0;k<2;k++){for(let i=0;i<10;i++){const m=p.locator('.sysmodal:not(#bxModal) button.go');if(!(await m.count()))break;await m.first().dispatchEvent('click');await p.waitForTimeout(150);}
  const n=p.locator('#lembNo');if(await n.count())await n.first().dispatchEvent('click');await p.waitForTimeout(700);}}
const leia=p=>p.evaluate(()=>{const m=document.getElementById('bxModal');if(!m)return null;const t=m.querySelector('.bxtap'),o=m.querySelector('.bxout');
  return {h3:m.querySelector('h3').textContent,tap:t&&!t.hidden?t.textContent:'',out:o&&!o.hidden?o.textContent:''};});
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const vp of [{width:390,height:844},{width:1280,height:800}])for(const rm of [false,true]){
  const N=(route?'/comecar/':'/')+' '+vp.width+(rm?' rm':'');
  const ctx=await b.newContext({viewport:vp,reducedMotion:rm?'reduce':'no-preference',timezoneId:'America/Sao_Paulo',serviceWorkers:'block'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,body:''}));
  await p.clock.install({time:new Date('2026-11-25T21:30:00-03:00')});await p.goto(U+'privacidade/'); // semeia fora do app
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));
    for(const k of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide'])localStorage.setItem(k,'1');localStorage.setItem('asc-sm-last',String(Date.now()));},[CFG,PROG(),pre]);
  await p.goto(U+route);await p.waitForTimeout(1800);await drain(p);
  await p.locator('#quests .quest[data-q="s_fech"] button.go').first().dispatchEvent('click');await p.waitForTimeout(1500);await drain(p);
  let s=await leia(p);
  ok(N+' baú abre ao fechar o dia',!!s,'sem #bxModal');if(!s){await ctx.close();continue;}
  ok(N+' fechado: título sem "aberto"',/^Baú de (madeira|prata|ouro)$/.test(s.h3),s.h3);
  ok(N+' fechado: pede o toque',rm?s.tap==='Toque para abrir':s.tap==='Toque 3 vezes para abrir',s.tap);
  const need=rm?1:3;
  for(let i=1;i<need;i++){await p.locator('#bxModal .bxbtn').click();await p.waitForTimeout(250);s=await leia(p);
    ok(N+' '+i+'º toque: ainda fechado, título sem "aberto"',!/aberto/.test(s.h3)&&/Mais/.test(s.tap),JSON.stringify(s));}
  await p.locator('#bxModal .bxbtn').click();await p.waitForTimeout(1200);s=await leia(p);
  ok(N+' aberto: título vira "… aberto"',/^Baú de (madeira|prata|ouro) aberto$/.test(s.h3),s.h3);
  ok(N+' aberto: prêmio aparece e o pedido de toque some',/XP|Moldura|Título/.test(s.out)&&s.tap==='',JSON.stringify(s));
  ok(N+' aberto: janela segue com nome para o leitor de tela',await p.getAttribute('#bxModal','aria-label')==='Baú do dia');
  const st=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
  ok(N+' prêmio gravado uma vez',st.chest&&st.chest.got['2026-11-25']===1&&st.log['2026-11-25'].filter(e=>e.q==='ach:bau:2026-11-25').length===1,JSON.stringify(st.chest||{}));
  ok(N+' dados antigos intactos',st.velho==='fica'&&st.rpg.cls.id==='mago'&&st.log['2026-11-25'].some(e=>e.q==='q1'),JSON.stringify(st).slice(0,200));
  ok(N+' sem erro de console',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log((R.length-f.length)+'/'+R.length+' passaram');process.exit(f.length?1:0);})();
