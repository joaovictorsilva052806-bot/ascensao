// O atalho "Veja seu lugar no ranking" leva para onde o ranking está (revisão horária 30/11 19h23).
// Achado: o ranking mudou para a aba Amigos (tools/turma.js), mas o passo 3 do "Comece por aqui" ainda dizia
// "Em Progresso", o toque abria Progresso (sem ranking nenhum) e já dava o passo como feito; o desafio relâmpago dizia
// "Entre no ranking (em Progresso)" e o 🏆 do topo, pelo teclado, também caía em Progresso. Agora: texto diz Amigos,
// o toque abre Amigos com o ranking na tela, e o passo só conta quando a pessoa abre Amigos. Criança (sem Amigos)
// segue indo para Progresso ver a evolução. Nada novo é gravado: só usa prog.gd.rank, que já existia.
// Rode com: python3 -m http.server 8000 & node qa/ranking-em-amigos.test.js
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
  let {ctx,p,errs}=await abre(b,route,pre,CFG,w,rm);
  const t=await gd(p);
  ok(N+': passo 3 do guia aponta para Amigos',/ranking/.test(t)&&/Em Amigos/.test(t)&&!/Progresso/.test(t),t);
  const z=await p.evaluate(()=>{const e=document.querySelector('.zaprank');return e?e.textContent:'';});
  ok(N+': desafio relâmpago manda entrar no ranking em Amigos',/em Amigos/.test(z)&&!/Progresso/.test(z),z);
  // abrir Progresso não dá o passo como feito (o ranking não está lá)
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="prog"]').click());await p.waitForTimeout(400);
  ok(N+': abrir Progresso não conta como "ver o ranking"',!((await st(p,pre)).gd||{}).rank,JSON.stringify((await st(p,pre)).gd));
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="hoje"]').click());await p.waitForTimeout(400);
  await p.locator('#gdPanel li.now button').click();await p.waitForTimeout(1000);
  ok(N+': tocar no passo abre a aba Amigos',await tab(p)==='amigos',await tab(p));
  ok(N+': o ranking aparece na tela',await rankNaTela(p));
  let s=await st(p,pre);
  ok(N+': passo marcado e dados antigos intactos',s.gd&&s.gd.rank===1&&s.velho==='fica'&&s.log['2026-11-29'].length===1&&s.rpg.cls.id==='mago',JSON.stringify(s).slice(0,200));
  ok(N+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  ok(N+': sem erro de console',!errs.length,errs.join(' | '));await ctx.close();
  // abrir a aba Amigos direto também conta
  ({ctx,p,errs}=await abre(b,route,pre,CFG,w,rm));
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="amigos"]').click());await p.waitForTimeout(400);
  ok(N+': abrir Amigos conta como "ver o ranking"',((await st(p,pre)).gd||{}).rank===1);await ctx.close();
  // criança: sem aba Amigos, o passo segue indo para Progresso
  ({ctx,p,errs}=await abre(b,route,pre,KID,w,rm));
  const tk=await gd(p);
  ok(N+' criança: passo 3 é "Veja sua evolução" em Progresso',/evolução/.test(tk)&&/Progresso/.test(tk)&&!/ranking/i.test(tk),tk);
  if(await p.locator('#gdPanel li.now button').count()){await p.locator('#gdPanel li.now button').click();await p.waitForTimeout(800);}
  ok(N+' criança: toque abre Progresso',await tab(p)==='prog',await tab(p));
  ok(N+' criança: aba Amigos segue escondida',await p.evaluate(()=>{const b=document.querySelector('#tabbar [data-go="amigos"]');return !b||!b.getClientRects().length;}));
  ok(N+' criança: sem erro de console',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log((R.length-f.length)+'/'+R.length+' passaram');process.exit(f.length?1:0);})().catch(e=>{console.error(e);process.exit(1);});
