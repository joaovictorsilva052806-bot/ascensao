// Ajuste sugerido respeita a carência (02/12): os 3 primeiros dias de jogo nunca geram dívida (DEBT_GRACE),
// mas o cartão "🔧 AJUSTE SUGERIDO" contava esses dias como "ficou para trás" e, no 4º dia, já abria no topo da aba Hoje
// cobrando o jogador novo pelos dias do onboarding. Agora o cartão só conta dias depois da carência.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/ajuste-carencia.test.js
const {chromium}=require('playwright');const U=(process.env.QA_URL||'http://localhost:8000/')+'comecar/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
async function calm(p){for(let i=0;i<20;i++){await p.clock.runFor(300);
  const n=await p.evaluate(()=>{let k=0;for(const m of document.querySelectorAll('.sysmodal,#levelup,[aria-modal="true"],#clsModal,#smSheet')){if(m.hidden||!m.getClientRects().length)continue;
    const bs=[...m.querySelectorAll('button')].filter(b=>b.getClientRects().length);const b=bs.find(b=>/^(Agora não|Depois|Fechar|Continuar|Entendi|OK|Pular|Mais tarde|Escolher depois|×|✕)$/.test(b.textContent.trim()))||bs[bs.length-1];if(b){b.click();k++;}}return k;});
  if(!n&&i>3)break;}}
const card=p=>p.evaluate(()=>{const c=document.getElementById('adjCard');return {vis:!!(c&&!c.hidden&&c.getClientRects().length),tx:(document.getElementById('adjText')||{}).textContent||''};});
(async()=>{const b=await chromium.launch();
for(const [tag,vp,rm] of [['390x844',{width:390,height:844},false],['390x844 reduce-motion',{width:390,height:844},true],['desktop 1280',{width:1280,height:800},false]]){
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:1,isMobile:vp.width<500,hasTouch:vp.width<500,reducedMotion:rm?'reduce':'no-preference'});
  await ctx.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});try{localStorage.setItem('asc-u-tele','{"asked":1}');localStorage.setItem('asc-d1-qa','1');}catch(e){}});
  await ctx.route(/fonts/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.clock.install({time:new Date('2026-11-28T10:00:00')});
  // dia 1 (sáb 28/11): cria o jogo pelo onboarding, como um jogador novo de verdade
  await p.goto(U);await p.clock.runFor(500);await p.click('#q_perm');await p.fill('#q_name','Bia');await p.click('#q_n0');await p.clock.runFor(300);
  await p.click('#q_age button:nth-child(3)');await p.clock.runFor(300);
  if(await p.locator('#q_occ button').count())await p.click('#q_occ button:nth-child(1)');await p.clock.runFor(300);
  for(let i=0;i<6&&!(await p.locator('#q_done:visible').count());i++){const s=p.locator('button:visible',{hasText:/Pular|Continuar|Sim/});if(await s.count())await s.first().click();await p.clock.runFor(300);}
  await p.click('#q_done');await p.clock.runFor(3000);await calm(p);
  const st=await p.evaluate(()=>JSON.parse(localStorage.getItem('asc-u-cfg')||'{}').startDate);
  ok(tag+': jogo começou em 28/11',st==='2026-11-28',st);
  // dias 2 e 3 abrindo o app sem fazer as principais (ainda na carência)
  for(const d of ['2026-11-29','2026-11-30']){await p.clock.setSystemTime(new Date(d+'T19:00:00'));await p.reload();await p.clock.runFor(2000);await calm(p);}
  // dia 4 (ter 01/12): os 3 dias anteriores são todos da carência → sem cartão cobrando
  await p.clock.setSystemTime(new Date('2026-12-01T19:00:00'));await p.reload();await p.clock.runFor(2000);await calm(p);
  let c=await card(p);ok(tag+': dia 4 sem "Ajuste sugerido" (carência)',!c.vis,c.tx);
  // dia 5 (qua 02/12): só 1 dia fora da carência → ainda sem cartão
  await p.clock.setSystemTime(new Date('2026-12-02T19:00:00'));await p.reload();await p.clock.runFor(2000);await calm(p);
  c=await card(p);ok(tag+': dia 5 ainda sem cartão (1 dia fora da carência)',!c.vis,c.tx);
  // dia 7 (sex 04/12): 01, 02 e 03/12 sem a principal → o cartão continua aparecendo quando é de verdade
  await p.clock.setSystemTime(new Date('2026-12-04T19:00:00'));await p.reload();await p.clock.runFor(2000);await calm(p);
  c=await card(p);ok(tag+': dia 7 o cartão aparece (3 dias reais para trás)',c.vis&&/ficou para trás 3 vezes nos últimos 3 dias/.test(c.tx),JSON.stringify(c));
  // "Agora não" segue funcionando e nada salvo some
  if(c.vis){await p.click('#adjNo');await p.clock.runFor(300);c=await card(p);ok(tag+': "Agora não" fecha o cartão',!c.vis);}
  const sv=await p.evaluate(()=>{const P=JSON.parse(localStorage.getItem('asc-u-prog')||'{}');const C=JSON.parse(localStorage.getItem('asc-u-cfg')||'{}');return {log:Object.keys(P.log||{}).length,q:(C.quests||[]).length,st:C.startDate};});
  ok(tag+': progresso e tarefas continuam salvos',sv.log>=1&&sv.q>=3&&sv.st==='2026-11-28',JSON.stringify(sv));
  ok(tag+': sem erro de JS',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
