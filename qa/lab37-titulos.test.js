// LAB 37 (/lab37/): cada aba tem exatamente 1 título principal (h1) e os títulos descem sem pular nível.
// Antes: Trilha, Guilda, Professor e Perfil não tinham h1 (axe "page-has-heading-one"): o leitor de tela não anunciava
// em que aba a pessoa estava. No Treinar hoje o h1 (título da missão) vinha DEPOIS do h2 do nome (heading-order).
// Agora: topo() abre com um h1 invisível com o nome da aba; o título da missão virou h2 (mesmo tamanho na tela).
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/lab37-titulos.test.js
const {chromium}=require('playwright');const BASE=process.env.QA_URL||'http://localhost:8000';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+x:''));
const ABAS={hoje:'Treinar hoje',trilha:'Trilha',guilda:'Guilda',prof:'Professor',perfil:'Perfil'};
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
await ctx.route(/^https:\/\//,r=>r.fulfill({status:200,body:''}));
await ctx.addInitScript(()=>{localStorage.setItem('lab37_onboard_v1','1');
  if(!localStorage.getItem('ge-v1'))localStorage.setItem('ge-v1',JSON.stringify({nome:'Ana',nivel:1,obj:'Viagem',duo:1,inicio:new Date().toISOString().slice(0,10),xp:30,feitos:[],acertos:0}));
  speechSynthesis.speak=()=>{};});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(BASE+'/lab37/');await p.waitForTimeout(600);
let missao='';
for(const [t,nome] of Object.entries(ABAS)){
  await p.click(`nav button[data-t="${t}"]`);await p.waitForTimeout(t==='guilda'?900:300);
  const r=await p.evaluate(()=>{const hs=[...document.querySelectorAll('#app h1,#app h2,#app h3,#app h4')];
    const h1=hs.filter(h=>h.tagName==='H1');let pulo='';
    for(let i=1;i<hs.length;i++){const a=+hs[i-1].tagName[1],c=+hs[i].tagName[1];if(c>a+1)pulo=hs[i-1].tagName+'→'+hs[i].tagName+' '+hs[i].textContent.slice(0,30);}
    const first=hs[0];const hero=document.querySelector('.card.hero h1,.card.hero h2');
    return {n1:h1.length,t1:h1.map(h=>h.textContent.trim()).join('|'),first:first&&first.tagName,pulo,
      vis:h1.length?h1[0].getBoundingClientRect().width:-1,heroFs:hero?getComputedStyle(hero).fontSize:'',heroTag:hero?hero.tagName:''};});
  ok(`${nome}: exatamente 1 h1`,r.n1===1,r.n1+' '+r.t1);
  ok(`${nome}: h1 diz o nome da aba`,r.t1===nome,r.t1);
  ok(`${nome}: h1 é o primeiro título`,r.first==='H1',r.first);
  ok(`${nome}: títulos sem pular nível`,!r.pulo,r.pulo);
  ok(`${nome}: h1 não ocupa espaço na tela`,r.vis<=1,r.vis);
  if(t==='hoje'){missao=r.heroFs;ok('Treinar hoje: título da missão com 22px (mesmo tamanho de antes)',r.heroFs==='22px',r.heroTag+' '+r.heroFs);}
}
ok('sem erro de JS',!errs.length,errs.join(' | '));
await b.close();
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} PASS`);process.exit(f?1:0);})();
