// Avatar padrão aparece para qualquer nome (revisão horária 30/11 7h23).
// Achado: o avatar inicial sai de um "hash" do nome. Com nome longo (ex.: "Ana Teste", "João Victor") o hash passa de 2^31
// e o deslocamento com sinal (>>) dava cor NEGATIVA (c:-7). O código do avatar ficava inválido: o avatar sumia da aba Hoje
// (botão com 0 px), o selo do rank "E" escapava para fora do painel, e o card/prévias de classe ficavam sem desenho.
// Agora: o padrão usa >>> (sem sinal) e o código lê cada campo dentro da lista. O save antigo NÃO é reescrito.
// Rode com: python3 -m http.server 8000 & node qa/avatar-padrao.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const cfg=name=>({version:3,name,startDate:'2026-11-01',profile:{name:name.split(' ')[0],age:'18 a 29',wake:'07:00',sleep:'23:00'},
  quests:[{id:'u_agua',title:'Beber 6 copos de água',xp:10,stat:'corpo',main:true},{id:'u_ler',title:'Ler 10 páginas',xp:10,stat:'mente',main:true}]});
const prog=av=>{const o={log:{'2026-11-29':[{q:'u_agua',kind:'full',xp:10,stat:'corpo',bonus:0,t:'2026-11-29T10:00:00'}]},
  rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'}},simple:{off:'2026-11-01'},age:'18',velho:'fica'};if(av)o.avatar=av;return o;};
async function abre(b,route,pre,name,av,rm){const ctx=await b.newContext({viewport:{width:390,height:844},timezoneId:'America/Sao_Paulo',reducedMotion:rm?'reduce':'no-preference'});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.clock.install({time:new Date('2026-11-30T10:00:00-03:00')});
  await p.goto(U+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));
    for(const k of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide'])localStorage.setItem(k,'1');localStorage.setItem('asc-sm-last',String(Date.now()));localStorage.setItem('asc-d1-qa','1');},[cfg(name),prog(av),pre]);
  await p.goto(U+route);await p.waitForTimeout(1800);
  for(let i=0;i<8;i++){const m=p.locator('.sysmodal:not(#tlModal):visible button.go, #levelup:visible #luClose');if(!(await m.count()))break;await m.first().dispatchEvent('click');await p.waitForTimeout(300);}
  await p.waitForTimeout(400);return {ctx,p,errs};}
const mede=p=>p.evaluate(()=>{const w=document.getElementById('heroAv'),rk=document.getElementById('rank');if(!w)return null;
  const pn=w.closest('.panel,section')||document.body;const sv=w.querySelector('.hav svg');const r=w.getBoundingClientRect(),k=rk.getBoundingClientRect(),q=pn.getBoundingClientRect();
  return {svg:!!sv,w:Math.round(r.width),rkL:Math.round(k.left),pnL:Math.round(q.left),rkIn:rk.parentElement===w};});
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']]){const N=route?'/comecar/':'/';
  // nomes longos (hash >= 2^31) e curtos: todos mostram avatar
  for(const name of ['Ana Teste','João Victor','Rafael','Maria']){const rm=name==='Rafael';
    const {ctx,p,errs}=await abre(b,route,pre,name,null,rm);const m=await mede(p);
    ok(N+' '+name+': avatar desenhado na aba Hoje',m&&m.svg&&m.w>=60,JSON.stringify(m));
    ok(N+' '+name+': selo do rank dentro do painel',m&&m.rkIn&&m.rkL>=m.pnL,JSON.stringify(m));
    const st=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');const a=st.avatar||{};
    ok(N+' '+name+': avatar padrão salvo só com números válidos (>= 0)',['s','h','hc','c','y','r'].every(k=>Number.isInteger(a[k])&&a[k]>=0),JSON.stringify(a));
    ok(N+' '+name+': dados antigos intactos',st.velho==='fica'&&st.log['2026-11-29'].length===1&&st.rpg.cls.id==='mago');
    ok(N+' '+name+': sem erro de console',!errs.length,errs.join(' | '));await ctx.close();}
  // save antigo já gravado com cor negativa: aparece, e o save não é reescrito
  const velho={s:5,h:1,hc:0,c:-7,a:0,f:0,y:0,r:0,bt:1};
  const {ctx,p,errs}=await abre(b,route,pre,'Ana Teste',velho,false);const m=await mede(p);
  ok(N+' save velho (c:-7): avatar desenhado',m&&m.svg&&m.w>=60,JSON.stringify(m));
  ok(N+' save velho (c:-7): selo do rank dentro do painel',m&&m.rkL>=m.pnL,JSON.stringify(m));
  await p.locator('#heroAv').dispatchEvent('click');await p.waitForTimeout(700);
  const card=await p.evaluate(()=>{const d=[...document.querySelectorAll('.sysmodal,[role=dialog]')].filter(e=>e.getClientRects().length).pop();return d?{svg:!!d.querySelector('svg.av, svg'),t:d.textContent.slice(0,60)}:null;});
  ok(N+' save velho: tocar no avatar abre o card com o desenho',card&&card.svg,JSON.stringify(card));
  const st=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
  ok(N+' save velho: campo antigo não é reescrito (só a tela corrige)',st.avatar&&st.avatar.c===-7&&st.avatar.s===5,JSON.stringify(st.avatar));
  ok(N+' save velho: sem erro de console',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log((R.length-f.length)+'/'+R.length+' passaram');process.exit(f.length?1:0);})();
