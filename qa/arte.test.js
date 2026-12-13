// 🎨 Artes da Torre do Véu e das Crônicas (tools/arte.js): Guardião pintado dentro do mesmo SVG, fundo do andar no painel,
// ilustração do capítulo, 22 imagens servidas e leves. Rode com: python3 -m http.server 8000 & node qa/arte.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'18 a 29'},quests:[{id:'q1',title:'Treino de 20 min',xp:20,stat:'corpo',main:true}]};
const base=x=>Object.assign({log:{'2026-11-24':[{q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},rpg:{cls:{id:'guerreiro',style:'fant',name:'Guerreiro',stat:'corpo'},seen:{foco:1,vendas:1,mente:1,corpo:1}},simple:{off:'2026-11-01'},velho:'fica'},x||{});
async function abre(b,prog,route='comecar/',pre='asc-u',vp){const ctx=await b.newContext({viewport:vp||{width:390,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));
  await p.clock.install({time:new Date('2026-11-26T15:00:00-03:00')});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,k])=>{localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');localStorage.setItem(k+'-tele','{"asked":1}');
    for(const x of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide','ascensao-news'])localStorage.setItem(x,'9');},[CFG,prog,pre]);
  await p.goto(U+route);await p.clock.runFor(3500);
  for(let i=0;i<8;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal:not([hidden]):not(#clsModal) button, #levelup:not([hidden]) #luClose')].find(x=>x.getClientRects().length);if(m){m.click();return 1;}return 0;});if(!n)break;await p.clock.runFor(300);}
  await p.evaluate(()=>{const t=document.querySelector('#tabbar [data-go="foco"]');if(t)t.click();});await p.clock.runFor(500);return {ctx,p,errs};}
const E={q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'x'};
const fs=require('fs'),path=require('path');
(async()=>{const b=await chromium.launch();
const fx=fs.readdirSync(path.join(__dirname,'..','arte')).filter(f=>f.endsWith('.webp'));
// 1.4: + icones.webp (folha de 40 ícones, até 140 KB) e moldura.webp; 1.5: + abertura-logo.webp; 1.6: + icones2.webp (64 ícones, até 170 KB)
ok('41 imagens .webp, nenhuma acima de 60 KB (folhas de ícones até 140/170 KB)',fx.length===41&&fx.every(f=>fs.statSync(path.join(__dirname,'..','arte',f)).size<(f==='icones.webp'?140000:f==='icones2.webp'?170000:60000)),fx.length+'');
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']]){
  const {ctx,p,errs}=await abre(b,base({arena:{fl:40,best:39},gd:{off:1},log:{'2026-11-20':[E],'2026-11-21':[E],'2026-11-22':[E],'2026-11-24':[E]}}),route,pre);
  const st=await Promise.all(fx.map(f=>p.evaluate(u=>fetch(u).then(r=>r.status),'arte/'.replace(/^/,route?'../':'')+f)));
  ok(tag+': as 41 imagens respondem 200',st.every(s=>s===200),st.join(','));
  const a=await p.evaluate(()=>{const p=document.getElementById('arPanel');if(!p)return null;const s=p.querySelector('svg.tbsvg');const im=s&&s.querySelector('image');
    return {c:p.className,bg:p.style.getPropertyValue('--twbg'),vis:!!p.getClientRects().length,svg:s&&s.getAttribute('class'),img:im&&im.getAttribute('href'),old:s&&getComputedStyle(s.querySelector('.tbbody:not(.tbpaint)')||s).opacity};});
  ok(tag+': painel da Torre ganha o fundo do andar',a&&a.vis&&/twart/.test(a.c)&&/arte\/a\d-\w+\.webp/.test(a.bg),JSON.stringify(a));
  ok(tag+': Guardião do andar 40 (Vaelgor) aparece pintado no mesmo SVG, desenho antigo escondido',a&&/tbart/.test(a.svg||'')&&/g40-vaelgor\.webp/.test(a.img||'')&&a.old==='0',JSON.stringify(a));
  await p.evaluate(()=>{const t=document.querySelector('#tabbar [data-go="mais"]');if(t)t.click();});await p.clock.runFor(400);
  const c=await p.evaluate(()=>{const cn=document.getElementById('cnPanel');if(!cn)return null;const im=cn.querySelector('.crart img');return {img:im&&im.getAttribute('src'),lazy:im&&im.loading};});
  ok(tag+': capítulo aberto das Crônicas mostra a ilustração (lazy)',c&&c.img&&/arte\/(h-|torre)/.test(c.img)&&c.lazy==='lazy',JSON.stringify(c));
  await p.clock.runFor(1500);
  ok(tag+': sem erros na página',errs.length===0,errs.join(' | '));
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(f?f+' FALHA(S)':'TUDO OK');process.exit(f?1:0);})();
