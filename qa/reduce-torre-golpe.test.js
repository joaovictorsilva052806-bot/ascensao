// Reduce-motion na Torre: o ícone do "golpe pesado" (.twint.twi-heavy .twik) pulsava sem parar mesmo com "reduzir movimento".
// Antes: a regra de reduce (.twint .twik, especificidade 0,2,0) perdia para a do pulso (.twint.twi-heavy .twik, 0,3,0).
// Agora: o reduce cita o seletor do pesado. Teste pela tela: abre a luta, põe cada intenção no aviso e lê a animação.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/reduce-torre-golpe.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'18 a 29'},quests:[{id:'q1',title:'Treino de 20 min',xp:20,stat:'corpo',main:true}]};
const PROG={log:{'2026-11-24':[{q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},
  rpg:{cls:{id:'guerreiro',style:'fant',name:'Guerreiro',stat:'corpo'},seen:{foco:1,vendas:1,mente:1,corpo:1}},simple:{off:'2026-11-01'},arena:{fl:40,best:39}};
async function abre(b,route,pre,rm){const ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:rm?'reduce':'no-preference'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts\.g|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));
  await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,k])=>{localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');localStorage.setItem(k+'-tele','{"asked":1}');},[CFG,PROG,pre]);
  await p.goto(U+route);await p.waitForTimeout(1500);
  for(let i=0;i<8;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal:not([hidden]):not(#clsModal):not(#tlModal) button.go, #levelup:not([hidden]) #luClose')].find(x=>x.getClientRects().length);if(m){m.click();return 1;}return 0;});if(!n)break;await p.waitForTimeout(250);}
  await p.evaluate(()=>{const t=document.querySelector('#tabbar [data-go="foco"]');if(t)t.click();});await p.waitForTimeout(400);
  await p.evaluate(()=>{const s=document.getElementById('smSheet');if(s)s.hidden=true;document.getElementById('arGo').click();});await p.waitForTimeout(600);
  return {ctx,p,errs};}
const le=p=>p.evaluate(()=>{const e=document.getElementById('twInt');if(!e)return null;const o={};
  for(const k of ['atk','heavy','shield','curse']){e.className='twint twi-'+k;const i=e.querySelector('.twik');o[k]=i?getComputedStyle(i).animationName:'sem-icone';}return o;});
(async()=>{const b=await chromium.launch();
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']]){
  let {ctx,p,errs}=await abre(b,route,pre,false);
  const A=await le(p);
  ok(tag+': com movimento, o golpe pesado avisa pulsando (controle)',A&&A.heavy==='twWarn',JSON.stringify(A));await ctx.close();
  ({ctx,p,errs}=await abre(b,route,pre,true));
  const B=await le(p);
  ok(tag+': aviso de intenção aparece na luta',!!B,'sem #twInt');
  ok(tag+': com "reduzir movimento", nenhum ícone de intenção pulsa',B&&Object.values(B).every(v=>v==='none'||v==='sem-icone'),JSON.stringify(B));
  const M=await p.evaluate(()=>{const e=document.getElementById('twInt');if(e)e.className='twint twi-heavy';return document.getAnimations().filter(a=>{const t=a.effect&&a.effect.target;return t&&t.closest&&t.closest('#twInt')&&a.effect.getTiming().iterations===Infinity;}).length;});
  ok(tag+': nenhuma animação sem fim dentro do aviso com reduce',M===0,'animações: '+M);
  ok(tag+': sem erros na página',errs.length===0,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' PASS');process.exit(f?1:0);})();
