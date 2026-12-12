// LAB 37 (/lab37/): botões de velocidade da voz (0,5× / 0,75× / 1×, no Perfil e nas missões de ouvir/falar).
// Antes (#512): 35 px de altura (regra dos 44 px), o escolhido só mudava de COR (leitor de tela não sabia qual
// estava ligado) e o grupo não tinha nome. Agora: 44 px, role=group com nome "Velocidade" e aria-pressed no escolhido,
// atualizado na hora do toque. A escolha continua salva em S.vel (ge-v1), sem campo novo.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/lab37-velocidade.test.js
const {chromium}=require('playwright');const BASE=process.env.QA_URL||'http://localhost:8000';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+x:''));
(async()=>{const b=await chromium.launch();
for(const w of [390,320]){
  const ctx=await b.newContext({viewport:{width:w,height:800},serviceWorkers:'block'});
  await ctx.route(/^https:\/\//,r=>r.fulfill({status:200,body:''}));
  await ctx.addInitScript(()=>{localStorage.setItem('lab37_onboard_v1','1');
    if(!localStorage.getItem('ge-v1'))localStorage.setItem('ge-v1',JSON.stringify({nome:'Ana',nivel:2,obj:'Trabalho',inicio:'2026-12-01',xp:50,feitos:[],acertos:0}));
    try{speechSynthesis.speak=()=>{};}catch(e){}});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/vibrate/.test(m.text()))errs.push(m.text())});
  await p.goto(BASE+'/lab37/');await p.waitForTimeout(500);
  await p.click('nav button[data-t="perfil"]');await p.waitForTimeout(300);
  const g=await p.$eval('#velb',e=>{const lb=e.getAttribute('aria-labelledby');const t=lb&&document.getElementById(lb);return {role:e.getAttribute('role'),nome:t?t.textContent:''}});
  ok(`${w}: grupo de velocidade tem role=group`,g.role==='group',g.role);
  ok(`${w}: grupo tem nome "Velocidade"`,/Velocidade/.test(g.nome),g.nome);
  const bt=await p.$$eval('#velb [data-v]',a=>a.map(e=>({t:e.textContent,h:e.getBoundingClientRect().height,w:e.getBoundingClientRect().width,pr:e.getAttribute('aria-pressed')})));
  ok(`${w}: 3 botões`,bt.length===3,bt.length);
  ok(`${w}: todos com 44 px de altura`,bt.every(x=>x.h>=44),bt.map(x=>x.h).join(','));
  ok(`${w}: todos com 40+ px de largura`,bt.every(x=>x.w>=40),bt.map(x=>x.w).join(','));
  ok(`${w}: sem escolha salva, nenhum marcado (aria-pressed=false)`,bt.every(x=>x.pr==='false'),bt.map(x=>x.pr).join(','));
  await p.click('#velb [data-v="0.75"]');await p.waitForTimeout(200);
  const pr=await p.$$eval('#velb [data-v]',a=>a.map(e=>e.getAttribute('aria-pressed')));
  ok(`${w}: toque em 0,75× marca só ele`,pr.join()==='false,true,false',pr.join());
  const vel=await p.evaluate(()=>JSON.parse(localStorage.getItem('ge-v1')).vel);
  ok(`${w}: escolha salva (S.vel=0.75)`,vel===0.75,vel);
  await p.click('nav button[data-t="hoje"]');await p.click('nav button[data-t="perfil"]');await p.waitForTimeout(200);
  const pr2=await p.$$eval('#velb [data-v]',a=>a.map(e=>e.getAttribute('aria-pressed')));
  ok(`${w}: reabrir o Perfil mantém 0,75× marcado`,pr2.join()==='false,true,false',pr2.join());
  const d=await p.evaluate(()=>JSON.parse(localStorage.getItem('ge-v1')));
  ok(`${w}: dados antigos intactos (nome, xp, feitos)`,d.nome==='Ana'&&d.xp===50&&Array.isArray(d.feitos),JSON.stringify(d));
  ok(`${w}: console sem erro`,!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} PASS`);process.exit(f?1:0);})();
