// Estudo: baralhos prontos e simulado (conteúdo do ATLAS em estudo-baralhos.json, fora do código).
// Confere: o arquivo só baixa quando a seção abre; "+ cards" entra no aparelho sem duplicar (nem a pergunta já colada à mão);
// simulado de 10 com alternativas embaralhadas, resposta comentada, foco do teclado no "Próxima"; placar em prog.st.qz;
// erros viram cards para hoje; XP pelo mesmo teto dos cards; parar no meio não grava; sem internet avisa sem laço de downloads;
// arquivo com item quebrado ou texto com HTML não quebra nada; raiz e /comecar/; 390x844, Pixel 7 e 320x640, sem rolagem lateral.
// Também valida o conteúdo do arquivo (gabarito, ids únicos, frente sem ";" para colar, nada pessoal).
// Rode com: python3 -m http.server 8000 & node qa/estudo-baralhos.test.js
const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path');
const B=process.env.QA_URL||'http://localhost:8000';const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const PK=JSON.parse(fs.readFileSync(path.join(__dirname,'..','estudo-baralhos.json'),'utf8'));
const TK='2026-12-06';
// ---------- 1) conteúdo do arquivo (sem navegador) ----------
{const ids=new Set();let dup=0,semi=0,gab=0,curtas=0,longo=0,opr=0;
  for(const d of PK.baralhos){if(ids.has(d.id))dup++;ids.add(d.id);if((d.quiz||[]).length<10)curtas++;
    for(const c of d.cards||[]){if(ids.has(c.id))dup++;ids.add(c.id);if(c.f.includes(';'))semi++;if(c.f.length>300||c.b.length>600)longo++;}
    for(const q of d.quiz||[]){if(ids.has(q.id))dup++;ids.add(q.id);if(!(Number.isInteger(q.c)&&q.c>=0&&q.c<q.o.length))gab++;if(new Set(q.o).size!==q.o.length)opr++;if(q.p.length>300)longo++;}}
  ok('conteúdo: 5 baralhos',PK.baralhos.length===5,PK.baralhos.length);
  ok('conteúdo: ids únicos',!dup,dup);ok('conteúdo: todo baralho tem 10+ questões',!curtas,curtas);ok('conteúdo: gabarito dentro das alternativas',!gab,gab);
  ok('conteúdo: alternativas sem repetição',!opr,opr);ok('conteúdo: frente sem ";" (cola no "Importar lista")',!semi,semi);ok('conteúdo: cabe nos limites do card',!longo,longo);
  const txt=JSON.stringify(PK);const pes=txt.match(/UAM|Anhembi|Morumbi|Ulife|\bDP\b|\bN2\b|\bJV\b|Bellardi|Divin[oó]polis|Pantheon/gi);
  ok('conteúdo: nada pessoal nem interno no repositório público',!pes,pes&&pes.join());}
// ---------- navegador ----------
const ach=(d,txt)=>{for(const q of d.quiz)if(q.p===txt)return q;return null;};
const CFG={version:1,startDate:'2026-11-01',profile:{name:'Teste',age:'18 a 29'},quests:[{id:'m1',title:'Tarefa principal',xp:30,stat:'mente',main:true}]};
// "st:c:<dia>" já com 0 XP: as respostas somam nele (sem janela de marco de sequência no meio do simulado)
const PROG={log:{[TK]:[{q:'st:c:'+TK,kind:'full',xp:0,stat:'mente',bonus:0,t:TK+'T09:00:00.000Z'}]},extra:{},energy:{[TK]:'media'},rest:{},rpg:{cls:'mago'},gd:{off:1},st:{tasks:[],hc:{goal:0,items:[]},cfg:{},blk:{}}};
// pergunta já colada à mão (mesma frente de um card pronto, outro id e outro baralho): não pode entrar de novo
const AGUA=PK.baralhos.find(d=>d.id==='agua-esgoto');
const CARDS=[{id:'mao1',deck:'Minha lista',f:AGUA.cards[0].f.toUpperCase(),b:'resposta minha',box:2,next:'2026-12-20'}];
const W=p=>p.waitForTimeout(140);
const clk=(p,sel)=>p.evaluate(s=>{const e=document.querySelector(s);if(!e)throw new Error('sem '+s);e.click();},sel);
// janelas do Sistema (check-in do dia etc.) prendem o foco: fecha pelo botão delas (tirar do DOM trava a fila do sysPop), até 4 em fila
const close=async p=>{for(let k=0;k<4;k++){const n=await p.evaluate(()=>{const l=document.getElementById('levelup');if(l)l.hidden=true;const m=[...document.querySelectorAll('.sysmodal:not([hidden])')].pop();if(!m)return 0;
  const b=m.querySelector('button.go')||m.querySelector('button');if(b)b.click();return 1;});if(!n)break;await p.waitForTimeout(150);}};
