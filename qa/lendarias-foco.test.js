// Lendárias: marcar um passo (toque ou teclado) redesenha a aba. O foco não pode cair no <body> e o passo tocado não
// pode pular de lugar, nem quando a 1ª task concluída faz a Carteira nascer acima do card (tools/tpfoco.js).
// Rode com: python3 -m http.server 8000 & node qa/lendarias-foco.test.js
const {chromium}=require('playwright');const U=(process.env.QA_URL||'http://localhost:8000/')+'comecar/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
async function close(p){for(let i=0;i<6;i++){const n=await p.evaluate(()=>{let c=0;for(const m of document.querySelectorAll('.sysmodal,#levelup')){if(m.hidden||!m.getClientRects().length)continue;const bs=[...m.querySelectorAll('button')].filter(b=>b.getClientRects().length);const b=bs.find(b=>/^(Agora não|Depois|Fechar|Continuar|Entendi|OK|Pular|Não, obrigado)$/.test(b.textContent.trim()))||bs[bs.length-1];if(b){b.click();c++;}}return c;});if(!n)break;await p.clock.runFor(400);}}
const toasts=async p=>{const a=[];for(let i=0;i<8;i++){a.push(await p.evaluate(()=>[...document.querySelectorAll('.toast,#toast,[role="status"]')].map(e=>e.textContent).join(' | ')));await p.clock.runFor(400);}return a.join(' / ');};
const tab=p=>p.evaluate(()=>document.body.dataset.tab);
async function novo(b,vp,rm){const ctx=await b.newContext({viewport:vp,isMobile:vp.width<500,hasTouch:vp.width<500,reducedMotion:rm?'reduce':'no-preference'});
  await ctx.route(/fonts/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
  await ctx.addInitScript(()=>{try{localStorage.setItem('asc-d1-qa','1');localStorage.setItem('asc-u-tele',JSON.stringify({asked:1}));}catch(e){}});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_FAILED|vibrate/.test(m.text()))errs.push(m.text());});
  await p.clock.install({time:new Date('2026-11-29T10:00:00')});
  await p.goto(U);await p.clock.runFor(500);await p.click('#q_perm');await p.fill('#q_name','Bia');await p.click('#q_n0');await p.clock.runFor(300);
  await p.click('#q_age button:nth-child(3)');await p.clock.runFor(300);
  if(await p.locator('#q_occ button').count())await p.click('#q_occ button:nth-child(3)');await p.clock.runFor(300);
  for(let i=0;i<6&&!(await p.locator('#q_done:visible').count());i++){const s=p.locator('button:visible',{hasText:/Pular|Continuar|Sim/});if(await s.count())await s.first().click();await p.clock.runFor(300);}
  await p.click('#q_done');await p.clock.runFor(1500);await close(p);return {ctx,p,errs};}
async function fazZap(p){for(let i=0;i<20;i++){const t=p.locator('#zapSheet .zaptap');if(await t.count()&&await t.isVisible())await t.click();else break;}
  const st=p.locator('#zapSheet .go',{hasText:/Começar/});if(await st.count()){await st.click();await p.clock.runFor(61000);}
  await p.locator('#zapSheet .msend .go').click({force:true});await p.clock.runFor(300);}
async function abreCofre(p){await close(p);if(await tab(p)!=='lenda'){await p.locator('#tpLine button').click();await p.clock.runFor(400);}await close(p);}
const st=(p,id,i)=>p.evaluate(([id,i])=>{const c=[...document.querySelectorAll('#tpPanel [data-tp]')].find(e=>e.dataset.tp===id);const b=c&&c.querySelectorAll('.tpbtn')[i];const a=document.activeElement;
  return {top:b?Math.round(b.getBoundingClientRect().top):null,pr:b?b.getAttribute('aria-pressed'):null,foco:!!(b&&a===b),wal:!!document.querySelector('#tpPanel .tpwallet'),act:a?a.tagName+'.'+a.className:''};},[id,i]);
