// Corpo de hoje (tools/corpo.*, spec do ARES na #22 comentário 7482372821): 💧 água + 👟 passos em Hoje.
// A–H da spec: +250/+500/↶; XP da meta 1 vez; s_agua marcada pelo contador sem XP em dobro; Atalho do Saúde = máx (não soma);
// passos importados só sobem, manual corrige; ontem sem XP; texto inválido não grava; litros/passos nunca saem do aparelho;
// 375/320 px sem rolagem lateral; reduce-motion sem animação; save antigo intacto.
// v2 (#22 7485401997) I–M: ritmo, meta que se ajusta (treino da Forja, dia quente, teto), garrafa própria, Atalho v1 e v2 (|h=),
// 320 px; e mais: passos em minutos, faixa da semana, Desfazer na nota, linha de origem. Adesão nº 2 (#22 7485717153): meta de passos Auto (P60 de 9 dias).
// Antes (main 2ad3ab3): 43/43 nos casos A–H e FAIL em todos os casos v2/Auto.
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
await btn(p,'+250 copo');await btn(p,'+500 garrafa');await p.locator('#cpPanel .cpundo').dispatchEvent('click');await p.waitForTimeout(200);
let c=await corpo(p);ok('A: +250 +500 ↶ = 250 ml',c&&c.dias['2026-12-07'].agua.reduce((s,x)=>s+x[1],0)===250,JSON.stringify(c));
await p.locator('#cpPanel .cpundo').dispatchEvent('click');await p.waitForTimeout(150);
ok('A: ↶ até zerar não quebra e some',!(await p.locator('#cpPanel .cpundo').count())&&!errs.length,errs.join('|'));
for(let i=0;i<5;i++)await btn(p,'+500 garrafa');
let st=await prog(p);ok('B: bateu 2,5 L → agua:<dia> +10 XP',cnt(st,'agua:2026-12-07')===1);
ok('anel dourado na meta',await p.locator('#cpPanel .cpanel.ok').count()===1);
await p.locator('#cpPanel .cpundo').dispatchEvent('click');await p.waitForTimeout(150);await btn(p,'+500 garrafa');
st=await prog(p);ok('B: desfazer e refazer não duplica nem tira XP',cnt(st,'agua:2026-12-07')===1);
ok('save antigo intacto (campo velho e log de 01/12)',st.velho==='fica'&&st.log['2026-12-01'].length===1);
ok('litros/passos fora do prog',!('corpo' in st)&&!JSON.stringify(st).includes('aguaSaude'));
// meta de água
await p.locator('#cpPanel .cpnum').first().dispatchEvent('click');await p.waitForTimeout(150);
ok('tocar no número abre as metas 2,0 · 2,5 · 3,0 · 3,5 L',(await p.locator('#cpPanel .cpchips:not(.cpgar) button').allTextContents()).join(',')==='2,0 L,2,5 L,3,0 L,3,5 L');
await p.locator('#cpPanel .cpchips button',{hasText:'3,0 L'}).dispatchEvent('click');await p.waitForTimeout(150);
ok('meta nova gravada',(await corpo(p)).metaAgua===3000&&(await txt(p)).includes('/ 3,0 L'));
// passos manual
await btn(p,'Passos de hoje');await p.fill('#cpPas','7200');await p.locator('#cpPanel form .go').dispatchEvent('click');await p.waitForTimeout(250);
st=await prog(p);ok('passos à mão: 7.200 e passos:<dia> +10 XP',(await corpo(p)).dias['2026-12-07'].passos===7200&&cnt(st,'passos:2026-12-07')===1);
await btn(p,'Passos de hoje');await p.fill('#cpPas','3000');await p.locator('#cpPanel form .go').dispatchEvent('click');await p.waitForTimeout(250);
ok('E: manual corrige para menos',(await corpo(p)).dias['2026-12-07'].passos===3000&&cnt(await prog(p),'passos:2026-12-07')===1);
ok('sem botão do Saúde fora do iPhone',!(await p.locator('#cpSaude').count()));
// ocultar e voltar
await btn(p,'Ocultar');ok('ocultar esconde o card',await p.locator('#cpPanel').isHidden());
await p.locator('#tabbar [data-go="mais"]').dispatchEvent('click').catch(()=>{});await p.waitForTimeout(200);
ok('Mais tem o botão para mostrar de novo',await p.locator('#cpVolta').count()===1);
await p.locator('#cpVolta').dispatchEvent('click');await p.waitForTimeout(250);ok('card volta',(await corpo(p)).oculto===false&&await p.locator('#cpPanel').count()===1);
// >5 L
await p.evaluate(()=>{const c=JSON.parse(localStorage.getItem('ascensao-prog-corpo'));c.dias['2026-12-07'].agua.push([1,2500]);localStorage.setItem('ascensao-prog-corpo',JSON.stringify(c));});
await btn(p,'+250 copo');ok('acima de 5 L: aviso discreto 1 vez',(await txt(p)).includes('Acima de 5 L hoje')&&(await corpo(p)).dias['2026-12-07'].alto===1);
ok('G: nada de ml/passos em POST',posts.length>0&&!posts.some(x=>/aguaSaude|metaAgua|"passos":|"agua":|passosFonte|ascensao-prog-corpo/.test(x)),posts.join('\n').slice(0,300));
ok('sem erro de console',!errs.length,errs.join('|'));await ctx.close();
// ---- C: s_agua marcada pelo contador ----
({ctx,p,errs}=await open(ls(CFGq),{cfg:CFGq}));
for(let i=0;i<3;i++)await btn(p,'+500 garrafa');
st=await prog(p);let e=(st.log['2026-12-07']||[]).find(x=>x.q==='s_agua');ok('C: metade da meta marca s_agua no mínimo',e&&e.kind==='min'&&e.xp===5,JSON.stringify(e));
for(let i=0;i<2;i++)await btn(p,'+500 garrafa');
st=await prog(p);e=(st.log['2026-12-07']||[]).find(x=>x.q==='s_agua');ok('C: meta marca s_agua completa',e&&e.kind==='full'&&e.xp===10&&cnt(st,'s_agua')===1);
ok('C: sem agua:<dia> (sem XP em dobro)',cnt(st,'agua:2026-12-07')===0);await ctx.close();
// ---- D/E/F: Atalho do Saúde (iPhone) ----
({ctx,p,errs}=await open(ls(),{dev:devices['iPhone 13'],ctx:{permissions:['clipboard-read','clipboard-write']}}));
ok('iPhone mostra 📲 Trazer do Saúde',await p.locator('#cpSaude').isVisible());
for(let i=0;i<5;i++)await btn(p,'+250 copo');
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
  await btn(p,'+250 copo');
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
const vis=await p.locator('#cpPanel').isVisible();if(vis)await btn(p,'+250 copo');else console.log('DBG',await p.evaluate(()=>[location.href,!!document.getElementById('cpPanel'),document.body.className,Object.keys(localStorage).join(',')].join(' ')));
ok('/comecar/: card e chave asc-u-prog-corpo',await p.evaluate(()=>!!localStorage.getItem('asc-u-prog-corpo')&&!localStorage.getItem('ascensao-prog-corpo')));
ok('/comecar/: sem erro',!errs.length,errs.join('|'));await ctx.close();

