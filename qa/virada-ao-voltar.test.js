// Virada do dia ao VOLTAR ao app (revisão horária 04/12 8h23): o dia só virava num relógio de 1 min.
// Celular que dorme com o app aberto e acorda de manhã mostrava ONTEM (tarefas marcadas, data velha) até esse relógio rodar.
// Agora visibilitychange/pageshow/focus viram o dia na hora. Testa /comecar/ (390x844) e confere que o log de ontem fica intacto.
// Rode com: python3 -m http.server 8000 & node qa/virada-ao-voltar.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const B='http://localhost:'+(process.env.QA_PORT||8000)+'/';
async function fecha(p){for(let i=0,v=0;i<30&&v<4;i++){const g=p.locator('.sysmodal:visible button.go');if(await g.count()){v=0;await g.first().dispatchEvent('click');await p.waitForTimeout(300);continue;}
  const l=p.locator('#levelup:not([hidden]) #luClose');if(await l.count()){v=0;await l.dispatchEvent('click');await p.waitForTimeout(300);continue;}v++;await p.waitForTimeout(300);}}
async function onboard(p){await p.goto(B+'comecar/');await p.waitForTimeout(400);
  await p.click('#q_perm');await p.fill('#q_name','Lia');await p.click('#q_n0');await p.waitForTimeout(200);
  await p.locator('#q_age button').nth(2).click();await p.waitForTimeout(200);await p.locator('#q_occ button').nth(1).click();await p.waitForTimeout(200);
  for(let i=0;i<6&&!(await p.locator('#q_done').isVisible());i++){const sk=p.locator('#q_xskip');if(await sk.isVisible())await sk.click();await p.waitForTimeout(150);}
  await p.click('#q_done');await p.waitForTimeout(1500);const sug=p.locator('#clsSug');if(await sug.count())await sug.click();await p.waitForTimeout(500);await fecha(p);
  const s3=p.locator('.s3off');if(await s3.count()&&await s3.first().isVisible()){await s3.first().click();await p.waitForTimeout(500);await fecha(p);}}
const hdr=p=>p.evaluate(()=>(document.querySelector('#quests').closest('section').querySelector('.qhead').innerText||'').replace(/\s+/g,' '));
const lg=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('asc-u-prog')).log);
async function caso(b,ev,rm){const tag=ev+(rm?' reduce-motion':'');
  const ctx=await b.newContext({viewport:{width:390,height:844},timezoneId:'America/Sao_Paulo',reducedMotion:rm?'reduce':'no-preference'});
  await ctx.addInitScript(()=>{if(!localStorage.getItem('asc-u-tele'))localStorage.setItem('asc-u-tele','{"asked":1}');localStorage.setItem('asc-d1-qa','1');});
  await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,body:''}));await ctx.route('https://script.google.com/**',r=>r.fulfill({status:200,body:'{}'}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|vibrate/.test(m.text()))errs.push(m.text())});
  await p.clock.install({time:new Date('2026-12-04T23:50:00-03:00')});
  await onboard(p);
  await p.locator('#quests button:has-text("Feito")').first().dispatchEvent('click');await p.waitForTimeout(800);await fecha(p);
  const antes=await lg(p);const nOntem=(antes['2026-12-04']||[]).length;
  ok(tag+': antes da meia-noite o cabeçalho diz 04/12',/04\/12/.test(await hdr(p)),await hdr(p));
  ok(tag+': tarefa feita gravada em 04/12',nOntem>0);
  // o celular dorme e acorda às 7h10: o relógio pula sem rodar os timers (como no aparelho)
  await p.clock.setSystemTime(new Date('2026-12-05T07:10:00-03:00'));
  await p.evaluate(ev=>{if(ev==='visibilitychange')document.dispatchEvent(new Event('visibilitychange'));else window.dispatchEvent(new Event(ev));},ev);
  await p.waitForTimeout(300);
  const h=await hdr(p);ok(tag+': ao voltar, o cabeçalho já diz 05/12',/05\/12/.test(h)&&!/04\/12/.test(h),h);
  ok(tag+': nenhuma tarefa aparece como feita no dia novo',await p.locator('#quests .quest.done').count()===0);
  const dep=await lg(p);ok(tag+': log de ontem intacto',(dep['2026-12-04']||[]).length===nOntem&&JSON.stringify(dep['2026-12-04'])===JSON.stringify(antes['2026-12-04']));
  await fecha(p);await p.locator('#quests button:has-text("Feito")').first().dispatchEvent('click');await p.waitForTimeout(800);await fecha(p);
  const fim=await lg(p);const q=e=>!/^(ach|checkin|tip|dun|sq|zap|boss|foco|gd):/.test(String(e.q));
  ok(tag+': tarefa de hoje entra em 05/12',(fim['2026-12-05']||[]).some(q),JSON.stringify(fim['2026-12-05']));
  ok(tag+': ontem continua igual',JSON.stringify(fim['2026-12-04'])===JSON.stringify(antes['2026-12-04']));
  ok(tag+': console limpo',errs.length===0,errs.join(' | '));await ctx.close();}
(async()=>{const b=await chromium.launch();for(const [ev,rm] of [['visibilitychange',false],['pageshow',true],['focus',false]])await caso(b,ev,rm);await b.close();console.log(R.join('\n'));process.exit(R.some(x=>x.startsWith('FAIL'))?1:0);})();
