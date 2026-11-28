// Dias da semana legíveis na Masmorra e no Mapa de foco (revisão horária 28/11 18h23).
// Achado em 390x844: os rótulos dos dias tinham 10,5px, e o Mapa de foco usava "S T Q Q S S D" (dois Q e três S: qual é qual?).
// Agora os dois usam "seg ter qua qui sex sáb dom" com 12px, numa linha só, sem corte, também a 320px.
// Rode com: python3 -m http.server 8000 & node qa/dias-legiveis.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const DIAS=['seg','ter','qua','qui','sex','sáb','dom'];
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{name:'Ana',age:'18 a 29'},quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true}]};
const PROG=()=>({log:{'2026-11-24':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-11-24T10:00:00'}]},focus2:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'}},simple:{off:'2026-11-01'},age:'18',velho:'fica'});
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const vp of [{width:390,height:844},{width:320,height:640},{width:1280,height:800}])for(const rm of [false,true]){
  const N=(route?'/comecar/':'/')+' '+vp.width+(rm?' rm':'');
  const ctx=await b.newContext({viewport:vp,reducedMotion:rm?'reduce':'no-preference',timezoneId:'America/Sao_Paulo',serviceWorkers:'block'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.clock.install({time:new Date('2026-11-28T18:30:00-03:00')});await p.goto(U+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));
    for(const k of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide'])localStorage.setItem(k,'1');localStorage.setItem('asc-sm-last',String(Date.now()));},[CFG,PROG(),pre]);
  await p.goto(U+route);await p.clock.runFor(2500);
  // Masmorra (Progresso)
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="prog"]').click());await p.clock.runFor(600);
  let s=await p.evaluate(()=>[...document.querySelectorAll('.dun>div')].map(d=>{const sp=d.querySelector('span');const t=sp?[sp]:[];const r=document.createRange();if(t[0])r.selectNodeContents(t[0]);
    const rr=t[0]?r.getBoundingClientRect():{width:0,height:0,left:0,right:0};const c=d.getBoundingClientRect();const fs=parseFloat(getComputedStyle(sp||d).fontSize);
    return {t:t.map(n=>n.textContent.trim()).join(''),fs,lines:t[0]?new Set([...r.getClientRects()].map(q=>Math.round(q.top))).size:0,in:rr.left>=c.left-0.5&&rr.right<=c.right+0.5,w:Math.round(rr.width),cw:Math.round(c.width)};}));
  ok(N+' Masmorra: 7 dias, seg a dom',s.map(x=>x.t).join()===DIAS.join(),JSON.stringify(s.map(x=>x.t)));
  ok(N+' Masmorra: rótulo do dia com 12px ou mais',s.length===7&&s.every(x=>x.fs>=12),s.map(x=>x.fs).join());
  ok(N+' Masmorra: rótulo numa linha e inteiro dentro do quadrado',s.length===7&&s.every(x=>x.lines===1&&x.in),JSON.stringify(s));
  // Mapa de foco (Foco)
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="foco"]').click());await p.clock.runFor(600);
  s=await p.evaluate(()=>{const ls=[...document.querySelectorAll('#fzHeat .fzdl')];const g=document.querySelector('#fzHeat .fzgrid');
    return {t:ls.map(e=>e.textContent),fs:ls.map(e=>parseFloat(getComputedStyle(e).fontSize)),fit:ls.every(e=>e.scrollWidth<=e.clientWidth+1&&e.getClientRects().length===1&&e.getBoundingClientRect().height<parseFloat(getComputedStyle(e).fontSize)*2),
      cells:g?g.querySelectorAll('.fzc').length:0,lab:g?g.getAttribute('aria-label'):'',role:g?g.getAttribute('role'):''};});
  ok(N+' Mapa de foco: dias seg a dom (sem "Q Q" e "S S")',s.t.join()===DIAS.join()&&new Set(s.t).size===7,s.t.join());
  ok(N+' Mapa de foco: rótulo com 12px ou mais',s.fs.length===7&&s.fs.every(x=>x>=12),s.fs.join());
  ok(N+' Mapa de foco: rótulos cabem na coluna, numa linha',s.fit,JSON.stringify(s));
  ok(N+' Mapa de foco: grade de 4 semanas e nome para o leitor de tela iguais',s.cells===28&&s.role==='img'&&/Minutos de foco nas últimas 4 semanas/.test(s.lab),JSON.stringify(s));
  await p.waitForTimeout(1500);const sw=await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]);ok(N+' sem rolagem lateral',sw[0]<=sw[1],sw.join('/'));
  const st=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
  ok(N+' dados antigos intactos',st.velho==='fica'&&st.log['2026-11-24'].length===1&&st.rpg.cls.id==='mago',JSON.stringify(st).slice(0,200));
  ok(N+' console limpo',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log((R.length-f.length)+'/'+R.length+' passaram');process.exit(f.length?1:0);})();
