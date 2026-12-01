// Arsenal do Herói · 🎁 Presentes de Natal (pedido da EVA 7318999114): atalho para achados/perfumes/ só 18+,
// só com a tag da Amazon no afiliados.json, com selo de publicidade e rel sponsored; some em 26/12; nada gravado no progresso.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/arsenal-natal.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const SEAL='Publicidade · link de afiliado: o criador do app ganha comissão se você comprar';
const CFG=age=>({version:3,name:'Teste',startDate:'2026-11-01',profile:{age},quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true}]});
(async()=>{const b=await chromium.launch();
async function open(route,pre,age,json,day,o={}){const ctx=await b.newContext({serviceWorkers:'block',viewport:o.vp||{width:390,height:844},reducedMotion:o.rm||'no-preference'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  const reqs=[];p.on('request',r=>reqs.push(r.url()));
  await p.route(u=>/\/afiliados\.json/.test(u.href),r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(json)}));
  await p.clock.install({time:new Date(day+'T10:00:00')});await p.goto(U+route+'__seed__');
  await p.evaluate(([c,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify({log:{},velho:'fica'}));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');},[CFG(age),pre]);
  await p.goto(U+route);await p.waitForTimeout(1500);
  await p.evaluate(()=>{document.querySelectorAll('.sysmodal').forEach(m=>m.remove());const b=document.querySelector('#tabbar [data-go="mais"]');if(b)b.click();});await p.waitForTimeout(300);
  await p.evaluate(()=>{const s=document.getElementById('afPanel');if(s&&s.classList.contains('fold')&&!s.classList.contains('open'))s.firstElementChild.click();});await p.waitForTimeout(200);
  return {ctx,p,errs,reqs};}
const nat=p=>p.evaluate(()=>{const e=document.querySelector('#afPanel:not([hidden]) .afnatal');if(!e)return null;const a=e.querySelector('a');const r=a.getBoundingClientRect();
  return {txt:e.innerText,seal:(e.querySelector('.afseal')||{}).textContent,href:a.href,rel:a.rel,tg:a.target,h:r.height,label:a.getAttribute('aria-label'),sw:document.documentElement.scrollWidth,vw:innerWidth};});
const ON={amazon:'jv-json-20',mercadolivre:'',apoio:''};
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']]){const tag=route?'/comecar/':'/';
  let {ctx,p,errs,reqs}=await open(route,pre,'young',ON,'2026-12-01');let n=await nat(p);
  ok(tag+' 18+ com a tag: atalho 🎁 Presentes de Natal no Arsenal',!!n&&/Presentes de Natal/.test(n.txt),JSON.stringify(n));
  ok(tag+' abre a vitrine Caravana (achados/perfumes/) em aba nova',!!n&&n.href===U+'achados/perfumes/'&&n.tg==='_blank',n&&n.href);
  ok(tag+' selo de publicidade visível e rel sponsored',!!n&&n.seal===SEAL&&/sponsored/.test(n.rel)&&n.label.includes(SEAL));
  ok(tag+' sem pressa nem prêmio (nada de "só hoje", XP ou Ouro)',!!n&&!/só hoje|últim|corra|acaba|XP|Ouro|ganhe/i.test(n.txt),n&&n.txt);
  ok(tag+' botão com 44px e sem rolagem lateral em 390',!!n&&n.h>=44&&n.sw<=n.vw,n&&(n.h+' '+n.sw));
  ok(tag+' nenhum pedido à loja nem à vitrine sem o toque',!reqs.some(u=>/amazon|mercadoli|perfumes/.test(u)));
  const st=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
  ok(tag+' nada gravado no progresso',st.velho==='fica'&&!Object.keys(st).some(k=>/natal|perfum|afil/i.test(k))&&!(await p.evaluate(()=>Object.keys(localStorage).some(k=>/natal|perfum/i.test(k)))));
  ok(tag+' console limpo',errs.length===0,errs.join(' | '));
  if(route){const [pop]=await Promise.all([ctx.waitForEvent('page'),p.click('#afPanel .afnatal a')]);await pop.waitForLoadState();
    ok(tag+' o toque abre a página da Caravana (200)',/Caravana/.test(await pop.title()),await pop.title());}
  await ctx.close();
  ({ctx,p,errs}=await open(route,pre,'young',ON,'2026-12-25'));ok(tag+' ainda aparece no dia 25/12',!!(await nat(p)));await ctx.close();
  ({ctx,p,errs}=await open(route,pre,'young',ON,'2026-12-26'));ok(tag+' some sozinho em 26/12',!(await nat(p)));await ctx.close();
  ({ctx,p,errs}=await open(route,pre,'young',{amazon:'',mercadolivre:'',apoio:''},'2026-12-01'));
  ok(tag+' afiliados.json vazio: nada aparece (vitrine desligada)',!(await nat(p))&&!(await p.evaluate(()=>{const e=document.getElementById('afPanel');return !!e&&!e.hidden;})));await ctx.close();
  for(const [nm,age] of [['14-17','teen'],['até 13','kid']]){({ctx,p,errs}=await open(route,pre,age,ON,'2026-12-01'));
    ok(tag+' '+nm+': não vê o atalho',!(await nat(p))&&!(await p.locator('text=Presentes de Natal').count()));await ctx.close();}
  ({ctx,p,errs}=await open(route,pre,'adult',ON,'2026-12-01',{rm:'reduce',vp:{width:1280,height:800}}));
  ok(tag+' desktop com reduce-motion: aparece sem erro',!!(await nat(p))&&errs.length===0,errs.join('|'));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL'));console.log(`\n${R.length-f.length}/${R.length} passaram`);process.exit(f.length?1:0);})();
