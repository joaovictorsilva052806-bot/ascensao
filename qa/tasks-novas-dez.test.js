// 3 tasks pagas novas nas Tasks Lendárias (dez/2026): PiniOn (4ª a se revelar: paga por Pix, sem inglês) (missões no mercado e pesquisas, Pix),
// DogHero (passear/hospedar pets) e Superprof (aula particular). Só 18+, link oficial em https, aviso de golpe,
// 3 passos, seladas até as anteriores serem feitas. Rode com: python3 -m http.server 8000 & node qa/tasks-novas-dez.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const OLD=['desapega','cashback','mpago','prolific','inter','meliuz','outlier','yougov','userlytics','freelas','motorista','dataann','clickworker','appen','fiverr','banco','sofisa','stock'];
const NEW={afiliado:['Shopee Afiliados','https://affiliate.shopee.com.br/'],pet:['DogHero','https://www.doghero.com.br/seja-heroi-doghero'],aula:['Superprof','https://www.superprof.com.br/dar-aulas-particulares/']};
const CFG=age=>({version:3,name:'Teste',startDate:'2026-11-01',profile:{age},quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true}]});
const ORD=['desapega','cashback','mpago','pinion','prolific','afiliado','inter','meliuz','outlier','yougov','userlytics','freelas','motorista','dataann','clickworker','appen','fiverr','banco','sofisa','stock'];
const tp=n=>{const o={};ORD.slice(0,n).forEach(id=>o[id]={s:{0:'2026-11-20',1:'2026-11-20',2:'2026-11-20'},f:'2026-11-20'});return o;};
async function shut(p){for(let i=0;i<8;i++){const x=await p.evaluate(()=>{const m=document.querySelector('.sysmodal');if(!m)return null;const b=m.querySelector('button.go');if(b)b.click();else m.remove();return 1;});if(x==null)break;await p.waitForTimeout(120);}}
(async()=>{const b=await chromium.launch();
async function open(route,pre,age,done){const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});const p=await ctx.newPage();const errs=[];
  await ctx.route(/fonts/,r=>r.abort());await p.route('**/missoes-lendarias.json',r=>r.fulfill({status:404,body:''}));
  p.on('pageerror',e=>errs.push(e.message));
  await p.clock.install({time:new Date('2026-11-29T10:00:00')});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');},[CFG(age),{log:{'2026-11-28':[{q:'q1',xp:10}]},tp:done,extra:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'},spent:0}},pre]);
  await p.goto(U+route);await p.waitForTimeout(1400);await shut(p);
  await p.evaluate(()=>{const b=document.querySelector('#tabbar [data-go="lenda"]');if(b)b.click();});await p.waitForTimeout(400);return {ctx,p,errs};}
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']]){const tag=route?'/comecar/':'/';
  {const {ctx,p}=await open(route,pre,'adult',tp(0));
   const seen=await p.evaluate(()=>[...document.querySelectorAll('#tpPanel .tpm[data-tp]')].map(e=>e.dataset.tp));
   ok(tag+' 18+ no início: as novas ficam seladas',!seen.some(x=>['pet','aula','afiliado'].includes(x)),seen.join(','));
   await ctx.close();}
  {const {ctx,p}=await open(route,pre,'adult',tp(3));const c=p.locator('#tpPanel .tpm[data-tp="pinion"]');ok(tag+' PiniOn é a 4ª a se revelar (depois de 3 feitas)',(await c.count())===1);
   if(await c.count()){await c.evaluate(e=>e.open=true);const t=await c.textContent();const h=await c.evaluate(e=>[...e.querySelectorAll('a[href]')].map(a=>a.href));ok(tag+' PiniOn: link oficial e aviso de golpe',h.includes('https://pinion.app/')&&/é golpe/.test(t),h.join(','));}
   const seals=await p.locator('#tpPanel .tpseal').count(),cards=await p.locator('#tpPanel .ldtier .tpm[data-tp]').count();ok(tag+' v2.0: cartas + seladas = 33 (22 tasks + 4 degraus do Mercador + 8 do Editor de Reels e da Pré-venda - Afiliado antigo)',seals+cards===33&&seals>0,seals+'+'+cards);await ctx.close();}
  {const {ctx,p,errs}=await open(route,pre,'adult',tp(20));
   for(const [id,[nm,url]] of Object.entries(NEW)){
     const c=p.locator(`#tpPanel .tpm[data-tp="${id}"]`);const n=await c.count();ok(tag+' '+nm+': revelada depois das 20',n===1);if(!n)continue;
     await c.evaluate(e=>e.open=true);await p.waitForTimeout(150);const t=await c.textContent();
     const hrefs=await c.evaluate(e=>[...e.querySelectorAll('a[href]')].map(a=>({h:a.href,t:a.target,r:a.rel})));
     ok(tag+' '+nm+': link oficial em https',hrefs.some(a=>a.h===url),JSON.stringify(hrefs));
     ok(tag+' '+nm+': aviso de golpe',/Se pedirem taxa, depósito ou "kit", é golpe|Grátis para entrar: quem cobra/.test(t));
     if(id==='afiliado')ok(tag+' afiliado: pede #publi e proíbe envio em massa',/#publi/.test(t)&&/em massa/.test(t));
     ok(tag+' '+nm+': 3 passos',(await c.locator('.tpbtn[data-i]').count()||await c.locator('li').count())>=3);}
   ok(tag+' sem erro de JS (18+)',!errs.length,errs.join(' | '));await ctx.close();}
  {const {ctx,p}=await open(route,pre,'teen',tp(20));const n=await p.locator('#tpPanel .tpm[data-tp="pinion"],#tpPanel .tpm[data-tp="pet"],#tpPanel .tpm[data-tp="aula"],#tpPanel .tpm[data-tp="afiliado"]').count();
   ok(tag+' 14-17: não vê as tasks pagas novas',n===0,String(n));await ctx.close();}}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
