// Hoje enxuta e 1ª tela sem dinheiro (16/12, passeio como aluno de 14-17 num celular de 390 px).
// Antes: a 1ª tela (antes de perguntar a idade) dizia "Desbloqueie tarefas que pagam (18+)" e a prévia do link do /comecar/
// prometia "missões que pagam de verdade"; e um perfil novo via ~10 blocos em Hoje de uma vez (relâmpagos, chefão, Corpo
// de hoje, Treino do Sistema, Como você está, Raízes...). Agora: 1ª tela e prévia sem promessa de dinheiro; até jogar em
// 3 dias diferentes, Hoje mostra só cartão do herói, barra do Sistema (1ª vitória), Tarefas de hoje e Comece por aqui,
// e o resto fica atrás de "Mais coisas de hoje (N)"; com 3 dias jogados, Hoje volta inteira. Nada salvo muda.
// Robôs (navigator.webdriver) veem a tela antiga, como no portão; "asc-hj-qa"=1 liga a regra nova para este teste.
// Rode com: python3 -m http.server 8000 & node qa/hoje-enxuta.test.js
const {chromium}=require('playwright');const fs=require('fs');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
async function close(p){for(let i=0;i<8;i++){const n=await p.evaluate(()=>{let c=0;for(const m of document.querySelectorAll('.sysmodal,#levelup')){if(m.hidden||!m.getClientRects().length||m.id==='smSheet')continue;const bs=[...m.querySelectorAll('button')].filter(b=>b.getClientRects().length);const b=bs.find(b=>/^(Agora não|Depois|Fechar|Continuar|Entendi|OK|Pular|Não, obrigado|Fechou|Escolher depois)$/.test(b.textContent.trim()))||m.querySelector('[data-esc]');if(b){b.click();c++;}}
  const s=document.getElementById('smSheet');if(s&&!s.hidden&&s.getClientRects().length){const x=s.querySelector('.smx');if(x){x.click();c++;}}return c;});if(!n)break;await p.clock.runFor(400);}}
// blocos de Hoje que estão na tela: filhos diretos da .wrap que são da aba Hoje (ou a barra/faixa do Sistema)
const blocos=p=>p.evaluate(()=>[...document.querySelector('.wrap').children].filter(e=>e.id!=='hjMais'&&(e.dataset.tab==='hoje'||e.id==='smBar'||e.id==='tbStrip')&&e.getClientRects().length)
  .map(e=>e.querySelector('.status')?'heroi':e.querySelector('#quests')?'tarefas':e.id||((e.querySelector('h2')||{}).textContent||'?').trim().slice(0,24)));
const mais=p=>p.evaluate(()=>{const t=document.getElementById('hjMais');if(!t||!t.getClientRects().length)return null;const r=t.getBoundingClientRect();return {t:t.textContent.trim(),ae:t.getAttribute('aria-expanded'),h:Math.round(r.height)};});
const PODE=['heroi','smBar','tarefas','gdPanel'];
// cartões de situação (só aparecem para quem voltou, fechou o dia ou ficou para trás) continuam na hora: tools/hoje-enxuta.js
const PODE2=PODE.concat(['vtCard','ntVolta','adjCard']);
const CFG={version:3,name:'Bia Teste',startDate:'2026-12-01',profile:{age:'teen'},quests:[{id:'q1',title:'Ler 10 páginas',minTitle:'2 páginas',xp:10,stat:'mente',main:true},{id:'q2',title:'Caminhar',xp:10,stat:'corpo'}]};
const PROG=dias=>({log:Object.fromEntries(dias.map(d=>[d,[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:d+'T10:00:00'}]])),extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},
  rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'},cg:1},simple:{off:'2026-12-01'},avAsk:1,velho:'fica'});