const innerH=vp=>vp.height-60;
const sysVis=p=>p.evaluate(()=>[...document.querySelectorAll('.sysmodal')].filter(m=>!m.hidden&&m.getClientRects().length).map(m=>m.textContent.replace(/\s+/g,' ').slice(0,80)).join(' | '));
(async()=>{const b=await chromium.launch();
for(const [tag,vp,rm] of [['390',{width:390,height:844},0],['390 reduce',{width:390,height:844},1],['1280',{width:1280,height:800},0]]){
  const {ctx,p,errs}=await novo(b,vp,rm);const mob=vp.width<500;await abreCofre(p);
  await p.locator('#tpPanel .tpzap').click();await p.clock.runFor(400);await fazZap(p);await toasts(p);await close(p);await p.clock.runFor(300);
  const id=await p.evaluate(()=>{const c=document.querySelector('#tpPanel .tpm[open]');return c?c.dataset.tp:'';});
  ok(tag+': a 1ª task que paga está aberta',!!id,id);
  const btn=i=>p.locator('#tpPanel .tpm[data-tp="'+id+'"] .tpbtn').nth(i);
  // 1) teclado: Enter no passo 1 → foco fica no mesmo passo, no mesmo lugar
  await btn(0).scrollIntoViewIfNeeded();await p.evaluate(()=>window.scrollBy(0,-120));await btn(0).focus();let a=await st(p,id,0);
  await p.keyboard.press('Enter');await p.clock.runFor(500);let d=await st(p,id,0);
  ok(tag+': teclado: passo marcado',d.pr==='true',JSON.stringify(d));
  ok(tag+': teclado: foco continua no passo marcado (não cai no body)',d.foco,d.act);
  ok(tag+': teclado: passo não sai do lugar',Math.abs(d.top-a.top)<=2,a.top+'→'+d.top);
  // 2) toque no passo 2 (lugar medido no instante do toque, como o jogador vê)
  await p.evaluate(()=>window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.tpbtn');if(b)window.__tapTop=Math.round(b.getBoundingClientRect().top);},true));
  await btn(1).scrollIntoViewIfNeeded();if(mob)await btn(1).tap();else await btn(1).click();a={top:await p.evaluate(()=>window.__tapTop)};await p.clock.runFor(500);d=await st(p,id,1);
  ok(tag+': toque: passo 2 marcado',d.pr==='true',JSON.stringify(d));
  ok(tag+': toque: passo 2 não sai do lugar',Math.abs(d.top-a.top)<=2,a.top+'→'+d.top);
  ok(tag+': toque: foco no passo tocado',d.foco,d.act);
  ok(tag+': Carteira ainda trancada',!d.wal);
  // 3) último passo: conclui, a Carteira nasce acima do card e o passo continua no mesmo lugar
  await btn(2).scrollIntoViewIfNeeded();if(mob)await btn(2).tap();else await btn(2).click();a={top:await p.evaluate(()=>window.__tapTop)};await p.clock.runFor(300);d=await st(p,id,2);
  ok(tag+': conclusão: Carteira abriu',d.wal);
  ok(tag+': conclusão: o passo tocado não pula para baixo quando a Carteira nasce',Math.abs(d.top-a.top)<=2,a.top+'→'+d.top);
  await p.clock.runFor(400);const sv=await sysVis(p);ok(tag+': janela CARTEIRA DESBLOQUEADA aparece',/CARTEIRA DESBLOQUEADA/.test(sv),sv);
  await p.locator('.sysmodal:visible button',{hasText:/^Fechar$/}).first().click();await p.clock.runFor(400);await p.waitForTimeout(50);await p.clock.runFor(100);
  d=await st(p,id,2);ok(tag+': ao fechar a janela, o foco volta ao passo tocado',d.foco,d.act);
  ok(tag+': ao fechar, o passo segue à vista, perto de onde estava',Math.abs(d.top-a.top)<=24&&d.top>=0&&d.top<innerH(vp),a.top+'→'+d.top);
  const got=await p.evaluate(id=>{const c=[...document.querySelectorAll('#tpPanel [data-tp]')].find(e=>e.dataset.tp===id);const f=c&&c.querySelector('.tpgot input');if(!f)return null;const r=f.getBoundingClientRect();return {vis:r.top>=0&&r.bottom<=innerHeight+400};},id);
  ok(tag+': "Quanto ganhei" aparece no próprio card',!!got,JSON.stringify(got));
  const pr=JSON.parse(await p.evaluate(()=>localStorage.getItem('asc-u-prog')||'{}'));
  ok(tag+': progresso: task concluída e Carteira aberta (só campos de sempre)',!!(pr.tp&&pr.tp[id]&&pr.tp[id].f&&pr.tpwal),JSON.stringify(pr.tp||{}).slice(0,120));
  ok(tag+': nada novo salvo',!/tpTap|tpfoco/.test(JSON.stringify(pr)));
  // 4) desmarcar pelo teclado continua funcionando e o foco fica
  await btn(2).focus();await p.keyboard.press(' ');await p.clock.runFor(500);d=await st(p,id,2);
  ok(tag+': desmarcar: passo volta a desmarcado com foco nele',d.pr==='false'&&d.foco,JSON.stringify(d));
  const pr2=JSON.parse(await p.evaluate(()=>localStorage.getItem('asc-u-prog')||'{}'));
  ok(tag+': desmarcar: Carteira e Ouro não somem',!!pr2.tpwal);
  // 5) filtro de raridade pelo teclado: foco fica no filtro escolhido
  const chip=p.locator('#tpPanel .tpchip',{hasText:/^Rara$/});await chip.focus();await p.keyboard.press('Enter');await p.clock.runFor(300);
  const ch=await p.evaluate(()=>{const a=document.activeElement;return {foco:!!(a&&a.classList.contains('tpchip')&&a.textContent==='Rara'),pr:a&&a.getAttribute('aria-pressed')};});
  ok(tag+': filtro: foco fica no filtro "Rara" já ligado',ch.foco&&ch.pr==='true',JSON.stringify(ch));
  const lat=await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);ok(tag+': sem rolagem lateral',lat);
  ok(tag+': sem erro de console',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
