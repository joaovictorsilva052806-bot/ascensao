// ✨ Ascension 1.4 · microinterações e estados vazios (tools/v14fx.*): tarefa feita com brilho e +XP, toque nos botões e abas,
// estados vazios com runa, cartão antigo de Novidades só para quem está começando, painéis dobráveis que abrem e fecham suaves.
// Rode com: python3 -m http.server 8000 & node qa/v14fx.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/';
// a tela de versão (1x por versão) não entra no meio do teste
const VER=(require('fs').readFileSync(require('path').join(__dirname,'../tools/versao.js'),'utf8').match(/APP_VERSION="([^"]+)"/)||[])[1]||'';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'18 a 29'},quests:[{id:'q1',title:'Treino de 20 min',xp:20,stat:'corpo',main:true},{id:'q2',title:'Ler 10 páginas',xp:15,stat:'mente',main:true}]};
const LOG=n=>{const l={};for(let i=0;i<n;i++)l['2026-11-'+String(25-i).padStart(2,'0')]=[{q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'x'}];return l;};
const P=(days,cls=true)=>({log:LOG(days),extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},
  rpg:Object.assign({seen:{foco:1,vendas:1,mente:1,corpo:1},cg:1},cls?{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'}}:{}),simple:{off:'2026-11-01'},avatar:{ok:1},avAsk:1,arena:{fl:12,best:11},roll:{d:'2026-11-26',q:{q1:0,q2:0}}});
async function abre(b,prog,route,pre,vp,rm){const ctx=await b.newContext({viewport:vp||{width:390,height:844},reducedMotion:rm?'reduce':'no-preference'});
  await ctx.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});try{sessionStorage.setItem('asc-splash','1');}catch(e){}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts\.g|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));
  await p.clock.install({time:new Date('2026-11-26T15:00:00-03:00')});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,k,v])=>{localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');localStorage.setItem(k+'-tele','{"asked":1}');
    for(const x of ['-intro','-perm','-tip','-guide'])localStorage.setItem(k+x,'9');localStorage.removeItem(k+'-news');localStorage.setItem(k+'-ver',v);},[CFG,prog,pre,VER]);
  await p.goto(U+route);  await p.clock.runFor(3500);
  for(let i=0;i<8;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal:not([hidden]):not(#clsModal) button, #levelup:not([hidden]) #luClose')].find(x=>x.getClientRects().length);if(m){m.click();return 1;}return 0;});if(!n)break;await p.clock.runFor(300);}
  await p.evaluate(()=>{const s=document.getElementById('smSheet');if(s)s.hidden=true;});return {ctx,p,errs};}
const aba=async(p,t)=>{await p.evaluate(t=>document.querySelector('#tabbar [data-go="'+t+'"]').click(),t);await p.clock.runFor(900);};

(async()=>{const b=await chromium.launch();
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']]){
  let {ctx,p,errs}=await abre(b,P(16),route,pre);
  // 4) Novidades antigas: veterano (classe + mais de 7 dias) não vê; quem está começando continua vendo
  ok(tag+': veterano (classe + 16 dias) não vê o cartão antigo de Novidades',await p.evaluate(()=>{const n=document.getElementById('newsCard');return !n||n.hidden;}));
  ok(tag+': o cartão continua existindo para quem é novo',await p.evaluate(()=>!!document.getElementById('newsCard')&&!!v14fx.qa));
  // 1) tarefa feita
  await aba(p,'hoje');
  const btn=p.locator('.quest[data-q="q1"] button.go').first();await btn.scrollIntoViewIfNeeded();await btn.click();await p.clock.runFor(60);
  const B=await p.evaluate(()=>{const e=document.querySelector('.fx14burst');return e&&{t:e.textContent,fl:document.querySelectorAll('.xpfloat').length,sw:!!e.querySelector('.fx14sweep'),
    an:getComputedStyle(e.querySelector('.fx14xp')).animationName,h:e.getBoundingClientRect().height};});
  ok(tag+': "Feito" solta brilho no cartão com +20 XP',B&&/\+20 XP/.test(B.t)&&B.sw&&B.h>20,JSON.stringify(B));
  ok(tag+': o +XP do cartão sobe (animação) e não duplica o +XP solto',B&&B.an==='fx14Up'&&B.fl===0,JSON.stringify(B));
  ok(tag+': XP da tarefa continua o mesmo (20)',await p.evaluate(k=>{const o=JSON.parse(localStorage.getItem(k+'-prog'));const e=(o.log['2026-11-26']||[]).find(x=>x.q==='q1');return !!e&&e.xp===20;},pre));
  await p.clock.runFor(1000);await p.waitForTimeout(700);ok(tag+': brilho some sozinho',await p.evaluate(()=>!document.querySelector('.fx14burst')));
  await p.evaluate(()=>{const d=[...document.querySelectorAll('#quests details')].find(x=>/Concluídas/.test(x.textContent));if(d)d.open=true;});
  await p.locator('.quest[data-q="q1"] button.go').first().click();await p.clock.runFor(60);
  ok(tag+': desmarcar não solta brilho',await p.evaluate(()=>!document.querySelector('.fx14burst')));
  // 2) toque
  const T=await p.evaluate(()=>{let css='';for(const s of document.styleSheets){try{for(const r of s.cssRules)css+=r.cssText+'\n';}catch(e){}}
    const on=document.querySelector('#tabbar button.on');return {act:/\.tabbar button:active[^{]*\{[^}]*scale\(0?\.97\)/.test(css),go:/button\.go:active:not\(:disabled\)[^{]*\{[^}]*scale\(0?\.97\)/.test(css),
      halo:on&&getComputedStyle(on,'::after').content!=='none',bg:on&&getComputedStyle(on,'::after').backgroundImage};});
  ok(tag+': botões principais e abas afundam a .97 no toque',T.act&&T.go,JSON.stringify(T));
  ok(tag+': aba ativa com halo no ícone',T.halo&&/radial-gradient/.test(T.bg),JSON.stringify(T));
  // 5) painéis dobráveis
  const id=await p.evaluate(()=>{const s=[...document.querySelectorAll('.wrap>section.panel.fold[data-tab="hoje"]:not(.open)')].find(x=>x.getClientRects().length&&x.nextElementSibling);if(!s)return null;s.id=s.id||'fx14t';return s.id;});
  ok(tag+': há painel dobrado em Hoje',!!id);
  if(id){await p.evaluate(id=>{const s=document.getElementById(id);s.scrollIntoView({block:'start'});},id);
    await p.evaluate(id=>document.getElementById(id).firstElementChild.click(),id);
    const O=await p.evaluate(id=>{const s=document.getElementById(id);const sib=[...document.querySelectorAll('.wrap>section.panel[data-tab="hoje"]')].filter(x=>x!==s);
      return {open:s.classList.contains('open'),flip:sib.some(x=>x.getAnimations().some(a=>!(a instanceof CSSAnimation)&&!(a instanceof CSSTransition)))};},id);
    ok(tag+': painel abre com um toque',O.open,JSON.stringify(O));
    ok(tag+': o que está abaixo desliza (transform) ao abrir',O.flip,JSON.stringify(O));
    await p.evaluate(id=>document.getElementById(id).firstElementChild.click(),id);
    const C1=await p.evaluate(id=>{const s=document.getElementById(id);return {open:s.classList.contains('open'),shut:s.classList.contains('fx14shut')};},id);
    ok(tag+': ao fechar, o conteúdo sai suave antes de recolher',C1.open&&C1.shut,JSON.stringify(C1));
    await p.clock.runFor(250);
    const C2=await p.evaluate(id=>{const s=document.getElementById(id);const t=s.querySelector('[aria-expanded]');return {open:s.classList.contains('open'),shut:s.classList.contains('fx14shut'),ae:t&&t.getAttribute('aria-expanded')};},id);
    ok(tag+': e o painel fecha de verdade (aria-expanded=false)',!C2.open&&!C2.shut&&C2.ae!=='true',JSON.stringify(C2));}
  // 3) estados vazios
  await aba(p,'amigos');
  const A=await p.evaluate(()=>{const c=document.querySelector('.tmjoin');return c&&{ico:!!c.querySelector('.fx14ico svg path'),b:(c.querySelector('b')||{}).textContent,btn:!!c.querySelector('button.go')};});
  ok(tag+': Amigos sem ranking: cartão com runa',A&&A.ico&&/ranking/i.test(A.b)&&A.btn,JSON.stringify(A));
  await aba(p,'foco');
  ok(tag+': Mapa de foco zerado: runa e uma linha',await p.evaluate(()=>{const e=document.querySelector('#fzHeat .fx14empty');return !!e&&!!e.querySelector('svg')&&e.textContent.length>20&&e.textContent.length<120;}));
  ok(tag+': Estacionamento vazio: runa e uma linha',await p.evaluate(()=>{const e=document.querySelector('#fzPl .fx14empty');return !!e&&!!e.querySelector('svg')&&/💭/.test(e.textContent);}));
  ok(tag+': com minutos de foco, o mapa não mostra o vazio',await p.evaluate(()=>{v14fx.qa.heat(25);return !document.querySelector('#fzHeat .fx14empty');}));
  ok(tag+': com distração anotada, o Estacionamento mostra a lista',await p.evaluate(()=>{v14fx.qa.park('responder depois');return !document.querySelector('#fzPl .fx14empty')&&/responder depois/.test(document.getElementById('fzPl').textContent);}));
  await aba(p,'prog');
  ok(tag+': Meta de leitura sem meta: runa e uma linha',await p.evaluate(()=>{const e=document.querySelector('#lrPanel .fx14empty');return !!e&&!!e.querySelector('svg')&&!!document.querySelector('#lrPanel .lrgoals');}));
  ok(tag+': com meta escolhida, o vazio sai',await p.evaluate(()=>{document.querySelector('#lrPanel .lrgoals button').click();return !document.querySelector('#lrPanel .fx14empty');}));
  ok(tag+': sem novas requisições de imagem (runas em SVG na página)',await p.evaluate(()=>[...document.querySelectorAll('.fx14ico')].every(i=>!getComputedStyle(i).backgroundImage.includes('url('))));
  ok(tag+': sem erros na página',errs.length===0,errs.join(' | '));await ctx.close();

  // novo jogador (1 dia): o cartão antigo continua aparecendo
  ({ctx,p,errs}=await abre(b,P(1),route,pre));
  ok(tag+': quem está começando (1 dia) ainda vê Novidades',await p.evaluate(()=>{const n=document.getElementById('newsCard');return !!n&&!n.hidden;}));
  await ctx.close();
  ({ctx,p,errs}=await abre(b,P(16,false),route,pre));
  ok(tag+': sem classe escolhida também vê, mesmo com 16 dias',await p.evaluate(()=>{const n=document.getElementById('newsCard');return !!n&&!n.hidden&&!v14fx.veteran();}));await ctx.close();

  // reduzir movimento: sem brilho, painel fecha na hora
  ({ctx,p,errs}=await abre(b,P(16),route,pre,null,true));await aba(p,'hoje');
  await p.locator('.quest[data-q="q1"] button.go').first().click();await p.clock.runFor(60);
  ok(tag+': reduzir movimento: sem brilho na tarefa feita',await p.evaluate(()=>!document.querySelector('.fx14burst')));
  const rid=await p.evaluate(()=>{const s=[...document.querySelectorAll('.wrap>section.panel.fold[data-tab="hoje"]:not(.open)')].find(x=>x.getClientRects().length);if(!s)return null;s.id=s.id||'fx14r';s.firstElementChild.click();s.firstElementChild.click();return s.id;});
  ok(tag+': reduzir movimento: painel fecha na hora, sem animação',rid&&await p.evaluate(id=>{const s=document.getElementById(id);return !s.classList.contains('open')&&!s.classList.contains('fx14shut')&&!document.getAnimations().some(a=>!(a instanceof CSSAnimation)&&!(a instanceof CSSTransition)&&a.effect&&a.effect.target&&a.effect.target.matches&&a.effect.target.matches('.wrap>section.panel'));},rid));
  ok(tag+': reduzir movimento: runas paradas',await p.evaluate(()=>{const i=document.querySelector('.fx14ico');return !i||getComputedStyle(i).animationName==='none';}));
  ok(tag+': sem erros (reduzir movimento)',errs.length===0,errs.join(' | '));await ctx.close();

  // 320 px
  ({ctx,p,errs}=await abre(b,P(16),route,pre,{width:320,height:640}));const lados=[];
  for(const t of ['hoje','foco','prog','amigos']){await aba(p,t);if(await p.evaluate(()=>document.documentElement.scrollWidth>320))lados.push(t);}
  ok(tag+': 320 px sem rolagem lateral (Hoje, Foco, Progresso, Amigos)',!lados.length,lados.join(','));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(f?f+' FALHA(S) de '+R.length:'TUDO OK ('+R.length+')');process.exit(f?1:0);})();
