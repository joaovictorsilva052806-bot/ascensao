// Plano de Formatura (spec do ATLAS na issue #22, 06/12/2026): marcos, plano reverso e contadores de horas no Estudo (aba Foco).
// Cobre os critérios de aceite 1 a 5 só com dados FICTÍCIOS (datas 2099 / relógio fixo), mais: "Marco cumprido?" não marca sozinho,
// avisos no topo do Hoje, nada some do save antigo, reabrir não perde, 44 px, sem rolagem lateral e sem erro de console.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/formatura-plano.test.js
const {chromium}=require('playwright');const B='http://localhost:8000';const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const TK='2099-01-01';
const CFG={version:1,startDate:'2098-12-01',profile:{name:'Teste',age:'18 a 29'},quests:[{id:'m1',title:'Tarefa principal',xp:30,stat:'mente',main:true}]};
const ST={tasks:[{id:'velha',t:'Tarefa antiga',type:'adm',due:'2099-03-01',w:2,blocks:1,old:'x'}],hc:{goal:200,items:[{id:'h1',t:'Curso antigo',h:10,st:'validado'}]},cfg:{blocks:4},blk:{},old:'campo antigo'};
const PROG={log:{},extra:{},energy:{[TK]:'media'},rest:{},st:ST,simple:{off:TK},velho:{a:1}};
const EX={data_alvo:'2099-07-01',marcos:[{id:'m1',titulo:'Disciplina X aprovada',data_alvo:'2099-01-15'}],
  tarefas:[{id:'t1',marco_id:'m1',titulo:'Revisar tópico A',tipo:'estudo',duracao_min:25,prazo:'2099-01-10'}],
  horas:{estagio:{meta_h:100,teto_semana_h:30},complementares:{meta_h:200}}};
