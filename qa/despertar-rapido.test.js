// 1ª tela do link /comecar/: o botão "Despertar" fica tocável em até 1,5 s (antes ~4 s esperando a digitação),
// a digitação continua até a 3ª linha, e um toque na tela ainda mostra tudo na hora.
// 16/12: a 2ª linha não promete mais "tarefas que pagam (18+)": a idade ainda não foi perguntada (público principal 14-17).
// Rode com: python3 -m http.server 8000 & node qa/despertar-rapido.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
(async()=>{const b=await chromium.launch();
for(const path of ['comecar/','']){
const ctx=await b.newContext({viewport:{width:375,height:667},isMobile:true,hasTouch:true});
await ctx.route(/fonts/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-11-29T20:00:00')});await p.goto(U+path);
if(path===''){const st=p.locator('#intro button',{hasText:/Começar|Criar|Vamos/});if(await st.count()&&await st.first().isVisible())await st.first().click();}
const vis=()=>p.evaluate(()=>{const w=document.getElementById('qWake');return !!(w&&w.classList.contains('on')&&w.getClientRects().length&&!document.getElementById('qPerm').hidden);});
if(!(await p.evaluate(()=>!!document.getElementById('qPerm')&&!document.getElementById('qPerm').hidden))){ok((path||'raiz')+': tela Despertar não abre direto aqui (ok)',true);await ctx.close();continue;}
await p.clock.runFor(400);ok((path||'raiz')+': aos 0,4 s o botão ainda não apareceu',!(await vis()));
await p.clock.runFor(1100);ok((path||'raiz')+': até 1,5 s o botão Despertar está na tela',await vis());
const t1=await p.textContent('#qType');ok((path||'raiz')+': a digitação ainda não terminou',!/Pronto para despertar\?/.test(t1),t1);
await p.clock.runFor(3000);const t2=await p.textContent('#qType');ok((path||'raiz')+': as 3 linhas terminam de digitar',/Suba de nível na vida real\..*Missões, XP e chefões na sua rotina\..*Pronto para despertar\?/.test(t2)&&!/pagam|18\+/.test(t2),t2);
await p.click('#q_perm');await p.clock.runFor(600);ok((path||'raiz')+': Despertar segue para o cadastro',await p.evaluate(()=>document.getElementById('qPerm').hidden));
ok((path||'raiz')+': sem erro de JS',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
