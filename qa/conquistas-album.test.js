// Conquistas em faixas + Álbum por marcos (tools/conq.*, pedido do JV 05/12): ~50 conquistas em faixas com barra de progresso,
// "perto de conquistar" no topo, desbloqueio em lote (XP fixo, "ach:<id>"), álbum com páginas por faixa, silhueta na vazia,
// raridade, +50 Ouro por página completa (uma vez), Diário com as figurinhas coladas à mão, Lendárias só 18+, Guilda some até 13.
// Rode com: python3 -m http.server 8000 & node qa/conquistas-album.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG=age=>({version:3,name:'Teste',startDate:'2026-11-01',profile:{age},quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true}]});
const D=n=>{const d=new Date('2026-12-04T12:00:00');d.setDate(d.getDate()-n);return d.toISOString().slice(0,10);};
const LOG=()=>{const o={};for(let i=0;i<4;i++)o[D(i)]=[{q:'q1',xp:10},{q:'foco:'+i,xp:5}];o[D(0)].push({q:'dun:2026-11-30',xp:20});return o;};
const P=(x={})=>Object.assign({log:LOG(),extra:{},velho:'fica',rpg:{cls:{id:'mago',style:'fant',name:'Mago'},spent:0},arena:{fl:13,best:12,w:12,l:2,day:{}},
  chest:{got:{[D(1)]:1,[D(2)]:1},roll:{},frames:[],titles:[]},mural:{stk:{'2026-11-25':[{q:'Ler',e:'🔥'}]}},ouroX:{t0:'2026-11-01',d:{},got:{},buy:{},h:[],mig:{d:'2026-11-01',c:0}}},x);
