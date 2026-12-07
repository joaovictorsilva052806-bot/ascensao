// Folha da Missão do Sistema em tela pequena e celular deitado (07/12): o ✕ não cobre o selo/título, a folha rola
// e tudo (topo do cartão, ACEITAR, 'Ver todas as tarefas') fica alcançável; em 390x844 cabe sem rolar. Rode: python3 -m http.server 8000 & node qa/folha-sistema-cabe.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+JSON.stringify(x):''));
const BASE=process.env.QA_URL||'http://localhost:8000/';const U=BASE+'comecar/';
const CFG=(age,start)=>({version:3,name:'Lia',startDate:start||'2026-12-01',profile:{age:age||'adult',name:'Lia'},quests:[{id:'q1',title:'Ler 10 páginas',minTitle:'2 páginas',xp:15,stat:'mente',main:true},{id:'q2',title:'Caminhar',minTitle:'5 min',xp:10,stat:'corpo'}]});
const PROG=(o)=>Object.assign({log:{'2026-12-01':[{q:'q2',kind:'full',xp:10,stat:'corpo',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'},cg:1},simple:{off:'2026-12-01'},rank:{on:false,asked:true},friends:{l:[],seen:{}},avAsk:1},o||{});
async function ctxNew(b,opt){const ctx=await b.newContext(Object.assign({viewport:{width:390,height:844},locale:'pt-BR',timezoneId:'America/Sao_Paulo'},opt||{}));
  await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await ctx.route('https://fonts.gstatic.com/**',r=>r.abort());
  return ctx;}
async function seed(p,cfg,prog,extra){await p.goto(BASE+'privacidade/');
  await p.evaluate(([c,o,x])=>{localStorage.clear();if(c)localStorage.setItem('asc-u-cfg',JSON.stringify(c));if(o)localStorage.setItem('asc-u-prog',JSON.stringify(o));localStorage.setItem('asc-u-season','2');
    localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');for(const k in (x||{}))localStorage.setItem(k,x[k]);},[cfg,prog,extra]);}
const LONG={title:'Estudar resistência dos materiais para a prova de sexta',minTitle:'Ler o resumo do capítulo 3 e fazer 2 exercícios'};
(async()=>{const b=await chromium.launch({args:['--disable-blink-features=AutomationControlled']});const errs=[];
 for(const [w,h,long] of [[320,568,1],[320,568,0],[360,640,1],[568,320,0],[844,390,1],[390,844,1]]){const tag=w+'x'+h+(long?' nome longo':'');
  const ctx=await ctxNew(b,{viewport:{width:w,height:h}});await ctx.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(tag+': '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/TUNNEL|fonts|vibrate/i.test(m.text()))errs.push(tag+': '+m.text());});
  const c=CFG();if(long)Object.assign(c.quests[0],LONG);
  await seed(p,c,PROG(),{'asc-u-tele':JSON.stringify({asked:1})});await p.goto(U);
  await p.waitForFunction(()=>{const s=document.getElementById('smSheet');return s&&!s.hidden&&s.querySelector('.smcard');},null,{timeout:8000}).catch(()=>{});await p.waitForTimeout(600);
  const m=await p.evaluate(()=>{const s=document.getElementById('smSheet');if(!s||s.hidden)return null;s.scrollTop=0;
   const R=e=>{const r=e.getBoundingClientRect();return {t:r.top,b:r.bottom,l:r.left,r:r.right};};const x=R(s.querySelector('.smx')),tg=R(s.querySelector('.smtag')),hh=R(s.querySelector('.smh')),cd=R(s.querySelector('.smcard'));
   const cut=(a,b)=>a.l<b.r&&a.r>b.l&&a.t<b.b&&a.b>b.t;
   const lk=[...s.querySelectorAll('.smcard button')].filter(e=>e.getClientRects().length).pop();
   const fit=s.scrollHeight<=s.clientHeight+1;
   lk.scrollIntoView({block:'nearest'});const lr=R(lk);
   const hit=document.elementFromPoint((lr.l+lr.r)/2,(lr.t+lr.b)/2);
   s.scrollTop=0;return {x,tg,cd,capa:cut(x,tg)||cut(x,hh),cardTop:cd.t,fit,ultimo:lk.textContent.trim(),ultimoNaTela:lr.t>=0&&lr.b<=innerHeight,ultimoToca:!!hit&&(hit===lk||lk.contains(hit))};});
  ok(tag+': folha da Missão abre',!!m);if(!m){await ctx.close();continue;}
  ok(tag+': ✕ não cobre o selo nem o título',!m.capa,{x:m.x,tag:m.tg});
  ok(tag+': topo do cartão alcançável (não corta em cima)',m.cardTop>=-1,m.cardTop);
  ok(tag+': último botão ("'+m.ultimo+'") alcançável e tocável',m.ultimoNaTela&&m.ultimoToca,m);
  if(w===390)ok(tag+': cabe sem rolar',m.fit);
  // o ✕ continua fechando
  await p.evaluate(()=>document.querySelector('#smSheet .smx').click());await p.waitForTimeout(300);
  ok(tag+': ✕ fecha a folha',await p.evaluate(()=>{const s=document.getElementById('smSheet');return !s||s.hidden;}));
  await ctx.close();}
 ok('console sem erro',errs.length===0,errs);
 await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log(`\n${R.length-f.length}/${R.length} passaram`);process.exit(f.length?1:0);})();
