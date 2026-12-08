// 👆 Forja: botão dos dias de treino ("seg · qua · sex ✎") tinha 36px de altura, abaixo dos 44px de toque do app.
// Agora 44px, com o mesmo texto; editor de dias aberto também confere 44px em todos os botões do cartão.
// Rode com: python3 -m http.server 8000 & node qa/forja-toque.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'18 a 29'},quests:[{id:'q1',title:'Treino de 20 min',xp:20,stat:'corpo',main:true}]};
const PROG={log:{'2026-11-24':[{q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'x'}]},ach:{a_first:'2026-11-01'},rpg:{cls:{id:'guerreiro',style:'fant',name:'Guerreiro',stat:'corpo'},seen:{foco:1,vendas:1,mente:1,corpo:1}},simple:{off:'2026-11-01'},velho:'fica'};
async function abre(b,route,pre,vp,rm){const ctx=await b.newContext({viewport:vp,reducedMotion:rm?'reduce':'no-preference'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));
  await p.clock.install({time:new Date('2026-11-28T10:00:00-03:00')});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,k])=>{localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');localStorage.setItem(k+'-tele','{"asked":1}');
    for(const x of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide','ascensao-news'])localStorage.setItem(x,'9');},[CFG,PROG,pre]);
  await p.goto(U+route);await p.clock.runFor(3500);
  for(let i=0;i<8;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal:not([hidden]):not(#clsModal) button, #levelup:not([hidden]) #luClose')].find(x=>x.getClientRects().length);if(m){m.click();return 1;}return 0;});if(!n)break;await p.clock.runFor(300);}
  return {ctx,p,errs};}

const medir=p=>p.evaluate(()=>[...document.querySelectorAll('.fjhome button, .fjhome a, .fjhome [role=button]')].filter(e=>e.getClientRects().length&&!e.closest('[hidden]')&&getComputedStyle(e).visibility!=='hidden').map(e=>{const r=(e.classList.contains('fhdb')&&e.closest('.fhd')||e).getBoundingClientRect(); /* 1.3: o título que dobra o painel (span.fhdb) recebe o toque na linha inteira do cabeçalho (.fhd, delegado em simple.js): mede a linha */
  return {id:e.id||e.className,t:(e.textContent||'').trim().slice(0,22),w:Math.round(r.width),h:Math.round(r.height),fit:document.documentElement.scrollWidth<=innerWidth}}));
const txt=a=>a.filter(x=>x.h<44||x.w<44).map(x=>x.id+' "'+x.t+'" '+x.w+'x'+x.h).join(', ');
(async()=>{const b=await chromium.launch();
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']])for(const [vp,vt] of [[{width:390,height:844},'celular'],[{width:320,height:640},'320px'],[{width:1280,height:800},'desktop']])for(const rm of [false,true]){
  const T=tag+' '+vt+(rm?' reduce':'');const {ctx,p,errs}=await abre(b,route,pre,vp,rm);
  ok(T+': cartão da Forja com o botão dos dias',await p.locator('#fjDaysBtn').count()===1);
  let m=await medir(p);ok(T+': botões do cartão da Forja com 44px de toque (dias era 36px)',m.length>0&&!txt(m),txt(m));
  const h=await p.evaluate(()=>{const b=document.getElementById('fjDaysBtn');return b&&parseFloat(getComputedStyle(b).fontSize);});
  ok(T+': texto dos dias continua do mesmo tamanho',h>=11,String(h));
  await p.evaluate(()=>document.getElementById('fjDaysBtn').click());await p.clock.runFor(500);
  ok(T+': tocar nos dias abre o editor (aria-expanded=true)',await p.evaluate(()=>document.getElementById('fjDaysBtn').getAttribute('aria-expanded')==='true'));
  m=await medir(p);ok(T+': editor aberto também com 44px de toque',!txt(m),txt(m));
  ok(T+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.evaluate(()=>document.getElementById('fjDaysBtn').click());await p.clock.runFor(500);
  ok(T+': tocar de novo fecha o editor',await p.evaluate(()=>document.getElementById('fjDaysBtn').getAttribute('aria-expanded')==='false'));
  const s=await p.evaluate(k=>JSON.parse(localStorage.getItem(k+'-prog')),pre);ok(T+': campo antigo intacto',s.velho==='fica'&&s.log['2026-11-24'].length===1);
  ok(T+': console limpo',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1)});
