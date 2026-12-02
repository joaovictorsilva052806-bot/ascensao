// Botão morto: todo botão visível do cartão do jogador e da ficha (aba Hoje) precisa dar retorno NA TELA ao toque.
// Pega o caso do "✨ Pose" (02/12): o código rodava, mas a animação acontecia no avatar, fora da tela, e parecia que o botão não fazia nada.
// Regra: depois do toque, algo visível muda (elemento na tela, rolagem, aba ou janela). Ruído de fundo (relógio, animações) é medido antes e descontado.
// Rode com: python3 -m http.server 8000 & node qa/botoes-vivos.test.js [filtro-regex-do-rótulo]
const {chromium,devices}=require('playwright');
const CFG={version:3,name:'Teste Silva',startDate:'2026-11-20',profile:{age:'young'},quests:[{id:'q1',title:'Treino de 20 min',xp:20,stat:'corpo',main:true},{id:'q2',title:'Estudar 25 min',xp:20,stat:'mente',main:true}]};
const PROG={log:{'2026-11-24':[{q:'q1',kind:'full',xp:420,stat:'corpo',bonus:0,t:'x'}]},extra:{},faith:{},energy:{'2026-11-26':'media'},mit:{},reviews:{},money:[],rest:{},ach:{},chest:{titles:[{id:'t_aco',n:'Mente de Aço'}]},rpg:{cls:{id:'guerreiro',style:'fant',name:'Guerreiro',stat:'corpo'},seen:{foco:1,vendas:1,mente:1,corpo:1}},hero:{open:1}};
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
async function drain(p){for(let i=0;i<12;i++){const m=p.locator('.sysmodal:visible button.go');if(!(await m.count()))return;await m.first().dispatchEvent('click');await p.waitForTimeout(250);}}
const SEL='section:has(.status) button:visible';
// observa mudanças visíveis por ms milissegundos; devolve as chaves dos elementos que mudaram na tela
const WATCH=ms=>new Promise(res=>{const key=e=>{const a=[];for(let n=e;n&&n.nodeType===1&&a.length<4;n=n.parentElement)a.push(n.tagName+(n.id?'#'+n.id:'')+'.'+(n.className&&n.className.baseVal===undefined?n.className:''));return a.join('<');};
  // efeitos globais de toque (anel .hxtap, brilho #orFx) e o próprio <body> aparecem em QUALQUER toque: não contam como retorno do botão
  const vis=e=>{if(!e||e.nodeType!==1)e=e&&e.parentElement;if(!e||!e.isConnected||e===document.body||e===document.documentElement||e.closest('.hxtap,#orFx'))return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth;};
  const out=new Set();const y0=scrollY,tab0=document.body.dataset.tab,h0=location.hash;
  const mo=new MutationObserver(ms2=>{for(const m of ms2){const t=m.target.nodeType===1?m.target:m.target.parentElement;if(vis(t))out.add(key(t));for(const n of m.addedNodes)if(vis(n))out.add(key(n.nodeType===1?n:n.parentElement));}});
  mo.observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true});
  setTimeout(()=>{mo.disconnect();if(Math.abs(scrollY-y0)>20)out.add('@scroll');if(document.body.dataset.tab!==tab0)out.add('@tab');if(location.hash!==h0)out.add('@hash');res([...out]);},ms);});
(async()=>{const b=await chromium.launch();
for(const [nm,dev] of [['iphone',devices['iPhone 13']]]){
  const ctx=await b.newContext(dev);const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:'nome,xp,nivel\n'}));
  await ctx.route('https://script.google.com/**',r=>r.fulfill({status:200,contentType:'application/json',body:'{"ok":true,"posts":[]}'}));
  await p.clock.install({time:new Date('2026-11-26T10:00:00')});
  const fresh=async()=>{await p.goto('http://localhost:8000/privacidade/');
    await p.evaluate(([c,o])=>{localStorage.clear();sessionStorage.clear();localStorage.setItem('asc-u-cfg',JSON.stringify(c));localStorage.setItem('asc-u-prog',JSON.stringify(o));localStorage.setItem('asc-u-season','2');localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');localStorage.setItem('asc-u-news','5');localStorage.setItem('asc-u-tele','{"asked":1}');},[CFG,PROG]);
    await p.goto('http://localhost:8000/comecar/');await p.waitForTimeout(1800);await drain(p);await p.waitForTimeout(1200);await drain(p);};
  await fresh();
  const labels=await p.locator(SEL).evaluateAll(bs=>bs.map(x=>(x.getAttribute('aria-label')||x.textContent).replace(/\s+/g,' ').trim()).filter(Boolean));
  ok(nm+' achou os botões da ficha (≥8)',labels.length>=8,labels.length+'');
  for(const lb of [...new Set(labels)]){
    if(process.argv[2]&&!new RegExp(process.argv[2]).test(lb))continue; // filtro opcional: node qa/botoes-vivos.test.js Pose
    if(/Fechar ficha/.test(lb))continue; // fechar some com a própria ficha: coberto em cartao.test.js
    await fresh();const bt=p.locator(SEL).filter({hasText:lb}).first();
    if(!(await bt.count())){const ar=p.locator(`section:has(.status) button[aria-label="${lb}"]`);if(!(await ar.count())){ok(nm+' botão "'+lb+'" encontrado',false);continue;}}
    const btn=(await bt.count())?bt:p.locator(`section:has(.status) button[aria-label="${lb}"]`).first();
    await btn.scrollIntoViewIfNeeded();await p.waitForTimeout(200);
    const noise=new Set(await p.evaluate(WATCH,500));
    const box=await btn.boundingBox();const w=p.evaluate(WATCH,1000);
    await p.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
    const ch=(await w).filter(k=>!noise.has(k));
    if(process.env.DBG)console.log(lb,ch);ok(nm+' "'+lb+'" dá retorno visível',ch.length>0,'nada mudou na tela');
  }
  ok(nm+' console limpo',errs.length===0,errs.join(' | '));await ctx.close();}
console.log(R.join('\n'));await b.close();process.exit(R.some(x=>x.startsWith('FAIL'))?1:0);})();
