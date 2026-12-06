// Reduce-motion na entrada e nas trocas de tela: com "reduzir movimento" ligado, nada se move ao abrir o app (lista de tarefas),
// ao trocar de aba (traço da aba ativa) nem ao abrir o cartão da missão (▶). Sem reduce-motion, os efeitos continuam.
// Mede document.getAnimations() de verdade (animação e transição CSS que mexem em transform), nas duas rotas.
// Rode com: python3 -m http.server 8000 & node qa/reduce-entrada.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true},{id:'q2',title:'Treino 15 min',xp:15,stat:'corpo'}]};
const D=n=>{const d=new Date();d.setDate(d.getDate()-n);return d.toISOString().slice(0,10);};
const P=()=>{const log={};for(let i=1;i<6;i++)log[D(i)]=[{q:'q1',xp:10}];return {log,extra:{},velho:'fica',rpg:{cls:{id:'mago',style:'fant',name:'Mago'},spent:0},simple:{off:1}};};
// animações rodando que mexem em transform (opacidade pura não conta como movimento)
const moving=p=>p.evaluate(()=>document.getAnimations().filter(a=>{const e=a.effect;if(!e||a.playState!=='running')return false;const t=e.getComputedTiming();if(!(t.duration>50))return false;
  const kf=e.getKeyframes?e.getKeyframes():[];return kf.some(k=>'transform' in k||'translate' in k||'scale' in k);}).map(a=>{const t=a.effect.target;return (t.id?'#'+t.id:t.tagName.toLowerCase()+'.'+[...t.classList].join('.'))+(a.effect.pseudoElement||'')+' '+(a.animationName||a.transitionProperty||'');}));
async function shut(p){for(let i=0;i<12;i++){const x=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal')].find(x=>!x.hidden&&x.getClientRects().length&&x.id!=='tlModal');if(!m)return null;const b=m.querySelector('button.go')||m.querySelector('button');if(b)b.click();return 1;});if(x==null)break;await p.waitForTimeout(250);}
  const t=await p.$('#tlModal button.ghost');if(t&&await t.isVisible())await t.click().catch(()=>{});}
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const rm of ['reduce','no-preference']){const tag='/'+route+' '+(rm==='reduce'?'reduce':'normal')+':';
  const ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:rm,serviceWorkers:'block'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');localStorage.setItem('asc-d1-qa','1');},[CFG,P(),pre]);
  await p.goto(U+route);await p.waitForSelector('.quest',{state:'attached'});await p.waitForTimeout(60);
  const a1=(await moving(p)).filter(x=>/quest/.test(x));
  if(rm==='reduce')ok(tag+' lista de tarefas entra sem deslizar',!a1.length,a1.join());else ok(tag+' lista de tarefas ainda desliza na entrada',a1.length>0);
  await p.waitForTimeout(1500);await shut(p);await p.waitForTimeout(900);await shut(p);
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="prog"]').click());await p.waitForTimeout(40);
  const a2=(await moving(p)).filter(x=>/^button/.test(x));
  if(rm==='reduce')ok(tag+' trocar de aba: traço da aba ativa não cresce',!a2.length,a2.join());else ok(tag+' trocar de aba: traço ainda cresce',a2.length>0);
  await p.waitForTimeout(500);await p.evaluate(()=>document.querySelector('#tabbar [data-go="hoje"]').click());await p.waitForTimeout(500);await shut(p);
  const go=await p.evaluate(()=>{const b=[...document.querySelectorAll('.msgo')].find(x=>x.getClientRects().length);if(b){b.click();return true;}return false;});
  await p.waitForTimeout(40);const a3=(await moving(p)).filter(x=>/mscard/.test(x));
  ok(tag+' cartão da missão abriu (▶)',go&&await p.evaluate(()=>!!document.querySelector('.mscard')));
  if(rm==='reduce')ok(tag+' cartão da missão abre sem subir',!a3.length,a3.join());else ok(tag+' cartão da missão ainda sobe',a3.length>0);
  const st=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');ok(tag+' dados antigos intactos',st.velho==='fica'&&Object.keys(st.log).length>=5);
  ok(tag+' console limpo',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('PASS')).length+'/'+R.length);process.exit(R.some(x=>x.startsWith('FAIL'))?1:0);})();
