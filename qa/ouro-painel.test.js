// Painel "Ouro e Loja" (Progresso) acompanha a pílula 🪙 sem recarregar (revisão horária 28/11 19h23).
// Achado em 390x844 num jogador novo: a pílula dizia "🪙 1" e o painel "0 de Ouro" até recarregar a página,
// porque o Ouro que chega depois do render (Dia completo, moedas do Baú viradas em Ouro) só atualizava a pílula.
// Rode com: python3 -m http.server 8000 & node qa/ouro-painel.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const HOJE='2026-11-28';
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{name:'Ana',age:'18 a 29'},quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true}]};
const PROG=()=>({log:{[HOJE]:[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:HOJE+'T10:00:00'}]},focus2:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'}},simple:{off:'2026-11-01'},age:'18',velho:'fica'});
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const rm of [false,true]){
  const N=(route?'/comecar/':'/')+(rm?' rm':'');
  const ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:rm?'reduce':'no-preference',timezoneId:'America/Sao_Paulo',serviceWorkers:'block'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.clock.install({time:new Date(HOJE+'T19:30:00-03:00')});await p.goto(U+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));
    for(const k of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide'])localStorage.setItem(k,'1');localStorage.setItem('asc-sm-last',String(Date.now()));},[CFG,PROG(),pre]);
  await p.goto(U+route);await p.clock.runFor(3000);
  const le=()=>p.evaluate(pre=>{const pl=document.getElementById('ouroPill');const pn=document.getElementById('orPanel');const sp=pn&&pn.querySelector('.qhead span');
    const st=JSON.parse(localStorage.getItem(pre+'-prog')||'{}');return {pill:pl&&!pl.hidden?pl.textContent.replace(/\D/g,''):null,panel:sp?sp.textContent:'',ouro:st.ouro};},pre);
  let s=await le();
  ok(N+' ganhou Ouro ao abrir (dia completo)',s.ouro>0,JSON.stringify(s));
  ok(N+' painel diz o mesmo saldo da pílula, sem recarregar',s.pill!==null&&s.panel===s.pill+' de Ouro'&&+s.pill===s.ouro,JSON.stringify(s));
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="prog"]').click());await p.clock.runFor(800);s=await le();
  ok(N+' na aba Progresso o painel continua certo',s.panel===s.ouro+' de Ouro',JSON.stringify(s));
  const vis=await p.evaluate(()=>{const pn=document.getElementById('orPanel');return !!pn&&!pn.hidden&&pn.getClientRects().length>0;});ok(N+' painel visível em Progresso',vis);
  const st=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
  ok(N+' dados antigos intactos',st.velho==='fica'&&st.log[HOJE].length>=1&&st.rpg.cls.id==='mago',JSON.stringify(st).slice(0,200));
  ok(N+' console limpo',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log((R.length-f.length)+'/'+R.length+' passaram');process.exit(f.length?1:0);})();
