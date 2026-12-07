// Forja: semanas seguidas com coringa + bônus "Voltou" (spec do ARES na #22, 07/12/2026, ajuste de adesão nº 1).
// Antes: o card só mostrava "2 de 3 treinos na semana"; não havia contador de semanas, coringa nem bônus por voltar
// depois de faltar (a quebra só aparecia como recado). Agora: "🔥 N semanas seguidas", 1 coringa a cada 4 semanas completas,
// semana fraca gasta o coringa, semana vazia recomeça ("Semana 1 começa hoje"), +15 XP "forja:volta:<dia>" no máx. 1x/semana.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/forja-semanas.test.js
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
  const QUA='2026-12-16T10:00:00',SEX='2026-12-18T10:00:00';
  // A: 3 semanas cheias → 3 semanas seguidas; a semana atual (1 treino) ainda não conta
  let {ctx,p,errs}=await open(route,pre,P({ses:[...W('2026-11-23'),...W('2026-11-30'),...W('2026-12-07'),S('2026-12-14')]}),QUA);
  let t=await card(p);ok(tag+' A: "3 semanas seguidas" no card',/3 semanas seguidas/.test(t),t);
  ok(tag+' A: semana atual em andamento "esta semana: 1 de 3"',/esta semana: 1 de 3/.test(t),t);
  let st=await LS(p,pre);ok(tag+' A: grava prog.forja.wk {n:3}',st.forja.wk&&st.forja.wk.n===3&&st.forja.wk.cor===0,JSON.stringify(st.forja.wk));
  ok(tag+' A: campos antigos intactos',st.velho==='fica'&&st.forja.ses.length===10&&st.rpg.cls.id==='mago');
  ok(tag+' A: console limpo',errs.length===0,errs.join(' | '));await ctx.close();
  // B: 4 semanas cheias → ganha 1 coringa
  ({ctx,p,errs}=await open(route,pre,P({ses:[...W('2026-11-16'),...W('2026-11-23'),...W('2026-11-30'),...W('2026-12-07')]}),QUA));
  t=await card(p);ok(tag+' B: 4 semanas + coringa guardado',/4 semanas seguidas/.test(t)&&/coringa guardado/.test(t),t);await ctx.close();
  // C: 4 cheias + semana 2/3 → coringa gasto, contagem mantida
  ({ctx,p,errs}=await open(route,pre,P({ses:[...W('2026-11-09'),...W('2026-11-16'),...W('2026-11-23'),...W('2026-11-30'),S('2026-12-07'),S('2026-12-09')]}),QUA));
  t=await card(p);st=await LS(p,pre);
  ok(tag+' C: semana 2/3 gasta o coringa e mantém 4',/4 semanas seguidas/.test(t)&&!/coringa guardado/.test(t)&&((st.forja.wk||{}).usado||{})['2026-12-07']===1&&(st.forja.wk||{}).cor===0,t+' '+JSON.stringify(st.forja.wk));await ctx.close();
  // D: semana 2/3 sem coringa → recomeça, sem vermelho nem "perdeu"
  ({ctx,p,errs}=await open(route,pre,P({ses:[...W('2026-11-30'),S('2026-12-07'),S('2026-12-09')]}),QUA));
  t=await card(p);ok(tag+' D: sem coringa recomeça com "Semana 1 começa hoje"',/Semana 1 começa hoje/.test(t)&&!/perdeu|perdida/i.test(t),t);
  st=await LS(p,pre);ok(tag+' D: wk.n = 0 e XP/níveis intactos',(st.forja.wk||{}).n===0&&st.log['2026-11-20'].length===1,JSON.stringify(st.forja.wk));await ctx.close();
  // E: semana vazia → recomeça mesmo com coringa
  ({ctx,p,errs}=await open(route,pre,P({ses:[...W('2026-11-09'),...W('2026-11-16'),...W('2026-11-23'),...W('2026-11-30')]}),QUA));
  st=await LS(p,pre);ok(tag+' E: semana 0/3 zera mesmo com coringa',(st.forja.wk||{}).n===0&&(st.forja.wk||{}).cor===1,JSON.stringify(st.forja.wk));await ctx.close();
  // F: dias customizados: 2 dias marcados, 2 treinos/semana contam; 4 dias marcados, 3 treinos não contam
  ({ctx,p,errs}=await open(route,pre,P({dias:[0,3],ses:[S('2026-11-30'),S('2026-12-03'),S('2026-12-07'),S('2026-12-10')]}),QUA));
  t=await card(p);ok(tag+' F: meta = 2 dias marcados',/2 semanas seguidas/.test(t),t);await ctx.close();
  ({ctx,p,errs}=await open(route,pre,P({dias:[0,1,2,4],ses:[...W('2026-11-30'),...W('2026-12-07')]}),QUA));
  st=await LS(p,pre);ok(tag+' F: 4 dias marcados, 3 treinos não fecham',(st.forja.wk||{}).n===0,JSON.stringify(st.forja.wk));await ctx.close();
  // G: faltou na quarta (dia marcado) e volta na sexta com o Dia ruim → +15 "Voltou"
  ({ctx,p,errs}=await open(route,pre,P({ses:[...W('2026-12-07'),S('2026-12-14')]}),SEX));
  await tap(p,'#fjRuim');for(let i=0;i<5;i++)await tap(p,'#fjSet');await p.waitForTimeout(400);
  const sh=await p.textContent('#fjSheet').catch(()=>'');ok(tag+' G: tela final diz "Voltou"',/Voltou\. É isso que constrói o hábito\. \+15 XP/.test(sh),sh.slice(0,300));
  await tap(p,'#fjClose');st=await LS(p,pre);const lg=st.log['2026-12-18']||[];
  ok(tag+' G: XP forja:volta:<dia> = 15, uma vez',lg.filter(e=>e.q==='forja:volta:2026-12-18').length===1&&lg.find(e=>e.q==='forja:volta:2026-12-18').xp===15,JSON.stringify(lg));
  ok(tag+' G: console limpo',errs.length===0,errs.join(' | '));await ctx.close();
  // H: já ganhou o bônus nesta semana → não ganha de novo
  ({ctx,p,errs}=await open(route,pre,P({ses:[...W('2026-12-07'),S('2026-12-14')]},{'2026-12-15':[{q:'forja:volta:2026-12-15',kind:'full',xp:15,stat:'corpo',bonus:0,t:'2026-12-15T10:00:00'}]}),SEX));
  await tap(p,'#fjRuim');for(let i=0;i<5;i++)await tap(p,'#fjSet');await p.waitForTimeout(400);
  st=await LS(p,pre);ok(tag+' H: bônus no máx. 1x por semana',!(st.log['2026-12-18']||[]).some(e=>/^forja:volta:/.test(e.q))&&!/Voltou/.test(await p.textContent('#fjSheet').catch(()=>'')));await ctx.close();
  // I: sem falta (treinou na quarta) → sem bônus
  ({ctx,p,errs}=await open(route,pre,P({ses:[...W('2026-12-07'),S('2026-12-14'),S('2026-12-16')]}),SEX));
  await tap(p,'#fjRuim');for(let i=0;i<5;i++)await tap(p,'#fjSet');await p.waitForTimeout(400);
  st=await LS(p,pre);ok(tag+' I: sem falta, sem bônus',!(st.log['2026-12-18']||[]).some(e=>/^forja:volta:/.test(e.q)));await ctx.close();
}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} PASS`);process.exit(f?1:0);})();
