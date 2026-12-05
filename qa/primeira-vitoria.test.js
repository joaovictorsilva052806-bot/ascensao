// Retenção (05/12): quem ainda não fez nenhuma tarefa de verdade recebe a 1ª vitória em 2 minutos.
// Barra "1ª vitória: …"; janela sem o mínimo grande ("só os primeiros 2 minutos"); cronômetro com "Comecei ✓";
// depois do toque o dia conta (sequência 1) e a barra volta a "Próxima:". Sem erro de JS.
// Rode com: python3 -m http.server 8000 & node qa/primeira-vitoria.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
async function close(p){for(let i=0;i<8;i++){const n=await p.evaluate(()=>{let c=0;for(const m of document.querySelectorAll('.sysmodal,#levelup')){if(m.hidden||!m.getClientRects().length||m.id==='smSheet')continue;const bs=[...m.querySelectorAll('button')].filter(b=>b.getClientRects().length);const b=bs.find(b=>/^(Agora não|Depois|Fechar|Continuar|Entendi|OK|Pular|Não, obrigado|Fechou|Escolher depois)$/.test(b.textContent.trim()))||m.querySelector('[data-esc]');if(b){b.click();c++;}}return c;});if(!n)break;await p.clock.runFor(400);}}
const bar=p=>p.evaluate(()=>{const n=document.querySelector('#smBar .smbn');return n?n.textContent:'';});
(async()=>{const b=await chromium.launch();
for(const [w,h] of [[390,844],[320,568]]){const tag=w+'px';
const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true});
await ctx.route(/fonts/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
await ctx.addInitScript(()=>{try{localStorage.setItem('asc-d1-qa','1');localStorage.setItem('asc-u-tele',JSON.stringify({asked:1}));}catch(e){}});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-12-01T10:30:00')});
await p.goto(U+'comecar/');await p.clock.runFor(500);await p.click('#q_perm');await p.fill('#q_name','Bia');await p.click('#q_n0');await p.clock.runFor(300);
await p.click('#q_age button:nth-child(3)');await p.clock.runFor(300);
if(await p.locator('#q_occ button').count())await p.click('#q_occ button:nth-child(3)');await p.clock.runFor(300);
for(let i=0;i<6&&!(await p.locator('#q_done:visible').count());i++){const s=p.locator('button:visible',{hasText:/Pular|Continuar|Sim/});if(await s.count())await s.first().click();await p.clock.runFor(300);}
await p.click('#q_done');await p.clock.runFor(1500);await close(p);
const b0=await bar(p);ok(tag+': barra de quem é novo diz "1ª vitória:"',/^1ª vitória: \S/.test(b0),b0);
await p.evaluate(()=>document.getElementById('smBar').click());await p.clock.runFor(500);
const s=await p.evaluate(()=>{const m=document.getElementById('smSheet');return m&&!m.hidden?m.textContent:'';});
ok(tag+': janela promete a 1ª vitória e acende a sequência',/Sua 1ª vitória: só começar já conta/.test(s),s.slice(0,240));
ok(tag+': pede só os primeiros 2 minutos',/só os primeiros 2 minutos/.test(s),s.slice(0,240));
await p.locator('#smSheet .smgo').first().click();await p.clock.runFor(500);
const t=await p.evaluate(()=>{const m=document.getElementById('smSheet');const g=m.querySelector('.smgo');return {txt:m.textContent,btn:g?g.textContent.trim():''};});
ok(tag+': cronômetro de 2:00 com "Comecei ✓"',/2:00/.test(t.txt)&&t.btn==='Comecei ✓',JSON.stringify(t).slice(0,200));
await p.locator('#smSheet .smgo').first().click();await p.clock.runFor(1500);
const st=await p.evaluate(()=>{const g=JSON.parse(localStorage.getItem('asc-u-prog')||'{}');const L=g.log||{};const ks=Object.keys(L);return {sm:/sm:/.test(JSON.stringify(L))?1:0,act:ks.some(k=>k!=='checkin'&&!/^ach:/.test(k)),pill:(document.body.innerText.match(/🔥\s*\d+ dias?/)||[''])[0]};});
ok(tag+': o "Comecei" conta como dia jogado',st.sm>0&&st.act&&/1 dia/.test(st.pill),JSON.stringify(st));
await close(p);await p.keyboard.press('Escape');await p.clock.runFor(400);await close(p);
const b1=await bar(p);// 05/12 (tools/volta.js): no dia 0 a barra oferece antes o relâmpago de 1 min ("2ª vitória: ⚡ …")
ok(tag+': depois da 1ª vez a barra volta a "Próxima:" ou oferece a 2ª vitória de 1 min',/^Próxima: \S|^2ª vitória: ⚡ \S|Tudo feito|Agora:|Nada liberado/.test(b1),b1);
const fit=await p.evaluate(()=>{const n=document.querySelector('#smBar .smbn');return n.scrollHeight<=n.clientHeight+1;});ok(tag+': texto da barra sem corte',fit);
const sw=await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);ok(tag+': sem rolagem lateral',sw);
ok(tag+': sem erro de JS',!errs.length,errs.join(' | '));
await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(r=>r.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
