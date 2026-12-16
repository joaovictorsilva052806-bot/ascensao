// Abas: fonte que chega atrasada não deixa os rótulos presos pequenos.
// Problema (achado pelo QA de hora em hora no site publicado, issue #464): a barra de abas mede os rótulos
// (ntTabFit em tools/noite.js) e só voltava a medir no document.fonts.ready. Numa 1ª visita com rede lenta
// a fonte Chakra Petch chega depois disso; a barra ficava no tamanho medido com a fonte reserva (larga):
// rótulos em 9px em vez de 11,5px até o jogador trocar de aba.
// Antes: 9px depois da fonte chegar. Agora: a barra mede de novo quando a fonte termina de carregar (loadingdone).
// Como simula: a chakra-600 do app falha no início (fica a reserva) e depois chega pelo FontFace, sem mexer no DOM.
// Rode com: python3 -m http.server 8000 & node qa/abas-fonte-atrasada.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{name:'Ana',age:'18 a 29',wake:'07:00',sleep:'23:00'},quests:[{id:'u_agua',title:'Beber 6 copos de água',xp:10,stat:'corpo'}]};
const PROG={log:{'2026-11-20':[{q:'u_agua',kind:'full',xp:10,stat:'corpo',bonus:0,t:'2026-11-20T10:00:00'}]},rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'}},simple:{off:'2026-11-01'},age:'18',velho:'fica'};
const fs=p=>p.evaluate(()=>new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(()=>{const bs=[...document.querySelectorAll('#tabbar button')].filter(b=>!b.hidden&&b.getClientRects().length);
  res(bs.map(b=>parseFloat(getComputedStyle(b).fontSize)));}))));
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const vp of [{width:390,height:844},{width:360,height:740}]){
  const N=(route?'/comecar/':'/')+' '+vp.width;
  const ctx=await b.newContext({viewport:vp});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.route(/\/fonts\/chakra-600\.woff2/,r=>r.abort());
  await p.goto(U+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));
    for(const k of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide'])localStorage.setItem(k,'1');localStorage.setItem('asc-sm-last',String(Date.now()));},[CFG,PROG,pre]);
  await p.goto(U+route);await p.waitForTimeout(1800);
  const antes=await fs(p);
  // a fonte "chega": mesma família/peso, carregada depois que tudo assentou, sem nenhuma mudança no DOM
  await p.evaluate(async()=>{const f=new FontFace('Chakra Petch','url('+(location.pathname.includes('/comecar/')?'../':'')+'fonts/chakra-500.woff2)',{weight:'600'});document.fonts.add(f);await f.load();});
  await p.waitForTimeout(500);const depois=await fs(p);
  // referência: o tamanho que a barra escolhe medindo do zero com a fonte já carregada (some e volta uma aba)
  await p.evaluate(()=>{document.querySelector('#tabbar button').hidden=true;});await p.waitForTimeout(150);
  await p.evaluate(()=>{document.querySelector('#tabbar button').hidden=false;});await p.waitForTimeout(300);const ref=await fs(p);
  ok(N+': com a fonte reserva os rótulos encolhem (cenário montado)',antes.length>=4&&antes[0]<ref[0],antes+' vs '+ref);
  ok(N+': fonte chegou, rótulos voltam ao tamanho certo sem trocar de aba',depois[0]===ref[0]&&depois.every(x=>x===depois[0]),'depois '+depois+' · certo '+ref);
  const prog=await p.evaluate(pre=>JSON.parse(localStorage.getItem(pre+'-prog')||'{}'),pre);
  ok(N+': dados antigos intactos',prog.velho==='fica'&&prog.log&&prog.log['2026-11-20']&&prog.log['2026-11-20'].length===1);
  ok(N+': sem erro de console',!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();R.forEach(x=>console.log(x));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log('\n'+(R.length-f)+'/'+R.length+' passaram');process.exit(f?1:0);})();
