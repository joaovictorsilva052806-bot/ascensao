// PRÓXIMA na madrugada (02/12): com as principais trancadas (de madrugada, "Deitar" e "Fechar o dia" só liberam à noite),
// o "Extras de hoje" abria no topo e a PRÓXIMA ficava embaixo do cabeçalho "Extras de hoje (N)": rótulo errado e o ▶ a 600 px
// no iPhone SE, encostando na barra de abas. Agora a PRÓXIMA fica sozinha no topo da lista, fora do grupo de extras.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/proxima-madrugada.test.js
const {chromium}=require('playwright');const U=(process.env.QA_URL||'http://localhost:8000/')+'comecar/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
async function calm(p){for(let i=0;i<20;i++){await p.clock.runFor(300);
  const n=await p.evaluate(()=>{let k=0;for(const m of document.querySelectorAll('.sysmodal,#levelup,[aria-modal="true"]')){if(m.hidden||!m.getClientRects().length)continue;
    const bs=[...m.querySelectorAll('button')].filter(b=>b.getClientRects().length);const b=bs.find(b=>/^(Agora não|Depois|Fechar|Continuar|Entendi|OK|Pular|Mais tarde|×|✕)$/.test(b.textContent.trim()))||bs[bs.length-1];if(b){b.click();k++;}}return k;});
  if(!n&&i>3)break;}}
(async()=>{const b=await chromium.launch();
for(const [tag,vp,hr,rm] of [['SE madrugada',{width:375,height:667},'00:56',false],['390 madrugada reduce',{width:390,height:844},'02:30',true],['SE manhã (controle)',{width:375,height:667},'10:00',false]]){
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:rm?'reduce':'no-preference'});
  await ctx.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});try{localStorage.setItem('asc-u-tele','{"asked":1}');}catch(e){}});
  await ctx.route(/fonts/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.clock.install({time:new Date('2026-11-28T'+hr+':00')});
  await p.goto(U);await p.clock.runFor(500);await p.click('#q_perm');await p.fill('#q_name','Bia');await p.click('#q_n0');await p.clock.runFor(300);
  await p.click('#q_age button:nth-child(2)');await p.clock.runFor(300); // 14 a 17: rotina de estudante (principais à noite)
  if(await p.locator('#q_occ button').count())await p.click('#q_occ button:nth-child(3)');await p.clock.runFor(300);
  for(let i=0;i<6&&!(await p.locator('#q_done:visible').count());i++){const s=p.locator('button:visible',{hasText:/Pular|Continuar|Sim/});if(await s.count())await s.first().click();await p.clock.runFor(300);}
  await p.click('#q_done');await calm(p);await p.evaluate(()=>window.scrollTo(0,0));
  const r=await p.evaluate(()=>{const box=document.getElementById('quests');const nx=box.querySelector('.quest.next');
    const go=nx&&nx.querySelector('.btns .go');const tb=document.getElementById('tabbar');
    const first=box.firstElementChild;const ex=[...box.querySelectorAll(':scope > details')].find(d=>/Extras de hoje/.test(d.querySelector('summary').textContent));
    const n=ex?ex.querySelectorAll(':scope > .quest').length:0;const m=ex?+(/\((\d+)\)/.exec(ex.querySelector('summary').textContent)||[])[1]:0;
    return {has:!!nx,inDetails:!!(nx&&nx.closest('details')),first:!!(nx&&first&&first.contains(nx)),
      bottom:go?Math.round(go.getBoundingClientRect().bottom+scrollY):-1,tab:tb?Math.round(tb.getBoundingClientRect().top+scrollY):-1,
      nexts:box.querySelectorAll('.quest.next').length,cnt:ex?n===m:true,cntTxt:ex?n+'/'+m:'-',locked:!!(nx&&nx.classList.contains('qtlock'))};});
  ok(tag+': há uma PRÓXIMA liberada',r.has&&!r.locked,JSON.stringify(r));
  ok(tag+': só uma PRÓXIMA',r.nexts===1,String(r.nexts));
  ok(tag+': PRÓXIMA fora do grupo "Extras de hoje"',!r.inDetails,JSON.stringify(r));
  ok(tag+': PRÓXIMA no topo da lista',r.first,JSON.stringify(r));
  ok(tag+': contador do "Extras de hoje" bate com os cartões',r.cnt,r.cntTxt);
  if(vp.height===667)ok(tag+': ▶ da PRÓXIMA com folga da barra de abas (≥ 40 px)',r.bottom>0&&r.tab-r.bottom>=40,r.bottom+' vs '+r.tab);
  // tocar a PRÓXIMA conclui a missão certa
  const id=await p.evaluate(()=>{const q=document.querySelector('#quests .quest.next');return q&&q.dataset.q;});
  if(id){await p.locator(`#quests .quest[data-q="${id}"] .btns .go`).dispatchEvent('click');await calm(p);
    const st=await p.evaluate(()=>JSON.parse(localStorage.getItem('asc-u-prog')||'{}'));
    ok(tag+': tocar ▶ da PRÓXIMA conclui a missão',Object.values(st.log||{}).some(l=>l.some(e=>e.q===id)),id);}
  ok(tag+': sem erro de JS',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
