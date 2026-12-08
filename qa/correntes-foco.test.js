// Correntes (tools/chain.*): fechar qualquer janela (✕, Esc, Entendi, Cancelar, Fechar) devolve o foco ao botão que a abriu
// no card da corrente, mesmo depois de janelas encadeadas (recaída → registrada, fissura → por que vale). Antes caía no <body>
// porque chClose() redesenha o painel e o botão guardado some. Raiz e /comecar/, 390x844.
// Rode com: python3 -m http.server 8000 & node qa/correntes-foco.test.js
const {chromium}=require('playwright');require('./hoje-aberto');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true}]};
const CH=[{id:'c1',h:'cigarro',n:'Cigarro ou vape',ic:'🚭',since:'2026-11-20',run:6,best:6,bank:30,restarts:0,last:'2026-11-26',plans:[],trig:{}}];
const P={log:{'2026-11-26':[{q:'q1',xp:10}]},extra:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'},spent:0},chains:CH};
async function shut(p){for(let i=0;i<8;i++){const x=await p.evaluate(()=>{const m=document.querySelector('.sysmodal:not([hidden])');if(!m)return null;const b=m.querySelector('button.go');if(b)b.click();else m.remove();return 1;});if(x==null)break;await p.waitForTimeout(120);}}
const foc=p=>p.evaluate(()=>{const a=document.activeElement;if(!a||a===document.body)return 'body';const card=a.closest('#chPanel .chc');return (card?'card:':'')+(a.textContent||'').trim().slice(0,40);});
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']]){const tag=route?'/comecar/':'/';
  const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());
  await p.clock.install({time:new Date('2026-11-27T10:00:00')});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');},[CFG,P,pre]);
  await p.goto(U+route);await p.waitForTimeout(1300);await shut(p);
  await p.evaluate(()=>{const b=document.querySelector('#tabbar [data-go="hoje"]');if(b)b.click();});await p.waitForTimeout(250);
  const btn=t=>p.locator('#chPanel .chc button',{hasText:t}).first();
  const sheetBtn=t=>p.locator('#chSheet button',{hasText:t}).first();
  const closed=()=>p.evaluate(()=>document.getElementById('chSheet').hidden);
  // 1) Por que vale → Esc
  await btn('Por que vale').focus();await p.keyboard.press('Enter');await p.waitForTimeout(200);
  ok(tag+' abrir: foco vai para dentro da janela',await p.evaluate(()=>!!document.activeElement.closest('#chSheet')));
  await p.keyboard.press('Escape');await p.waitForTimeout(200);
  ok(tag+' Esc: foco volta ao "Por que vale"',await closed()&&/^card:Por que vale/.test(await foc(p)),await foc(p));
  // 2) Por que vale → Entendi
  await btn('Por que vale').click();await p.waitForTimeout(200);await sheetBtn('Entendi').click();await p.waitForTimeout(200);
  ok(tag+' Entendi: foco volta ao "Por que vale"',/^card:Por que vale/.test(await foc(p)),await foc(p));
  // 3) Plano se-então → ✕
  await btn('Plano se-então').click();await p.waitForTimeout(200);await p.click('#chSheet .smx');await p.waitForTimeout(200);
  ok(tag+' ✕: foco volta ao "Plano se-então"',/^card:Plano se-então/.test(await foc(p)),await foc(p));
  // 4) Fissura → Ainda tô com vontade (abre Por que vale) → Entendi: volta à Fissura
  await btn('Fissura agora').click();await p.waitForTimeout(200);await sheetBtn('Ainda tô com vontade').click();await p.waitForTimeout(200);await sheetBtn('Entendi').click();await p.waitForTimeout(200);
  ok(tag+' fissura → por que vale → Entendi: foco volta à "Fissura agora"',/^card:.*Fissura agora/.test(await foc(p)),await foc(p));
  // 5) Recaída → Cancelar
  await btn('Tive uma recaída').click();await p.waitForTimeout(200);await sheetBtn('Cancelar').click();await p.waitForTimeout(200);
  ok(tag+' recaída → Cancelar: foco volta a "Tive uma recaída"',/^card:Tive uma recaída/.test(await foc(p)),await foc(p));
  // 6) Recaída → Registrar → Fechar (janela encadeada)
  await btn('Tive uma recaída').click();await p.waitForTimeout(200);await sheetBtn('Registrar e seguir').click();await p.waitForTimeout(200);await sheetBtn('Fechar').click();await p.waitForTimeout(200);
  ok(tag+' recaída registrada → Fechar: foco volta a "Tive uma recaída"',/^card:Tive uma recaída/.test(await foc(p)),await foc(p));
  const st=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
  ok(tag+' save intacto (recorde e cofre ficam)',st.chains.length===1&&st.chains[0].best===6&&st.chains[0].bank===30&&st.chains[0].restarts===1,JSON.stringify(st.chains[0]));
  ok(tag+' console limpo',!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(f?f+' FALHA(S) de '+R.length:'TUDO OK ('+R.length+')');process.exit(f?1:0);})();
