// Achados dos testadores simulados (06/12): personas Lia, Marcos, Duda, Theo, Rafa, Bia, Caio e Nina.
// Cobre: coluna no computador, folha do Sistema que vira o dia, Loja com ✕ no topo, foco no cadastro rápido,
// aria-pressed nas metas, Tab preso na folha "Missões", ranking offline pendente, topo "OFFLINE", aceite do painel
// depois de trocar a idade, painel "Seus dados" refeito ao abrir Mais. Rode com: python3 -m http.server 8000 & node qa/usuarios-reais.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+JSON.stringify(x):''));
const U='http://localhost:8000/comecar/';
const CFG=(age,start)=>({version:3,name:'Lia',startDate:start||'2026-12-01',profile:{age:age||'adult',name:'Lia'},quests:[{id:'q1',title:'Ler 10 páginas',minTitle:'2 páginas',xp:15,stat:'mente',main:true},{id:'q2',title:'Caminhar',minTitle:'5 min',xp:10,stat:'corpo'}]});
const PROG=(o)=>Object.assign({log:{'2026-12-01':[{q:'q2',kind:'full',xp:10,stat:'corpo',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'},cg:1},simple:{off:'2026-12-01'},rank:{on:false,asked:true},friends:{l:[],seen:{}},avAsk:1},o||{});
async function ctxNew(b,opt){const ctx=await b.newContext(Object.assign({viewport:{width:390,height:844},locale:'pt-BR',timezoneId:'America/Sao_Paulo'},opt||{}));
  await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await ctx.route('https://fonts.gstatic.com/**',r=>r.abort());
  return ctx;}
async function seed(p,cfg,prog,extra){await p.goto('http://localhost:8000/privacidade/');
  await p.evaluate(([c,o,x])=>{localStorage.clear();if(c)localStorage.setItem('asc-u-cfg',JSON.stringify(c));if(o)localStorage.setItem('asc-u-prog',JSON.stringify(o));localStorage.setItem('asc-u-season','2');
    localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');for(const k in (x||{}))localStorage.setItem(k,x[k]);},[cfg,prog,extra]);}
const closeSys=async p=>{for(let i=0;i<8;i++){const n=await p.evaluate(()=>{const sm=document.getElementById('smSheet');if(sm&&!sm.hidden){const x=sm.querySelector('.smx');if(x){x.click();return 1;}}const m=[...document.querySelectorAll('.sysmodal')].filter(x=>!x.hidden&&x.getClientRects().length&&x.id!=='tlModal').pop();if(!m)return 0;const b=m.querySelector('[data-esc]')||m.querySelector('button.ghost')||m.querySelector('button.go');if(b)b.click();return 1;});if(!n)break;await p.waitForTimeout(250);}};
(async()=>{const b=await chromium.launch();const errsAll=[];
// 1) Marcos, 1280 px: o app fica na coluna de 720 px (antes esticava a 1280)
{const ctx=await ctxNew(b,{viewport:{width:1280,height:800}});const p=await ctx.newPage();p.on('pageerror',e=>errsAll.push('1:'+e.message));
  await seed(p,CFG(),PROG(),{'asc-u-tele':JSON.stringify({asked:1})});await p.goto(U);await p.waitForTimeout(1500);
  const w=await p.evaluate(()=>{const x=[...document.querySelectorAll('.wrap')].filter(e=>e.getClientRects().length).map(e=>Math.round(e.getBoundingClientRect().width));return x;});
  ok('1280: coluna do app até 720 px',w.length&&Math.max(...w)<=720,w);
  await p.setViewportSize({width:320,height:640});await p.waitForTimeout(300);
  const sw=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok('320: sem rolagem lateral',sw<=0,sw);await ctx.close();}
// 2) Rafa: folha do Sistema aberta às 23h58 não marca nada no dia novo
{const ctx=await ctxNew(b);const p=await ctx.newPage();p.on('pageerror',e=>errsAll.push('2:'+e.message));
  await p.clock.install({time:new Date('2026-12-07T23:58:00-03:00')});
  await seed(p,CFG(),PROG(),{'asc-u-tele':JSON.stringify({asked:1})});await p.goto(U);await p.waitForTimeout(1200);await closeSys(p);
  await p.evaluate(()=>{const s=document.getElementById('smSheet');if(s&&!s.hidden)return;const b=document.getElementById('smBar');if(b)b.click();});await p.waitForTimeout(400);
  const open1=await p.evaluate(()=>{const s=document.getElementById('smSheet');return !!(s&&!s.hidden&&s.dataset.tk==='2026-12-07');});ok('folha do Sistema abre e lembra o dia',open1);
  await p.clock.fastForward('04:00');await p.waitForTimeout(600);
  const st=await p.evaluate(()=>{const s=document.getElementById('smSheet');const L=JSON.parse(localStorage.getItem('asc-u-prog')).log['2026-12-08']||[];return {aberta:!!(s&&!s.hidden),q:L.filter(e=>/^q\d$/.test(e.q)).length};});
  ok('virou o dia: a folha fecha sozinha',!st.aberta,st);
  // toque atrasado: reabre à força com o dia velho e clica no botão principal
  await p.evaluate(()=>{const s=document.getElementById('smSheet');s.hidden=false;s.dataset.tk='2026-12-07';document.body.classList.add('insm');});
  await p.evaluate(()=>{const s=document.getElementById('smSheet');const b=[...s.querySelectorAll('button')].find(x=>!x.classList.contains('smx'));if(b)b.click();});await p.waitForTimeout(400);
  const st2=await p.evaluate(()=>{const s=document.getElementById('smSheet');const L=JSON.parse(localStorage.getItem('asc-u-prog')).log['2026-12-08']||[];return {aberta:!!(s&&!s.hidden),n:L.filter(e=>/^(q\d|sm:)/.test(e.q)).length};});
  ok('toque atrasado na folha do dia velho não grava nada no dia novo',!st2.aberta&&st2.n===0,st2);await ctx.close();}
// 3) Duda/Caio: Loja com ✕ no topo, à vista e com foco; fecha
{const ctx=await ctxNew(b,{viewport:{width:360,height:640}});const p=await ctx.newPage();p.on('pageerror',e=>errsAll.push('3:'+e.message));
  await seed(p,CFG(),PROG(),{'asc-u-tele':JSON.stringify({asked:1})});await p.goto(U);await p.waitForTimeout(1500);await closeSys(p);
  await p.evaluate(()=>{const b=document.getElementById('ouroPill')||document.getElementById('orOpenP');if(b)b.click();});await p.waitForTimeout(400);
  const f=await p.evaluate(()=>{const a=document.activeElement,x=document.getElementById('orX');if(!x)return null;const r=x.getBoundingClientRect();return {id:a&&a.id,top:Math.round(r.top),bottom:Math.round(r.bottom),h:Math.round(r.height),w:Math.round(r.width),label:x.getAttribute('aria-label'),vh:innerHeight};});
  ok('Loja: ✕ existe, tem nome e ganha o foco',f&&f.id==='orX'&&f.label==='Fechar a Loja',f);
  ok('Loja: ✕ à vista sem rolar e com 44 px',f&&f.top>=0&&f.bottom<=f.vh&&f.h>=44&&f.w>=44,f);
  await p.keyboard.press('Enter');await p.waitForTimeout(300);ok('Loja: ✕ fecha',await p.evaluate(()=>!document.getElementById('orModal')));await ctx.close();}
// 4) Caio: cadastro rápido leva o foco à pergunta e as metas dizem se estão marcadas
{const ctx=await ctxNew(b);const p=await ctx.newPage();p.on('pageerror',e=>errsAll.push('4:'+e.message));
  await seed(p,null,null);await p.goto(U);await p.waitForTimeout(1200);
  await p.fill('#q_name','Caio');await p.keyboard.press('Enter');await p.waitForTimeout(400);
  ok('etapa idade: foco na pergunta',await p.evaluate(()=>document.activeElement&&document.activeElement.id==='q_h1'),await p.evaluate(()=>document.activeElement&&(document.activeElement.id||document.activeElement.tagName)));
  await p.evaluate(()=>document.querySelector('#q_age button[data-v="adult"]').click());await p.waitForTimeout(400);
  ok('etapa rotina: foco na pergunta',await p.evaluate(()=>document.activeElement&&document.activeElement.id==='q_h2'));
  await p.evaluate(()=>document.querySelector('#q_occ button').click());await p.waitForTimeout(400);
  ok('etapa metas: foco na pergunta',await p.evaluate(()=>document.activeElement&&document.activeElement.id==='q_h3'));
  const ap=await p.evaluate(()=>[...document.querySelectorAll('#q_focus button')].map(b=>[b.classList.contains('on'),b.getAttribute('aria-pressed')]));
  ok('metas com aria-pressed igual ao marcado',ap.length>0&&ap.every(([on,a])=>a===(on?'true':'false')),ap);
  await p.evaluate(()=>{const x=[...document.querySelectorAll('#q_focus button')].find(b=>!b.classList.contains('on'));if(x)x.click();});
  const ap2=await p.evaluate(()=>[...document.querySelectorAll('#q_focus button')].map(b=>[b.classList.contains('on'),b.getAttribute('aria-pressed')]));
  ok('trocar meta atualiza aria-pressed',ap2.every(([on,a])=>a===(on?'true':'false')),ap2);await ctx.close();}
// 5) Caio: Tab não escapa da folha "Missões" do Sistema
{const ctx=await ctxNew(b,{reducedMotion:'reduce'});const p=await ctx.newPage();p.on('pageerror',e=>errsAll.push('5:'+e.message));
  await p.clock.install({time:new Date('2026-12-07T10:00:00-03:00')});
  await seed(p,CFG(),PROG(),{'asc-u-tele':JSON.stringify({asked:1})});await p.goto(U);await p.waitForTimeout(1200);await closeSys(p);
  await p.evaluate(()=>{const s=document.getElementById('smSheet');if(s&&!s.hidden)return;document.getElementById('smBar').click();});await p.waitForTimeout(400);
  let fora=0;for(let i=0;i<25;i++){await p.keyboard.press('Tab');if(!(await p.evaluate(()=>{const s=document.getElementById('smSheet');return !!(s&&!s.hidden&&s.contains(document.activeElement));})))fora++;}
  ok('folha Missões: 25 Tabs sem sair dela',fora===0,fora);await ctx.close();}
// 6) Nina: ranking sem internet fica pendente e vai quando a internet volta; topo diz OFFLINE
{const ctx=await ctxNew(b);const p=await ctx.newPage();p.on('pageerror',e=>errsAll.push('6:'+e.message));const posts=[];
  await ctx.route('https://docs.google.com/**',r=>{if(r.request().method()==='POST'){posts.push(r.request().postData()||'');return r.fulfill({status:200,body:''});}return r.fulfill({status:200,contentType:'text/csv',body:'nome,xp\n'});});
  await ctx.route('https://script.google.com/**',r=>r.fulfill({status:200,body:'{}'}));
  await p.clock.install({time:new Date('2026-12-07T10:00:00-03:00')});
  await seed(p,CFG(),PROG({rank:{on:true,asked:true,uid:'u123',nick:'Nina',lastXp:-1}}),{'asc-u-tele':JSON.stringify({asked:1})});await p.goto(U);await p.waitForTimeout(1500);await closeSys(p);
  const pr0=await p.evaluate(()=>JSON.parse(localStorage.getItem('asc-u-prog')).rank);posts.length=0;await ctx.setOffline(true);await p.waitForTimeout(200);
  ok('topo diz OFFLINE sem internet',/OFFLINE/.test(await p.evaluate(()=>document.querySelector('.hudtop span').textContent)));
  await p.evaluate(()=>{const q=document.querySelector('[data-q=q1] .done,[data-q=q1] button.go');if(q)q.click();});await p.waitForTimeout(500);
  await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});});await p.waitForTimeout(300);
  const pr=await p.evaluate(()=>JSON.parse(localStorage.getItem('asc-u-prog')).rank);
  ok('offline: envio fica pendente (rank.pend) e não marca como enviado',pr.pend===1&&(pr.sent||[]).length===(pr0.sent||[]).length&&pr.lastXp===pr0.lastXp,{pr0,pr});
  const n0=posts.filter(x=>/R%7Cu123/.test(x)||/R\|u123/.test(decodeURIComponent(x))).length;ok('offline: nenhum POST do ranking',n0===0,n0);
  await ctx.setOffline(false);await p.waitForTimeout(800);
  const pr2=await p.evaluate(()=>JSON.parse(localStorage.getItem('asc-u-prog')).rank);const n1=posts.filter(x=>/R\|u123/.test(decodeURIComponent(x.replace(/\+/g,' ')))).length;
  ok('internet voltou: envia e limpa o pendente',n1>=1&&!pr2.pend,{n1,pend:pr2.pend});
  ok('topo volta a SISTEMA ONLINE',/SISTEMA ONLINE/.test(await p.evaluate(()=>document.querySelector('.hudtop span').textContent)));await ctx.close();}
// 7) Theo: quem já foi menor e virou 18 não recebe o aceite do painel antes dos 7 dias; adulto de sempre recebe
for(const [nome,idade,quer] of [['já foi menor, trocou para 18 hoje',{mn:1,up:'2026-12-07',t0:'2026-12-01',a:'young'},false],['adulto de sempre',{t0:'2026-12-01',a:'young'},true],['já foi menor, 7 dias depois',{mn:1,up:'2026-11-30',t0:'2026-11-25',a:'young'},true]]){
  const ctx=await ctxNew(b);const p=await ctx.newPage();p.on('pageerror',e=>errsAll.push('7:'+e.message));
  await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:'nome,xp\n'}));
  await p.clock.install({time:new Date('2026-12-07T10:00:00-03:00')});
  const pg=PROG({idade});pg.log['2026-12-07']=[{q:'q1',kind:'full',xp:15,stat:'mente',bonus:0,t:'x'}];
  await seed(p,CFG('young'),pg);await p.goto(U);await p.waitForTimeout(800);let tl=false;
  for(let i=0;i<12&&!tl;i++){await closeSys(p);await p.clock.runFor(3000);await p.waitForTimeout(150);tl=await p.evaluate(()=>!!document.getElementById('tlModal'));}ok('aceite do painel: '+nome+(quer?' → aparece':' → não aparece'),tl===quer,tl);await ctx.close();}
// 8) Theo, 12: painel "Seus dados" refeito ao abrir Mais (perfil criado na mesma sessão)
{const ctx=await ctxNew(b);const p=await ctx.newPage();p.on('pageerror',e=>errsAll.push('8:'+e.message));
  await seed(p,null,null);await p.goto(U);await p.waitForTimeout(1000);
  await p.fill('#q_name','Theo');await p.keyboard.press('Enter');await p.waitForTimeout(300);
  await p.evaluate(()=>document.querySelector('#q_age button[data-v="kid"]').click());await p.waitForTimeout(300);
  await p.evaluate(()=>document.querySelector('#q_occ button').click());await p.waitForTimeout(300);
  await p.evaluate(()=>document.getElementById('q_done').click());await p.waitForTimeout(3500);await closeSys(p);
  await p.evaluate(()=>document.querySelector('#tabbar button[data-go="mais"]').click());await p.waitForTimeout(400);
  const t=await p.evaluate(()=>{const b=document.getElementById('tlBody');return b?{txt:b.textContent,btn:!!b.querySelector('button')}:null;});
  ok('até 13 anos: "Seus dados" diz desligado e não mostra "Liberar"',t&&/até 13 anos/.test(t.txt)&&!t.btn,t);await ctx.close();}
// 9) Rafa: cartão de volta sem frase contraditória (o texto do código)
{const fs=require('fs');const s=fs.readFileSync(require('path').join(__dirname,'..','comecar/index.html'),'utf8');
  ok('cartão de volta sem "Recomeçar leva 1 minuto: 5 min"',!/Recomeçar leva 1 minuto/.test(s)&&/Recomece pelo mínimo/.test(s));}
ok('sem erro de JS',!errsAll.length,errsAll);
await b.close();console.log(R.join('\n'));process.exit(R.some(x=>x.startsWith('FAIL'))?1:0);})();
