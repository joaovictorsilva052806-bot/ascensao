// Forja: temporadas de 4 semanas (spec do ARES na #22, 07/12/2026, ajuste de adesão nº 3, parte 1).
// Antes: nada marcava o recomeço; o card da Forja era igual na semana 1 e na semana 12 (o efeito da novidade cai em ~3 meses,
// Mazeas 2022). Agora: a cada 4 segundas desde 07/12/2026 (04/01, 01/02...), na 1ª abertura, o card mostra "Nova temporada da Forja"
// (1 tela, 1 botão): treinos feitos x planejados, níveis subidos e 1 quest nova do rodízio já em Hoje. 1x por temporada.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/forja-temporada.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true}]};
const E=(q,d,xp)=>({q,kind:'full',xp:xp||10,stat:'mente',bonus:0,t:d+'T10:00:00'});
const P=(f,log)=>({log:Object.assign({'2026-11-20':[E('q1','2026-11-20')]},log||{}),extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},rpg:{cls:{id:'mago',style:'fant',name:'Mago'}},velho:'fica',forja:Object.assign({ok:true,pt:1,pil:false,lv:{},last:{},ses:[],dias:[0,2,4]},f)});
const S=(d,tipo)=>({d,tipo:tipo||'A',min:30,r:0});
// semana cheia (seg, qua, sex) a partir da segunda
const W=ws=>{const [y,m,d]=ws.split('-').map(Number);return [0,2,4].map(i=>{const x=new Date(Date.UTC(y,m-1,d+i));return S(x.toISOString().slice(0,10));});};
async function drain(p){for(let k=0;k<2;k++){for(let i=0;i<10;i++){const m=p.locator('.sysmodal button.go');if(await m.count()){await m.first().dispatchEvent('click');await p.waitForTimeout(150);continue;}
  if(await p.locator('#levelup').isVisible()){await p.locator('#luClose').dispatchEvent('click');continue;}await p.waitForTimeout(250);if(!(await p.locator('.sysmodal button.go').count()))break;}await p.waitForTimeout(500);}}
(async()=>{const b=await chromium.launch();
async function open(route,pre,prog,time){const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.clock.install({time:new Date(time)});await p.goto(U+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');localStorage.setItem('asc-d1-qa','1');},[CFG,prog,pre]);
  await p.goto(U+route);await p.waitForTimeout(1200);await drain(p);return {ctx,p,errs};}
const LS=(p,pre)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
const card=p=>p.textContent('#fjCard').catch(()=>'');
const tap=async(p,sel)=>{await p.locator(sel).first().dispatchEvent('click');await p.waitForTimeout(80);};
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']]){const tag=route?'/comecar/':'/';
  const SES=[...W('2026-11-30'),...W('2026-12-07'),...W('2026-12-14'),S('2026-12-21'),S('2026-12-28')];
  const LV={'2026-12-16':[{q:'forja:lv:push:2',kind:'full',xp:30,stat:'corpo',bonus:0,t:'2026-12-16T10:00:00'}]};
  // A: 1ª temporada nova (seg 04/01/2027): tela com treinos feitos x planejados, nível subido e quest nova já em Hoje
  let {ctx,p,errs}=await open(route,pre,P({ses:SES},LV),'2027-01-04T10:00:00');
  let t=await card(p);ok(tag+' A: "Nova temporada da Forja" no card',/Nova temporada da Forja/.test(t),t);
  ok(tag+' A: treinos feitos x planejados nas 4 semanas (8 de 12)',/8 de 12 treinos/.test(t),t);
  ok(tag+' A: 1 nível subido',/1 nível subido/.test(t),t);
  ok(tag+' A: 1 botão só ("Bora")',await p.locator('#fjCard button.go').count()===1&&await p.locator('#fjTempOk').count()===1);
  let cf=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-cfg');
  ok(tag+' A: quest do rodízio (tela fora) já em Hoje',cf.quests.some(q=>q.id==='fjt_tela'),JSON.stringify(cf.quests.map(q=>q.id)));
  const hoje=await p.textContent('#quests').catch(()=>'');ok(tag+' A: quest aparece na lista de Hoje',/Tela fora 30 min/.test(hoje),hoje.slice(0,200));
  const bx=await p.locator('#fjTempOk').count()?await p.locator('#fjTempOk').boundingBox():null;ok(tag+' A: botão com 44 px ou mais',bx&&bx.height>=44,JSON.stringify(bx));
  if(await p.locator('#fjTempOk').count())await tap(p,'#fjTempOk');t=await card(p);ok(tag+' A: "Bora" fecha a tela e volta o card normal',!/Nova temporada/.test(t)&&/Começar|Treinar|descanso/i.test(t),t);
  let st=await LS(p,pre);ok(tag+' A: grava prog.forja.temp {k:1, ok:1}',st.forja.temp&&st.forja.temp.k===1&&st.forja.temp.ok===1&&st.forja.temp.q==='fjt_tela',JSON.stringify(st.forja.temp));
  ok(tag+' A: campos antigos intactos',st.velho==='fica'&&st.forja.ses.length===SES.length&&st.rpg.cls.id==='mago'&&st.log['2026-11-20'].length===1);
  ok(tag+' A: console limpo',errs.length===0,errs.join(' | '));
  await p.reload();await p.waitForTimeout(1200);await drain(p);ok(tag+' A: não volta depois do "Bora" (1x por temporada)',!/Nova temporada/.test(await card(p)));await ctx.close();
  // B: viu e não tocou; no dia seguinte não insiste
  ({ctx,p,errs}=await open(route,pre,P({ses:SES,temp:{k:1,d:'2027-01-04',q:'fjt_tela',ok:0}}),'2027-01-05T10:00:00'));
  ok(tag+' B: no dia seguinte não aparece de novo',!/Nova temporada/.test(await card(p)));await ctx.close();
  // C: na mesma temporada, antes de 01/02 nada; na 2ª temporada, quest seguinte do rodízio
  ({ctx,p,errs}=await open(route,pre,P({ses:SES},LV),'2026-12-21T10:00:00'));
  ok(tag+' C: temporada 0 (dez/2026) sem tela',!/Nova temporada/.test(await card(p)));await ctx.close();
  ({ctx,p,errs}=await open(route,pre,P({ses:SES,temp:{k:1,d:'2027-01-04',q:'fjt_tela',ok:1}}),'2027-02-03T10:00:00'));
  t=await card(p);cf=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-cfg');
  ok(tag+' C: 2ª temporada (01/02) aparece na 1ª abertura, mesmo numa quarta',/Nova temporada da Forja/.test(t),t);
  ok(tag+' C: rodízio passa para a caminhada pós-almoço',cf.quests.some(q=>q.id==='fjt_cam')&&!cf.quests.some(q=>q.id==='fjt_tela'),JSON.stringify(cf.quests.map(q=>q.id)));await ctx.close();
  // D: quem nunca usou a Forja antes da temporada não vê
  ({ctx,p,errs}=await open(route,pre,P({ses:[S('2027-01-04')]}),'2027-01-04T18:00:00'));
  ok(tag+' D: sem treino antes da temporada, sem tela',!/Nova temporada/.test(await card(p)));await ctx.close();
  // E: com treino aberto (inmission), a tela espera
  ({ctx,p,errs}=await open(route,pre,P({ses:SES,cur:{d:'2027-01-04',tipo:'A',i:1,sets:{}}}),'2027-01-04T10:00:00'));
  t=await card(p);ok(tag+' E: treino em andamento vem primeiro',!/Nova temporada/.test(t)&&/em andamento/.test(t),t);await ctx.close();
}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} PASS`);process.exit(f?1:0);})();
