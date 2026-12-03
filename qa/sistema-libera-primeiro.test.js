// Sistema anuncia a missão que libera PRIMEIRO (02/12 18h23): com todas as principais liberadas feitas no fim da tarde,
// sobravam "🌙 Fechar o dia" (libera às 20h) e "Deitar até 23h" (libera às 21h). O [SISTEMA] dizia
// "Próxima missão libera às 21h: Deitar até 23h", pulando a de 20h, porque pegava a 1ª da lista e não a que abre antes.
// Agora a frase aponta a hora mais cedo, igual à lista de tarefas.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/sistema-libera-primeiro.test.js
const {chromium}=require('playwright');const U=(process.env.QA_URL||'http://localhost:8000/')+'comecar/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
async function calm(p){for(let i=0;i<20;i++){await p.clock.runFor(300);
  const n=await p.evaluate(()=>{let k=0;for(const m of document.querySelectorAll('.sysmodal,#levelup,[aria-modal="true"],#clsModal,#smSheet')){if(m.hidden||!m.getClientRects().length)continue;
    const bs=[...m.querySelectorAll('button')].filter(b=>b.getClientRects().length);const b=bs.find(b=>/^(Agora não|Depois|Fechar|Continuar|Entendi|OK|Pular|Mais tarde|Escolher depois|×|✕)$/.test(b.textContent.trim()))||bs[bs.length-1];if(b){b.click();k++;}}return k;});
  if(!n&&i>3)break;}}
(async()=>{const b=await chromium.launch();
for(const [tag,idade,vp,rm] of [['14-17 390x844','3',{width:390,height:844},false],['18+ 390x844 reduce-motion','4',{width:390,height:844},true],['14-17 desktop','3',{width:1280,height:800},false]]){
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:1,isMobile:vp.width<500,hasTouch:vp.width<500,reducedMotion:rm?'reduce':'no-preference'});
  await ctx.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});try{localStorage.setItem('asc-u-tele','{"asked":1}');localStorage.setItem('asc-d1-qa','1');}catch(e){}});
  await ctx.route(/fonts/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.clock.install({time:new Date('2026-12-02T18:30:00')});
  await p.goto(U);await p.clock.runFor(500);await p.click('#q_perm');await p.fill('#q_name','Bia');await p.click('#q_n0');await p.clock.runFor(300);
  await p.click('#q_age button:nth-child('+idade+')');await p.clock.runFor(300);
  if(await p.locator('#q_occ button').count())await p.click('#q_occ button:nth-child(1)');await p.clock.runFor(300);
  for(let i=0;i<6&&!(await p.locator('#q_done:visible').count());i++){const s=p.locator('button:visible',{hasText:/Pular|Continuar|Sim/});if(await s.count())await s.first().click();await p.clock.runFor(300);}
  await p.click('#q_done');await p.clock.runFor(3000);await calm(p);
  // faz tudo o que já está liberado às 18h30
  for(let i=0;i<10;i++){const f=await p.evaluate(()=>{const b=[...document.querySelectorAll('#quests button')].find(e=>e.getClientRects().length&&e.textContent.trim()==='Feito'&&!e.disabled);if(!b)return 0;b.click();return 1;});if(!f)break;await p.clock.runFor(1500);await calm(p);}
  await p.clock.runFor(4000);await calm(p);
  const st=await p.evaluate(()=>{const hs=[...document.querySelectorAll('#quests .quest.qtlock .qtlb')].filter(e=>e.getClientRects().length).map(e=>+(e.textContent.match(/(\d+)h/)||[])[1]);
    const sl=(document.getElementById('sysLine')||{}).textContent||'';const m=sl.match(/libera às (\d+)h: ([^.]+)\./);
    const first=[...document.querySelectorAll('#quests .quest.qtlock')].find(c=>c.getClientRects().length);
    return {hs,sl,h:m?+m[1]:null,nome:m?m[2]:'',primeira:first?(first.querySelector('.t')||first).textContent.trim():''};});
  ok(tag+': sobrou mais de 1 principal trancada em horas diferentes',new Set(st.hs).size>=2,JSON.stringify(st.hs));
  ok(tag+': [SISTEMA] diz a hora que libera primeiro',st.h===Math.min(...st.hs),st.sl);
  ok(tag+': [SISTEMA] nomeia a mesma tarefa que está no topo das trancadas',!!st.nome&&st.primeira.includes(st.nome.replace(/^🌙 /,'').slice(0,12)),st.nome+' x '+st.primeira);
  ok(tag+': sem erro de JS',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
