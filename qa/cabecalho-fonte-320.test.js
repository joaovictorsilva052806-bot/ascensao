// 🔎 Cabeçalhos dos painéis a 320 px: a 1.8 (#537, tools/v18-linhas.css) baixava o texto ao lado do título para .66rem (10,5 px)
// e o título h2 para .68rem: "seg · qua · sex ✎" da Forja, o XP das listas, "Ocultar", "+ Nova" e os nomes das seções da aba Mais
// ficavam abaixo de 11 px (forja-toque vermelho na main 893b152). Agora nada no cabeçalho fica abaixo de 11 px (.7rem).
// Antes: 0 de 4 telas a 320 px passavam. Rode com: python3 -m http.server 8000 & node qa/cabecalho-fonte-320.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'18 a 29'},quests:[{id:'q1',title:'Treino de 20 min',xp:20,stat:'corpo',main:true},{id:'q2',title:'Ler 10 páginas',xp:10,stat:'mente'}]};
const PROG={log:{'2026-11-24':[{q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'x'}]},ach:{a_first:'2026-11-01'},rpg:{cls:{id:'guerreiro',style:'fant',name:'Guerreiro',stat:'corpo'},seen:{foco:1,vendas:1,mente:1,corpo:1}},simple:{off:'2026-11-01'},velho:'fica'};
const SEL='.panel.fold>.fhd>:not(h2),.panel.gd>.qhead>:not(h2),.panel.fold>.fhd>h2,.panel.gd>.qhead>h2';
(async()=>{const b=await chromium.launch();
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']])for(const vp of [{width:320,height:640},{width:390,height:844}]){
  const T=tag+' '+vp.width+'px';const ctx=await b.newContext({viewport:vp});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts\.g|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));
  await p.clock.install({time:new Date('2026-11-28T10:00:00-03:00')});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,k])=>{localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');localStorage.setItem(k+'-tele','{"asked":1}');
    for(const x of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide','ascensao-news'])localStorage.setItem(x,'9');},[CFG,PROG,pre]);
  await p.goto(U+route);await p.clock.runFor(3500);
  for(let i=0;i<8;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal:not([hidden]):not(#clsModal) button, #levelup:not([hidden]) #luClose')].find(x=>x.getClientRects().length);if(m){m.click();return 1;}return 0;});if(!n)break;await p.clock.runFor(300);}
  const peq=[];let n=0;
  for(const t of ['hoje','progresso','mais']){await p.evaluate(t=>{const x=document.querySelector(`[data-go="${t}"]`);x&&x.click()},t);await p.clock.runFor(500);
    const r=await p.evaluate(s=>[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length&&e.textContent.trim()).map(e=>({t:e.textContent.trim().slice(0,24),f:parseFloat(getComputedStyle(e).fontSize)})),SEL);
    n+=r.length;r.filter(x=>x.f<11).forEach(x=>peq.push(t+': "'+x.t+'" '+x.f+'px'));}
  ok(T+': achou os cabeçalhos dos painéis',n>=8,String(n));
  ok(T+': nenhum texto de cabeçalho abaixo de 11 px',!peq.length,[...new Set(peq)].slice(0,6).join(', '));
  const d=await p.evaluate(()=>{const e=document.getElementById('fjDaysBtn');return e&&parseFloat(getComputedStyle(e).fontSize)});
  ok(T+': "seg · qua · sex ✎" da Forja com 11 px ou mais',d>=11,String(d));
  ok(T+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  const s=await p.evaluate(k=>JSON.parse(localStorage.getItem(k+'-prog')),pre);ok(T+': campo antigo intacto',s.velho==='fica'&&s.log['2026-11-24'].length===1);
  ok(T+': console limpo',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1)});