const tab=(p,t)=>p.evaluate(t=>{const b=document.querySelector('nav button[data-go="'+t+'"]');if(b)b.click();},t);
const K=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'[]'),k);
const P=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'{}'),k);
const abrePk=p=>p.evaluate(()=>{const d=document.querySelector('#stPanel details[data-k="pk"]');if(d&&!d.open)d.querySelector('summary').click();return !!d;});
const rowBtn=(p,id,re)=>p.evaluate(([id,re])=>{const r=document.querySelector('#stPanel .stpk[data-id="'+id+'"]');if(!r)return null;const b=[...r.querySelectorAll('button')].find(b=>new RegExp(re).test(b.textContent));if(!b)return null;b.focus();b.click();return b.textContent;},[id,re]);
const qState=p=>p.evaluate(()=>{const q=document.getElementById('stQzQ');if(!q)return null;return {p:q.textContent,o:[...document.querySelectorAll('#stPanel .stqopt')].map(b=>b.textContent.replace(/^[A-E]\) /,'')),
  h:[...document.querySelectorAll('#stPanel .stqopt')].map(b=>b.getBoundingClientRect().height)};});
const pick=(p,txt)=>p.evaluate(t=>{const b=[...document.querySelectorAll('#stPanel .stqopt')].find(b=>b.textContent.replace(/^[A-E]\) /,'')===t);if(!b)throw new Error('sem alternativa '+t);b.click();},txt);
// responde o simulado inteiro: as "certas" primeiras certas, o resto errado
async function responde(p,d,certas,nome,checa){let foco=true,fb=true,hs=99,trava=true;
  for(let i=0;i<10;i++){const s=await qState(p);if(!s)return {err:'sem questão '+(i+1)};const q=ach(d,s.p);if(!q)return {err:'questão fora do arquivo: '+s.p};
    hs=Math.min(hs,...s.h);const certo=q.o[q.c];await pick(p,i<certas?certo:s.o.find(o=>o!==certo));await W(p);
    if(checa&&i===2){foco=await p.evaluate(()=>document.activeElement&&document.activeElement.id==='stQzNext');
      const t=await p.textContent('#stPanel .stqfb').catch(()=>'');fb=/Certo/.test(t)&&/✓/.test(t);
      // 2º toque em outra alternativa não muda nada
      const h0=await p.textContent('#stPanel .stqz .sm.muted');await pick(p,s.o.find(o=>o!==certo));await W(p);trava=h0===await p.textContent('#stPanel .stqz .sm.muted');}
    await clk(p,'#stQzNext');await W(p);}
  return {foco,fb,hs,trava};}