(async()=>{
// 1) prévia do link e manifesto: sem promessa de dinheiro (vale antes de saber a idade)
const h=fs.readFileSync('comecar/index.html','utf8');const m=k=>{const r=new RegExp('<meta (?:property|name)="'+k+'" content="([^"]*)"').exec(h);return r?r[1]:'';};
for(const k of ['description','og:title','og:description','og:image:alt','twitter:title','twitter:description'])
  ok('prévia do /comecar/ sem dinheiro: '+k,m(k)&&!/pagam|dinheiro|18\+|R\$/i.test(m(k)),m(k));
for(const f of ['manifest.webmanifest','comecar/manifest.webmanifest']){const d=JSON.parse(fs.readFileSync(f,'utf8')).description||'';ok(f+' sem dinheiro',!/pagam|dinheiro|18\+/i.test(d),d);}
const b=await chromium.launch();
// 2) 1ª tela (antes da idade) e perfil novo de 14-17 feito pelo cadastro
{const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
await ctx.route(/fonts/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
await ctx.addInitScript(()=>{try{localStorage.setItem('asc-hj-qa','1');localStorage.setItem('asc-d1-qa','1');localStorage.setItem('asc-u-tele',JSON.stringify({asked:1}));}catch(e){}});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-12-10T10:30:00')});
await p.goto(U+'comecar/');await p.clock.runFor(500);
await p.evaluate(()=>document.getElementById('qType').click());await p.clock.runFor(200);// toque na tela mostra as 3 linhas
const t1=await p.textContent('#qType');
ok('1ª tela sem "tarefas que pagam" nem 18+',!/pagam|18\+|dinheiro/i.test(t1)&&/Pronto para despertar\?/.test(t1),t1);
await p.click('#q_perm');await p.fill('#q_name','Bia');await p.click('#q_n0');await p.clock.runFor(300);
await p.click('#q_age button:nth-child(2)');await p.clock.runFor(300);// 14-17
if(await p.locator('#q_occ button').count())await p.click('#q_occ button:nth-child(3)');await p.clock.runFor(300);
for(let i=0;i<6&&!(await p.locator('#q_done:visible').count());i++){const s=p.locator('button:visible',{hasText:/Pular|Continuar|Sim/});if(await s.count())await s.first().click();await p.clock.runFor(300);}
await p.click('#q_done');await p.clock.runFor(2500);await close(p);await p.evaluate(()=>window.scrollTo(0,0));
const age=await p.evaluate(()=>(JSON.parse(localStorage.getItem('asc-u-cfg')||'{}').profile||{}).age);ok('perfil novo é 14-17',age==='teen',age);
const v0=await blocos(p);
ok('novo: no máximo 4 blocos em Hoje ('+v0.length+')',v0.length<=4,v0.join(', '));
ok('novo: só cartão, barra do Sistema, tarefas e Comece por aqui',v0.every(x=>PODE.includes(x))&&v0.includes('tarefas')&&v0.includes('heroi'),v0.join(', '));
const m0=await mais(p);
ok('novo: linha "Mais coisas de hoje (N)" no fim, fechada, com 44 px',!!m0&&/^Mais coisas de hoje \(\d+\)$/.test(m0.t)&&+m0.t.match(/\d+/)[0]>0&&m0.ae==='false'&&m0.h>=44,JSON.stringify(m0));
const s0=await p.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('asc-u-prog')||'{}')).sort().join(','));
const tg=async()=>{if(await p.locator('#hjMais').count())await p.locator('#hjMais').click();await p.clock.runFor(300);};// sem a linha (código antigo): os passos abaixo falham sem travar
await tg();
const v1=await blocos(p),m1=await mais(p);
ok('abrir: o resto aparece (relâmpagos, chefão, Corpo... continuam existindo)',v1.length>v0.length&&v1.some(x=>!PODE.includes(x)),v1.join(', '));
ok('abrir: botão vira "Mostrar menos" com aria-expanded=true',!!m1&&/^Mostrar menos$/.test(m1.t)&&m1.ae==='true',JSON.stringify(m1));
await tg();
const v2=await blocos(p);ok('fechar: volta aos blocos do começo',v2.length<=4&&v2.every(x=>PODE.includes(x)),v2.join(', '));
// o save muda sozinho com o relógio (outros módulos); aqui confere que a linha não grava nada nele: só a preferência da sessão
const s1=await p.evaluate(()=>({k:Object.keys(JSON.parse(localStorage.getItem('asc-u-prog')||'{}')).sort().join(','),hj:/hj/i.test(localStorage.getItem('asc-u-prog')||''),ss:sessionStorage.getItem('asc-ui-hj'),ls:Object.keys(localStorage).filter(k=>/hj/.test(k)&&k!=='asc-hj-qa')}));
ok('abrir e fechar não grava nada no save (só a preferência desta sessão)',s0.split(',').every(k=>s1.k.split(',').includes(k))&&!s1.hj&&s1.ss==='0'&&!s1.ls.length,JSON.stringify(s1));
ok('sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
ok('novo: sem erro de JS',!errs.length,errs.join(' | '));await ctx.close();}
// 3) saves prontos: 2 dias jogados ainda é começo; 3 dias jogados vê Hoje inteira (sem a linha)
for(const [tag,dias,novo] of [['2 dias jogados',['2026-12-08','2026-12-09'],true],['3 dias jogados',['2026-12-07','2026-12-08','2026-12-09'],false]]){
  const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await ctx.route(/fonts/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
  await ctx.addInitScript(()=>{try{localStorage.setItem('asc-hj-qa','1');}catch(e){}});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.clock.install({time:new Date('2026-12-10T10:30:00')});
  await p.goto(U+'privacidade/');
  await p.evaluate(([c,o])=>{localStorage.setItem('asc-u-cfg',JSON.stringify(c));localStorage.setItem('asc-u-prog',JSON.stringify(o));localStorage.setItem('asc-u-season','2');
    localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');localStorage.setItem('asc-u-tele',JSON.stringify({asked:1}));},[CFG,PROG(dias)]);
  await p.goto(U+'comecar/');await p.clock.runFor(2500);await close(p);await p.evaluate(()=>window.scrollTo(0,0));
  const v=await blocos(p),mm=await mais(p);
  if(novo){ok(tag+': ainda enxuta (só os blocos do começo + a linha)',v.every(x=>PODE2.includes(x))&&v.filter(x=>PODE.includes(x)).length<=4&&!!mm,v.join(', ')+' · '+JSON.stringify(mm));}
  else{ok(tag+': Hoje inteira, sem a linha "Mais coisas de hoje"',!mm&&v.length>4&&v.some(x=>!PODE.includes(x)),v.join(', ')+' · '+JSON.stringify(mm));
    ok(tag+': nada salvo mudou de lugar',await p.evaluate(()=>{const o=JSON.parse(localStorage.getItem('asc-u-prog'));return o.velho==='fica'&&Object.keys(o.log).filter(k=>/^2026-12-0/.test(k)).length===3;}));}
  ok(tag+': sem erro de JS',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(r=>r.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
