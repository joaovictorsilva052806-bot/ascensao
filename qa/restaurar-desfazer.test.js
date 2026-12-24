// Restaurar backup tem caminho de volta (revisão horária 12/12 14h23).
// Problema: "Restaurar backup" e "Abrir arquivo" (Mais > Backup do progresso) trocam o progresso E as tarefas pelo do backup.
// Antes: guardava só uma cópia do progresso (<prefixo>-prog-prebackup), as tarefas de antes sumiam sem cópia e não havia
// botão para voltar (a cópia só saía pelo console). E no /comecar/ a cópia do "Aplicar ajustes" ia para a chave da RAIZ
// (ascensao-prog-preajustes), dividida com o app do JV no mesmo endereço: "Desfazer ajustes" podia trazer o progresso do outro app.
// Agora: cópia do progresso e das tarefas, botão "Desfazer restauração" (só aparece quando há o que desfazer) e chaves por app.
// Rode com: python3 -m http.server 8000 & node qa/restaurar-desfazer.test.js
const {chromium}=require('playwright');const B=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const cfgA={version:3,name:'Ana',startDate:'2026-11-01',profile:{name:'Ana',age:'18 a 29',wake:'07:00',sleep:'23:00'},quests:[{id:'u_agua',title:'Beber água',xp:10,stat:'corpo'},{id:'u_ler',title:'Ler 10 páginas',xp:15,stat:'mente'}]};
const progA={log:{'2026-11-20':[{q:'u_agua',kind:'full',xp:10,stat:'corpo',bonus:0,t:'2026-11-20T10:00:00'}],'2026-11-21':[{q:'u_ler',kind:'full',xp:15,stat:'mente',bonus:0,t:'2026-11-21T10:00:00'}]},rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'}},simple:{off:'2026-11-01'},age:'18',velho:'fica'};
const bkB={ascensao:2,cfg:{version:3,name:'Outro',startDate:'2026-10-01',quests:[{id:'u_correr',title:'Correr',xp:20,stat:'corpo'}]},prog:{log:{'2026-10-05':[{q:'u_correr',kind:'full',xp:20,stat:'corpo',bonus:0,t:'2026-10-05T10:00:00'}]},rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'}}}};
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']]){const N=route?'/comecar/':'/';
  const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  p.on('dialog',d=>d.accept());
  await p.goto(B+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.clear();localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));
    for(const k of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide','asc-d1-qa','asc-gate-qa'])localStorage.setItem(k,'1');localStorage.setItem('asc-sm-last',String(Date.now()));},[cfgA,progA,pre]);
  await p.goto(B+route);await p.waitForTimeout(1500);
  const vis=()=>p.evaluate(()=>{const e=document.getElementById('bkRestUndo');return e?!e.hidden:null;});
  ok(N+': sem restauração feita, nada para desfazer (botão escondido)',await vis()===false,String(await vis()));
  // restaura um backup de outro progresso, com outras tarefas
  await p.evaluate(t=>{document.getElementById('bkText').value=t;document.getElementById('bkRestore').click();},JSON.stringify(bkB));await p.waitForTimeout(600);
  const ls=()=>p.evaluate(pre=>({prog:JSON.parse(localStorage.getItem(pre+'-prog')||'{}'),cfg:JSON.parse(localStorage.getItem(pre+'-cfg')||'{}'),cpre:localStorage.getItem(pre+'-cfg-prebackup')}),pre);
  let s=await ls();
  ok(N+': backup restaurado (progresso e tarefas do arquivo)',!!s.prog.log['2026-10-05']&&s.cfg.quests.length===1&&s.cfg.quests[0].id==='u_correr',JSON.stringify(s.cfg.quests));
  ok(N+': tarefas de antes guardadas numa cópia',!!s.cpre&&JSON.parse(s.cpre).quests.length===2,String(s.cpre).slice(0,80));
  ok(N+': botão "Desfazer restauração" aparece',await vis()===true,String(await vis()));
  ok(N+': botão com 44 px de toque',await p.evaluate(()=>{const e=document.getElementById('bkRestUndo');return e?parseFloat(getComputedStyle(e).minHeight)||0:0;})>=44);
  await p.evaluate(()=>{const e=document.getElementById('bkRestUndo');if(e)e.click();});await p.waitForTimeout(600);
  s=await ls();
  ok(N+': desfazer devolve o progresso de antes',!!s.prog.log['2026-11-20']&&!!s.prog.log['2026-11-21']&&!s.prog.log['2026-10-05']&&s.prog.velho==='fica',Object.keys(s.prog.log||{}).join(','));
  ok(N+': desfazer devolve as tarefas de antes',s.cfg.quests.map(q=>q.id).join(',')==='u_agua,u_ler',JSON.stringify(s.cfg.quests));
  ok(N+': depois de desfazer o botão some',await vis()===false);
  await p.reload();await p.waitForTimeout(1200);s=await ls();
  ok(N+': recarregou e continua o de antes',!!s.prog.log['2026-11-20']&&s.cfg.quests.length===2,Object.keys(s.prog.log||{}).join(','));
  // aplicar ajustes: a cópia vai para a chave DESTE app (no /comecar/ não pode cair em ascensao-*)
  const aj={ajustes:1,quests:{add:[{id:'u_novo',title:'Tarefa nova',xp:10,stat:'foco'}]}};
  await p.evaluate(t=>{document.getElementById('bkText').value=t;document.getElementById('bkAdjust').click();},JSON.stringify(aj));await p.waitForTimeout(600);
  const k=await p.evaluate(()=>Object.keys(localStorage).filter(x=>/preajustes/.test(x)));
  ok(N+': cópia do ajuste na chave do próprio app',k.includes(pre+'-prog-preajustes')&&k.every(x=>x.startsWith(pre+'-')),k.join(','));
  ok(N+': sem erro de console',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log((R.length-f.length)+'/'+R.length+' passaram');process.exit(f.length?1:0);})();
