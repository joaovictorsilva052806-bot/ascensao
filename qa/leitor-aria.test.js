// Leitor de tela: 3 falhas "sérias" do axe-core (29/11) que o TalkBack/VoiceOver sentem de verdade.
// 1) A barra de XP do cartão do herói era uma div com aria-label e sem papel: o leitor ignorava o nome e não lia quanto falta.
//    Agora é role="progressbar" com aria-valuenow (0 a 100) e aria-valuetext "X de Y XP para o nível N", e acompanha o XP.
// 2) Mais › Minhas tarefas: o cabeçalho recolhível era role="button" COM o botão "+ Nova" dentro (botão dentro de botão:
//    o de dentro some para o leitor de tela). Agora quem dobra pelo teclado é o título h2; o toque continua no cabeçalho inteiro.
// 3) Progresso › Torre: as bolinhas do "Fôlego hoje" tinham aria-label num span sem papel (ignorado). Agora role="img".
// Confere também, na página inteira: nenhum div/span com aria-label sem papel e nenhum role="button" com botão dentro.
// /comecar/ e raiz, 390x844 e 1280x800, com e sem reduce-motion; nenhum dado salvo muda; sem erro de JS.
// Rode com: python3 -m http.server 8000 & node qa/leitor-aria.test.js
const {chromium}=require('playwright');const BASE=process.env.BASE||'http://localhost:8000';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste Silva',startDate:'2026-11-20',profile:{age:'adult'},quests:[{id:'q1',title:'Ler 10 páginas',xp:10,stat:'mente',main:true},{id:'q2',title:'Caminhar',xp:10,stat:'corpo'}]};
const PROG=()=>({log:{'2026-11-26':[{q:'q1',kind:'full',xp:40,stat:'mente',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'},cg:1,ct0:Date.parse('2026-11-27T19:00:00')},simple:{off:'2026-11-21'}});
(async()=>{const b=await chromium.launch();
for(const [nome,url,P] of [['comecar',BASE+'/comecar/','asc-u-'],['raiz',BASE+'/','ascensao-']])
for(const [vn,vp] of [['390',{width:390,height:844}],['1280',{width:1280,height:800}]])
for(const rm of ['no-preference','reduce']){const tag=`${nome} ${vn} ${rm}`;
  const ctx=await b.newContext({viewport:vp,reducedMotion:rm});
  await ctx.route('https://**',r=>r.fulfill({status:200,body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|vibrate/.test(m.text()))errs.push(m.text());});
  await p.clock.install({time:new Date('2026-11-27T19:30:00')});
  await p.goto(BASE+'/privacidade/');
  await p.evaluate(([c,o,P])=>{localStorage.setItem(P+'cfg',JSON.stringify(c));localStorage.setItem(P+'prog',JSON.stringify(o));localStorage.setItem(P+'season','2');
    if(P==='asc-u-'){localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');localStorage.setItem('asc-u-tele',JSON.stringify({asked:1}));}},[CFG,PROG(),P]);
  const drain=async()=>{for(let i=0;i<8;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal')].find(x=>x.getClientRects().length);if(!m)return 0;const g=m.querySelector('button.ghost')||m.querySelector('button.go');if(g)g.click();return 1;});if(!n)break;await p.waitForTimeout(400);}};
  const vai=async t=>{await p.evaluate(t=>document.querySelector('#tabbar [data-go="'+t+'"]').click(),t);await p.waitForTimeout(600);await drain();};
  const dados=()=>p.evaluate(P=>{const o=JSON.parse(localStorage.getItem(P+'prog'));return JSON.stringify([o.log,o.rpg.cls,JSON.parse(localStorage.getItem(P+'cfg')).quests]);},P);
  await p.goto(url);await p.waitForTimeout(1500);await drain();const antes=await dados();
  // 1) barra de XP
  const xb=()=>p.evaluate(()=>{const b=document.getElementById('xpbarBox'),i=document.getElementById('xpbar');if(!b)return null;
    return {role:b.getAttribute('role'),now:b.getAttribute('aria-valuenow'),min:b.getAttribute('aria-valuemin'),max:b.getAttribute('aria-valuemax'),txt:b.getAttribute('aria-valuetext')||'',label:b.getAttribute('aria-label'),w:Math.round(parseFloat(i.style.width)||0)};});
  let x=await xb();
  ok(`${tag}: barra de XP é progressbar com nome`,!!x&&x.role==='progressbar'&&x.label==='Progresso de XP'&&x.min==='0'&&x.max==='100',JSON.stringify(x));
  ok(`${tag}: valor da barra = largura desenhada`,!!x&&x.now!==null&&+x.now===x.w,JSON.stringify(x));
  ok(`${tag}: barra fala "X de Y XP para o nível N"`,!!x&&/^\d+ de \d+ XP para o nível \d+$/.test(x.txt),JSON.stringify(x));
  // ganhar XP (concluir a principal) atualiza o valor lido
  const antesTxt=x&&x.txt;
  await p.evaluate(()=>{const q=[...document.querySelectorAll('#quests .quest:not(.done)')].find(e=>/Ler 10/.test(e.textContent));const bt=q&&[...q.querySelectorAll('button')].find(b=>/Feito/.test(b.textContent));if(bt)bt.click();});
  await p.waitForTimeout(900);await drain();x=await xb();
  ok(`${tag}: depois de ganhar XP o texto da barra muda e bate com a largura`,!!x&&x.txt!==antesTxt&&+x.now===x.w,antesTxt+' → '+JSON.stringify(x));
  // 2) e 3): visita todas as abas e confere a página inteira
  const ruins=()=>p.evaluate(()=>{const F='button,a[href],input,select,textarea,[tabindex]:not([tabindex="-1"])';
    const nest=[...document.querySelectorAll('[role="button"],button')].filter(e=>e.querySelector(F)).map(e=>(e.id||e.className)+'');
    const lab=[...document.querySelectorAll('div[aria-label]:not([role]),span[aria-label]:not([role])')].map(e=>(e.id||e.className)+'="'+e.getAttribute('aria-label')+'"');
    return {nest,lab};});
  const tabs=await p.evaluate(()=>[...document.querySelectorAll('#tabbar [data-go]')].filter(e=>e.getClientRects().length).map(e=>e.dataset.go));
  const tudo={nest:new Set(),lab:new Set()};
  for(const t of tabs){await vai(t);const r=await ruins();r.nest.forEach(v=>tudo.nest.add(t+':'+v));r.lab.forEach(v=>tudo.lab.add(t+':'+v));}
  ok(`${tag}: nenhum botão com botão dentro (${tabs.length} abas)`,tudo.nest.size===0,[...tudo.nest].join(', '));
  ok(`${tag}: nenhum div/span com aria-label sem papel`,tudo.lab.size===0,[...tudo.lab].join(', '));
  // Fôlego da Torre
  await vai('prog');
  const dots=await p.evaluate(()=>{const d=document.querySelector('.ardots');return d&&{role:d.getAttribute('role'),l:d.getAttribute('aria-label')};});
  ok(`${tag}: fôlego da Torre é imagem com nome`,!!dots&&dots.role==='img'&&/de \d+ lutas/.test(dots.l||''),JSON.stringify(dots));
  // Minhas tarefas: o título dobra pelo teclado; "+ Nova" segue botão próprio
  await vai('mais');
  const ed=()=>p.evaluate(()=>{const s=document.getElementById('edPanel'),h=s&&s.firstElementChild,t=h&&h.querySelector(':scope>h2>.fhdb');
    return s&&{hRole:h.getAttribute('role'),hTab:h.getAttribute('tabindex'),tRole:t&&t.getAttribute('role'),h2Role:h.querySelector(':scope>h2').getAttribute('role'),tTab:t&&t.tabIndex,exp:t&&t.getAttribute('aria-expanded'),open:s.classList.contains('open'),nova:!!h.querySelector('#edNew')};});
  let e=await ed();
  ok(`${tag}: cabeçalho de Minhas tarefas não é botão (tem "+ Nova" dentro)`,!!e&&e.nova&&e.hRole===null&&e.hTab===null,JSON.stringify(e));
  ok(`${tag}: título h2 continua título e o botão de dobrar fica dentro (foco, aria-expanded)`,!!e&&e.h2Role===null&&e.tRole==='button'&&e.tTab===0&&e.exp===String(e.open),JSON.stringify(e));
  await p.evaluate(()=>document.querySelector('#edPanel>.fhd>h2>.fhdb').focus());
  const abertoAntes=e.open;await p.keyboard.press('Enter');await p.waitForTimeout(400);e=await ed();
  ok(`${tag}: Enter no título abre/fecha e aria-expanded acompanha`,e.open!==abertoAntes&&e.exp===String(e.open),JSON.stringify(e));
  await p.keyboard.press(' ');await p.waitForTimeout(400);e=await ed();
  ok(`${tag}: Espaço no título dobra de volta`,e.open===abertoAntes&&e.exp===String(e.open),JSON.stringify(e));
  await p.evaluate(()=>document.querySelector('#edPanel>.fhd').click());await p.waitForTimeout(400);e=await ed();
  ok(`${tag}: toque no cabeçalho continua dobrando`,e.open!==abertoAntes&&e.exp===String(e.open),JSON.stringify(e));
  const depois=await dados();
  ok(`${tag}: nada salvo sumiu (só ganhou o XP da tarefa)`,JSON.parse(depois)[1].id===JSON.parse(antes)[1].id&&JSON.stringify(JSON.parse(depois)[2])===JSON.stringify(JSON.parse(antes)[2])&&!!JSON.parse(depois)[0]['2026-11-26']);
  ok(`${tag}: sem erro de JS`,!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
