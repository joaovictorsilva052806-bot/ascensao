// Reduce-motion: a setinha do "Como cada atributo luta" (Torre, aba Foco) girava 0,2 s mesmo com "reduzir movimento"
// (tools/holo.css .arhow>summary::before sem a versão parada). Antes: 1 animação rodando ao abrir; agora: nenhuma.
// Rode com: python3 -m http.server 8000 & node qa/reduce-torre-seta.test.js   (outra porta: QA_URL=http://localhost:8001/)
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'18 a 29'},quests:[{id:'q1',title:'Treino de 20 min',xp:20,stat:'corpo',main:true}]};
const P={log:{},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'},seen:{foco:1,vendas:1,mente:1,corpo:1},cg:1},simple:{off:'2026-11-01'},arena:{fl:12,best:11},avatar:{ok:1},avAsk:1};
(async()=>{const b=await chromium.launch();
for(const [route,pre,tag] of [['','ascensao','raiz'],['comecar/','asc-u','/comecar/']]){
  const ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts\.g|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));
  await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,k])=>{localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');localStorage.setItem(k+'-tele','{"asked":1}');},[CFG,P,pre]);
  await p.goto(U+route);await p.waitForTimeout(1500);
  for(let i=0;i<8;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal:not([hidden]) button.ghost,.sysmodal:not([hidden]):not(#tlModal) button,#levelup:not([hidden]) #luClose')].find(x=>x.getClientRects().length);if(m){m.click();return 1;}return 0;});if(!n)break;await p.waitForTimeout(400);}
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="foco"]').click());await p.waitForTimeout(800);
  const r=await p.evaluate(async()=>{const d=document.querySelector('#arPanel details.arhow');if(!d)return {sem:1};
    const pai=d.parentElement.closest('details');if(pai&&!pai.open)pai.open=true;
    const s=d.querySelector('summary');s.click();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const a=document.getAnimations().filter(x=>x.playState==='running'&&x.effect&&(x.effect.target===s||x.effect.target===d));
    return {aberto:d.open,anim:a.length};});
  ok(tag+': "Como cada atributo luta" abre',r.aberto,JSON.stringify(r));
  ok(tag+': com reduzir movimento a setinha não gira',r.anim===0,JSON.stringify(r));
  ok(tag+': sem erros na página',errs.length===0,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' PASS');process.exit(f?1:0);})();