(async()=>{const b=await chromium.launch();
for(const [nome,dev,raiz] of [['390x844',{viewport:{width:390,height:844},isMobile:true,hasTouch:true},false],['Pixel 7',devices['Pixel 7'],false],['320x640',{viewport:{width:320,height:640},isMobile:true,hasTouch:true},false],['raiz 390x844',{viewport:{width:390,height:844},isMobile:true,hasTouch:true},true]]){
  const pre=raiz?'ascensao-':'asc-u-',KP=pre+'prog',KC=pre+'stcards';
  const c=await b.newContext({...dev,timezoneId:'America/Sao_Paulo',serviceWorkers:'block'});
  await c.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());await c.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
  await c.route('https://script.google.com/**',r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
  const p=await c.newPage();const errs=[];let pedidos=0;p.on('request',r=>{if(/estudo-baralhos\.json/.test(r.url()))pedidos++;});
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_|Failed to load resource/.test(m.text()))errs.push(m.text());});
  await p.clock.install({time:new Date(TK+'T09:00:00-03:00')});
  await p.addInitScript(([cf,o,k,pre])=>{if(sessionStorage.getItem('qa-set'))return;sessionStorage.setItem('qa-set','1');for(const x of Object.keys(localStorage))localStorage.removeItem(x);
    localStorage.setItem(pre+'cfg',JSON.stringify(cf));localStorage.setItem(pre+'prog',JSON.stringify(o));localStorage.setItem(pre+'stcards',JSON.stringify(k));
    for(const x of ['intro','news','perm','tip','guide'])localStorage.setItem(pre+x,'1');localStorage.setItem(pre+'season','2');localStorage.setItem(pre+'tele',JSON.stringify({asked:1}));localStorage.setItem('asc-d1-qa','1');},[CFG,PROG,CARDS,pre]);
  await p.goto(B+(raiz?'/':'/comecar/'));await p.clock.runFor(3000);await close(p);await tab(p,'foco');await W(p);
  const tem=await p.evaluate(()=>{const d=document.querySelector('#stPanel details[data-k="pk"]');return d?{open:d.open}:null;});
  ok(nome+': seção "Baralhos prontos" no Estudo, fechada',tem&&!tem.open,JSON.stringify(tem));
  ok(nome+': arquivo não baixa antes de abrir',pedidos===0,pedidos);
  await abrePk(p);await p.waitForTimeout(400);
  const rows=await p.$$eval('#stPanel .stpk',es=>es.map(e=>e.dataset.id));ok(nome+': abriu e listou os 5 baralhos',rows.length===5,rows.join());
  ok(nome+': baixou 1 vez só',pedidos===1,pedidos);
  ok(nome+': agrupa por área',(await p.$$eval('#stPanel .stparea',es=>es.map(e=>e.textContent))).join()==='Engenharia Civil,Formação geral');
  const linha=await p.textContent('#stPanel .stpk[data-id="agua-esgoto"]');
  ok(nome+': conta a pergunta já colada à mão',new RegExp(AGUA.cards.length+' cards \\(1 no seu baralho\\)').test(linha),linha);
  // + cards
  await close(p);const t1=await rowBtn(p,'agua-esgoto','^\\+ ');await W(p);let ks=await K(p,KC);
  ok(nome+': "+ cards" mostra só os que faltam',t1==='+ '+(AGUA.cards.length-1)+' cards',t1);
  ok(nome+': cards entram no aparelho com id fixo',ks.filter(x=>x.id.startsWith('pk:agua-esgoto:')).length===AGUA.cards.length-1&&ks.length===AGUA.cards.length,ks.length);
  ok(nome+': card colado à mão fica como estava',JSON.stringify(ks.find(x=>x.id==='mao1'))===JSON.stringify(CARDS[0]));
  ok(nome+': card pronto vai para o baralho com o nome do tema',ks.filter(x=>x.deck===AGUA.titulo).length===AGUA.cards.length-1);
  const bt=await p.evaluate(()=>{const b=[...document.querySelectorAll('#stPanel .stpk[data-id="agua-esgoto"] button')][0];return {t:b.textContent,d:b.getAttribute('aria-disabled'),f:document.activeElement===b};});
  ok(nome+': botão vira "✓ Cards no baralho" e o foco do teclado continua nele',bt.t==='✓ Cards no baralho'&&bt.d==='true'&&bt.f,JSON.stringify(bt));
  await rowBtn(p,'agua-esgoto','Cards no baralho');await W(p);ks=await K(p,KC);
  ok(nome+': tocar de novo não duplica',ks.length===AGUA.cards.length);
  let pr=await P(p,KP);ok(nome+': cards prontos fora do progresso',!JSON.stringify(pr).includes('pk:')&&!('cards' in pr.st));
  // simulado: 6 certas, 4 erradas
  await close(p);await rowBtn(p,'agua-esgoto','Simulado');await W(p);
  const s0=await qState(p);ok(nome+': simulado abre na questão 1 de 10',!!s0&&/questão 1 de 10/.test(await p.textContent('#stPanel .stqz')));
  ok(nome+': 4 alternativas, foco na 1ª',s0&&s0.o.length===4&&await p.evaluate(()=>document.activeElement&&document.activeElement.classList.contains('stqopt')));
  const r1=await responde(p,AGUA,6,nome,true);
  ok(nome+': resposta comentada na hora',r1.fb,JSON.stringify(r1));ok(nome+': depois de responder, foco no "Próxima questão"',r1.foco);
  ok(nome+': 2º toque na questão já respondida não muda o placar',r1.trava);ok(nome+': alternativas com 44 px ou mais',r1.hs>=44,r1.hs);
  const fim=await p.textContent('#stPanel .stqend').catch(()=>'');
  ok(nome+': resultado 6 de 10 (60%) bate a meta',/🏆 6 de 10 \(60%\)/.test(fim)&&/Acima da meta de 60%/.test(fim),fim.slice(0,160));
  ok(nome+': avisa que os 4 erros viraram cards e mostra as fontes',/4 erros viraram cards/.test(fim)&&/Fontes: /.test(fim));
  ks=await K(p,KC);const qz=ks.filter(x=>x.id.startsWith('qz:agua-esgoto:'));
  ok(nome+': erros viram cards para hoje',qz.length===4&&qz.every(x=>x.box===null&&x.next===null&&x.deck===AGUA.titulo&&/^✓ /.test(x.b)),JSON.stringify(qz[0]));
  pr=await P(p,KP);const sc=pr.st.qz&&pr.st.qz['agua-esgoto'];
  ok(nome+': placar pequeno em prog.st.qz',sc&&sc.b===60&&sc.u===60&&sc.n===1&&sc.d===TK&&JSON.stringify(pr.st.qz).length<80,JSON.stringify(pr.st.qz));
  const xp=(pr.log[TK]||[]).filter(e=>e.q==='st:c:'+TK);ok(nome+': 10 respostas = 10 XP no mesmo teto dos cards',xp.length===1&&xp[0].xp===10,JSON.stringify(xp));
  // revisar os erros
  await clk(p,'#stQzRev');await p.waitForTimeout(150);
  const rv=await p.textContent('#stPanel details[data-k="cards"]').catch(()=>'');
  ok(nome+': "Revisar os erros agora" abre a revisão dos 4',/1 de 4/.test(rv)&&await p.evaluate(()=>document.activeElement&&document.activeElement.dataset.fk==='Mostrar resposta'),rv.slice(0,120));
  await p.evaluate(()=>{const b=[...document.querySelectorAll('#stPanel details[data-k="cards"] button')].find(b=>b.textContent==='Parar');if(b)b.click();});await W(p);
  // 2º simulado: tudo certo
  await abrePk(p);await W(p);await rowBtn(p,'agua-esgoto','Simulado');await W(p);await responde(p,AGUA,10,nome,false);
  const fim2=await p.textContent('#stPanel .stqend').catch(()=>'');pr=await P(p,KP);ks=await K(p,KC);
  ok(nome+': 10 de 10 sem botão de revisar erros',/10 de 10 \(100%\)/.test(fim2)&&!(await p.$('#stQzRev')),fim2.slice(0,80));
  ok(nome+': melhor e último placar, 2 vezes',JSON.stringify(pr.st.qz['agua-esgoto'])===JSON.stringify({b:100,u:100,n:2,d:TK}),JSON.stringify(pr.st.qz));
  ok(nome+': sem erro, nenhum card novo',ks.filter(x=>x.id.startsWith('qz:')).length===4);
  ok(nome+': XP do dia não passa do teto',(pr.log[TK]||[]).find(e=>e.q==='st:c:'+TK).xp===10);
  await clk(p,'#stQzClose');await W(p);
  ok(nome+': lista mostra o melhor placar',/melhor 100%/.test(await p.textContent('#stPanel .stpk[data-id="agua-esgoto"]')));
  // parar no meio não grava placar
  await rowBtn(p,'patologia','Simulado');await W(p);const sp=await qState(p);const qp=ach(PK.baralhos.find(d=>d.id==='patologia'),sp.p);await pick(p,qp.o[qp.c]);await W(p);
  await p.evaluate(()=>{const b=[...document.querySelectorAll('#stPanel .stqz button')].find(b=>b.textContent==='Parar simulado');b.click();});await W(p);
  pr=await P(p,KP);ok(nome+': parar no meio não grava placar',!pr.st.qz.patologia&&!(await p.$('#stQzQ'))&&(await p.$$('#stPanel .stpk')).length===5);
  ok(nome+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
  ok(nome+': botões dos baralhos com 44 px',await p.evaluate(()=>[...document.querySelectorAll('#stPanel .stpk button')].every(b=>b.getBoundingClientRect().height>=44)));
  ok(nome+': sem erro no console',!errs.length,errs.join(' | '));
  await c.close();}
