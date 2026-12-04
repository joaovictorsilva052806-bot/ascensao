// Convite com leitor de tela: o título do olho nunca fica vazio e a região falada só anuncia texto de verdade.
// Antes de 01/12: o <h1 id="t"> abria vazio (&nbsp;) e o #why era aria-live: a animação que "decodifica"
// o texto trocava as letras a cada quadro, e o leitor anunciava lixo ("Σ#Ψ0..."). WCAG 1.3.1 / 4.1.3.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/convite-leitor.test.js
const {chromium}=require('playwright');const U='http://127.0.0.1:8000/';let pass=0,fail=0;
const ok=(n,c,d)=>{if(c){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,d||'')}};
const IGN=/Failed to load resource|ERR_|navigator.vibrate/;
const FRASE='Seu dia vira um jogo: missões, XP e um sistema que te guia.';
(async()=>{const b=await chromium.launch();
for(const r of ['convite/','x/'])for(const [nome,o] of [['celular',{viewport:{width:390,height:844}}],['reduce',{viewport:{width:390,height:844},reducedMotion:'reduce'}]]){
  const ctx=await b.newContext(o);const p=await ctx.newPage();const errs=[];const t=`/${r} ${nome}`;
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!IGN.test(m.text()))errs.push(m.text())});
  // grava tudo o que entra nas regiões faladas (aria-live), quadro a quadro
  await p.addInitScript(()=>{window.__falas=[];document.addEventListener('DOMContentLoaded',()=>{
    for(const el of document.querySelectorAll('[aria-live]')){if(el.closest('[aria-hidden="true"]'))continue;
      new MutationObserver(()=>{const s=el.textContent.trim();if(s&&window.__falas[window.__falas.length-1]!==s)window.__falas.push(s)}).observe(el,{childList:true,characterData:true,subtree:true});}});});
  await p.goto(U+r);await p.waitForTimeout(150);
  const nome0=await p.evaluate(()=>{const h=document.querySelector('h1');return (h.getAttribute('aria-label')||h.textContent).replace(/ /g,' ').trim()});
  ok(t+': título (h1) tem nome desde a abertura',nome0.length>3,JSON.stringify(nome0));
  // revela pelo teclado (2 Enters no máximo)
  await p.focus('#stage');await p.keyboard.press('Enter');await p.waitForTimeout(nome==='reduce'?300:2600);
  if(!/Aceite/.test(await p.locator('#t').textContent())){await p.keyboard.press('Enter');await p.waitForTimeout(nome==='reduce'?400:2600);}
  await p.waitForTimeout(nome==='reduce'?200:1400);
  ok(t+': título visível continua "Aceite a missão"',(await p.locator('#t').textContent()).trim()==='Aceite a missão');
  ok(t+': leitor ouve "Aceite a missão" no título',await p.getByRole('heading',{level:1,name:'Aceite a missão'}).count()===1);
  ok(t+': frase visível continua igual',(await p.locator('#why').textContent()).trim()===FRASE);
  const falas=await p.evaluate(()=>window.__falas);
  ok(t+': região falada anuncia a frase',falas.includes(FRASE),JSON.stringify(falas));
  const lixo=falas.filter(s=>s!==FRASE);
  ok(t+': nenhuma fala com letras embaralhadas',!lixo.length,lixo.length+' falas: '+JSON.stringify(lixo.slice(0,3)));
  ok(t+': console limpo',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(pass+'/'+(pass+fail)+' passando');process.exit(fail?1:0);})();
