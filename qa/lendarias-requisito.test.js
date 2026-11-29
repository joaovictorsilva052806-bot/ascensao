// Cofre trancado das Tasks Lendárias: o requisito que falta aparecia como "○ Conclua 1 missão…", e o "○" na fonte do app
// virava a letra O ("O Conclua…"), parecendo erro de digitação no passo que destrava o que paga. Agora a marca é desenhada
// (círculo vazio por CSS, ✓ no feito), escondida do leitor de tela, que ouve "Feito:" / "Falta:" antes de cada linha.
// Só a tela muda: nada salvo, XP e regras iguais.
// Rode com: python3 -m http.server 8000 & node qa/lendarias-requisito.test.js
const {chromium}=require('playwright');const B=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-29',profile:{age:'adult'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{},extra:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'}},simple:{off:1},velho:'fica'};
async function drain(p){for(let k=0;k<2;k++){for(let i=0;i<10;i++){const m=p.locator('.sysmodal:not([hidden]) button.go');if(!(await m.count()))break;await m.first().dispatchEvent('click');await p.waitForTimeout(150);}await p.waitForTimeout(400);}}
(async()=>{const b=await chromium.launch();
for(const [vp,rm] of [[{width:390,height:844},false],[{width:390,height:844},true],[{width:320,height:640},false],[{width:1280,height:800},false]]){
  const tag=' [/comecar/ '+vp.width+(rm?' reduce':'')+']';const pre='asc-u';
  const ctx=await b.newContext({viewport:vp,reducedMotion:rm?'reduce':'no-preference'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,body:''}));
  await p.clock.install({time:new Date('2026-11-29T12:30:00')});await p.goto(B+'comecar/__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-perm','1');localStorage.setItem(pre+'-intro','1');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));localStorage.setItem('asc-d1-qa','1');},[CFG,PROG,pre]);
  await p.goto(B+'comecar/');await p.waitForTimeout(1500);await drain(p);
  await p.locator('nav button:has-text("Lendárias"), #tabbar button:has-text("Lendárias")').first().click();await p.waitForTimeout(500);await drain(p);
  const L=await p.evaluate(()=>{const ul=document.querySelector('#tpPanel .tpreq');if(!ul||!ul.getClientRects().length)return null;
    const li=[...ul.children].map(l=>{const mk=l.querySelector('.tpmk');const r=mk&&mk.getBoundingClientRect();const cs=mk&&getComputedStyle(mk);
      // texto à vista: tudo que tem caixa visível (o rótulo do leitor tem 1px e fica fora)
      const vis=[...l.childNodes].filter(n=>n.nodeType===3||(n.getBoundingClientRect().width>2)).map(n=>n.textContent).join('').trim();
      return {vis,full:l.textContent.trim(),mkHidden:mk&&mk.getAttribute('aria-hidden')==='true',mkTxt:mk&&mk.textContent,round:cs&&parseFloat(cs.borderTopLeftRadius)>=r.width/2-1&&parseFloat(cs.borderTopWidth)>=1,mkW:r&&r.width,sr:(l.querySelector('.tpsr')||{}).textContent,srW:(l.querySelector('.tpsr')||{getBoundingClientRect:()=>({width:99})}).getBoundingClientRect().width};});
    return {li,w:document.documentElement.scrollWidth-innerWidth};});
  ok('cofre trancado mostra os requisitos'+tag,!!L&&L.li.length===2);
  if(L){const [a,f]=L.li;
    ok('linha que falta não começa com "○" nem com "O " solto'+tag,/^Conclua 1 missão de hoje/.test(f.vis)&&!/○/.test(f.full),JSON.stringify(f.vis));
    ok('marca de "falta" é um círculo desenhado, vazio e visível'+tag,f.mkHidden&&f.mkTxt===''&&f.round&&f.mkW>=6,JSON.stringify(f));
    ok('linha feita mostra ✓ escondido do leitor'+tag,a.mkHidden&&a.mkTxt==='✓'&&a.vis.replace(/\s/g,'')==='✓18+confirmado',JSON.stringify(a));
    ok('leitor de tela ouve "Feito:" e "Falta:"'+tag,a.sr==='Feito: '&&f.sr==='Falta: '&&a.srW<=1&&f.srW<=1,JSON.stringify([a.sr,f.sr,a.srW]));
    ok('sem rolagem lateral'+tag,L.w<=0,String(L.w));}
  // o atalho para destravar continua lá
  ok('"⚡ Abrir agora" continua no cofre'+tag,await p.locator('#tpPanel .tpzap').isVisible());
  const st=await p.evaluate(pre=>JSON.parse(localStorage.getItem(pre+'-prog')),pre);
  ok('dado antigo intacto'+tag,st.velho==='fica');
  ok('console limpo'+tag,errs.length===0,errs.join(' | '));
  if(vp.width===390&&!rm)await p.locator('#tpPanel').screenshot({path:'qa/shots-lendarias-requisito.png'});
  await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log(`\n${R.length-f.length}/${R.length} passaram`);process.exit(f.length?1:0);})();
