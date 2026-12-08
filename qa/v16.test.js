// 💠 Ascension 1.6 (tools/v16.*): ícones próprios em todo o app. Emoji conhecido em qualquer texto vira ícone pintado;
// o emoji fica dentro do ícone (texto da página igual). Folha 2: arte/icones2.webp (64 ícones, 8x8).
// Rode com: python3 -m http.server 8000 & node qa/v16.test.js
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
const sz=fs.statSync(path.join(__dirname,'..','arte','icones2.webp')).size;ok('folha 2 de ícones existe e é leve (até 170 KB)',sz>20000&&sz<170000,sz+'');
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']]){
  let {ctx,p,errs}=await abre(b,base({arena:{fl:12,best:11}}),route,pre);
  const M=await p.evaluate(()=>({k:v16QA.keys.length,bad:Object.values(v16QA.map).filter(v=>v[0]!=='@'&&!v16QA.keys.includes(v)),n:document.querySelectorAll('.v16ic').length,n14:document.querySelectorAll('.v14ic').length}));
  ok(tag+': 64 ícones na folha 2 e todo emoji do mapa aponta para um ícone que existe',M.k===64&&M.bad.length===0,JSON.stringify(M.bad));
  ok(tag+': Hoje mostra ícones próprios fora dos títulos',M.n>=5,M.n+'');
  const T=await p.evaluate(()=>{const s=[...document.querySelectorAll('.v16ic')].find(x=>x.getClientRects().length&&x.getBoundingClientRect().width>0);return s&&{txt:s.textContent,w:s.getBoundingClientRect().width,col:getComputedStyle(s).color,bg:getComputedStyle(s).backgroundImage};});
  ok(tag+': o emoji continua dentro do ícone, invisível, e o ícone tem tamanho de letra',T&&T.txt.length>0&&T.w>=12&&T.w<=40&&/rgba\(0, 0, 0, 0\)|transparent/.test(T.col)&&/icones2\.webp/.test(T.bg),JSON.stringify(T));
  // texto novo depois de pronto (aviso, render) também ganha ícone
  const nv=await p.evaluate(async()=>{const d=document.createElement('div');d.id='qa16';d.textContent='Teste 🔒 trancado e 🔥 aceso';document.querySelector('.wrap').append(d);await new Promise(r=>setTimeout(r,120));
    const r={ic:d.querySelectorAll('.v16ic,.v14ic').length,txt:d.textContent};d.remove();return r;});
  ok(tag+': texto que aparece depois também ganha ícone (folha 1 e 2), sem mudar o texto',nv.ic===2&&nv.txt==='Teste 🔒 trancado e 🔥 aceso',JSON.stringify(nv));
  const sk=await p.evaluate(async()=>{const i=document.createElement('input');i.value='🔒';const t=document.createElement('textarea');t.value='🔥';document.querySelector('.wrap').append(i,t);await new Promise(r=>setTimeout(r,120));const r=i.value+t.value;i.remove();t.remove();return r;});
  ok(tag+': campos de texto ficam intocados',sk==='🔒🔥',sk);
  const un=await p.evaluate(()=>v16QA.find('🦄'));ok(tag+': emoji sem ícone fica como está',un===null);
  for(const tab of ['foco','prog','amigos','mais']){await p.evaluate(t=>{const x=document.querySelector('#tabbar [data-go="'+t+'"]');if(x)x.click();},tab);await p.waitForTimeout(500);}
  ok(tag+': as abas trocam sem erro e seguem com ícones',await p.evaluate(()=>document.querySelectorAll('.v16ic').length)>=5);
  ok(tag+': sem erros na página',errs.length===0,errs.join(' | '));await ctx.close();
  ({ctx,p,errs}=await abre(b,base(),route,pre,{width:320,height:640}));
  ok(tag+': 320 px sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=322));await ctx.close();
}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(f?f+' FALHA(S)':'TUDO OK');process.exit(f?1:0);})();
