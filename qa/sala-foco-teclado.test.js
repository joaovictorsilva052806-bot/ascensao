// Sala de foco (tela cheia, preta) pelo teclado e leitor de tela: ao abrir, o foco entra na sala; o Tab dá a volta
// lá dentro e nunca cai no "Desistir" escondido atrás; Esc sai da sala sem parar o foco e o foco vai para o tempo,
// que vira botão "Voltar à sala de foco" (Enter reabre). Parou o foco: o tempo deixa de ser botão. Nada de dado novo.
// Rode com: python3 -m http.server 8000 & node qa/sala-foco-teclado.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
async function close(p){for(let i=0;i<8;i++){const n=await p.evaluate(()=>{let c=0;for(const m of document.querySelectorAll('.sysmodal,#levelup')){if(m.hidden||!m.getClientRects().length)continue;const bs=[...m.querySelectorAll('button')].filter(b=>b.getClientRects().length);const b=bs.find(b=>/^(Agora não|Depois|Fechar|Continuar|Entendi|OK|Pular|Não, obrigado|Fechou)$/.test(b.textContent.trim()))||bs[bs.length-1];if(b){b.click();c++;}}return c;});if(!n)break;await p.clock.runFor(400);}}
const st=p=>p.evaluate(()=>{const fr=document.getElementById('froom'),a=document.activeElement,t=document.getElementById('timer');
  const s=JSON.parse(localStorage.getItem('asc-u-prog')||'{}');
  return {open:!fr.hidden,inside:fr.contains(a),act:a.id||a.tagName,role:t.getAttribute('role'),tab:t.getAttribute('tabindex'),lbl:t.getAttribute('aria-label'),end:s.focus&&s.focus.end||0};});
(async()=>{const b=await chromium.launch();
for(const [w,h] of [[390,844],[320,568]]){const tag=w+'px';
const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true});
await ctx.route(/fonts/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
await ctx.addInitScript(()=>{try{localStorage.setItem('asc-d1-qa','1');localStorage.setItem('asc-u-tele',JSON.stringify({asked:1}));}catch(e){}});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-12-01T12:30:00')});
await p.goto(U+'comecar/');await p.clock.runFor(500);await p.click('#q_perm');await p.fill('#q_name','Bia');await p.click('#q_n0');await p.clock.runFor(300);
await p.click('#q_age button:nth-child(3)');await p.clock.runFor(300);
if(await p.locator('#q_occ button').count())await p.click('#q_occ button:nth-child(3)');await p.clock.runFor(300);
for(let i=0;i<6&&!(await p.locator('#q_done:visible').count());i++){const s=p.locator('button:visible',{hasText:/Pular|Continuar|Sim/});if(await s.count())await s.first().click();await p.clock.runFor(300);}
await p.click('#q_done');await p.clock.runFor(1500);await close(p);
if(await p.locator('.s3off:visible').count()){await p.locator('.s3off:visible').first().click();await p.clock.runFor(800);await close(p);}
await p.evaluate(()=>{const bs=[...document.querySelectorAll('nav button,#tabbar button,.tabbar button')].filter(x=>x.getClientRects().length);bs.find(b=>/Foco/.test(b.textContent)).click();});await p.clock.runFor(600);await close(p);
const t0=await st(p);ok(tag+': sem foco ligado, o tempo não é botão',!t0.role&&t0.tab===null,JSON.stringify(t0));
await p.locator('#focusStart').click();await p.clock.runFor(1200);
const s1=await st(p);ok(tag+': sala abre com o foco dentro dela',s1.open&&s1.inside,JSON.stringify(s1));
let fora=[],stop=false;for(let i=0;i<7;i++){await p.keyboard.press('Tab');const s=await st(p);if(!s.inside)fora.push(s.act);if(s.act==='focusStop')stop=true;}
for(let i=0;i<4;i++){await p.keyboard.press('Shift+Tab');const s=await st(p);if(!s.inside)fora.push(s.act);if(s.act==='focusStop')stop=true;}
ok(tag+': Tab e Shift+Tab ficam dentro da sala',!fora.length,fora.join(','));
ok(tag+': Tab nunca chega no "Desistir" escondido',!stop);
await p.keyboard.press('Escape');await p.clock.runFor(400);
const s2=await st(p);ok(tag+': Esc sai da sala',!s2.open,JSON.stringify(s2));
ok(tag+': Esc não para o foco',s2.end&&s2.end===s1.end,s2.end+' vs '+s1.end);
ok(tag+': foco vai para o tempo, que vira botão "Voltar à sala de foco"',s2.act==='timer'&&s2.role==='button'&&s2.tab==='0'&&s2.lbl==='Voltar à sala de foco',JSON.stringify(s2));
const ring=await p.evaluate(()=>getComputedStyle(document.getElementById('timer')).outlineStyle);ok(tag+': tempo focado mostra o contorno',ring!=='none',ring);
await p.keyboard.press('Enter');await p.clock.runFor(600);
const s3=await st(p);ok(tag+': Enter no tempo reabre a sala com o foco dentro',s3.open&&s3.inside,JSON.stringify(s3));
await p.locator('#froomOut').click();await p.clock.runFor(400);
const s4=await st(p);ok(tag+': "Sair da sala" pelo toque também deixa o tempo como botão',!s4.open&&s4.role==='button',JSON.stringify(s4));
await p.locator('#focusStop').click();await p.clock.runFor(600);await close(p);
const s5=await st(p);ok(tag+': parou o foco: o tempo deixa de ser botão',!s5.end&&!s5.role&&s5.tab===null&&!s5.lbl,JSON.stringify(s5));
const ov=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok(tag+': sem rolagem lateral',ov<=0,ov);
ok(tag+': sem erro de JS',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
