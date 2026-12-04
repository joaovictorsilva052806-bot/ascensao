// Quebrar correntes (tools/chain.js): "Recomeçar" só aparece quando há sequência ou cofre e ainda não houve recomeço hoje.
// Antes: na corrente recém-criada, tocar em Recomeçar travava o check-in do dia ("dia 1 amanhã") e contava um recomeço à toa.
// Também: o campo "Outro hábito" tem nome para o leitor de tela; nada salvo some (só lê prog.chains).
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/correntes.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const SAVE=require('./fixtures/save-2511.json');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const IGN=/Failed to load resource|ERR_|navigator\.vibrate|docs\.google|fonts\.g|Content Security Policy/;
const vis=(p,re)=>p.evaluate(s=>[...document.querySelectorAll('#chPanel button')].some(b=>new RegExp(s).test(b.textContent)&&b.getClientRects().length),re);
const tap=(p,re)=>p.evaluate(s=>{const b=[...document.querySelectorAll('#chPanel button')].find(b=>new RegExp(s).test(b.textContent)&&b.getClientRects().length);if(!b)return false;b.click();return true;},re);
const chains=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('asc-u-prog')).chains||[]);
async function fecha(p){for(let i=0;i<8;i++){const c=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal button, #luClose')].find(x=>x.getClientRects().length&&!/Aceito/.test(x.textContent));if(m){m.click();return 1}return 0});if(!c)break;await p.waitForTimeout(600);}}
(async()=>{const b=await chromium.launch();
for(const [vn,vp,rm] of [['390',{width:390,height:844},'reduce'],['1280',{width:1280,height:800},'no-preference']]){const T=vn+':';
  const ctx=await b.newContext({viewport:vp,reducedMotion:rm});const errs=[];const dlg=[];
  async function abre(dia){const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!IGN.test(m.text()))errs.push(m.text())});
    p.on('dialog',d=>{dlg.push(d.message());d.accept();});await p.clock.install({time:new Date(dia+'T10:00:00')});await p.goto(U+'comecar/');await p.waitForTimeout(2500);await fecha(p);return p;}
  {const p=await ctx.newPage();await p.goto(U+'qa/__seed__');await p.evaluate(s=>{localStorage.clear();for(const [k,v] of Object.entries(s))localStorage.setItem(k,v);
    localStorage.setItem('asc-d1-qa','1');localStorage.setItem('asc-u-tele',JSON.stringify({asked:1}));},SAVE['comecar/']);await p.close();}
  let p=await abre('2026-11-30');
  ok(`${T} painel de correntes aparece no Hoje`,await p.evaluate(()=>{const x=document.getElementById('chPanel');return !!x&&!x.hidden&&x.getClientRects().length>0}));
  await tap(p,'Escolher um hábito');await p.waitForTimeout(300);await tap(p,'Outro hábito');await p.waitForTimeout(300);
  ok(`${T} campo "Outro hábito" tem nome para o leitor de tela`,await p.evaluate(()=>{const i=document.querySelector('#chPanel input');return !!i&&!!(i.getAttribute('aria-label')||'').trim()}));
  await tap(p,'Cancelar');await p.waitForTimeout(300);await tap(p,'Escolher um hábito');await p.waitForTimeout(300);await tap(p,'tela');await p.waitForTimeout(500);
  ok(`${T} corrente criada`,(await chains(p)).length===1);
  ok(`${T} corrente nova (dia 0, cofre 0): sem "Recomeçar"`,!(await vis(p,'^Recomeçar$')));
  ok(`${T} corrente nova: "Fiquei limpo hoje" liberado`,await p.evaluate(()=>{const b=[...document.querySelectorAll('#chPanel button')].find(b=>/Fiquei limpo/.test(b.textContent));return !!b&&!b.disabled}));
  await tap(p,'Fiquei limpo');await p.waitForTimeout(600);await fecha(p);
  let c=(await chains(p))[0];ok(`${T} check-in do dia 1 conta (run 1, cofre 2)`,c.run===1&&c.bank===2&&c.last==='2026-11-30',JSON.stringify(c));
  ok(`${T} com sequência: "Recomeçar" aparece`,await vis(p,'^Recomeçar$'));
  await tap(p,'^Recomeçar$');await p.waitForTimeout(600);await fecha(p);
  c=(await chains(p))[0];ok(`${T} recomeço registra 1 vez (restarts 1, rday hoje, recorde 1)`,c.restarts===1&&c.rday==='2026-11-30'&&c.best===1,JSON.stringify(c));
  ok(`${T} depois do recomeço de hoje: sem 2º "Recomeçar"`,!(await vis(p,'^Recomeçar$')));
  ok(`${T} "Remover" continua disponível`,await vis(p,'^Remover$'));
  await p.close();p=await abre('2026-12-01');
  ok(`${T} dia seguinte: "Fiquei limpo hoje" liberado e sem "Recomeçar" (dia 0)`,await p.evaluate(()=>{const b=[...document.querySelectorAll('#chPanel button')].find(b=>/Fiquei limpo/.test(b.textContent));return !!b&&!b.disabled})&&!(await vis(p,'^Recomeçar$')));
  await tap(p,'Fiquei limpo');await p.waitForTimeout(600);await fecha(p);
  c=(await chains(p))[0];ok(`${T} dia 1 de novo depois do recomeço, campos antigos mantidos`,c.run===1&&c.restarts===1&&c.best===1&&c.since==='2026-11-30'&&c.h==='tela',JSON.stringify(c));
  ok(`${T} confirmações só quando tocou em Recomeçar (1)`,dlg.length===1,dlg.join(' | '));
  ok(`${T} console limpo`,!errs.length,errs.join(' | '));await ctx.close();}
await b.close();R.forEach(x=>console.log(x));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} passaram`);process.exit(f?1:0);})();
