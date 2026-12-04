// Cartão de entrada da aba Amigos fala da mesma ação que o botão (revisão horária 01/12).
// Achado: o cartão dizia "Entre na guilda" e o botão "Entrar no ranking"; logo abaixo vinha "Entrar numa Guilda"
// (código de convite). Duas coisas com nome de guilda e uma terceira de ranking confundiam o que o toque faz.
// Agora o título diz "Entre no ranking" (o que o botão faz) e o texto cabe em 2 linhas. Nada salvo muda.
// Rode com: python3 -m http.server 8000 & node qa/guilda-cartao.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Ana Teste',startDate:'2026-11-01',profile:{name:'Ana',age:'18 a 29',wake:'07:00',sleep:'23:00'},
  quests:[{id:'u_agua',title:'Beber 6 copos de água',xp:10,stat:'corpo',main:true}]};
const KID=Object.assign({},CFG,{profile:{name:'Ana',age:'kid',wake:'07:00',sleep:'21:00'}});
const PROG={log:{'2026-11-29':[{q:'u_agua',kind:'full',xp:10,stat:'corpo',bonus:0,t:'2026-11-29T10:00:00'}]},zap:{'2026-11-29':1},
  rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'}},simple:{off:'2026-11-01'},velho:'fica'};
const fecha=async p=>{for(let i=0;i<8;i++){const m=p.locator('.sysmodal:not(#tlModal):visible button.go, #levelup:visible #luClose');if(!(await m.count()))break;await m.first().dispatchEvent('click');await p.waitForTimeout(300);}};
async function abre(b,route,pre,cfg,w,rm){const ctx=await b.newContext({viewport:{width:w,height:844},timezoneId:'America/Sao_Paulo',reducedMotion:rm?'reduce':'no-preference'});
  await ctx.route(/fonts\.g/,r=>r.abort());
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.clock.install({time:new Date('2026-11-30T19:30:00-03:00')});
  await p.goto(U+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));
    for(const k of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide'])localStorage.setItem(k,'1');localStorage.setItem('asc-sm-last',String(Date.now()));localStorage.setItem('asc-d1-qa','1');},[cfg,PROG,pre]);
  await p.goto(U+route);await p.waitForTimeout(1800);await fecha(p);await p.waitForTimeout(300);return {ctx,p,errs};}
const gd=p=>p.evaluate(()=>{const e=document.querySelector('#gdPanel li.now');return e?e.innerText.replace(/\s+/g,' '):'';});
const st=(p,pre)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
const tab=p=>p.evaluate(()=>document.body.dataset.tab);
const rankNaTela=p=>p.evaluate(()=>{const r=document.getElementById('rankPanel');if(!r||!r.getClientRects().length)return false;const b=r.getBoundingClientRect();return b.top<innerHeight-60&&b.bottom>0;});
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const [w,rm] of [[390,false],[390,true],[1280,false]]){
  const N=(route?'/comecar/':'/')+' '+w+(rm?' rm':'');
  const {ctx,p,errs}=await abre(b,route,pre,CFG,w,rm);
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="amigos"]').click());await p.waitForTimeout(600);
  const c=await p.evaluate(()=>{const e=document.querySelector('.tmjoin');if(!e||!e.getClientRects().length)return null;
    const t=e.querySelector('b').textContent,tx=e.querySelector('p').textContent,bt=e.querySelector('button');const r=bt.getBoundingClientRect();
    return {t,tx,btn:bt.textContent,h:r.height,lh:parseFloat(getComputedStyle(e.querySelector('p')).lineHeight),ph:e.querySelector('p').getBoundingClientRect().height};});
  ok(N+': cartão de entrada aparece',!!c);if(!c){await ctx.close();continue;}
  ok(N+': título e botão falam da mesma ação (ranking)',/ranking/i.test(c.t)&&/ranking/i.test(c.btn)&&!/guilda/i.test(c.t),c.t+' / '+c.btn);
  ok(N+': texto curto (até 100 letras)',c.tx.length<=100,c.tx.length+'');
  ok(N+': texto em até 3 linhas',c.ph<=c.lh*3+2,c.ph+'/'+c.lh);
  ok(N+': botão com 44 px',c.h>=44,c.h+'');
  ok(N+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const s=await st(p,pre);ok(N+': dados antigos intactos',s.velho==='fica'&&s.log['2026-11-29'].length===1&&s.rpg.cls.id==='mago');
  ok(N+': sem erro de console',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log((R.length-f.length)+'/'+R.length+' passaram');process.exit(f.length?1:0);})().catch(e=>{console.error(e);process.exit(1);});
