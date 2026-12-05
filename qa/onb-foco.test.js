// Tour (#intro) e "Refazer meu perfil" (#onb) em tela cheia: abrir leva o foco ao título da tela; Pular/Cancelar devolve
// o foco ao botão que abriu (Mais). Antes o foco ficava num botão escondido e caía no <body> (leitor de tela e teclado
// voltavam ao topo da página). Raiz e /comecar/, 390x844. Nada salvo muda.
// Rode com: python3 -m http.server 8000 & node qa/onb-foco.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult',name:'Teste'},quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true}]};
const P={log:{'2026-11-26':[{q:'q1',xp:10}]},extra:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'},spent:0},simple:{off:1}};
async function shut(p){for(let i=0;i<8;i++){const x=await p.evaluate(()=>{const m=document.querySelector('.sysmodal:not([hidden])');if(!m)return null;const b=m.querySelector('button.ghost')||m.querySelector('button.go');if(b)b.click();else m.remove();return 1;});if(x==null)break;await p.waitForTimeout(150);}}
const foc=p=>p.evaluate(()=>{const a=document.activeElement;if(!a||a===document.body)return 'body';if(!a.getClientRects().length)return 'escondido:'+(a.id||a.tagName);const s=a.closest('#intro')?'intro:':a.closest('#onb')?'onb:':'';return s+(a.id?'#'+a.id:a.tagName+':'+(a.textContent||'').trim().slice(0,30));});
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']]){const tag=route?'/comecar/':'/';
  const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());
  await p.clock.install({time:new Date('2026-11-27T10:00:00')});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');localStorage.setItem('asc-u-news','5');localStorage.setItem('asc-d1-qa','1');},[CFG,P,pre]);
  await p.goto(U+route);await p.waitForTimeout(1500);await shut(p);
  const cfg0=await p.evaluate(k=>localStorage.getItem(k),pre+'-cfg');
  const mais=async()=>{await p.evaluate(()=>document.querySelector('#tabbar [data-go="mais"]').click());await p.waitForTimeout(300);await shut(p);
    if(!(await p.evaluate(()=>document.getElementById('redo').getClientRects().length))){await p.evaluate(()=>{const h=document.getElementById('redo').closest('section').querySelector('h2');h.click();});await p.waitForTimeout(300);}};
  await mais();
  // 1) Ver a apresentação de novo → foco no título do slide; Pular → volta ao botão
  await p.focus('#introMais');await p.keyboard.press('Enter');await p.waitForTimeout(250);
  ok(tag+' tour aberto: foco no título do 1º slide',/^intro:H2/.test(await foc(p)),await foc(p));
  await p.keyboard.press('Tab');await p.waitForTimeout(100);
  ok(tag+' tour: Tab segue dentro da tela do tour',/^intro:/.test(await foc(p)),await foc(p));
  await p.click('#introSkip');await p.waitForTimeout(250);
  ok(tag+' Pular: foco volta a "Ver a apresentação de novo"',(await foc(p))==='#introMais',await foc(p));
  // 2) Refazer meu perfil → foco no "Monte seu jogo"; O que é isso? → tour; Pular → de volta ao formulário; Cancelar → botão
  await p.focus('#redo');await p.keyboard.press('Enter');await p.waitForTimeout(250);
  ok(tag+' perfil aberto: foco no título "Monte seu jogo"',/^onb:H2:Monte seu jogo/.test(await foc(p)),await foc(p));
  await p.focus('#introAgain');await p.keyboard.press('Enter');await p.waitForTimeout(250);
  ok(tag+' "O que é isso?": foco no tour',/^intro:H2/.test(await foc(p)),await foc(p));
  await p.click('#introSkip');await p.waitForTimeout(250);
  ok(tag+' Pular dentro do perfil: foco volta ao título do formulário',/^onb:H2:Monte seu jogo/.test(await foc(p)),await foc(p));
  await p.click('#o_cancel');await p.waitForTimeout(250);
  ok(tag+' Cancelar: foco volta a "Refazer meu perfil"',(await foc(p))==='#redo',await foc(p));
  ok(tag+' telas cheias fechadas',await p.evaluate(()=>document.getElementById('intro').hidden&&document.getElementById('onb').hidden&&!document.body.classList.contains('onboarding')));
  // 3) Novidades → Ver apresentação: o cartão continua; Pular volta ao botão do cartão
  await p.evaluate(()=>localStorage.removeItem('asc-u-news'));await p.reload();await p.waitForTimeout(1500);await shut(p);
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="hoje"]').click());await p.waitForTimeout(250);
  if(await p.evaluate(()=>{const c=document.getElementById('newsCard');return !!(c&&!c.hidden);})){
    await p.focus('#newsIntro');await p.keyboard.press('Enter');await p.waitForTimeout(250);
    await p.click('#introSkip');await p.waitForTimeout(250);
    ok(tag+' Novidades → apresentação → Pular: foco volta a "Ver apresentação"',(await foc(p))==='#newsIntro',await foc(p));
  } else ok(tag+' cartão de Novidades aparece para quem não viu',false,'newsCard escondido');
  ok(tag+' perfil salvo intacto (Cancelar não muda nada)',(await p.evaluate(k=>localStorage.getItem(k),pre+'-cfg'))===cfg0);
  ok(tag+' console limpo',!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(f?f+' FALHA(S) de '+R.length:'TUDO OK ('+R.length+')');process.exit(f?1:0);})();
