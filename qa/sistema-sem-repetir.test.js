// A ficha não repete a barra do Sistema (revisão horária 29/11 21h23).
// Achado: na aba Hoje a linha [SISTEMA] da ficha dizia "Bom dia, Ana. Próxima missão: Revisão ativa." e, logo abaixo,
// a barra [ SISTEMA ] dizia "Próxima: Revisão ativa". A mesma frase 2 vezes empurrava a 1ª tarefa para fora da 1ª tela
// em 320px. Agora, quando a barra já mostra a próxima, a ficha fica só com a saudação ("Bom dia, Ana. Bom ritmo.").
// Sem a barra (ou com outra tarefa nela), a frase continua. Nada é gravado: só texto na tela.
// Rode com: python3 -m http.server 8000 & node qa/sistema-sem-repetir.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Ana Teste',startDate:'2026-11-01',profile:{name:'Ana',age:'18 a 29',wake:'07:00',sleep:'23:00'},
  quests:[{id:'u_agua',title:'Beber 6 copos de água',xp:10,stat:'corpo',main:true},{id:'u_ler',title:'Ler 10 páginas do livro',xp:10,stat:'mente',main:true},{id:'u_along',title:'Alongar 5 minutos',xp:10,stat:'corpo',main:true}]};
const PROG={log:{'2026-11-28':[{q:'u_agua',kind:'full',xp:10,stat:'corpo',bonus:0,t:'2026-11-28T10:00:00'}],'2026-11-29':[{q:'u_agua',kind:'full',xp:10,stat:'corpo',bonus:0,t:'2026-11-29T10:00:00'}]},
  rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'}},simple:{off:'2026-11-01'},age:'18',velho:'fica'};
const leia=p=>p.evaluate(()=>{const l=document.getElementById('sysLine');const b=document.querySelector('#smBar .smbn');
  return {line:l?(l.dataset.t||l.textContent):'',bar:b?b.textContent:'',barOn:!!(b&&b.getClientRects().length)};});
async function abre(b,route,pre,hora,rm,prog){const ctx=await b.newContext({viewport:{width:390,height:844},timezoneId:'America/Sao_Paulo',reducedMotion:rm?'reduce':'no-preference'});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.clock.install({time:new Date('2026-11-30T'+hora+':00-03:00')});
  await p.goto(U+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));
    for(const k of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide'])localStorage.setItem(k,'1');localStorage.setItem('asc-sm-last',String(Date.now()));localStorage.setItem('asc-d1-qa','1');},[CFG,prog||PROG,pre]);
  await p.goto(U+route);await p.waitForTimeout(1800);
  for(let i=0;i<8;i++){const m=p.locator('.sysmodal:not(#tlModal):visible button.go, #levelup:visible #luClose');if(!(await m.count()))break;await m.first().dispatchEvent('click');await p.waitForTimeout(300);}
  await p.waitForTimeout(400);return {ctx,p,errs};}
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const rm of [false,true]){
  const N=(route?'/comecar/':'/')+(rm?' rm':'');
  // manhã, nada feito: a barra diz a próxima e a ficha não repete
  let {ctx,p,errs}=await abre(b,route,pre,'10:00',rm);let s=await leia(p);
  ok(N+' 10h: barra mostra "Próxima: <tarefa>"',s.barOn&&/^Próxima: /.test(s.bar),JSON.stringify(s));
  ok(N+' 10h: ficha sem "Próxima missão" (era repetido)',!/Próxima missão/.test(s.line),JSON.stringify(s));
  ok(N+' 10h: ficha continua com a saudação',/^Bom dia, Ana\./.test(s.line),JSON.stringify(s));
  const nome=s.bar.replace(/^Próxima: /,'');
  ok(N+' 10h: o nome da próxima aparece 1 vez só entre ficha e barra',nome.length>3&&!s.line.includes(nome),JSON.stringify(s));
  // marca 1 tarefa pela tela: a ficha diz "Bom ritmo." e segue sem repetir a barra
  const f=p.locator('#quests .quest.next button.go');if(await f.count())await f.first().dispatchEvent('click');await p.waitForTimeout(1200);
  for(let i=0;i<8;i++){const m=p.locator('.sysmodal:not(#tlModal):visible button.go, #levelup:visible #luClose');if(!(await m.count()))break;await m.first().dispatchEvent('click');await p.waitForTimeout(300);}
  s=await leia(p);
  ok(N+' depois de 1 tarefa: "Bom ritmo." sem repetir a próxima',/Bom ritmo\.$/.test(s.line)&&!/Próxima missão/.test(s.line)&&/^Próxima: /.test(s.bar),JSON.stringify(s));
  // abrir outra aba e voltar não traz a frase de volta
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="prog"]').click());await p.waitForTimeout(300);
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="hoje"]').click());await p.waitForTimeout(600);s=await leia(p);
  ok(N+' trocar de aba e voltar: ficha segue enxuta',!/Próxima missão/.test(s.line),JSON.stringify(s));
  const st=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
  ok(N+' dados antigos intactos',st.velho==='fica'&&st.log['2026-11-28'].length===1&&st.rpg.cls.id==='mago',JSON.stringify(st).slice(0,160));
  ok(N+' 10h: sem erro de console',!errs.length,errs.join(' | '));await ctx.close();
  // dia todo feito: a ficha segue com a mensagem de dia completo (não some nada)
  const done=JSON.parse(JSON.stringify(PROG));done.log['2026-11-30']=CFG.quests.map(q=>({q:q.id,kind:'full',xp:10,stat:q.stat,bonus:0,t:'2026-11-30T09:00:00'}));
  ({ctx,p,errs}=await abre(b,route,pre,'10:00',rm,done));s=await leia(p);
  ok(N+' dia completo: ficha mantém "Missão diária completa"',/Missão diária completa/.test(s.line),JSON.stringify(s));
  ok(N+' dia completo: sem erro de console',!errs.length,errs.join(' | '));await ctx.close();
  // à noite a ficha dá a sugestão com o mínimo (informação a mais que a barra): continua
  ({ctx,p,errs}=await abre(b,route,pre,'21:00',rm));s=await leia(p);
  ok(N+' 21h: ficha mantém a "Sugestão" da noite',/Sugestão: /.test(s.line)||/em risco/.test(s.line),JSON.stringify(s));
  ok(N+' 21h: sem erro de console',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log((R.length-f.length)+'/'+R.length+' passaram');process.exit(f.length?1:0);})();