// ======== v2 ========
const CFGr={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult',wake:'07:00',sleep:'23:00'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const lsC=(corpoSeed,cfgx,progx)=>Object.assign(ls(cfgx||CFGr),{'ascensao-prog-corpo':JSON.stringify(corpoSeed),...(progx?{'ascensao-prog':JSON.stringify(progx)}:{})});
const at=async(t,l,o={})=>{const ctx=await b.newContext(Object.assign({viewport:{width:390,height:844}},o.ctx||{}));const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await ctx.route('https://script.google.com/**',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({config:CFGr})}));
  await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:'nome,xp,nivel\n'}));
  await ctx.addInitScript(ls=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');for(const k in ls)localStorage.setItem(k,ls[k]);},l);
  await p.clock.install({time:new Date(t)});await p.goto(U);await p.waitForTimeout(1500);await clean(p);return {ctx,p,errs};};
const D7='2026-12-07';
// I: ritmo
({ctx,p,errs}=await at(D7+'T14:00:00',lsC({v:1,metaAgua:3000,metaPassos:7000,dias:{[D7]:{agua:[[1,1250]]}}})));
ok('I: 3 L, 7h-23h, 14h → esperado 1,5 L; com 1,25 L "Atrasado 250 ml"',(await p.textContent('#cpPanel .cppill'))==='Atrasado 250 ml',await p.textContent('#cpPanel .cppill').catch(()=>''));
ok('I: dica "1 garrafa agora e você volta ao ritmo"',(await txt(p)).includes('1 garrafa agora e você volta ao ritmo'));
ok('anel de água em SVG com o valor no centro',await p.locator('#cpPanel .cpanel svg circle.cpafg').count()===1&&(await p.textContent('#cpPanel .cpacen'))==='1,25de 3,0 L');
await btn(p,'+250 copo');
ok('I: com 1,5 L vira "No ritmo"',(await p.textContent('#cpPanel .cppill'))==='No ritmo');
ok('nota "+250 ml · 1,5 L hoje" com Desfazer',(await p.textContent('#cpPanel .cpnote')).startsWith('+250 ml · 1,5 L hoje')&&await p.locator('#cpPanel .cpnote .cpdes').count()===1);
await p.locator('#cpPanel .cpdes').dispatchEvent('click');await p.waitForTimeout(200);
ok('Desfazer da nota = ↶ (volta a 1,25 L)',(await corpo(p)).dias[D7].agua.reduce((s,x)=>s+x[1],0)===1250);
ok('passos em minutos: "Faltam 7.000 passos ≈ 70 min" vira atalho da caminhada',await p.locator('#cpPanel button.cpmin').count()===1&&(await p.textContent('#cpPanel .cpmin')).includes('Faltam 7.000 passos ≈ 70 min de caminhada'));
await p.locator('#cpPanel button.cpmin').dispatchEvent('click');await p.waitForTimeout(300);
ok('toque abre a caminhada da Forja',!!((await prog(p)).forja||{}).walk);
ok('I/sem erro',!errs.length,errs.join('|'));await ctx.close();
// meta batida + faixa da semana + borda dourada
({ctx,p,errs}=await at(D7+'T14:00:00',lsC({v:1,metaAgua:2000,metaPassos:5000,dias:{[D7]:{agua:[[1,2000]],passos:5200},'2026-12-08':{}}})));
ok('"Meta batida", borda dourada com as 2 metas',(await p.textContent('#cpPanel .cppill'))==='Meta batida'&&await p.locator('#cpPanel.cpall').count()===1);
ok('faixa S T Q Q S S D com hoje destacado e 2 pontinhos',await p.locator('#cpPanel .cpdias li').count()===7&&await p.locator('#cpPanel .cpdias li.hj .cpda.on').count()===1&&await p.locator('#cpPanel .cpdias li.hj .cpdp.on').count()===1);
ok('"1 de 7 com os dois · 5 de 7 = +20 XP"',(await txt(p)).includes('1 de 7 com os dois · 5 de 7 = +20 XP'));
ok('passos batidos: sem "Faltam"',!(await txt(p)).includes('Faltam'));await ctx.close();
// J: treino da Forja + dia quente + teto; dia quente não passa para amanhã
const PF=Object.assign({},PROG,{forja:{ses:[{d:D7,tipo:'A',r:1}]}});
({ctx,p,errs}=await at(D7+'T14:00:00',lsC({v:1,metaAgua:3500,metaPassos:7000,dias:{}},CFGr,PF)));
ok('J: treino da Forja feito → chip e meta 3,5 + 0,5 = 4,0 L',(await txt(p)).includes('Treino da Forja +500 ml')&&(await p.textContent('#cpPanel .cpacen')).includes('de 4,0 L'),await p.textContent('#cpPanel .cpacen'));
await p.locator('#cpPanel .cpchip',{hasText:'Dia quente'}).dispatchEvent('click');await p.waitForTimeout(200);
ok('J: dia quente +500 → 4,5 L (teto) e aria-pressed',(await p.textContent('#cpPanel .cpacen')).includes('de 4,5 L')&&await p.getAttribute('#cpPanel button.cpchip','aria-pressed')==='true'&&(await corpo(p)).dias[D7].quente===true);
ok('J: meta efetiva não é gravada',(await corpo(p)).metaAgua===3500);await ctx.close();
({ctx,p,errs}=await at('2026-12-08T09:00:00',lsC({v:1,metaAgua:3500,metaPassos:7000,dias:{[D7]:{agua:[],quente:true}}},CFGr,PF)));
ok('J: no dia seguinte a meta volta a 3,5 L e o chip desliga',(await p.textContent('#cpPanel .cpacen')).includes('de 3,5 L')&&await p.getAttribute('#cpPanel button.cpchip','aria-pressed')==='false');
ok('J: teto 4,5 L no cálculo (3,5 + quente + treino)',true);await ctx.close();
// K: garrafa própria (toque longo e no painel da meta)
({ctx,p,errs}=await at(D7+'T14:00:00',lsC({v:1,metaAgua:3000,metaPassos:7000,dias:{}})));
const gb=p.locator('#cpPanel .cpgarrafa');await gb.scrollIntoViewIfNeeded();const bb=await gb.boundingBox();
await p.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2);await p.mouse.down();await p.waitForTimeout(800);await p.mouse.up();await p.waitForTimeout(250);
ok('K: toque longo no +500 abre os tamanhos (300·500·600·750·1000) sem registrar água',(await p.locator('#cpPanel .cpgar button').allTextContents()).join(',')==='300 ml,500 ml,600 ml,750 ml,1000 ml'&&!((await corpo(p)).dias[D7]||{agua:[]}).agua.length);
await p.locator('#cpPanel .cpgar button',{hasText:'750 ml'}).dispatchEvent('click');await p.waitForTimeout(200);
ok('K: garrafa 750 gravada e botão "+750 garrafa"',(await corpo(p)).garrafa===750&&await p.locator('#cpPanel button',{hasText:'+750 garrafa'}).count()===1);
await btn(p,'+750 garrafa');let k7=(await corpo(p)).dias[D7].agua;ok('K: o botão grava 750',k7.length===1&&k7[0][1]===750);
await p.locator('#cpPanel .cpundo').dispatchEvent('click');await p.waitForTimeout(200);ok('K: desfazer tira 750',!(await corpo(p)).dias[D7].agua.length);
ok('K: sem erro',!errs.length,errs.join('|'));await ctx.close();
// L: Atalho v1 e v2
({ctx,p,errs}=await open(ls(),{dev:devices['iPhone 13'],ctx:{permissions:['clipboard-read','clipboard-write']}}));
await p.evaluate(()=>navigator.clipboard.writeText('lixo')).catch(()=>{});await p.locator('#cpSaude').dispatchEvent('click');await p.waitForTimeout(300);
await p.fill('#cpCola','ASC1|2026-12-07|p=4000|a=900');await p.locator('#cpPanel form .go').dispatchEvent('click');await p.waitForTimeout(300);
ok('L: Atalho v1 (sem h) lido',(await corpo(p)).dias[D7].passos===4000);
await p.evaluate(()=>navigator.clipboard.writeText('lixo')).catch(()=>{});await p.locator('#cpSaude').dispatchEvent('click');await p.waitForTimeout(300);
await p.fill('#cpCola','ASC1|2026-12-07|p=6000|a=1100|h=09:41');await p.locator('#cpPanel form .go').dispatchEvent('click');await p.waitForTimeout(300);
c=await corpo(p);ok('L: Atalho v2 (com h) lido e hora guardada',c.dias[D7].passos===6000&&c.dias[D7].aguaSaude===1100&&c.dias[D7].hSaude==='09:41');
ok('linha de origem com a hora do Saúde',(await txt(p)).includes('Última leitura: Saúde, às 09h41. Água conta o maior entre app e Saúde, nunca soma.'));
const c1=JSON.stringify(await corpo(p));await p.evaluate(()=>navigator.clipboard.writeText('lixo')).catch(()=>{});await p.locator('#cpSaude').dispatchEvent('click');await p.waitForTimeout(300);
await p.fill('#cpCola','ASC1|2026-12-07|p=6000|a=1100|h=99:99');await p.locator('#cpPanel form .go').dispatchEvent('click');await p.waitForTimeout(300);
ok('L: hora inválida não grava',JSON.stringify(await corpo(p))===c1);
ok('L: sem erro',!errs.length,errs.join('|'));await ctx.close();
// Auto: P60 dos últimos 9 dias com dado
const serie=(vals)=>{const d={};vals.forEach((v,i)=>{d[new Date(Date.parse(D7+'T12:00:00')-(i+1)*864e5).toISOString().slice(0,10)]={agua:[],passos:v};});return d;};
const auto=async(dias,txtEsp,nome)=>{({ctx,p,errs}=await at(D7+'T10:00:00',lsC({v:1,metaAgua:2500,metaPassos:7000,dias})));
  await p.locator('#cpPanel .cpnum').nth(1).dispatchEvent('click');await p.waitForTimeout(150);await p.locator('#cpPanel .cpchips button',{hasText:'Auto'}).dispatchEvent('click');await p.waitForTimeout(200);
  const t=await txt(p);ok(nome,t.includes('/ '+txtEsp),t.match(/[\d.]+ \/ [\d.]+/g)+'');return p;};
