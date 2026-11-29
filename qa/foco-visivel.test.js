// Foco pelo teclado nunca fica escondido atrás do topo fixo (.hudtop) nem da barra de abas (.tabbar) · WCAG 2.4.11.
// Caso real (revisão horária 28/11 22h23, 390x844): andando com Tab pela aba Hoje, o foco parava em "Feito", na pílula 🔥
// e no card do herói por baixo da barra de abas, e a página não rolava: quem usa teclado não via onde estava.
// Correção: html{scroll-padding-top/bottom} em tools/base.html, assim o navegador rola o item focado para a área livre.
// Rode com: python3 -m http.server 8000 & node qa/foco-visivel.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const QS=[{id:'q1',title:'Ler 10 páginas',xp:20,stat:'mente',main:true},{id:'q2',title:'Treino 20 min',xp:20,stat:'forca',main:true},{id:'s_fech',title:'Antes de dormir: marcar o que fiz hoje',xp:15,stat:'foco',main:true}];
const CFG={version:3,name:'Teste',startDate:'2026-11-20',profile:{name:'Ana',age:'18 a 29'},quests:QS};
const PROG=()=>({log:{'2026-11-25':[{q:'q1',kind:'full',xp:20,stat:'mente',bonus:0,t:'2026-11-25T10:00:00'}]},rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'}},simple:{off:'2026-11-01'},velho:'fica'});
const onde=p=>p.evaluate(()=>{const e=document.activeElement;if(!e||e===document.body||e.closest('.tabbar,.hudtop'))return null;
  const r=e.getBoundingClientRect();if(!r.width&&!r.height)return null;const tb=document.querySelector('.tabbar'),hd=document.querySelector('.hudtop');
  const bot=tb&&getComputedStyle(tb).display!=='none'?tb.getBoundingClientRect().top:innerHeight,top=hd?hd.getBoundingClientRect().bottom:0;
  const nome=(e.getAttribute('aria-label')||e.textContent||e.placeholder||e.tagName).trim().slice(0,40);
  return {nome,esc:r.bottom>bot+1||r.top<top-1,y:Math.round(r.top),b:Math.round(r.bottom),bot:Math.round(bot),top:Math.round(top)};});
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const vp of [{width:390,height:844},{width:1280,height:800}])for(const rm of [false,true]){
  const N=(route?'/comecar/':'/')+' '+vp.width+(rm?' rm':'');
  const ctx=await b.newContext({viewport:vp,reducedMotion:rm?'reduce':'no-preference',timezoneId:'America/Sao_Paulo',serviceWorkers:'block'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,body:''}));
  await p.clock.install({time:new Date('2026-11-28T14:30:00-03:00')});await p.goto(U+'privacidade/'); // semeia fora do app
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));
    for(const k of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide'])localStorage.setItem(k,'1');localStorage.setItem('asc-sm-last',String(Date.now()));},[CFG,PROG(),pre]);
  await p.goto(U+route);await p.waitForTimeout(1800);
  for(let i=0;i<10;i++){const m=p.locator('.sysmodal button.go');if(!(await m.count()))break;await m.first().dispatchEvent('click');await p.waitForTimeout(200);}
  await p.evaluate(()=>{scrollTo(0,0);document.activeElement&&document.activeElement.blur&&document.activeElement.blur();});
  const esc=[];let vistos=0;
  for(let k=0;k<40;k++){await p.keyboard.press('Tab');await p.waitForTimeout(rm?40:400);const s=await onde(p);if(!s)continue;vistos++;if(s.esc)esc.push(s.nome+' ('+s.y+'-'+s.b+', livre '+s.top+'-'+s.bot+')');}
  ok(N+' Tab percorre a aba Hoje',vistos>=10,'só '+vistos);
  ok(N+' Tab: foco nunca atrás do topo ou da barra de abas',!esc.length,esc.slice(0,4).join(' | '));
  const esc2=[];for(let k=0;k<25;k++){await p.keyboard.press('Shift+Tab');await p.waitForTimeout(rm?40:400);const s=await onde(p);if(s&&s.esc)esc2.push(s.nome+' ('+s.y+'-'+s.b+')');}
  ok(N+' Shift+Tab: foco nunca atrás do topo ou da barra de abas',!esc2.length,esc2.slice(0,4).join(' | '));
  const st=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
  ok(N+' dados antigos intactos',st.velho==='fica'&&st.rpg.cls.id==='mago'&&st.log['2026-11-25'].some(e=>e.q==='q1'),JSON.stringify(st).slice(0,200));
  ok(N+' sem erro de console',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log((R.length-f.length)+'/'+R.length+' passaram');process.exit(f.length?1:0);})();
