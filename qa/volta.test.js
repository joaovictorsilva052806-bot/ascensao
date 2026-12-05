// Retenção rodada 2 (05/12, tools/volta.*): dia 0 depois da 1ª vitória a barra oferece o relâmpago de 1 min;
// cartão "Amanhã te espera" nos 2 primeiros dias jogados; voltar no dia seguinte paga +20 de Ouro uma vez só.
// Jogador antigo não vê nada disso. Rode com: python3 -m http.server 8000 & node qa/volta.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
async function close(p){for(let i=0;i<8;i++){const n=await p.evaluate(()=>{let c=0;for(const m of document.querySelectorAll('.sysmodal,#levelup')){if(m.hidden||!m.getClientRects().length||m.id==='smSheet'||m.id==='zapSheet')continue;const bs=[...m.querySelectorAll('button')].filter(b=>b.getClientRects().length);const b=bs.find(b=>/^(Agora não|Depois|Fechar|Continuar|Entendi|OK|Pular|Não, obrigado|Fechou|Escolher depois)$/.test(b.textContent.trim()))||m.querySelector('[data-esc]');if(b){b.click();c++;}}return c;});if(!n)break;await p.clock.runFor(400);}}
const bar=p=>p.evaluate(()=>{const n=document.querySelector('#smBar .smbn');return n?n.textContent:'';});
const card=p=>p.evaluate(()=>{const c=document.getElementById('vtCard');return c&&!c.hidden&&c.getClientRects().length?c.innerText:'';});
const LS=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('asc-u-prog')||'{}'));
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
ok(tag+': antes de fazer algo, sem cartão de amanhã',!(await card(p)));
ok(tag+': antes da 1ª vitória a barra segue "1ª vitória:"',/^1ª vitória:/.test(await bar(p)),await bar(p));
// 1ª vitória (Comecei ✓)
await p.evaluate(()=>document.getElementById('smBar').click());await p.clock.runFor(500);
await p.locator('#smSheet .smgo').first().click();await p.clock.runFor(500);await p.locator('#smSheet .smgo').first().click();await p.clock.runFor(1500);
await close(p);await p.keyboard.press('Escape');await p.clock.runFor(400);await close(p);
const b1=await bar(p);ok(tag+': depois da 1ª vitória a barra oferece o relâmpago de 1 min',/^2ª vitória: ⚡ /.test(b1),b1);
const zl=await p.evaluate(()=>[...document.querySelectorAll('#zapPanel .zapc')].map(b=>b.dataset.id));ok(tag+': dia 0 sempre tem relâmpago de 1 min',zl.some(i=>['resp','alon','agua','cama','grat'].includes(i)),zl.join(','));
await p.evaluate(()=>document.getElementById('smBar').click());await p.clock.runFor(400);
ok(tag+': tocar na barra abre o relâmpago direto',await p.evaluate(()=>{const m=document.getElementById('zapSheet');return !!m&&!m.hidden&&m.getClientRects().length>0;}));
await p.keyboard.press('Escape');await p.clock.runFor(400);await close(p);
const c1=await card(p);ok(tag+': cartão "Amanhã te espera" aparece depois da 1ª vitória',/AMANHÃ TE ESPERA/.test(c1)&&/\+20 de Ouro/.test(c1)&&/sequência vira 2 dias/.test(c1),c1.slice(0,200));
ok(tag+': cartão logo abaixo da barra do Sistema',await p.evaluate(()=>document.getElementById('smBar').nextElementSibling.id==='vtCard'));
await p.locator('#vtCard .vtgo').click();await p.clock.runFor(400);
ok(tag+': "Me chama amanhã" abre o aviso diário',await p.evaluate(()=>!!document.getElementById('lembOffer')));
await close(p);await p.evaluate(()=>{const m=document.getElementById('lembOffer');if(m){const b=[...m.querySelectorAll('button')].find(b=>/Agora não/.test(b.textContent));b&&b.click();}});await p.clock.runFor(400);
// relâmpago feito: a barra volta ao normal
await p.goto(U+'privacidade/');await p.evaluate(()=>{const g=JSON.parse(localStorage.getItem('asc-u-prog'));g.zap=g.zap||{};g.zap['2026-12-01']=Object.assign({},g.zap['2026-12-01'],{resp:1,alon:1,agua:1,cama:1,grat:1});localStorage.setItem('asc-u-prog',JSON.stringify(g));});await p.goto(U+'comecar/');await p.clock.runFor(1500);await close(p);
const b2=await bar(p);ok(tag+': com o relâmpago feito a barra volta a "Próxima:"',!/^2ª vitória/.test(b2),b2);
ok(tag+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
// ✕ fecha por hoje
await p.locator('#vtCard .vtx').click();await p.clock.runFor(300);ok(tag+': ✕ fecha o cartão por hoje',!(await card(p)));
await p.reload();await p.clock.runFor(1500);await close(p);ok(tag+': fechado continua fechado ao reabrir',!(await card(p)));
let st=await LS(p);ok(tag+': grava só prog.volta',Array.isArray(st.volta&&st.volta.d)&&st.volta.d.includes('2026-12-01')&&st.volta.x==='2026-12-01',JSON.stringify(st.volta));
const o0=Math.floor(+st.ouro||0);
// dia seguinte: paga +20 Ouro uma vez
await p.clock.setSystemTime(new Date('2026-12-02T09:00:00'));await p.reload();await p.clock.runFor(1500);
const tt=await p.evaluate(()=>document.getElementById('toast').textContent);
await close(p);st=await LS(p);const o1=Math.floor(+st.ouro||0);
ok(tag+': voltou no dia seguinte = +20 de Ouro',o1-o0===20&&st.ouroX.got['volta:2026-12-01']==='2026-12-02',o0+'→'+o1+' '+JSON.stringify(st.ouroX&&st.ouroX.got));
ok(tag+': aviso "Voltou!"',/Voltou! \+20 de Ouro/.test(tt),tt);
await p.reload();await p.clock.runFor(1500);await close(p);st=await LS(p);ok(tag+': reabrir não paga de novo',Math.floor(+st.ouro||0)===o1);
ok(tag+': dia 2 sem tarefa ainda: sem cartão',!(await card(p)));
ok(tag+': dia 2 sem relâmpago na barra (não é mais dia 0)',!/^2ª vitória/.test(await bar(p)),await bar(p));
ok(tag+': sem erro de JS',!errs.length,errs.join(' | '));
await ctx.close();}
// jogador antigo (10 dias jogados): nada de cartão nem Ouro de volta
{const ctx=await b.newContext({viewport:{width:390,height:844}});await ctx.route(/fonts/,r=>r.abort());const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-12-05T10:00:00')});await p.goto(U+'privacidade/');
await p.evaluate(()=>{const log={};for(let i=20;i<=30;i++)log['2026-11-'+i]=[{q:'q1',kind:'full',xp:10,bonus:0,t:'x'}];log['2026-12-05']=[{q:'q1',kind:'full',xp:10,bonus:0,t:'x'}];
  localStorage.setItem('ascensao-season','2');localStorage.setItem('ascensao-cfg',JSON.stringify({version:3,name:'Velho',startDate:'2026-11-01',quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]}));
  localStorage.setItem('ascensao-prog',JSON.stringify({log,extra:{},ach:{},volta:{d:['2026-12-04']}}));});
await p.goto(U);await p.clock.runFor(1500);await close(p);
ok('raiz jogador antigo: sem cartão de amanhã',!(await card(p)));
ok('raiz jogador antigo: barra sem "2ª vitória"',!/^2ª vitória/.test(await bar(p)));
ok('raiz: sem erro de JS',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(r=>r.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
