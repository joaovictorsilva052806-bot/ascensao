// Mais › Minhas tarefas: o botão "+ Nova" tem alvo de toque de pelo menos 44x44 px (antes 41x44).
// Raiz e /comecar/, 390x844 (reduce-motion) e 1280x800; console limpo; abre o editor; dados intactos.
// Rode com: python3 -m http.server 8000 & node qa/nova-tarefa-alvo.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{},extra:{},ach:{},velho:'fica',rpg:{cls:{id:'mago',style:'fant',name:'Mago'}},simple:{off:'2026-11-01'}};
(async()=>{const b=await chromium.launch();
for(const [base,pre] of [['','ascensao-'],['comecar/','asc-u-']])for(const [W,H,rm] of [[390,844,'reduce'],[1280,800,'no-preference']]){
  const ctx=await b.newContext({viewport:{width:W,height:H},reducedMotion:rm});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate|Content Security Policy/.test(m.text()))errs.push(m.text())});
  await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:'nome,xp\n'}));
  await ctx.addInitScript(k=>{try{localStorage.setItem(k+'tele',JSON.stringify({asked:1}))}catch(e){}},pre);
  await p.goto(U+'privacidade/');
  await p.evaluate(([c,pr,pre])=>{localStorage.clear();localStorage.setItem(pre+'cfg',c);localStorage.setItem(pre+'prog',pr);localStorage.setItem(pre+'season','2');localStorage.setItem('asc-d1-qa','1');},[JSON.stringify(CFG),JSON.stringify(PROG),pre]);
  await p.goto(U+base);await p.waitForTimeout(1500);
  for(let i=0;i<10;i++){const g=p.locator('.sysmodal:visible button.go, .sysmodal:visible button.ghost, #luClose:visible');if(await g.count()){await g.first().click({force:true}).catch(()=>{});await p.waitForTimeout(350);}else break;}
  const tag=(base||'raiz/')+W+': ';
  await p.locator('#tabbar [data-go="mais"]').click({force:true});await p.waitForTimeout(400);
  await p.evaluate(()=>{const e=document.getElementById('edNew');const f=e&&e.closest('.fold');if(f&&!f.classList.contains('open')){const h=f.querySelector(':scope>.fhd');if(h)h.click();}});
  await p.waitForTimeout(300);
  const bx=await p.locator('#edNew').boundingBox();
  ok(tag+'"+ Nova" visível',!!bx);
  ok(tag+'"+ Nova" com 44 px de largura ou mais',bx&&bx.width>=44,bx&&String(Math.round(bx.width)));
  ok(tag+'"+ Nova" com 44 px de altura ou mais',bx&&bx.height>=44,bx&&String(Math.round(bx.height)));
  ok(tag+'sem rolagem lateral',(await p.evaluate(()=>document.scrollingElement.scrollWidth-innerWidth))<=0);
  await p.locator('#edNew').click();await p.waitForTimeout(300);
  ok(tag+'toque abre o editor',await p.evaluate(()=>{const c=document.getElementById('edCancel');return !!(c&&c.getClientRects().length)}));
  const st=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'prog');
  ok(tag+'dados intactos',st&&st.velho==='fica');
  ok(tag+'console limpo',!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL'));console.log(f.length?('FALHOU '+f.length+'/'+R.length):('TUDO OK ('+R.length+')'));process.exit(f.length?1:0);})();
