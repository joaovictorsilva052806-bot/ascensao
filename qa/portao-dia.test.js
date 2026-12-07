// Portão do dia (tools/portao.js): no máximo 1 janela antes da 1ª ação real do dia; check-in entra sozinho com o mesmo XP;
// os avisos automáticos (galeria de classes, atributo, segredo, marco...) esperam e saem 1 por ação, sem se perder.
// Roda como usuário real (sem navigator.webdriver), com saves de verdade: fim do dia 1 (qa/fixtures/portao-dia1.json)
// e save antigo do beta (qa/fixtures/portao-veterana.json). Rode com: python3 -m http.server 8000 & node qa/portao-dia.test.js
const {chromium,devices}=require('playwright');const fs=require('fs');const path=require('path');
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+JSON.stringify(x):''));
const FX=f=>JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',f),'utf8'));
const SEL='.sysmodal,#levelup,.avmk,#smSheet,.mssheet,#clsModal,#bxModal';
async function abre(b,st,quando,opt){opt=opt||{};if(opt.robo)b=opt.robo;
  const ctx=await b.newContext({...devices[opt.dev||'iPhone 13'],colorScheme:'dark',locale:'pt-BR',timezoneId:'America/Sao_Paulo',deviceScaleFactor:1,reducedMotion:opt.rm||'no-preference'});
  if(!opt.robo)await ctx.addInitScript(()=>Object.defineProperty(navigator,'webdriver',{get:()=>false}));
  await ctx.route(/fonts\.g|script\.google|docs\.google/,r=>r.abort());
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.clock.install({time:new Date(quando)});
  await p.goto('http://localhost:8000/privacidade/');await p.evaluate(s=>{localStorage.clear();for(const k in s)localStorage.setItem(k,s[k]);},st);
  await p.goto('http://localhost:8000/comecar/');return {ctx,p,errs};}
const topo=p=>p.evaluate(S=>{const v=e=>e&&!e.hidden&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';const m=[...document.querySelectorAll(S)].filter(v).pop();if(!m)return null;return {id:m.id||m.className,t:(m.innerText||'').replace(/\s+/g,' ').slice(0,60)};},SEL);
// toque de verdade (pointerdown + click), como o dedo
const toca=(p,css)=>p.evaluate(c=>{const b=typeof c==='string'?document.querySelector(c):null;if(!b)return false;b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));b.click();return true;},css);
const fecha=p=>p.evaluate(S=>{const v=e=>e&&!e.hidden&&e.getClientRects().length;const m=[...document.querySelectorAll(S)].filter(v).pop();if(!m)return;
  let b=m.id==='smSheet'?m.querySelector('.smx'):(m.querySelector('[data-esc]')||m.querySelector('#luClose')||m.querySelector('button.go')||m.querySelector('button'));
  if(b){b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));b.click();}},SEL);
async function janelas(p,n){const vistas=[];let vazio=0;for(let i=0;i<n;i++){await p.clock.runFor(1300);await p.waitForTimeout(150);const t=await topo(p);
  if(!t){if(++vazio>5)break;continue;}vazio=0;const k=t.id+': '+t.t;if(vistas[vistas.length-1]!==k)vistas.push(k);await fecha(p);}return vistas;}
const log=(p,d)=>p.evaluate(d=>(JSON.parse(localStorage.getItem('asc-u-prog')).log[d]||[]),d);
(async()=>{const b=await chromium.launch({args:['--disable-blink-features=AutomationControlled']});
for(const [nome,fx,quando,antesMain] of [['dia 2 de manhã','portao-dia1.json','2026-12-08T09:00:00-03:00',4],['pulou 1 dia','portao-dia1.json','2026-12-09T09:00:00-03:00',6],['voltou depois de 1 semana, 21h','portao-dia1.json','2026-12-15T21:00:00-03:00',null],['save antigo do beta','portao-veterana.json','2026-12-07T10:00:00-03:00',9]]){
  const st=FX(fx);const prog0=JSON.parse(st['asc-u-prog']);const {ctx,p,errs}=await abre(b,st,quando);const d=quando.slice(0,10);
  const antes=await janelas(p,30);
  ok(`${nome}: no máximo 1 janela antes da 1ª ação`+(antesMain?` (eram ${antesMain})`:''),antes.length<=1,antes);
  ok(`${nome}: a janela que sobra é a da próxima missão`,!antes.length||/^smSheet/.test(antes[0]),antes);
  const L=await log(p,d);const ci=L.filter(e=>/^checkin:/.test(e.q));
  ok(`${nome}: check-in entrou sozinho, 1 vez, com XP`,ci.length===1&&ci[0].xp===10,ci);
  // nada some do save: toda chave antiga continua
  const prog1=await p.evaluate(()=>JSON.parse(localStorage.getItem('asc-u-prog')));const sumiu=Object.keys(prog0).filter(k=>!(k in prog1));
  ok(`${nome}: nenhuma chave do progresso sumiu`,!sumiu.length,sumiu);
  // 1ª ação: os avisos que esperaram começam a sair, 1 por ação
  const t1=await toca(p,'.quest:not(.done) button.go');await p.waitForTimeout(300);const dep1=await janelas(p,30);
  const t2=await toca(p,'.quest:not(.done) button.go');await p.waitForTimeout(300);const dep2=await janelas(p,30);
  ok(`${nome}: tocou em 2 tarefas`,t1&&t2);
  if(fx==='portao-dia1.json')ok(`${nome}: galeria de classes não se perdeu (sai depois da 1ª ação)`,dep1.concat(dep2).some(x=>/^clsModal/.test(x)),dep1.concat(dep2));
  ok(`${nome}: sem erro de JS`,!errs.length,errs);await ctx.close();}
// pedido pela pessoa não espera: trocar de classe pelo topo antes de qualquer tarefa
{const st=FX('portao-dia1.json');const {ctx,p,errs}=await abre(b,st,'2026-12-08T09:00:00-03:00');await janelas(p,12);
  const abriu=await p.evaluate(()=>{const b=document.getElementById('clsChange')||[...document.querySelectorAll('button')].find(x=>/Classe ⇄|⚔️ Classe/.test(x.textContent));if(!b)return 'sem botão';b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));b.click();return true;});
  await p.clock.runFor(800);await p.waitForTimeout(200);
  ok('trocar de classe (pedido) abre na hora, antes da 1ª ação',abriu===true&&await p.evaluate(()=>{const g=document.getElementById('clsModal');return !!(g&&!g.hidden&&g.getClientRects().length);}),abriu);
  ok('pedido: sem erro de JS',!errs.length,errs);await ctx.close();}
// robôs de teste (navigator.webdriver) seguem o fluxo antigo: sem asc-gate-qa o check-in NÃO entra sozinho
{const st=FX('portao-dia1.json');const rb=await chromium.launch();const {ctx,p}=await abre(b,st,'2026-12-08T09:00:00-03:00',{robo:rb});
  await p.clock.runFor(10000);await p.waitForTimeout(300);
  ok('robô de teste: fluxo antigo (check-in não entra sozinho) sem asc-gate-qa',!(await log(p,'2026-12-08')).some(e=>/^checkin:/.test(e.q)));await ctx.close();await rb.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL'));console.log((R.length-f.length)+'/'+R.length+' passaram');process.exit(f.length?1:0);})();
