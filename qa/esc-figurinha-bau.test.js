// Teclado: Esc fecha a janela da figurinha ("⭐ Colar figurinha", todas as idades) e o Baú do dia depois de aberto,
// igual ao botão de saída (Agora não / Fechar), marcado com data-esc (tools/dialogo.js). Revisão horária 04/12 15h23.
// Antes: nessas janelas o Esc não fazia nada (só o toque fechava). Nada salvo muda: Esc não cola figurinha e o prêmio do baú
// continua pago uma vez só.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/esc-figurinha-bau.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const QS=[{id:'q1',title:'Ler 10 páginas',xp:20,stat:'mente',main:true},{id:'s_fech',title:'Antes de dormir: marcar o que fiz hoje',xp:15,stat:'foco',main:true}];
const CFG={version:3,name:'Teste',startDate:'2026-11-20',profile:{name:'Ana',age:'18 a 29'},quests:QS};
const PROG=()=>({log:{'2026-11-25':[{q:'q1',kind:'full',xp:20,stat:'mente',bonus:0,t:'2026-11-25T10:00:00'}]},rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'}},simple:{off:'2026-11-01'},velho:'fica'});
async function drain(p){for(let k=0;k<2;k++){for(let i=0;i<10;i++){const m=p.locator('.sysmodal:not(#bxModal):not(.mumodal) button.go');if(!(await m.count()))break;await m.first().dispatchEvent('click');await p.waitForTimeout(150);}
  const n=p.locator('#lembNo');if(await n.count())await n.first().dispatchEvent('click');await p.waitForTimeout(600);}}
const vis=(p,s)=>p.evaluate(s=>[...document.querySelectorAll(s)].some(x=>x.getClientRects().length),s);
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const rm of [false,true]){
  const N=(route?'/comecar/':'/')+(rm?' rm':'');
  const ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:rm?'reduce':'no-preference',timezoneId:'America/Sao_Paulo',serviceWorkers:'block'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,body:''}));
  await p.clock.install({time:new Date('2026-11-25T21:30:00-03:00')});await p.goto(U+'privacidade/'); // semeia fora do app
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));
    for(const k of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide'])localStorage.setItem(k,'1');localStorage.setItem('asc-sm-last',String(Date.now()));
    for(const k of ['asc-u-lemb','ascensao-lemb'])localStorage.setItem(k,'{"r":"nao","a":{"1":"x","2":"x"}}');},[CFG,PROG(),pre]);
  await p.goto(U+route);await p.waitForTimeout(1800);await drain(p);
  const saved=()=>p.evaluate(pre=>JSON.parse(localStorage.getItem(pre+'-prog')),pre);
  // 1) figurinha: conclui a 1ª tarefa, toca no atalho, Esc fecha sem colar nada
  for(let i=0;i<6;i++){await drain(p);await p.locator('#quests .quest[data-q="q1"] button.go').first().dispatchEvent('click');await p.waitForTimeout(400);
    if((await saved()).log['2026-11-25'].some(e=>e.q==='q1'))break;}
  let chip=false;for(let i=0;i<30&&!chip;i++){await drain(p);chip=await vis(p,'#muChip');if(!chip)await p.waitForTimeout(400);}
  ok(N+' atalho ⭐ Colar figurinha aparece',chip);
  if(chip){await p.locator('#muChip').click();await p.waitForTimeout(300);
    ok(N+' janela da figurinha abriu',await vis(p,'.mumodal'));
    ok(N+' "Agora não" marcado como saída segura',await p.evaluate(()=>{const b=[...document.querySelectorAll('.mumodal button')].find(x=>x.textContent==='Agora não');return !!(b&&b.dataset.esc);}));
    await p.keyboard.press('Escape');await p.waitForTimeout(300);
    ok(N+' Esc fecha a figurinha',!(await vis(p,'.mumodal')));
    const s=await saved();ok(N+' Esc não cola figurinha',!(s.mural&&s.mural.stk&&Object.values(s.mural.stk).some(a=>a.length)),JSON.stringify(s.mural||{}));}
  // 2) baú do dia: fecha o dia, abre o baú, Esc fecha; prêmio pago uma vez só
  await p.locator('#quests .quest[data-q="s_fech"] button.go').first().dispatchEvent('click');await p.waitForTimeout(1500);await drain(p);
  let bx=await vis(p,'#bxModal');ok(N+' baú abre ao fechar o dia',bx);
  if(bx){await p.keyboard.press('Escape');await p.waitForTimeout(200);
    ok(N+' Esc com o baú fechado não fecha (é preciso abrir)',await vis(p,'#bxModal'));
    for(let i=0;i<(rm?1:3);i++){await p.locator('#bxModal .bxbtn').dispatchEvent('click');await p.waitForTimeout(120);}
    await p.waitForTimeout(900);
    ok(N+' baú aberto mostra Fechar',await vis(p,'#bxModal .bxrow:not([hidden]) button'));
    await p.keyboard.press('Escape');await p.waitForTimeout(300);
    ok(N+' Esc fecha o baú aberto',!(await vis(p,'#bxModal')));
    const s=await saved();const tk='2026-11-25';const n=(s.log[tk]||[]).filter(e=>e.q==='ach:bau:'+tk).length;
    ok(N+' prêmio do baú pago 1 vez',n===1,'entradas='+n);
    ok(N+' campo antigo continua',s.velho==='fica');}
  ok(N+' sem erro de JS',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