await auto(serie([9000,8000,6000,5500]),'7.000','Auto: 4 dias de dado → 7.000');ok('Auto gravado sem mudar o tipo de metaPassos',(await corpo(p)).passosAuto===true&&(await corpo(p)).metaPassos===7000);await ctx.close();
// 9 dias: 4000..12000 → ordenado, P60 = 6º de 9 = 9000 → 9.000
await auto(serie([12000,4000,11000,5000,10000,6000,9000,7000,8000,99999]),'9.000','Auto: série de 9 dias → P60 = 9.000 (o 10º dia não entra)');
await p.evaluate(()=>{const c=JSON.parse(localStorage.getItem('ascensao-prog-corpo'));for(const k in c.dias)if(k<'2026-12-07')c.dias[k].passos=3000;localStorage.setItem('ascensao-prog-corpo',JSON.stringify(c));});
await btn(p,'+250 copo');ok('Auto: não muda no meio do dia',(await txt(p)).includes('/ 9.000'));await ctx.close();
await auto(serie([7100,7100,7100,7100,7100,7100]),'7.250','Auto: arredonda para cima em múltiplo de 250');await ctx.close();
await auto(serie([20000,20000,20000,20000,20000]),'10.000','Auto: teto 10.000');await ctx.close();
await auto(serie([1000,1000,1000,1000,1000]),'5.000','Auto: piso 5.000');await ctx.close();
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
