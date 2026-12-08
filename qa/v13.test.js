// 🚀 Ascension 1.3 (tools/v13.*, simple.js, acabamento.css): abertura com a Torre, transição de aba, Hoje enxuta (painéis viram linha),
// Torre compacta, retrato da classe no herói e na galeria. Rode com: python3 -m http.server 8000 & node qa/v13.test.js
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


const P=()=>base({arena:{fl:12,best:11},rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'},seen:{foco:1,vendas:1,mente:1,corpo:1},cg:1},avatar:{ok:1},avAsk:1});
(async()=>{const b=await chromium.launch();
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']]){
  // abertura: aparece 1x por sessão e some sozinha
  const ctx0=await b.newContext({viewport:{width:390,height:844}});await ctx0.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false})});
  const q=await ctx0.newPage();await ctx0.route(/fonts|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));await q.clock.install({time:new Date('2026-11-26T15:00:00-03:00')});
  await q.goto(U+'privacidade/');await q.evaluate(([c,o,k])=>{localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');},[CFG,P(),pre]);
  await q.goto(U+route);await q.clock.runFor(200);
  const sp=await q.evaluate(()=>{const s=document.getElementById('v13Splash');return s&&{t:s.textContent,bg:s.querySelector('.v13bg').style.backgroundImage};});
  ok(tag+': abertura com a Torre e o nome do app',sp&&/ASCENSION/.test(sp.t)&&/torre\.webp/.test(sp.bg),JSON.stringify(sp));
  await q.clock.runFor(2600);ok(tag+': abertura some sozinha',await q.evaluate(()=>!document.getElementById('v13Splash')));
  await q.reload();await q.clock.runFor(200);ok(tag+': abertura não repete na mesma sessão',await q.evaluate(()=>!document.getElementById('v13Splash')));await ctx0.close();
  let {ctx,p,errs}=await abre(b,P(),route,pre,null,true);
  ok(tag+': com "reduzir movimento" não tem abertura',await p.evaluate(()=>!document.getElementById('v13Splash')));await ctx.close();
  ({ctx,p,errs}=await abre(b,P(),route,pre));
  await p.evaluate(()=>{const s=document.getElementById('smSheet');if(s)s.hidden=true;document.querySelector('#tabbar [data-go="hoje"]').click();});await p.clock.runFor(400);
  const H=await p.evaluate(()=>{const f=id=>{const e=document.getElementById(id);return e?(e.classList.contains('fold')&&!e.classList.contains('open')?'linha':'aberto'):'-';};
    return {zap:f('zapPanel'),corpo:f('cpPanel'),quadro:f('mqPanel'),forja:f('fjCard'),corr:f('chPanel'),quests:!!document.querySelector('#quests')&&document.querySelector('#quests').getClientRects().length>0};});
  ok(tag+': Hoje enxuta: painéis extras viram linha, tarefas ficam abertas',['zap','corpo','quadro','forja','corr'].every(k=>H[k]!=='aberto')&&H.quests,JSON.stringify(H));
  const hero=await p.evaluate(()=>{const a=document.querySelector('.v13hero>.v13heroart');return a&&{bg:a.style.backgroundImage,h:a.getBoundingClientRect().height};});
  ok(tag+': cartão do herói com o retrato da classe (Mago)',hero&&/c-mago\.webp/.test(hero.bg)&&hero.h>100,JSON.stringify(hero));
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="foco"]').click());await p.clock.runFor(50);
  ok(tag+': troca de aba com transição',await p.evaluate(()=>document.body.classList.contains('v13tab')));
  await p.clock.runFor(900);ok(tag+': transição termina',await p.evaluate(()=>!document.body.classList.contains('v13tab')));
  const T=await p.evaluate(()=>{const d=document.querySelector('#arPanel>details.v13more');return d&&{open:d.open,vault:!!d.querySelector('.twvault'),vis:d.querySelector('.twvault').checkVisibility(),go:!!document.querySelector('#arPanel>#arGo')};});
  ok(tag+': Torre compacta: relicário e engrenagem em "Ver detalhes", Lutar à vista',T&&!T.open&&T.vault&&!T.vis&&T.go,JSON.stringify(T));
  await p.evaluate(()=>{document.querySelector('#arPanel>details.v13more>summary').click();});await p.clock.runFor(200);
  ok(tag+': "Ver detalhes" abre e continua aberto depois de redesenhar',await p.evaluate(()=>{const d=document.querySelector('#arPanel>details.v13more');const v=d.open&&d.querySelector('.twvault').checkVisibility();try{arUI();}catch(e){}return v&&document.querySelector('#arPanel>details.v13more').open;}));
  ok(tag+': sem erros na página',errs.length===0,errs.join(' | '));await ctx.close();
  ({ctx,p,errs}=await abre(b,P(),route,pre,{width:320,height:640}));
  ok(tag+': 320 px sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=320));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(f?f+' FALHA(S)':'TUDO OK');process.exit(f?1:0);})();
