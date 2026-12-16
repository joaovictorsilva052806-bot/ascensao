// Reduce-motion na janela de batalha da Torre/Arena (#arModal) e nos pontos do onboarding (08/12, revisão horária 21h23).
// Problema: tools/visual.css redefinia "@keyframes arIn" com translateY(10px) para o painel #arPanel. Como keyframes têm nome
// global, isso substituía o arIn da janela de batalha (tools/arena.css, só opacidade), que roda sem media query: com
// "reduzir movimento" ligado, a janela de batalha subia 10 px ao abrir. E o ponto ativo dos passos do onboarding (.dots i)
// crescia com transição de .3s mesmo com reduce-motion.
// Antes: "#arModal abre sem subir" e "pontos do onboarding sem transição" FALHAM. Depois: passam; sem reduce, a janela segue
// com o esmaecer (opacidade) e o painel da Torre segue subindo.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/reduce-arena.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+JSON.stringify(x).slice(0,300):''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true},{id:'q2',title:'Treino 15 min',xp:15,stat:'corpo'}]};
const D=n=>{const d=new Date();d.setDate(d.getDate()-n);return d.toISOString().slice(0,10);};
const P=()=>{const log={};for(let i=1;i<6;i++)log[D(i)]=[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'x'}];return {log,extra:{},velho:'fica',rpg:{cls:{id:'mago',style:'fant',name:'Mago'},spent:0},simple:{off:1}};};
// animações (CSS) do alvo: nome e se mexem em transform
const anims=(p,sel)=>p.evaluate(sel=>document.getAnimations().filter(a=>{const t=a.effect&&a.effect.target;return t&&t.matches&&t.matches(sel)&&a.effect.getComputedTiming().duration>50;})
  .map(a=>({n:a.animationName||a.transitionProperty||'',mv:(a.effect.getKeyframes()||[]).some(k=>'transform' in k||'translate' in k)})),sel);
async function shut(p){for(let i=0;i<12;i++){const x=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal')].find(x=>!x.hidden&&x.getClientRects().length&&x.id!=='tlModal');if(!m)return null;const b=m.querySelector('[data-esc]')||m.querySelector('button.go')||m.querySelector('button');if(b)b.click();return 1;});if(x==null)break;await p.waitForTimeout(250);}}
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const rm of ['reduce','no-preference']){const tag='/'+route+' '+(rm==='reduce'?'reduce':'normal')+':';
  const ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:rm,serviceWorkers:'block'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(u=>!u.href.startsWith(U),r=>r.abort());
  await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,pre])=>{localStorage.clear();localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');localStorage.setItem('asc-d1-qa','1');},[CFG,P(),pre]);
  await p.goto(U+route);await p.waitForSelector('.quest',{state:'attached'});await p.waitForTimeout(1500);await shut(p);await p.waitForTimeout(600);await shut(p);
  // pontos do onboarding (existem no DOM mesmo escondidos)
  const tr=await p.evaluate(()=>{const i=document.querySelector('.dots i');return i?getComputedStyle(i).transitionDuration:null;});
  if(rm==='reduce')ok(tag+' pontos do onboarding sem transição',tr!==null&&tr.split(',').every(x=>parseFloat(x)===0),tr);
  else ok(tag+' pontos do onboarding ainda animam',tr!==null&&tr.split(',').some(x=>parseFloat(x)>0),tr);
  // Torre/Arena: abre o painel e a batalha
  await p.evaluate(()=>{const t=document.querySelector('#tabbar [data-go="foco"]');if(t)t.click();});await p.waitForTimeout(400);await shut(p);
  await p.evaluate(()=>{const s=document.getElementById('arPanel');if(s&&s.classList.contains('fold')&&!s.classList.contains('open')){s.scrollIntoView({block:'start'});s.querySelector(':scope>.fhd').click();}});await p.waitForTimeout(300);
  const has=await p.evaluate(()=>{const g=document.getElementById('arGo');if(!g||g.disabled)return false;g.click();return true;});
  await p.waitForTimeout(30);
  ok(tag+' janela de batalha abriu',has&&await p.locator('#arModal').count()===1);
  const a=await anims(p,'#arModal');
  if(rm==='reduce')ok(tag+' #arModal abre sem subir (sem transform)',!a.some(x=>x.mv),a);
  else ok(tag+' #arModal segue com o esmaecer (só opacidade)',a.some(x=>/arIn/.test(x.n))&&!a.some(x=>x.mv),a);
  const pn=await p.evaluate(()=>{const e=document.getElementById('arPanel');return e?getComputedStyle(e).animationName:null;});
  if(rm==='reduce')ok(tag+' painel da Torre sem animação de entrada',pn==='none'||pn===null,pn);
  else ok(tag+' painel da Torre segue subindo (arPnIn)',pn==='arPnIn',pn);
  const st=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');ok(tag+' dados antigos intactos',st.velho==='fica'&&Object.keys(st.log).length>=5);
  ok(tag+' console limpo',!errs.length,errs);await ctx.close();}
await b.close();console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('PASS')).length+'/'+R.length+' PASS');process.exit(R.some(x=>x.startsWith('FAIL'))?1:0);})();
