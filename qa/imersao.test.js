// ✨ Imersão (tools/imersao.js): céu vivo pela hora do dia, Torre viva e entrada do Guardião (só com movimento ligado).
// Rode com: python3 -m http.server 8000 & node qa/imersao.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'18 a 29'},quests:[{id:'q1',title:'Treino de 20 min',xp:20,stat:'corpo',main:true}]};
const base=x=>Object.assign({log:{'2026-11-24':[{q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},rpg:{cls:{id:'guerreiro',style:'fant',name:'Guerreiro',stat:'corpo'},seen:{foco:1,vendas:1,mente:1,corpo:1}},simple:{off:'2026-11-01'},velho:'fica'},x||{});
async function abre(b,prog,route='comecar/',pre='asc-u',vp,rm){const ctx=await b.newContext({viewport:vp||{width:390,height:844},reducedMotion:rm?'reduce':'no-preference'});await ctx.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false})});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));
  await p.clock.install({time:new Date('2026-11-26T15:00:00-03:00')});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,k])=>{localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');localStorage.setItem(k+'-tele','{"asked":1}');
    for(const x of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide','ascensao-news'])localStorage.setItem(x,'9');},[CFG,prog,pre]);
  await p.goto(U+route);await p.clock.runFor(3500);
  for(let i=0;i<8;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal:not([hidden]):not(#clsModal) button, #levelup:not([hidden]) #luClose')].find(x=>x.getClientRects().length);if(m){m.click();return 1;}return 0;});if(!n)break;await p.clock.runFor(300);}
  await p.evaluate(()=>{const t=document.querySelector('#tabbar [data-go="foco"]');if(t)t.click();});await p.clock.runFor(500);return {ctx,p,errs};}

const P=()=>base({arena:{fl:40,best:39}});
const luta=p=>p.evaluate(()=>{const s=document.getElementById('smSheet');if(s)s.hidden=true;document.getElementById('arGo').click();});
(async()=>{const b=await chromium.launch();
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']]){
  let {ctx,p,errs}=await abre(b,P(),route,pre);
  const F=await p.evaluate(()=>({f:[3,6,12,18,22].map(h=>imQA.fase(h)),cur:document.documentElement.dataset.fase,exp:imQA.fase(new Date().getHours()),n:document.querySelectorAll('#imCeu .imember').length,z:getComputedStyle(document.getElementById('imCeu')).zIndex,pe:getComputedStyle(document.getElementById('imCeu')).pointerEvents}));
  ok(tag+': fases do dia (noite, aurora, dia, entardecer, noite)',F.f.join()==='noite,aurora,dia,tarde,noite',JSON.stringify(F));
  ok(tag+': céu vivo atrás do app, sem pegar toque (fase da hora do aparelho)',F.cur===F.exp&&F.n===9&&F.z==='-1'&&F.pe==='none',JSON.stringify(F));
  const T=await p.evaluate(()=>{const p=document.getElementById('arPanel'),l=p&&p.querySelector(':scope>.twlive .twlbg');return {viva:p&&p.classList.contains('twviva'),bg:l&&l.style.backgroundImage,an:l&&getComputedStyle(l).animationName};});
  ok(tag+': Torre viva: fundo do andar em camada própria que respira',T.viva&&/arte\/a\d-\w+\.webp/.test(T.bg||'')&&T.an==='twBreath',JSON.stringify(T));
  await luta(p);await p.clock.runFor(300);
  const I=await p.evaluate(()=>{const o=document.querySelector('#arModal .imintro');return o&&{img:o.querySelector('img').getAttribute('src'),t:o.textContent};});
  ok(tag+': entrada do Guardião (arte, andar e nome)',I&&/g40-vaelgor\.webp/.test(I.img)&&/ANDAR 40/.test(I.t)&&/Vaelgor/.test(I.t),JSON.stringify(I));
  await p.clock.runFor(2500);
  ok(tag+': a entrada some sozinha e a luta fica livre',await p.evaluate(()=>!document.querySelector('.imintro')&&!!document.getElementById('arModal')));
  ok(tag+': sem erros na página',errs.length===0,errs.join(' | '));await ctx.close();
  ({ctx,p,errs}=await abre(b,P(),route,pre,null,true));
  await luta(p);await p.clock.runFor(300);
  const R2=await p.evaluate(()=>({intro:!!document.querySelector('.imintro'),an:getComputedStyle(document.querySelector('#imCeu .immist')).animationName,em:getComputedStyle(document.querySelector('#imCeu .imember')).display}));
  ok(tag+': com "reduzir movimento": sem entrada, céu parado',!R2.intro&&R2.an==='none'&&R2.em==='none',JSON.stringify(R2));
  await ctx.close();
  ({ctx,p,errs}=await abre(b,P(),route,pre,{width:320,height:640}));
  ok(tag+': 320 px sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=320));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(f?f+' FALHA(S)':'TUDO OK');process.exit(f?1:0);})();
