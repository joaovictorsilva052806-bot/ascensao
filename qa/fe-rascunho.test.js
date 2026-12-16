// Fé sobre o medo (aba Foco). Problema (13/12): o medo do dia e os 3 agradecimentos só eram gravados no "Salvar o dia".
// Quem escrevia e trocava de app (WhatsApp, tela apagada) ou o celular fechava o app PERDIA o texto; e o Enter no medo do
// dia não fazia nada (a caixa não está num formulário).
// Antes (main 893b152): falham rascunho ao ir para segundo plano, rascunho enquanto digita, texto de volta ao reabrir,
// aviso "Rascunho guardado", Enter passa ao agradecimento e enterkeyhint (raiz e /comecar/).
// Agora (tools/fe.js): rascunho numa chave própria (<cfg>-fe) do aparelho; prog.faith só muda no "Salvar o dia" (+10 XP uma vez),
// rascunho de ontem não volta; save antigo intacto; console sem erro.
// Rode com: python3 -m http.server 8000 & node qa/fe-rascunho.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',faith:true,profile:{age:'adult',faith:true},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{'2026-12-01':[{q:'q_fe',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-12-01T10:00:00Z'}]},extra:{},faith:{'2026-12-01':{intent:'velho',grat:'a'}},energy:{},mit:{},
  reviews:{},money:[],rest:{},ach:{},simple:{off:1},rpg:{cls:{id:'mago',style:'fant',name:'Mago'}},velho:'fica'};
const DIA='2026-12-07';
(async()=>{const b=await chromium.launch();
for(const [nome,path,P] of [['raiz','','ascensao-'],['/comecar/','comecar/','asc-u-']]){
  const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|docs\.google\.com|script\.google\.com/,r=>r.fulfill({status:200,contentType:'text/plain',body:''}));
  const ls={[P+'cfg']:JSON.stringify(CFG),[P+'prog']:JSON.stringify(PROG),[P+'season']:'2',[P+'tele']:JSON.stringify({asked:1}),'asc-d1-qa':'1','asc-gate-qa':'1',[P+'perm']:'1',[P+'intro']:'1',
    [P+'cfg-fe']:JSON.stringify({d:'2026-12-06',i:'medo de ontem',g:''})};
  await ctx.addInitScript(ls=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');for(const k in ls)localStorage.setItem(k,ls[k]);},ls);
  await p.clock.install({time:new Date(DIA+'T10:00:00')});
  const abre=async(dobra=true)=>{await p.goto(U+path);await p.waitForTimeout(1500);
    for(let i=0;i<6;i++){const g=p.locator('.sysmodal button.ghost, .sysmodal .go');if(await g.count()&&await g.first().isVisible()){await g.first().dispatchEvent('click');await p.waitForTimeout(150);}}
    await p.evaluate(()=>{document.querySelectorAll('.sysmodal').forEach(m=>m.remove());const l=document.getElementById('levelup');if(l)l.hidden=true;});
    await p.locator('[data-go="foco"]').first().click();await p.waitForTimeout(300);
    if(dobra&&!await p.locator('#fSave').isVisible()){await p.locator('#faithPanel .fhdb').click();await p.waitForTimeout(200);}};
  await abre();
  const fa=p.locator('#fIntent'),fg=p.locator('#fGrat');
  ok(nome+': painel de fé visível',await fa.isVisible()&&await fg.isVisible());
  ok(nome+': rascunho de ONTEM não volta',await fa.inputValue()==='',await fa.inputValue());
  const prog=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),P+'prog');
  const ras=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),P+'cfg-fe');
  // 1) digita o medo e o app vai para segundo plano, sem tocar fora
  await fa.focus();await p.keyboard.type('Ligar pro cliente');
  await p.evaluate(()=>{Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'));});
  let r=await ras();ok(nome+': trocou de app sem sair do campo → rascunho guardado',r&&r.d===DIA&&r.i==='Ligar pro cliente',JSON.stringify(r));
  await p.evaluate(()=>{Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true});document.dispatchEvent(new Event('visibilitychange'));});
  // 2) Enter passa para os agradecimentos
  ok(nome+': medo do dia tem enterkeyhint=next',await fa.getAttribute('enterkeyhint')==='next');
  await fa.press('Enter');await p.waitForTimeout(150);
  ok(nome+': Enter no medo do dia leva aos agradecimentos',await p.evaluate(()=>document.activeElement&&document.activeElement.id)==='fGrat');
  // 3) digita os agradecimentos e espera (sem sair, sem botão)
  await p.keyboard.type('1. saúde');await p.clock.runFor(1000);await p.waitForTimeout(100);
  r=await ras();ok(nome+': guarda enquanto digita',r&&r.g==='1. saúde',JSON.stringify(r));
  const nota=await p.evaluate(()=>{const n=document.getElementById('fRasc');return n?n.textContent:'';});
  ok(nome+': avisa "Rascunho guardado" e lembra do Salvar',/Rascunho guardado/.test(nota)&&/Salvar o dia/.test(nota),nota);
  let st=await prog();ok(nome+': rascunho não grava no progresso nem dá XP',!st.faith[DIA]&&Object.values(st.log).flat().filter(e=>e.q==='q_fe').length===1,JSON.stringify(st.faith));
  // 4) app fechado e aberto de novo: texto volta
  await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));await p.evaluate(()=>sessionStorage.removeItem('asc-ui-open'));await abre(false);
  ok(nome+': reabriu → medo e agradecimentos de volta',await fa.inputValue()==='Ligar pro cliente'&&await fg.inputValue()==='1. saúde',(await fa.inputValue())+' | '+(await fg.inputValue()));
  ok(nome+': reabriu → painel de fé já aberto (rascunho à vista)',await p.locator('#fSave').isVisible());
  // 5) Salvar o dia grava, dá +10 uma vez e limpa o rascunho
  if(!await p.locator('#fSave').isVisible())await p.locator('#faithPanel .fhdb').click();
  await p.locator('#fSave').click();await p.waitForTimeout(300);
  await p.evaluate(()=>{document.querySelectorAll('.sysmodal').forEach(m=>m.remove());const l=document.getElementById('levelup');if(l)l.hidden=true;});
  st=await prog();const nfe=Object.values(st.log).flat().filter(e=>e.q==='q_fe').length;
  ok(nome+': Salvar grava o dia e dá +10 XP uma vez',st.faith[DIA]&&st.faith[DIA].intent==='Ligar pro cliente'&&st.faith[DIA].grat==='1. saúde'&&nfe===2,JSON.stringify(st.faith[DIA])+' fe='+nfe);
  ok(nome+': Salvar limpa o rascunho e o aviso',await ras()===null&&await p.evaluate(()=>(document.getElementById('fRasc')||{}).textContent==='') );
  ok(nome+': save antigo intacto (campo velho, fé de 01/12)',st.velho==='fica'&&st.faith['2026-12-01'].intent==='velho');
  ok(nome+': console sem erro',!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log(`${R.length-f.length}/${R.length} PASS`);process.exit(f.length?1:0);})();
