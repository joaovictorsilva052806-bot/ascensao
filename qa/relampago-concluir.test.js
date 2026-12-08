// Desafio relâmpago: o "Concluir" antes da hora (29/11, revisão horária).
// Antes: no desafio de tempo ou de contagem, o Concluir ficava disabled mas com o MESMO brilho do botão ativo; tocar não fazia nada
// e a única explicação era um title ("Complete primeiro"), que o celular não mostra. Para quem tem TDAH, toque morto = "travou" = desiste.
// Agora: o Concluir aparece apagado (aria-disabled), uma linha curta diz o que falta, e o toque antes da hora responde na hora
// (linha em destaque, leitor de tela, foco vai para o ▶ Começar ou para o círculo). Nada novo salvo; XP e regras iguais.
// Rode com: python3 -m http.server 8000 & node qa/relampago-concluir.test.js
const {chromium}=require('playwright');require('./hoje-aberto');const B=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-20',profile:{age:'adult'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{},extra:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'}},velho:'fica'};
async function drain(p){for(let k=0;k<2;k++){for(let i=0;i<10;i++){const m=p.locator('.sysmodal:not([hidden]) button.go');if(!(await m.count()))break;await m.first().dispatchEvent('click');await p.waitForTimeout(150);}await p.waitForTimeout(500);}}
const zapXP=(p,pre)=>p.evaluate(pre=>{const o=JSON.parse(localStorage.getItem(pre+'-prog')||'{}');let n=0;for(const d in o.log||{})for(const e of o.log[d]||[])if(/^zap:/.test(e.q))n+=e.xp;return n;},pre);
const fin=p=>p.locator('#zapSheet .msend button.go');
const look=p=>p.evaluate(()=>{const b=document.querySelector('#zapSheet .msend button.go');const h=document.getElementById('zapHint');const cs=getComputedStyle(b);
  return {ad:b.getAttribute('aria-disabled'),dis:b.disabled,op:+cs.opacity,dim:cs.color!=='rgb(233, 254, 255)',col:cs.color,sh:cs.boxShadow,hint:h&&h.getClientRects().length?h.textContent:null,nudge:!!h&&h.classList.contains('nudge'),anim:h?getComputedStyle(h).animationName:'',desc:b.getAttribute('aria-describedby'),
    live:(document.querySelector('#zapSheet [aria-live]')||{}).textContent||'',focus:document.activeElement?(document.activeElement.className+'|'+document.activeElement.textContent.trim()):'',open:!document.getElementById('zapSheet').hidden};});
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const [vp,rm] of [[{width:390,height:844},false],[{width:390,height:844},true],[{width:1280,height:800},false]]){
  const tag=' ['+(route?'/comecar/':'/')+' '+vp.width+(rm?' reduce':'')+']';
  const ctx=await b.newContext({viewport:vp,reducedMotion:rm?'reduce':'no-preference'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,body:''}));
  // 29/11/2026: o sorteio do dia traz "Alongar 1 min" (tempo), "Ler 5 páginas" e "8 flexões" (contagem)
  await p.clock.install({time:new Date('2026-11-29T12:30:00')});await p.goto(B+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-perm','1');localStorage.setItem(pre+'-intro','1');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));},[CFG,PROG,pre]);
  await p.goto(B+route);await p.waitForTimeout(1500);await drain(p);
  const ids=await p.$$eval('#zapPanel .zapc',a=>a.map(e=>e.dataset.id));
  ok('o dia tem o desafio de tempo e um de contagem'+tag,ids.includes('alon')&&ids.includes('ler'),ids.join());
  // ---- tempo: Alongar 1 min ----
  await p.locator('#zapPanel .zapc[data-id="alon"]').click();await p.waitForTimeout(250);
  let L=await look(p);
  ok('tempo: Concluir apagado antes de começar (aria-disabled, sem brilho)'+tag,L.ad==='true'&&!L.dis&&L.dim&&L.sh==='none',JSON.stringify(L));
  ok('tempo: a linha diz o que falta, à vista'+tag,!!L.hint&&/Começar/.test(L.hint)&&L.desc==='zapHint',String(L.hint));
  const xp0=await zapXP(p,pre);
  await fin(p).click({force:true});await p.waitForTimeout(200);L=await look(p); // força: o Playwright trata aria-disabled como desligado; o dedo não
  ok('tempo: tocar antes da hora responde (destaque + leitor de tela) e não fecha'+tag,L.open&&L.nudge&&/Começar/.test(L.live),JSON.stringify(L));
  ok('tempo: o foco vai para o ▶ Começar'+tag,/Começar/.test(L.focus),L.focus);
  ok('tempo: nada de XP antes da hora'+tag,(await zapXP(p,pre))===xp0);
  ok('reduce-motion: a dica em destaque não treme'+tag,rm?L.anim==='none':L.anim!=='none',L.anim);
  await p.locator('#zapSheet .mscard .go',{hasText:'Começar'}).click();await p.waitForTimeout(200);L=await look(p);
  ok('tempo: com o timer rodando, a linha muda para "quando o tempo acabar"'+tag,L.ad==='true'&&/tempo acabar/.test(L.hint||''),JSON.stringify(L));
  await p.clock.runFor(61000);await p.waitForTimeout(200);L=await look(p);
  ok('tempo: no fim, Concluir acende (sem aria-disabled, cor cheia) e a linha some'+tag,L.ad===null&&!L.dis&&!L.dim&&L.sh!=='none'&&L.hint===null,JSON.stringify(L));
  await fin(p).click();await p.waitForTimeout(300);await drain(p);
  ok('tempo: Concluir dá os +10 XP de sempre e fecha'+tag,(await zapXP(p,pre))===xp0+10&&!(await look(p).catch(()=>({open:false}))).open);
  // ---- contagem: Ler 5 páginas ----
  await p.locator('#zapPanel .zapc[data-id="ler"]').click();await p.waitForTimeout(250);L=await look(p);
  ok('contagem: Concluir apagado e a linha diz "5 de 5"'+tag,L.ad==='true'&&/5 de 5/.test(L.hint||''),JSON.stringify(L));
  await fin(p).click({force:true});await p.waitForTimeout(200);L=await look(p); // força: o Playwright trata aria-disabled como desligado; o dedo não
  ok('contagem: tocar antes da hora leva o foco ao círculo'+tag,L.open&&L.nudge&&/zaptap/.test(L.focus),L.focus);
  for(let i=0;i<5;i++)await p.locator('#zapSheet .zaptap').click();await p.waitForTimeout(150);L=await look(p);
  ok('contagem: 5 de 5 acende o Concluir'+tag,L.ad===null&&!L.dim&&L.hint===null,JSON.stringify(L));
  await fin(p).click();await p.waitForTimeout(300);await drain(p);
  ok('contagem: +10 XP'+tag,(await zapXP(p,pre))===xp0+20);
  const st=await p.evaluate(pre=>JSON.parse(localStorage.getItem(pre+'-prog')),pre);
  ok('dado antigo intacto'+tag,st.velho==='fica'&&!!st.zap);
  ok('console limpo'+tag,errs.length===0,errs.join(' | '));
  await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log(`\n${R.length-f.length}/${R.length} passaram`);process.exit(f.length?1:0);})();