const P=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('asc-u-prog')||'{}'));
const PL=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('asc-u-stplan')||'null'));
const clean=p=>p.evaluate(()=>{document.querySelectorAll('.sysmodal:not([hidden])').forEach(m=>m.remove());const l=document.getElementById('levelup');if(l)l.hidden=true;});
const tab=(p,t)=>p.evaluate(t=>{document.querySelectorAll('.sysmodal:not([hidden])').forEach(m=>m.remove());document.querySelector('nav button[data-go="'+t+'"]').click();},t);
const openFm=p=>p.evaluate(()=>{const d=document.querySelector('#stPanel details[data-k="fm"]');if(d)d.open=true;return !!d;});
const imp=async(p,obj)=>{await openFm(p);await p.fill('#fmJson',typeof obj==='string'?obj:JSON.stringify(obj));await p.evaluate(()=>[...document.querySelectorAll('#stPanel details[data-k="fm"] button')].find(b=>b.textContent.trim()==='Importar plano').click());await p.waitForTimeout(150);};
const fmTxt=p=>p.evaluate(()=>{const d=document.querySelector('#stPanel details[data-k="fm"]');return d?d.textContent:'';});
const hojeIds=p=>p.evaluate(()=>[...document.querySelectorAll('#stPanel .sttask')].map(r=>r.dataset.id));
const W=p=>p.waitForTimeout(150);
const seed=async(c,plan,now,st)=>{const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/ERR_TUNNEL|ERR_PROXY|Failed to load resource|ERR_CONNECTION|Content Security Policy/.test(m.text()))errs.push(m.text());});
  await p.clock.install({time:new Date((now||TK)+'T10:00:00-03:00')});await p.goto(B+'/privacidade/');
  await p.evaluate(([c,o,pl])=>{for(const x of Object.keys(localStorage))localStorage.removeItem(x);localStorage.setItem('asc-u-cfg',JSON.stringify(c));localStorage.setItem('asc-u-prog',JSON.stringify(o));
    if(pl)localStorage.setItem('asc-u-stplan',JSON.stringify(pl));
    for(const x of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide'])localStorage.setItem(x,'1');localStorage.setItem('asc-u-season','2');localStorage.setItem('asc-u-tele',JSON.stringify({asked:1}));},[CFG,{...PROG,st:st||JSON.parse(JSON.stringify(ST))},plan]);
  await p.goto(B+'/comecar/');await p.clock.runFor(3000);await clean(p);await tab(p,'foco');await W(p);return {p,errs};};
(async()=>{const b=await chromium.launch();
for(const [nome,vp,rm] of [['390x844',{width:390,height:844},false],['390x844 reduce-motion',{width:390,height:844},true],['desktop 1280',{width:1280,height:800},false]]){
  const c=await b.newContext({viewport:vp,isMobile:vp.width<500,hasTouch:vp.width<500,timezoneId:'America/Sao_Paulo',reducedMotion:rm?'reduce':'no-preference'});
  let {p,errs}=await seed(c);
  ok(nome+': seção "Plano de formatura" existe no Estudo',await openFm(p));
  // 1) importar o exemplo fictício: 1 marco, 1 tarefa, 2 contadores; importar de novo não duplica
  await imp(p,EX);let pl=await PL(p),pr=await P(p);
  ok(nome+': [1] importar cria 1 marco',pl&&pl.marcos.length===1&&pl.marcos[0].id==='m1'&&pl.alvo==='2099-07-01',JSON.stringify(pl&&pl.marcos));
  ok(nome+': [1] importar cria 1 tarefa no Estudo ligada ao marco',pr.st.tasks.filter(t=>t.mid==='m1').length===1&&pr.st.tasks.find(t=>t.id==='p:t1').due==='2099-01-10');
  ok(nome+': [1] importar cria 2 contadores',pl&&pl.horas.estagio&&pl.horas.estagio.meta_h===100&&pl.horas.complementares&&pl.horas.complementares.meta_h===200);
  ok(nome+': [1] mensagem de sucesso legível',/Plano importado: 1 marco novo, 1 tarefa nova, 2 contadores/.test(await fmTxt(p)),(await fmTxt(p)).slice(0,160));
  await imp(p,EX);pl=await PL(p);pr=await P(p);
  ok(nome+': [1] importar 2x não duplica (chave = id)',pl.marcos.length===1&&pr.st.tasks.filter(t=>t.mid==='m1').length===1&&pr.st.tasks.length===2);
  ok(nome+': save antigo intacto (só adiciona)',pr.st.old==='campo antigo'&&pr.velho&&pr.velho.a===1&&pr.st.tasks.find(t=>t.id==='velha').old==='x'&&pr.st.hc.items.length===1&&pr.energy[TK]==='media');
  ok(nome+': marcos e horas numa chave própria (fora do progresso)',!JSON.stringify(pr).includes('Disciplina X aprovada'));
  ok(nome+': linha do semáforo no topo com o próximo marco',await p.evaluate(()=>{const s=document.getElementById('fmSem');return !!s&&/Formatura no prazo/.test(s.textContent)&&/Disciplina X aprovada/.test(s.textContent);}));
  // 5) marco_id inexistente: recusado, nada muda
  const antes=JSON.stringify([await PL(p),(await P(p)).st]);
  await imp(p,{marcos:[],tarefas:[{id:'t9',marco_id:'nao-existe',titulo:'Fantasma'}]});
  ok(nome+': [5] marco_id inexistente é recusado com erro claro',/marco que não existe/.test(await fmTxt(p)));
  ok(nome+': [5] nada muda no estado',JSON.stringify([await PL(p),(await P(p)).st])===antes);
  await imp(p,{marcos:[{id:'m2',titulo:'X',data_alvo:'2099-02-31'}]});
  ok(nome+': data inválida é recusada',/Data inválida/.test(await fmTxt(p))&&JSON.stringify([await PL(p),(await P(p)).st])===antes);
  await imp(p,'{"x":"'+'a'.repeat(50001)+'"}');
  ok(nome+': JSON acima de 50 mil caracteres é recusado',/50 mil/.test(await fmTxt(p))&&JSON.stringify([await PL(p),(await P(p)).st])===antes);
  // 4) contador: meta 100, feito 40, 3 semanas → 20 h/semana; teto 15 → aviso
  await imp(p,{horas:{estagio:{meta_h:100,feito_h:40,teto_semana_h:30,data_limite:'2099-01-22'}}});await openFm(p);
  let est=await p.evaluate(()=>{const b=document.querySelector('#stPanel .fmh[data-h="estagio"]');return b?b.textContent:'';});
  ok(nome+': [4] meta 100, feito 40, 3 semanas → "20 h/semana"',/20 h\/semana para fechar no prazo/.test(est)&&!/teto/.test(est),est);
  await imp(p,{horas:{estagio:{teto_semana_h:15}}});await openFm(p);
  est=await p.evaluate(()=>{const b=document.querySelector('#stPanel .fmh[data-h="estagio"]');return b?b.textContent:'';});
  ok(nome+': [4] com teto 15 h mostra o aviso',/20 h\/semana/.test(est)&&/Passa do teto de 15 h/.test(est),est);
  // lançamento e validação (validado só muda pela pessoa)
  await p.evaluate(()=>document.querySelector('#stPanel details[data-k="fmh_estagio"]').open=true);
  await p.fill('#fmH_estagio','4');await p.fill('#fmT_estagio','Plantão');await p.fill('#fmC_estagio','C:\\pasta\\comprovante.pdf');
  await p.evaluate(()=>document.querySelector('#stPanel .fmh[data-h="estagio"] button[aria-label="Lançar horas de Estágio"]').click());await W(p);pl=await PL(p);
  ok(nome+': lançar 4 h soma no feito e guarda só o nome do comprovante',pl.horas.estagio.feito_h===44&&pl.horas.estagio.lanc[0].c==='comprovante.pdf'&&pl.horas.estagio.validado_h===0,JSON.stringify(pl.horas.estagio));
  await p.evaluate(()=>document.querySelector('#stPanel details[data-k="fmh_estagio"]').open=true);
  await p.fill('#fmV_estagio','30');await p.evaluate(()=>document.querySelector('#stPanel button[aria-label="Salvar horas validadas de Estágio"]').click());await W(p);pl=await PL(p);
  ok(nome+': "a faculdade validou" grava validado_h',pl.horas.estagio.validado_h===30&&pl.horas.estagio.feito_h===44);
  // concluir a última tarefa do marco: pergunta, não marca sozinho
  await p.evaluate(()=>{const r=document.querySelector('#stPanel .sttask[data-id="p:t1"]');const b=r&&[...r.querySelectorAll('button')].find(b=>/Entreguei|Terminei/.test(b.textContent));if(b)b.click();});await W(p);
  let ids;
  pl=await PL(p);pr=await P(p);
  ok(nome+': ao entregar a última tarefa do marco aparece "Marco cumprido?"',pl.ask==='m1'&&await p.evaluate(()=>!!document.querySelector('#stPanel .fmask')),JSON.stringify({ask:pl.ask,done:(pr.st.tasks.find(t=>t.id==='p:t1')||{}).done}));
  ok(nome+': o marco NÃO é marcado sozinho',pl.marcos[0].status==='pendente');
  await p.evaluate(()=>[...document.querySelectorAll('#stPanel .fmask button')].find(b=>/Marco cumprido/.test(b.textContent)).click());await W(p);pl=await PL(p);
  ok(nome+': "✓ Marco cumprido" marca feito',pl.marcos[0].status==='feito'&&!pl.ask);
  ok(nome+': botões do plano com 44 px',await p.evaluate(()=>{const d=document.querySelector('#stPanel details[data-k="fm"]');d.open=true;const bs=[...d.querySelectorAll('button')];return bs.length>2&&bs.every(b=>{const r=b.getBoundingClientRect();return r.height>=44;});}));
  ok(nome+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  // reabrir: nada se perde
  await p.reload();await p.clock.runFor(3000);await clean(p);await tab(p,'foco');await W(p);pl=await PL(p);
  ok(nome+': reabrir mantém plano e horas',pl.marcos[0].status==='feito'&&pl.horas.estagio.feito_h===44&&/Plano de formatura · 1\/1 marcos/.test(await p.textContent('#stPanel')));
  ok(nome+': sem erro de console',!errs.length,errs.join(' | '));await p.close();
  // 2) administrativa primeiro, mesmo com estudo de prazo mais curto
  ({p,errs}=await seed(c,null,TK,{tasks:[],hc:{goal:0,items:[]},cfg:{},blk:{}}));
  await imp(p,{marcos:[{id:'m1',titulo:'Marco A',data_alvo:'2099-03-01'}],tarefas:[
    {id:'e1',marco_id:'m1',titulo:'Estudo 1',tipo:'estudo',prazo:'2099-01-03'},{id:'e2',marco_id:'m1',titulo:'Estudo 2',tipo:'estudo',prazo:'2099-01-04'},
    {id:'a1',marco_id:'m1',titulo:'Entregar requerimento',tipo:'administrativo',prazo:'2099-01-20'},{id:'e3',titulo:'Estudo 3',tipo:'estudo',prazo:'2099-01-05'}]});
  ids=await hojeIds(p);
  ok(nome+': [2] Hoje mostra a administrativa primeiro e no máximo 3',ids[0]==='p:a1'&&ids.length===3&&ids[1]==='p:e1',ids.join());
  // plano reverso: tarefa sem prazo ganha prazo de trás para frente, 1 por semana antes do marco
  await imp(p,{marcos:[{id:'m3',titulo:'TCC entregue',data_alvo:'2099-03-01'}],tarefas:[{id:'r1',marco_id:'m3',titulo:'Cap 1'},{id:'r2',marco_id:'m3',titulo:'Cap 2'},{id:'r3',marco_id:'m3',titulo:'Cap 3'}]});
  pr=await P(p);const due=['r1','r2','r3'].map(i=>(pr.st.tasks.find(t=>t.id==='p:'+i)||{}).due).join();
  ok(nome+': plano reverso distribui por semana até o marco',due==='2099-02-15,2099-02-22,2099-03-01',due);
  ok(nome+': sem erro de console',!errs.length,errs.join(' | '));await p.close();
  // 3) marco com data-alvo ontem, não feito → atrasado e semáforo vermelho; aviso no Hoje
  ({p,errs}=await seed(c,{alvo:'2099-07-01',marcos:[{id:'m1',titulo:'Marco de ontem',data_alvo:'2098-12-31',status:'pendente',tarefas:[]}],horas:{}},TK));
  ok(nome+': [3] marco de ontem aparece como atrasado',await p.evaluate(()=>{const d=document.querySelector('#stPanel details[data-k="fm"]');d.open=true;const li=d.querySelector('.fmline li.fm-atrasado');return !!li&&/Marco de ontem/.test(li.textContent)&&/atrasado/.test(li.textContent);}));
  ok(nome+': [3] semáforo vermelho',await p.evaluate(()=>{const s=document.getElementById('fmSem');return !!s&&s.classList.contains('fm-vermelho')&&/Marco atrasado/.test(s.textContent);}));
  await p.close();
  // avisos no Hoje: administrativa atrasada (vermelho fixo) e marco a 7 dias com tarefa aberta
  ({p,errs}=await seed(c,{marcos:[{id:'m1',titulo:'Prova final',data_alvo:'2099-01-05',status:'pendente',tarefas:['p:x']}],horas:{}},TK,
    {tasks:[{id:'p:x',t:'Ler cap 2',type:'atividade',due:'2099-01-04',mid:'m1',w:2,blocks:1}],hc:{goal:0,items:[]},cfg:{},blk:{}}));
  await tab(p,'hoje');await W(p);
  let al=await p.evaluate(()=>{const a=document.getElementById('fmAlert');return a?{t:a.textContent,c:a.className,first:a.parentNode.firstElementChild===a}:null;});
  ok(nome+': aviso no topo do Hoje: marco a 7 dias com tarefa aberta',al&&/Marco Prova final/.test(al.t)&&al.first&&/hot/.test(al.c),JSON.stringify(al));
  await p.close();
  ({p,errs}=await seed(c,null,TK,{tasks:[{id:'a',t:'Matrícula',type:'adm',due:'2098-12-30',w:2,blocks:1}],hc:{goal:0,items:[]},cfg:{},blk:{}}));
  await tab(p,'hoje');await W(p);
  al=await p.evaluate(()=>{const a=document.getElementById('fmAlert');return a?{t:a.textContent,c:a.className}:null;});
  ok(nome+': administrativa atrasada vira aviso vermelho no Hoje',al&&/Administrativo atrasado: Matrícula/.test(al.t)&&/late/.test(al.c),JSON.stringify(al));
  ok(nome+': sem plano, o Estudo não mostra semáforo vazio',await p.evaluate(()=>!document.getElementById('fmSem')));
  ok(nome+': sem erro de console',!errs.length,errs.join(' | '));
  await c.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(r=>r.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