// ---------- sem internet: avisa, não fica baixando em laço, "Tentar de novo" funciona ----------
{const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,timezoneId:'America/Sao_Paulo',serviceWorkers:'block'});
  await c.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());let cai=true,ped=0;
  await c.route('**/estudo-baralhos.json',r=>{ped++;return cai?r.abort():r.continue();});
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.clock.install({time:new Date(TK+'T09:00:00-03:00')});
  await p.addInitScript(([cf,o])=>{if(sessionStorage.getItem('qa-set'))return;sessionStorage.setItem('qa-set','1');localStorage.clear();localStorage.setItem('asc-u-cfg',JSON.stringify(cf));localStorage.setItem('asc-u-prog',JSON.stringify(o));
    for(const x of ['intro','news','perm','tip','guide'])localStorage.setItem('asc-u-'+x,'1');localStorage.setItem('asc-u-season','2');localStorage.setItem('asc-u-tele',JSON.stringify({asked:1}));},[CFG,PROG]);
  await p.goto(B+'/comecar/');await p.clock.runFor(3000);await close(p);await tab(p,'foco');await W(p);await abrePk(p);await p.waitForTimeout(300);await p.clock.runFor(2000);await p.waitForTimeout(300);
  ok('sem internet: avisa e oferece "Tentar de novo"',/Não deu para baixar/.test(await p.textContent('#stPanel details[data-k="pk"]')));
  ok('sem internet: 1 tentativa só (sem laço)',ped===1,ped);
  cai=false;await p.evaluate(()=>{const b=[...document.querySelectorAll('#stPanel details[data-k="pk"] button')].find(b=>b.textContent==='Tentar de novo');b.click();});await p.waitForTimeout(400);
  ok('sem internet: "Tentar de novo" carrega a lista',(await p.$$('#stPanel .stpk')).length===5);
  // arquivo com item quebrado e HTML no texto: o que não presta fica de fora, nada vira HTML
  await c.unroute('**/estudo-baralhos.json');
  await c.route('**/estudo-baralhos.json',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({baralhos:[
    {id:'bom',titulo:'Bom',cards:[{id:'a',f:'Frente',b:'Verso'},{id:'b',f:'',b:'sem frente'}],quiz:[{id:'q1',p:'Gabarito fora?',o:['x','y'],c:5},{id:'q2',p:'Vale?',o:['sim','não'],c:0,e:'ok'}]},
    {titulo:'Sem id',cards:[{id:'z',f:'F',b:'B'}]},
    {id:'html',titulo:'<img src=x onerror="window.__xss=1">',cards:[{id:'h',f:'<b>F</b>',b:'B'}],quiz:[]}]})}));
  await p.reload();await p.clock.runFor(3000);await close(p);await tab(p,'foco');await W(p);await abrePk(p);await p.waitForTimeout(400);
  const ids=await p.$$eval('#stPanel .stpk',es=>es.map(e=>e.dataset.id));
  ok('arquivo ruim: só os baralhos válidos entram',ids.join()==='bom,html',ids.join());
  ok('arquivo ruim: card e questão quebrados ficam de fora',/1 card · 1 questão por simulado/.test(await p.textContent('#stPanel .stpk[data-id="bom"]',{timeout:3000}).catch(()=>'')));
  ok('arquivo ruim: texto com HTML aparece como texto',await p.evaluate(()=>!document.querySelector('#stPanel img')&&!window.__xss));
  ok('sem internet/arquivo ruim: sem erro na página',!errs.length,errs.join(' | '));
  await c.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(f?f+' FALHA(S)':'TUDO OK ('+R.length+')');process.exit(f?1:0);})();
