// Missão nº 1 (Hoje > "Como você está" > "Se só der para fazer uma coisa hoje"). Problema (13/12): o texto só era gravado no
// evento "change" (sair do campo). Quem digitava a missão e trocava de app (WhatsApp, tela apagada) sem tocar fora PERDIA a
// missão; e o Enter gravava calado: nenhum aviso, foco e teclado presos no campo.
// Antes (main 893b152): 14/26 (6 FAIL por app: sem gravar ao ir para segundo plano nem digitando, Enter sem aviso, sem soltar o foco, sem enterkeyhint, vazio calado).
// Agora (tools/mit.js): grava 0,6 s depois da última letra, na hora ao ir para segundo plano, e o Enter anota + avisa.
// Digitar/Enter não dá XP (o +20 continua só no "Cumpri"); campo antigo do save intacto; raiz e /comecar/; console sem erro.
// Rode com: python3 -m http.server 8000 & node qa/mit-grava.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{'2026-12-01':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-12-01T10:00:00Z'}]},extra:{},faith:{},energy:{},mit:{'2026-12-01':{text:'velha',done:true}},
  reviews:{},money:[],rest:{},ach:{},simple:{off:1},rpg:{cls:{id:'mago',style:'fant',name:'Mago'}},velho:'fica'};
const DIA='2026-12-07';
(async()=>{const b=await chromium.launch();
for(const [nome,path,P] of [['raiz','','ascensao-'],['/comecar/','comecar/','asc-u-']]){
  const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|docs\.google\.com|script\.google\.com/,r=>r.fulfill({status:200,contentType:'text/plain',body:''}));
  const ls={[P+'cfg']:JSON.stringify(CFG),[P+'prog']:JSON.stringify(PROG),[P+'season']:'2',[P+'tele']:JSON.stringify({asked:1}),'asc-d1-qa':'1','asc-gate-qa':'1',[P+'perm']:'1',[P+'intro']:'1'};
  await ctx.addInitScript(ls=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');for(const k in ls)localStorage.setItem(k,ls[k]);},ls);
  await p.clock.install({time:new Date(DIA+'T10:00:00')});await p.goto(U+path);await p.waitForTimeout(1500);
  for(let i=0;i<6;i++){const g=p.locator('.sysmodal button.ghost, .sysmodal .go');if(await g.count()&&await g.first().isVisible()){await g.first().dispatchEvent('click');await p.waitForTimeout(150);}}
  await p.evaluate(()=>{document.querySelectorAll('.sysmodal').forEach(m=>m.remove());const l=document.getElementById('levelup');if(l)l.hidden=true;});
  const mi=p.locator('#mit');
  if(!await mi.isVisible()){await p.locator('section[data-tab="hoje"] h2',{hasText:'Como você está'}).first().click();await p.waitForTimeout(300);}
  ok(nome+': campo da missão nº 1 visível',await mi.isVisible());
  const prog=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),P+'prog');
  const mt=async()=>(((await prog()).mit||{})[DIA]||{}).text;
  // 1) digita e o app vai para segundo plano, sem tocar fora
  await mi.focus();await p.keyboard.type('Entregar a lista');
  await p.evaluate(()=>{Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'));});
  ok(nome+': trocou de app sem sair do campo → missão gravada',await mt()==='Entregar a lista',String(await mt()));
  await p.evaluate(()=>{Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true});document.dispatchEvent(new Event('visibilitychange'));});
  // 2) digita e espera (sem sair do campo, sem Enter)
  await mi.focus();await p.keyboard.type(' de Cálculo');await p.clock.runFor(1000);await p.waitForTimeout(100);
  ok(nome+': grava enquanto digita (sem sair do campo)',await mt()==='Entregar a lista de Cálculo',String(await mt()));
  ok(nome+': campo continua com o foco e o texto enquanto digita',await p.evaluate(()=>document.activeElement&&document.activeElement.id)==='mit'&&await mi.inputValue()==='Entregar a lista de Cálculo');
  // 3) Enter anota e avisa
  await mi.fill('Mandar a proposta');await mi.press('Enter');await p.waitForTimeout(200);
  const t=await p.evaluate(()=>{const t=document.getElementById('toast');return t&&!t.hidden?t.textContent:'';});
  ok(nome+': Enter avisa "Missão nº 1 anotada"',/anotada/i.test(t),t);
  ok(nome+': Enter solta o foco (teclado fecha)',await p.evaluate(()=>!document.activeElement||document.activeElement.id!=='mit'));
  ok(nome+': Enter grava o texto',await mt()==='Mandar a proposta',String(await mt()));
  ok(nome+': campo tem enterkeyhint=done',await mi.getAttribute('enterkeyhint')==='done');
  // 4) Enter vazio pede o texto, sem gravar lixo
  await p.clock.runFor(3000);await mi.fill('');await mi.press('Enter');await p.waitForTimeout(200);
  const t2=await p.evaluate(()=>{const t=document.getElementById('toast');return t&&!t.hidden?t.textContent:'';});
  ok(nome+': Enter vazio pede "Escreva a missão nº 1 primeiro"',/Escreva a missão/.test(t2),t2);
  // 5) sem XP por digitar; Cumpri continua dando +20 uma vez
  let st=await prog();const n=k=>Object.values(st.log).flat().filter(e=>e.q===k).length;
  ok(nome+': digitar/Enter não dá XP',n('q_mit')===0);
  await mi.fill('Mandar a proposta');await p.locator('#mitDone').click();await p.waitForTimeout(300);
  await p.evaluate(()=>{document.querySelectorAll('.sysmodal').forEach(m=>m.remove());});
  st=await prog();ok(nome+': Cumpri marca feita e dá +20 XP uma vez',n('q_mit')===1&&st.mit[DIA].done===true&&st.mit[DIA].text==='Mandar a proposta',JSON.stringify(st.mit));
  ok(nome+': save antigo intacto (campo velho, missão de 01/12, log)',st.velho==='fica'&&st.mit['2026-12-01'].text==='velha'&&st.log['2026-12-01'].length===1);
  ok(nome+': console sem erro',!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log(`${R.length-f.length}/${R.length} PASS`);process.exit(f.length?1:0);})();
