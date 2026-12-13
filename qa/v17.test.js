// ⚔ Ascension 1.7 (tools/v17.*): luta do Véu em 3D. Palco com profundidade (chão de runas, Guardião, herói em cena, brasas),
// golpes animados, números de dano, crítico com tranco de câmera, vitória estilhaça. Só desenha: a regra da luta não muda.
// Rode com: python3 -m http.server 8000 & node qa/v17.test.js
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
const P=()=>base({arena:{fl:12,best:11},log:{'2026-12-08':[{q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'x'}]}});
async function luta(p){await p.evaluate(()=>document.querySelector('#tabbar [data-go="prog"]').click());await p.waitForTimeout(500);
  return p.evaluate(()=>{const g=document.getElementById('arGo');if(!g)return false;g.click();return !!document.getElementById('arModal');});}
(async()=>{const b=await chromium.launch();
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']]){
  let {ctx,p,errs}=await abre(b,P(),route,pre);
  ok(tag+': a luta abre',await luta(p));await p.waitForTimeout(400);
  const S=await p.evaluate(()=>{const s=document.querySelector('#arModal .v17scene');return s&&{foe:!!s.querySelector('.v17foe>#arStage'),hero:!!s.querySelector('.v17hero svg,.v17hero img'),emb:s.querySelectorAll('.v17embers>i').length,floor:!!s.querySelector('.v17floor .v17rune'),
    persp:getComputedStyle(s).perspective,h:s.getBoundingClientRect().height};});
  ok(tag+': palco 3D com chão de runas, Guardião, herói e brasas',S&&S.foe&&S.hero&&S.emb===14&&S.floor&&S.persp!=='none'&&S.h>=200,JSON.stringify(S));
  await p.evaluate(()=>document.querySelector('#arActs [data-k="g"]').click());await p.waitForTimeout(450);
  const G=await p.evaluate(()=>({lunge:!!document.querySelector('.v17hero.v17lunge'),fx:document.querySelectorAll('.v17fx>*').length,roll:document.getElementById('arRoll').textContent}));
  ok(tag+': Golpe tem corpo (herói avança, corte ou número de dano na cena)',G.lunge&&G.fx>=1&&/Golpe/.test(G.roll),JSON.stringify(G));
  await p.waitForTimeout(2300);
  const T=await p.evaluate(()=>({btn:[...document.querySelectorAll('#arActs .aract')].some(b=>!b.disabled),over:!!document.querySelector('.arres'),left:document.querySelectorAll('.v17fx>*').length}));
  ok(tag+': o turno do inimigo volta e os botões liberam (ou a luta acaba)',T.btn||T.over,JSON.stringify(T));
  ok(tag+': efeitos se limpam sozinhos',T.left===0,T.left+'');
  const W=await p.evaluate(async()=>{v17QA.win();await new Promise(r=>setTimeout(r,100));return {sh:document.querySelectorAll('.v17shard').length,br:!!document.querySelector('.v17foe.v17broken')};});
  ok(tag+': vitória estilhaça o Guardião em 9 pedaços',W.sh===9&&W.br,JSON.stringify(W));
  ok(tag+': sem erros na página',errs.length===0,errs.join(' | '));await ctx.close();
  // reduzir movimento: palco aparece, mas sem animação nem números voando
  const c2=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});await c2.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});try{sessionStorage.setItem('asc-splash','1')}catch(e){}});
  const q=await c2.newPage();await c2.route(/fonts|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));await q.goto(U+'privacidade/');
  await q.evaluate(([c,o,k])=>{localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');localStorage.setItem(k+'-tele','{"asked":1}');for(const x of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide','ascensao-news'])localStorage.setItem(x,'9');},[CFG,P(),pre]);
  await q.goto(U+route);await q.waitForTimeout(1600);await q.evaluate(()=>{const s=document.getElementById('smSheet');if(s)s.hidden=true;});await luta(q);await q.waitForTimeout(300);
  await q.evaluate(()=>document.querySelector('#arActs [data-k="g"]').click());await q.waitForTimeout(300);
  ok(tag+': com "reduzir movimento" nada voa nem pula',await q.evaluate(()=>document.querySelectorAll('.v17fx>*').length===0&&!document.querySelector('.v17lunge')));await c2.close();
  ({ctx,p,errs}=await abre(b,P(),route,pre,{width:320,height:640}));await luta(p);await p.waitForTimeout(300);
  ok(tag+': 320 px sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=322));await ctx.close();
}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(f?f+' FALHA(S)':'TUDO OK');process.exit(f?1:0);})();