const LS=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
async function shut(p){const t=[];for(let i=0;i<12;i++){const x=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal')].find(x=>!x.hidden&&x.getClientRects().length);if(!m)return null;const t=m.textContent.slice(0,80);const b=m.querySelector('button.go')||m.querySelector('button');if(b)b.click();else m.parentNode.removeChild(m);return t;});if(x==null)break;t.push(x);await p.waitForTimeout(150);}return t;}
(async()=>{const b=await chromium.launch();
async function open(route,pre,age,prog,o={}){const ctx=await b.newContext({viewport:o.vp||{width:390,height:844},reducedMotion:o.rm||'no-preference',serviceWorkers:'block'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.route('**/missoes-lendarias.json',r=>r.fulfill({status:404,body:''}));
  await p.clock.install({time:new Date('2026-12-04T20:00:00')});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');},[CFG(age),prog,pre]);
  await p.goto(U+route);await p.waitForTimeout(1600);await shut(p);await p.waitForTimeout(900);await shut(p);
  await p.evaluate(()=>{const b=document.querySelector('#tabbar [data-go="prog"]');if(b)b.click();});await p.waitForTimeout(300);
  await p.evaluate(()=>{for(const s of [document.getElementById('achList').closest('section'),document.getElementById('muAlbum')])if(s&&s._fset)s._fset(true);});await p.waitForTimeout(200);
  return {ctx,p,errs};}
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']]){const tag=route?'/comecar/':'/';
  let {ctx,p,errs}=await open(route,pre,'adult',P());
  let st=await LS(p,pre+'-prog');
  const n=await p.evaluate(()=>document.getElementById('achCount').textContent);
  ok(tag+' conquistas: pelo menos 45 no total (antes 9-10)',+n.split('/')[1]>=45,n);
  ok(tag+' 1ª abertura: o que já estava cumprido entra como "antes" (Torre 5 e 10, 3 dias seguidos, masmorra)',['cq_t5','cq_t10','cq_s3','cq_m1'].every(id=>st.ach&&st.ach[id]==='antes'),JSON.stringify(st.ach));
  ok(tag+' sem XP retroativo: o log antigo não ganha "ach:cq_*"',!Object.values(st.log).flat().some(e=>/^ach:cq_/.test(e.q)));
  ok(tag+' ainda não: Acima das nuvens (Torre 25)',!st.ach.cq_t25);
  const near=await p.evaluate(()=>{const n=document.querySelector('#achList .cqnear');return n?[...n.querySelectorAll('.cqnr')].map(r=>r.textContent):[];});
  ok(tag+' "Perto de conquistar": 3 metas com barra',near.length===3&&(await p.locator('#achList .cqnear .cqbar').count())===3,JSON.stringify(near));
  const fx=await p.$$eval('#achList .cqfx',d=>d.map(x=>x.dataset.f));
  ok(tag+' faixas: Sequência, Torre, Foco, Forja, Masmorra e Lendárias (18+)',['seq','torre','foco','forja','dun','lend'].every(f=>fx.includes(f)),fx.join());
  await p.evaluate(()=>{document.querySelector('#achList .cqfx[data-f="torre"]').open=true;});
  ok(tag+' conquista trancada mostra o progresso (12/25)',/12\/25/.test(await p.textContent('#achList .cqfx[data-f="torre"]')));
  // álbum
  const alb=await p.textContent('#muAlbum');
  ok(tag+' álbum: contador de figurinhas e prêmio por página anunciado',/\d+\/\d+/.test(await p.textContent('#muAlbum .qhead'))&&/\+50/.test(alb));
  await p.evaluate(()=>{const b=[...document.querySelectorAll('#muAlbum .cqpg')].find(x=>/Torre/.test(x.textContent));b.click();});await p.waitForTimeout(200);
  const sl=await p.$$eval('#muAlbum .cqslot',s=>s.map(x=>({on:x.classList.contains('on'),r:x.className.match(/r(\d)/)[1],t:x.textContent})));
  ok(tag+' página Torre: 5 figurinhas, 2 coladas e 3 em silhueta "???"',sl.length===5&&sl.filter(x=>x.on).length===2&&sl.filter(x=>!x.on).every(x=>/\?\?\?/.test(x.t)),JSON.stringify(sl));
  ok(tag+' raridade: Topo da Torre é Lendária (4)',sl[4]&&sl[4].r==='4');
  await p.evaluate(()=>{const b=[...document.querySelectorAll('#muAlbum .cqpg')].find(x=>/Diário/.test(x.textContent));b.click();});await p.waitForTimeout(200);
  ok(tag+' Diário guarda a figurinha colada à mão (25/11 🔥)',/25\/11/.test(await p.textContent('#muAlbum'))&&/🔥/.test(await p.textContent('#muAlbum .cqdiary')));
  ok(tag+' dados antigos intactos',st.velho==='fica'&&st.mural.stk['2026-11-25'][0].e==='🔥');
  // conquista nova depois da 1ª abertura: XP fixo entra como "ach:<id>", uma vez, e a figurinha ganha o selo NOVA
  await p.evaluate(k=>{const o=JSON.parse(localStorage.getItem(k));o.arena.best=25;localStorage.setItem(k,JSON.stringify(o));},pre+'-prog');
  await p.reload();await p.waitForTimeout(1600);await shut(p);await p.waitForTimeout(1000);await shut(p);st=await LS(p,pre+'-prog');
  ok(tag+' nova: Acima das nuvens (Torre 25) com +80 XP, uma vez',st.ach.cq_t25&&st.ach.cq_t25!=='antes'&&Object.values(st.log).flat().filter(e=>e.q==='ach:cq_t25').length===1&&Object.values(st.log).flat().find(e=>e.q==='ach:cq_t25').xp===80,JSON.stringify(st.ach));
  await p.evaluate(()=>{const b=document.querySelector('#tabbar [data-go="prog"]');if(b)b.click();});await p.waitForTimeout(300);
  ok(tag+' álbum mostra "1 nova" no topo',/1 nova/.test(await p.textContent('#muAlbum .qhead')));
  ok(tag+' sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  ok(tag+' console limpo',!errs.length,errs.join(' | '));await ctx.close();
  // página completa: Baú (7 e 30 baús) -> +50 Ouro uma vez
  {const got={};for(let i=0;i<30;i++)got[D(i+1)]=1;({ctx,p,errs}=await open(route,pre,'adult',P({chest:{got,roll:{},frames:[],titles:[]}})));await p.waitForTimeout(1200);await shut(p);
   st=await LS(p,pre+'-prog');ok(tag+' página Baú completa: +50 de Ouro (alb:bau)',!!st.ouroX.got['alb:bau']&&st.ouroX.h.some(h=>h.v===50&&/álbum/.test(h.w)),JSON.stringify(st.ouroX.h));
   const o1=st.ouro;await p.reload();await p.waitForTimeout(2500);await shut(p);st=await LS(p,pre+'-prog');
   ok(tag+' recarregar não paga a página de novo',st.ouroX.h.filter(h=>/álbum/.test(h.w)).length===1,JSON.stringify(st.ouroX.h));await ctx.close();}
  // idade: Lendárias só 18+; Guilda some até 13
  ({ctx,p}=await open(route,pre,'teen',P()));let f=await p.$$eval('#achList .cqfx',d=>d.map(x=>x.dataset.f));
  ok(tag+' 14-17: sem a faixa Lendárias',!f.includes('lend')&&f.includes('guilda'),f.join());await ctx.close();
  ({ctx,p}=await open(route,pre,'kid',P()));f=await p.$$eval('#achList .cqfx',d=>d.map(x=>x.dataset.f));
  ok(tag+' até 13: sem Lendárias e sem Guilda',!f.includes('lend')&&!f.includes('guilda'),f.join());await ctx.close();}
const fs=require('fs');const src=fs.readFileSync(__dirname+'/../tools/conq.js','utf8');
ok('conq.js: nada aleatório nem dinheiro',!/Math\.random|getRandomValues|R\$|Pix/.test(src));
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
