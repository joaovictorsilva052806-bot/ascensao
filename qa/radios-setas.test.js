// Grupos de opção feitos de botões (role=radiogroup + role=radio): as setas, Home e End trocam a opção como num rádio
// nativo (padrão ARIA, tools/dialogo.js). Antes, no teclado/leitor de tela, as setas não faziam nada no "O que a IA vai montar"
// (IA de 1 toque, aba Mais) nem no "Ícone da guilda" (Nova guilda). O lembrete diário já tinha as próprias setas: não pode pular 2.
// Raiz e /comecar/, 390x844. Rode com: python3 -m http.server 8000 & node qa/radios-setas.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true}]};
const P={log:{'2026-11-26':[{q:'q1',xp:10}]},extra:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'},spent:0},simple:{off:'2026-11-01'},rank:{on:true,asked:true,uid:'abc12345',nick:'Teste'},friends:{l:['Ana'],pend:{},seen:{}},turma:{view:'turma'}};
async function shut(p){for(let i=0;i<8;i++){const x=await p.evaluate(()=>{const m=document.querySelector('.sysmodal:not([hidden])');if(!m)return null;const b=m.querySelector('button.ghost')||m.querySelector('button.go');if(b)b.click();else return null;return 1;});if(x==null)break;await p.waitForTimeout(150);}}
const st=(p,sel)=>p.evaluate(s=>{const g=document.querySelector(s);const c=g&&g.querySelector('[role="radio"][aria-checked="true"]');const a=document.activeElement;
  return {on:c?(c.dataset.m||c.textContent.trim()):null,foc:a&&a.closest(s)?(a.dataset.m||a.textContent.trim()):'fora',n:g?g.querySelectorAll('[aria-checked="true"]').length:0};},sel);
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']]){const tag=route?'/comecar/':'/';
  const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts\.(googleapis|gstatic)|docs\.google|script\.google/,r=>r.abort());
  await p.clock.install({time:new Date('2026-11-27T10:00:00')});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');localStorage.setItem('asc-d1-qa','1');},[CFG,P,pre]);
  await p.goto(U+route);await p.waitForTimeout(1300);await shut(p);
  await p.evaluate(()=>{const b=document.querySelector('#tabbar [data-go="mais"]');if(b)b.click();});await p.waitForTimeout(300);
  await p.evaluate(()=>{const s=document.getElementById('aiPanel');if(s&&s.classList.contains('fold')&&!s.classList.contains('open')){s.scrollIntoView({block:'start'});s.querySelector(':scope>.fhd').click();}});await p.waitForTimeout(300);
  ok(tag+' IA de 1 toque aberta',await p.locator('#aiMode [data-m="dia"]').isVisible());
  const G='#aiMode';
  await p.locator(G+' [data-m="dia"]').focus();
  await p.keyboard.press('ArrowRight');await p.waitForTimeout(80);let s=await st(p,G);
  ok(tag+' IA: → marca e foca "Plano de treino"',s.on==='treino'&&s.foc==='treino'&&s.n===1,JSON.stringify(s));
  ok(tag+' IA: dica do campo acompanha a opção',/3x por semana/.test(await p.getAttribute('#aiWish','placeholder')));
  await p.keyboard.press('ArrowDown');await p.waitForTimeout(80);s=await st(p,G);
  ok(tag+' IA: ↓ vai para "Plano de estudo"',s.on==='estudo'&&s.foc==='estudo',JSON.stringify(s));
  await p.keyboard.press('End');await p.waitForTimeout(80);s=await st(p,G);
  ok(tag+' IA: End vai para a última',s.on==='revisao'&&s.foc==='revisao',JSON.stringify(s));
  await p.keyboard.press('ArrowRight');await p.waitForTimeout(80);s=await st(p,G);
  ok(tag+' IA: → na última dá a volta para a 1ª',s.on==='dia'&&s.foc==='dia',JSON.stringify(s));
  await p.keyboard.press('ArrowLeft');await p.waitForTimeout(80);s=await st(p,G);
  ok(tag+' IA: ← na 1ª dá a volta para a última',s.on==='revisao'&&s.foc==='revisao',JSON.stringify(s));
  await p.keyboard.press('Home');await p.waitForTimeout(80);s=await st(p,G);
  ok(tag+' IA: Home volta para a 1ª',s.on==='dia'&&s.foc==='dia',JSON.stringify(s));
  // seta fora de um radiogroup não faz nada (campo de texto segue andando o cursor)
  await p.locator('#aiWish').fill('abc');await p.locator('#aiWish').focus();await p.keyboard.press('Home');await p.keyboard.press('ArrowRight');await p.keyboard.type('X');
  ok(tag+' campo de texto: setas continuam andando o cursor',await p.inputValue('#aiWish')==='aXbc',await p.inputValue('#aiWish'));
  // Nova guilda: Ícone da guilda
  await p.evaluate(()=>{const b=document.querySelector('#tabbar [data-go="amigos"]');if(b)b.click();});await p.waitForTimeout(500);
  await p.evaluate(()=>{const b=document.querySelector('#tmPanel .tmseg button[data-v="turma"]');if(b)b.click();});await p.waitForTimeout(200);
  await p.evaluate(()=>{const b=document.querySelector('#tmPanel .gtnew');if(b)b.click();});
  await p.waitForTimeout(200);
  const hasG=await p.evaluate(()=>!!document.querySelector('.gtmodal [role="radiogroup"]'));
  if(hasG){const E='.gtmodal [role="radiogroup"]';
    const first=await p.evaluate(e=>{const L=[...document.querySelectorAll(e+' [role="radio"]')];const i=L.findIndex(b=>b.getAttribute('aria-checked')==='true');L[i].focus();return {i,n:L.length,nx:L[(i+1)%L.length].textContent};},E);
    await p.keyboard.press('ArrowRight');await p.waitForTimeout(80);s=await st(p,E);
    ok(tag+' guilda: → troca o ícone e o foco junto',s.on===first.nx&&s.foc===first.nx&&s.n===1,JSON.stringify(s)+' esperado '+first.nx);
    await p.keyboard.press('Escape');await p.waitForTimeout(150);
  } else ok(tag+' guilda: janela Nova guilda abre',false);
  // lembrete: as próprias setas continuam andando 1 chip por vez (sem pular 2)
  const lemb=await p.evaluate(()=>{try{if(typeof lembOffer==='function'){lembOffer();return true;}}catch(e){}return false;});
  await p.waitForTimeout(250);
  const chips=await p.evaluate(()=>[...document.querySelectorAll('.lembchip')].filter(b=>b.getClientRects().length).map(b=>b.dataset.v));
  if(chips.length>2){await p.locator('.lembchip').first().focus();await p.keyboard.press('ArrowRight');await p.waitForTimeout(80);
    const f=await p.evaluate(()=>document.activeElement&&document.activeElement.dataset.v);
    ok(tag+' lembrete: → anda 1 chip (não pula 2)',f===chips[1],f+' esperado '+chips[1]);
  } else R.push('INFO '+tag+' lembrete: oferta não abriu aqui ('+lemb+')');
  const sv=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
  ok(tag+' save intacto (classe e histórico ficam)',sv&&sv.rpg&&sv.rpg.cls&&sv.rpg.cls.id==='mago'&&sv.log&&sv.log['2026-11-26']);
  ok(tag+' console sem erros',errs.length===0,errs.join(' | '));
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.filter(x=>x.startsWith('PASS')).length}/${R.filter(x=>!x.startsWith('INFO')).length}`);process.exit(f?1:0);})();
