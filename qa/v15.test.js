// 🎭 Ascension 1.5 (tools/v15.*): retratos pintados do herói (Adapta ONE). 24 retratos em 6 linhagens, 6 livres,
// o resto ganho por nível/sequência/Torre e guardado para sempre em prog.avatar.ptu; escolha em prog.avatar.pt.
// Rode com: python3 -m http.server 8000 & node qa/v15.test.js
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',quests:[{id:'q1',title:'Treino de 20 min',xp:20,stat:'corpo',main:true}]};
const base=x=>Object.assign({log:{'2026-11-24':[{q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},
  rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'},seen:{foco:1,vendas:1,mente:1,corpo:1},cg:1},avatar:{ok:1},avAsk:1,simple:{off:'2026-11-01'}},x||{});
async function abre(b,prog,route,pre,vp){const ctx=await b.newContext({viewport:vp||{width:390,height:844}});
  await ctx.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});try{sessionStorage.setItem('asc-splash','1')}catch(e){}});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,k])=>{localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');localStorage.setItem(k+'-tele','{"asked":1}');
    for(const x of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide','ascensao-news'])localStorage.setItem(x,'9');},[CFG,prog,pre]);
  await p.goto(U+route);await p.waitForTimeout(1600);await p.evaluate(()=>{const s=document.getElementById('smSheet');if(s)s.hidden=true;});return {ctx,p,errs};}
(async()=>{const b=await chromium.launch();
const fx=fs.readdirSync(path.join(__dirname,'..','arte','rt')).filter(f=>f.endsWith('.webp'));
ok('24 retratos .webp, todos abaixo de 30 KB',fx.length===24&&fx.every(f=>fs.statSync(path.join(__dirname,'..','arte','rt',f)).size<30000),fx.length+'');
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']]){
  let {ctx,p,errs}=await abre(b,base(),route,pre);
  const L=await p.evaluate(()=>({n:v15QA.list.length,free:v15QA.list.filter(x=>!x[3]).length,lin:new Set(v15QA.list.map(x=>x[2])).size}));
  ok(tag+': 24 retratos, 6 linhagens, 6 livres',L.n===24&&L.free===6&&L.lin===6,JSON.stringify(L));
  ok(tag+': sem retrato escolhido, o herói usa o avatar montável',await p.evaluate(()=>!!document.querySelector('#heroAv .hav svg')&&!document.querySelector('#heroAv img.v15pt')));
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="prog"]').click());await p.waitForTimeout(400);
  const bt=p.locator('#avPanel .v15btn');ok(tag+': botão "Retratos" na ficha do avatar',await bt.count()===1);
  await p.evaluate(()=>document.querySelector('#avPanel .v15btn').click());await p.waitForTimeout(400);
  const G=await p.evaluate(()=>{const g=document.querySelector('.v15gal');return g&&{opts:g.querySelectorAll('.v15opt').length,lock:g.querySelectorAll('.v15opt.lock').length,on:!!g.querySelector('.v15mk.on'),cnt:g.querySelector('.v15cnt').textContent};});
  ok(tag+': galeria com montável + 24, bloqueados marcados',G&&G.opts===25&&G.lock>=15&&G.on,JSON.stringify(G));
  const lk=await p.evaluate(()=>{const b=[...document.querySelectorAll('.v15opt.lock')][0];return b&&{dis:b.disabled,t:b.textContent};});
  ok(tag+': bloqueado não escolhe e diz como ganhar',lk&&lk.dis&&/🔒 (Nível|\d+ dias|Andar)/.test(lk.t),JSON.stringify(lk));
  await p.evaluate(()=>document.querySelector('.v15opt:not(.lock):not(.v15mk)').click());await p.waitForTimeout(300);
  const S=await p.evaluate(k=>{const o=JSON.parse(localStorage.getItem(k+'-prog'));return {pt:o.avatar&&o.avatar.pt,hero:!!document.querySelector('#heroAv img.v15pt'),pv:!!document.querySelector('#avPanel img.v15pt')};},pre);
  ok(tag+': escolher retrato grava e aparece no herói e na ficha',S.pt==='h1'&&S.hero&&S.pv,JSON.stringify(S));
  await p.evaluate(()=>document.querySelector('.v15mk').click());await p.waitForTimeout(300);
  ok(tag+': voltar ao montável funciona',await p.evaluate(k=>{const o=JSON.parse(localStorage.getItem(k+'-prog'));return !o.avatar.pt&&!!document.querySelector('#heroAv .hav svg');},pre));
  await p.evaluate(()=>document.querySelector('.v15gal').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})));await p.waitForTimeout(300);ok(tag+': Esc fecha a galeria',await p.evaluate(()=>!document.querySelector('.v15gal')));
  ok(tag+': sem erros',errs.length===0,errs.join(' | '));await ctx.close();
  // ganhos: nível alto + Torre 40 + bloqueado escolhido à força não vale
  ({ctx,p,errs}=await abre(b,base({arena:{fl:41,best:40},avatar:{ok:1,pt:'s4'}}),route,pre));
  const W=await p.evaluate(k=>{const o=JSON.parse(localStorage.getItem(k+'-prog'));return {u:o.avatar.ptu||[],hero:!!document.querySelector('#heroAv img.v15pt')};},pre);
  ok(tag+': Torre 40 libera os retratos de andar 10, 20 e 40 e guarda',['a4','h4','e4'].every(x=>W.u.includes(x))&&!W.u.includes('p4'),JSON.stringify(W));
  ok(tag+': retrato bloqueado gravado na mão não aparece (volta ao montável)',!W.hero,JSON.stringify(W));
  ok(tag+': aviso de retrato novo',await p.evaluate(()=>v15QA.last().length>=3));
  await ctx.close();
  ({ctx,p,errs}=await abre(b,base({avatar:{ok:1,pt:'e1'}}),route,pre,{width:320,height:640}));
  ok(tag+': 320 px sem rolagem lateral (com retrato)',await p.evaluate(()=>document.documentElement.scrollWidth<=320));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(f?f+' FALHA(S)':'TUDO OK');process.exit(f?1:0);})();
