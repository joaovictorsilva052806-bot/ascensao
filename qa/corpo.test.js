// Corpo de hoje (tools/corpo.*, spec do ARES na #22 comentário 7482372821): 💧 água + 👟 passos em Hoje.
// A–H da spec: +250/+500/↶; XP da meta 1 vez; s_agua marcada pelo contador sem XP em dobro; Atalho do Saúde = máx (não soma);
// passos importados só sobem, manual corrige; ontem sem XP; texto inválido não grava; litros/passos nunca saem do aparelho;
// 375/320 px sem rolagem lateral; reduce-motion sem animação; save antigo intacto.
// Rode com: python3 -m http.server 8000 & node qa/corpo.test.js
const {chromium,devices}=require('playwright');require('./hoje-aberto');const U=process.env.QA_URL||'http://localhost:8000/';const SP=process.env.SHOTS||'/tmp/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const SYNC='https://script.google.com/macros/s/TESTE_sem_chave_real_0000000/exec';
const CFGa={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const CFGq={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true},{id:'s_agua',title:'Beber 6 copos de água',xp:10,stat:'corpo',minTitle:'3 copos'}]};
const PROG={log:{'2026-12-01':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-12-01T10:00:00Z'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'}},velho:'fica'};
(async()=>{const b=await chromium.launch();let posts=[];
async function open(ls,o={}){const ctx=await b.newContext(Object.assign({viewport:{width:390,height:844}},o.dev||{},o.ctx||{}));const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await ctx.route('https://docs.google.com/**',r=>{posts.push(r.request().postData()||'');return r.fulfill({status:200,contentType:'text/csv',body:'nome,xp,nivel\n'});});
  await ctx.route('https://script.google.com/**',r=>{if(r.request().method()==='POST'){posts.push(r.request().postData()||'');return r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'});}
    return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({config:o.cfg||CFGa})});});
  await ctx.addInitScript(ls=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');for(const k in ls)localStorage.setItem(k,ls[k]);},ls);
  await p.clock.install({time:new Date('2026-12-07T10:00:00')});await p.goto(U);await p.waitForTimeout(1500);await clean(p);return {ctx,p,errs};}
const clean=async p=>{for(let i=0;i<6;i++){const g=p.locator('.sysmodal button.ghost, .sysmodal .go');if(await g.count()&&await g.first().isVisible())await g.first().dispatchEvent('click');await p.waitForTimeout(120);}
  await p.evaluate(()=>{document.querySelectorAll('.sysmodal').forEach(m=>m.remove());const l=document.getElementById('levelup');if(l)l.hidden=true;});};
const prog=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-prog')));
const corpo=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-prog-corpo')||'null'));
const cnt=(st,k)=>{let n=0;for(const d in st.log)for(const e of st.log[d])if(e.q===k)n++;return n;};
const btn=(p,t)=>p.locator('#cpPanel button',{hasText:t}).first().dispatchEvent('click').then(()=>p.waitForTimeout(250));
const txt=p=>p.textContent('#cpPanel');
const ls=c=>({'ascensao-cfg':JSON.stringify(c||CFGa),'ascensao-prog':JSON.stringify(PROG),'ascensao-sync':SYNC,'ascensao-season':'2'});
// ---- A/B: botões, desfazer, XP 1 vez ----
let {ctx,p,errs}=await open(ls());
ok('card Corpo de hoje aparece em Hoje, logo depois das tarefas',await p.locator('#cpPanel').isVisible()&&await p.evaluate(()=>!!(document.getElementById('quests').closest('section').compareDocumentPosition(document.getElementById('cpPanel'))&Node.DOCUMENT_POSITION_FOLLOWING)&&document.getElementById('cpPanel').dataset.tab==='hoje'));
ok('mostra meta padrão 2,5 L e 7.000 passos',/0,0 \/ 2,5 L/.test(await txt(p))&&(await txt(p)).includes('0 / 7.000'),await txt(p));
ok('sem ↶ com a lista vazia',!(await p.locator('#cpPanel .cpundo').count()));
await btn(p,'+ copo 250');await btn(p,'+ garrafa 500');await p.locator('#cpPanel .cpundo').dispatchEvent('click');await p.waitForTimeout(200);
let c=await corpo(p);ok('A: +250 +500 ↶ = 250 ml',c&&c.dias['2026-12-07'].agua.reduce((s,x)=>s+x[1],0)===250,JSON.stringify(c));
await p.locator('#cpPanel .cpundo').dispatchEvent('click');await p.waitForTimeout(150);
ok('A: ↶ até zerar não quebra e some',!(await p.locator('#cpPanel .cpundo').count())&&!errs.length,errs.join('|'));
for(let i=0;i<5;i++)await btn(p,'+ garrafa 500');
let st=await prog(p);ok('B: bateu 2,5 L → agua:<dia> +10 XP',cnt(st,'agua:2026-12-07')===1);
ok('barra dourada na meta',await p.locator('#cpPanel .cpbar.ok').count()===1);
await p.locator('#cpPanel .cpundo').dispatchEvent('click');await p.waitForTimeout(150);await btn(p,'+ garrafa 500');
st=await prog(p);ok('B: desfazer e refazer não duplica nem tira XP',cnt(st,'agua:2026-12-07')===1);
ok('save antigo intacto (campo velho e log de 01/12)',st.velho==='fica'&&st.log['2026-12-01'].length===1);
ok('litros/passos fora do prog',!('corpo' in st)&&!JSON.stringify(st).includes('aguaSaude'));
// meta de água
await p.locator('#cpPanel .cpnum').first().dispatchEvent('click');await p.waitForTimeout(150);
ok('tocar no número abre as metas 2,0 · 2,5 · 3,0 · 3,5 L',(await p.locator('#cpPanel .cpchips button').allTextContents()).join(',')==='2,0 L,2,5 L,3,0 L,3,5 L');
await p.locator('#cpPanel .cpchips button',{hasText:'3,0 L'}).dispatchEvent('click');await p.waitForTimeout(150);
ok('meta nova gravada',(await corpo(p)).metaAgua===3000&&(await txt(p)).includes('/ 3,0 L'));
// passos manual
await btn(p,'✎ Passos de hoje');await p.fill('#cpPas','7200');await p.locator('#cpPanel form .go').dispatchEvent('click');await p.waitForTimeout(250);
st=await prog(p);ok('passos à mão: 7.200 e passos:<dia> +10 XP',(await corpo(p)).dias['2026-12-07'].passos===7200&&cnt(st,'passos:2026-12-07')===1);
await btn(p,'✎ Passos de hoje');await p.fill('#cpPas','3000');await p.locator('#cpPanel form .go').dispatchEvent('click');await p.waitForTimeout(250);
ok('E: manual corrige para menos',(await corpo(p)).dias['2026-12-07'].passos===3000&&cnt(await prog(p),'passos:2026-12-07')===1);
ok('sem botão do Saúde fora do iPhone',!(await p.locator('#cpSaude').count()));
// ocultar e voltar
await btn(p,'Ocultar');ok('ocultar esconde o card',await p.locator('#cpPanel').isHidden());
await p.locator('#tabbar [data-go="mais"]').dispatchEvent('click').catch(()=>{});await p.waitForTimeout(200);
ok('Mais tem o botão para mostrar de novo',await p.locator('#cpVolta').count()===1);
await p.locator('#cpVolta').dispatchEvent('click');await p.waitForTimeout(250);ok('card volta',(await corpo(p)).oculto===false&&await p.locator('#cpPanel').count()===1);
// >5 L
await p.evaluate(()=>{const c=JSON.parse(localStorage.getItem('ascensao-prog-corpo'));c.dias['2026-12-07'].agua.push([1,2500]);localStorage.setItem('ascensao-prog-corpo',JSON.stringify(c));});
await btn(p,'+ copo 250');ok('acima de 5 L: aviso discreto 1 vez',(await txt(p)).includes('Acima de 5 L hoje')&&(await corpo(p)).dias['2026-12-07'].alto===1);
ok('G: nada de ml/passos em POST',posts.length>0&&!posts.some(x=>/aguaSaude|metaAgua|"passos":|"agua":|passosFonte|ascensao-prog-corpo/.test(x)),posts.join('\n').slice(0,300));
ok('sem erro de console',!errs.length,errs.join('|'));await ctx.close();
// ---- C: s_agua marcada pelo contador ----
({ctx,p,errs}=await open(ls(CFGq),{cfg:CFGq}));
for(let i=0;i<3;i++)await btn(p,'+ garrafa 500');
st=await prog(p);let e=(st.log['2026-12-07']||[]).find(x=>x.q==='s_agua');ok('C: metade da meta marca s_agua no mínimo',e&&e.kind==='min'&&e.xp===5,JSON.stringify(e));
for(let i=0;i<2;i++)await btn(p,'+ garrafa 500');
st=await prog(p);e=(st.log['2026-12-07']||[]).find(x=>x.q==='s_agua');ok('C: meta marca s_agua completa',e&&e.kind==='full'&&e.xp===10&&cnt(st,'s_agua')===1);
ok('C: sem agua:<dia> (sem XP em dobro)',cnt(st,'agua:2026-12-07')===0);await ctx.close();
// ---- D/E/F: Atalho do Saúde (iPhone) ----
({ctx,p,errs}=await open(ls(),{dev:devices['iPhone 13'],ctx:{permissions:['clipboard-read','clipboard-write']}}));
ok('iPhone mostra 📲 Trazer do Saúde',await p.locator('#cpSaude').isVisible());
for(let i=0;i<5;i++)await btn(p,'+ copo 250');
await p.evaluate(()=>navigator.clipboard.writeText('ASC1|2026-12-07|p=8421|a=1800')).catch(()=>{});
await p.locator('#cpSaude').dispatchEvent('click');await p.waitForTimeout(400);
if(await p.locator('#cpCola').count()){await p.fill('#cpCola','ASC1|2026-12-07|p=8421|a=1800');await p.locator('#cpPanel form .go').dispatchEvent('click');await p.waitForTimeout(300);}
c=await corpo(p);let d=c.dias['2026-12-07'];st=await prog(p);
ok('D: água = máx(1,25 app; 1,8 Saúde) = 1,8 L, não soma',(await txt(p)).includes('1,8 / 2,5 L'),await txt(p));
ok('D: passos 8.421 e XP de passos',d.passos===8421&&d.passosFonte==='saude'&&cnt(st,'passos:2026-12-07')===1);
await p.evaluate(()=>{});
const imp=async t=>{await p.evaluate(()=>{});if(!(await p.locator('#cpCola').count())){await p.evaluate(()=>navigator.clipboard.writeText('lixo')).catch(()=>{});await p.locator('#cpSaude').dispatchEvent('click');await p.waitForTimeout(300);}
  await p.fill('#cpCola',t);await p.locator('#cpPanel form .go').dispatchEvent('click');await p.waitForTimeout(300);};
await imp('ASC1|2026-12-07|p=5000|a=1800');ok('E: importação menor não diminui passos',(await corpo(p)).dias['2026-12-07'].passos===8421);
const xp0=JSON.stringify(await prog(p));
await imp('ASC1|2026-12-06|p=9000|a=2600');c=await corpo(p);
ok('F: ontem grava em ontem',c.dias['2026-12-06']&&c.dias['2026-12-06'].passos===9000&&c.dias['2026-12-06'].aguaSaude===2600);
ok('F: ontem sem XP retroativo',cnt(await prog(p),'passos:2026-12-06')===0&&cnt(await prog(p),'agua:2026-12-06')===0);
const c0=JSON.stringify(await corpo(p));
for(const bad of ['ASC1|2026-12-07|p=200000|a=100','ASC1|2026-12-07|p=100|a=20000','oi','ASC1|2026-11-01|p=100|a=100'])await imp(bad);
ok('F: inválido, fora do limite ou data velha não grava nada',JSON.stringify(await corpo(p))===c0);
ok('F: data velha avisa para rodar o Atalho de novo',(await txt(p)).includes('Rode o Atalho de novo'));
ok('link "Como instalar o Atalho"',await p.locator('#cpPanel a[href*="atalho-saude"]').count()===1);
ok('sem erro de console no iPhone',!errs.length,errs.join('|'));await ctx.close();
// ---- H: telas pequenas, alvos 44 px, reduce-motion ----
for(const w of [375,320]){({ctx,p,errs}=await open(ls(),{ctx:{viewport:{width:w,height:700},reducedMotion:'reduce'}}));
  await btn(p,'+ copo 250');
  const r=await p.evaluate(()=>{const P=document.getElementById('cpPanel');const pr=P.getBoundingClientRect();let small=[],out=[];
    for(const b of P.querySelectorAll('button')){const q=b.getBoundingClientRect();if(q.height<44)small.push(b.textContent);if(q.right>pr.right+1)out.push(b.textContent);}
    return {lado:document.documentElement.scrollWidth>innerWidth,small,out,tr:getComputedStyle(P.querySelector('.cpbar>i')).transitionDuration};});
  ok(w+' px: sem rolagem lateral nem botão para fora',!r.lado&&!r.out.length,JSON.stringify(r));
  ok(w+' px: botões com 44 px',!r.small.length,r.small.join(','));
  ok(w+' px: reduce-motion sem animação da barra',r.tr==='0s',r.tr);
  if(w===375)await p.locator('#cpPanel').screenshot({path:SP+'corpo-375.png'});await ctx.close();}
// ---- criança: copos, sem litros ----
const CK=Object.assign({},CFGa,{profile:{age:'kid'}});({ctx,p,errs}=await open(ls(CK),{cfg:CK}));
ok('menor de 14: conta copos, sem meta em litros',(await txt(p)).includes('0 / 6 copos')&&!(await txt(p)).includes(' L'));await ctx.close();
// ---- /comecar/ usa a chave dos testadores ----
({ctx,p,errs}=await (async()=>{const L={'asc-u-cfg':JSON.stringify(CFGa),'asc-u-prog':JSON.stringify(PROG),'asc-u-tele':'{"asked":1}','asc-u-season':'2'};const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await ctx.addInitScript(ls=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');for(const k in ls)localStorage.setItem(k,ls[k]);},L);await p.goto(U+'comecar/');await p.waitForTimeout(1500);await clean(p);return {ctx,p,errs};})());
const vis=await p.locator('#cpPanel').isVisible();if(vis)await btn(p,'+ copo 250');else console.log('DBG',await p.evaluate(()=>[location.href,!!document.getElementById('cpPanel'),document.body.className,Object.keys(localStorage).join(',')].join(' ')));
ok('/comecar/: card e chave asc-u-prog-corpo',await p.evaluate(()=>!!localStorage.getItem('asc-u-prog-corpo')&&!localStorage.getItem('ascensao-prog-corpo')));
ok('/comecar/: sem erro',!errs.length,errs.join('|'));await ctx.close();
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
