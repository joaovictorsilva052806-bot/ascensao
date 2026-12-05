// 3 tasks pagas novas nas Tasks Lendárias (dez/2026): PiniOn (4ª a se revelar: paga por Pix, sem inglês) (missões no mercado e pesquisas, Pix),
// DogHero (passear/hospedar pets) e Superprof (aula particular). Só 18+, link oficial em https, aviso de golpe,
// 3 passos, seladas até as anteriores serem feitas. Rode com: python3 -m http.server 8000 & node qa/tasks-novas-dez.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const OLD=['desapega','cashback','mpago','prolific','inter','meliuz','outlier','yougov','userlytics','freelas','motorista','dataann','clickworker','appen','fiverr','banco','sofisa','stock'];
const NEW={afiliado:['Shopee Afiliados','https://affiliate.shopee.com.br/'],pet:['DogHero','https://www.doghero.com.br/seja-heroi-doghero'],aula:['Superprof','https://www.superprof.com.br/dar-aulas-particulares/']};
const CFG=age=>({version:3,name:'Teste',startDate:'2026-11-01',profile:{age},quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true}]});
// escada v2.0 (05/12): Comuns, Raras, Épicas, Lendárias (ordem da aba)
const ORD=['desapega','pinion','yougov','clickworker','banco','inter','cashback','prolific','userlytics','appen','mpago','meliuz','sofisa','motorista','outlier','dataann','afiliado','pet','stock','freelas','aula','fiverr'];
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
   ok(tag+' 18+ no início: PiniOn (Comum) à vista; afiliado, DogHero e Superprof selados',seen.includes('pinion')&&!seen.some(x=>['pet','aula','afiliado'].includes(x)),seen.join(','));
   const c=p.locator('#tpPanel .tpm[data-tp="pinion"]');await c.evaluate(e=>e.open=true);const t=await c.textContent();const h=await c.evaluate(e=>[...e.querySelectorAll('a[href]')].map(a=>a.href));
   ok(tag+' PiniOn: link oficial e aviso de golpe',h.includes('https://pinion.app/')&&/é golpe/.test(t),h.join(','));
   const seals=await p.locator('#tpPanel .tpseal').count();ok(tag+' seladas no início: 22 - 7 Comuns = 15',seals===15,String(seals));
   await ctx.close();}
  {const o={desapega:tp(1).desapega,cashback:{s:{0:'2026-11-20',1:'2026-11-20',2:'2026-11-20'},f:'2026-11-20'}};const {ctx,p}=await open(route,pre,'adult',o);
   ok(tag+' cashback (compra) não conta: 1 Comum + cashback não abre as Raras',!(await p.locator('#tpPanel .tpm[data-tp="prolific"]').count())&&/Faltam 1 Comum/.test(await p.textContent('#tpPanel .tpup')));await ctx.close();}
  {const {ctx,p}=await open(route,pre,'adult',tp(2));ok(tag+' 2 Comuns abrem as 7 Raras; Épicas seguem seladas',(await p.locator('#tpPanel .tpsec[data-tier="r"] .tpm[data-tp]').count())===7&&!(await p.locator('#tpPanel .tpm[data-tp="outlier"]').count()));await ctx.close();}
  {const old={desapega:tp(1).desapega,mpago:{s:{0:'2026-11-20',1:'2026-11-20',2:'2026-11-20'},f:'2026-11-20'}};const {ctx,p}=await open(route,pre,'adult',old);
   ok(tag+' migração: quem já fez a Maquininha (hoje Rara) continua com as Raras abertas',!!(await p.locator('#tpPanel .tpm[data-tp="prolific"]').count())&&!!(await p.locator('#tpPanel .tpm[data-tp="mpago"].ok').count()));await ctx.close();}
  {const {ctx,p,errs}=await open(route,pre,'adult',tp(20));
   for(const [id,[nm,url]] of Object.entries(NEW)){
     const c=p.locator(`#tpPanel .tpm[data-tp="${id}"]`);const n=await c.count();ok(tag+' '+nm+': revelada depois das 20 feitas',n===1);if(!n)continue;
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
