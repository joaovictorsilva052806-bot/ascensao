// Quebrar correntes v2 (tools/chain.*): fontes numeradas, linha do tempo da OMS só p/ cigarro, fissura 5 min (+2 XP até 3/dia),
// recaída como dado (recorde, total e cofre ficam), plano se-então, contador R$/tempo, substâncias só para adulto; raiz e /comecar/.
// Rode com: python3 -m http.server 8000 & node qa/correntes.test.js
const {chromium,devices}=require('playwright');require('./hoje-aberto');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG=age=>({version:3,name:'Teste',startDate:'2026-11-01',profile:age==null?{}:{age},quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true}]});
const CH=[{id:'c1',h:'cigarro',n:'Cigarro ou vape',ic:'🚭',since:'2026-11-20',run:6,best:6,bank:30,restarts:0,last:'2026-11-26'}];
const P=(chains)=>({log:{'2026-11-26':[{q:'q1',xp:10}]},extra:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'},spent:0},chains:chains||[]});
const LS=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
async function shut(p){for(let i=0;i<8;i++){const x=await p.evaluate(()=>{const m=document.querySelector('.sysmodal:not([hidden])');if(!m)return null;const b=m.querySelector('button.go');if(b)b.click();else m.remove();return 1;});if(x==null)break;await p.waitForTimeout(120);}}
(async()=>{const b=await chromium.launch();
async function open(route,pre,cfg,prog,o={}){const ctx=await b.newContext(Object.assign({},o.dev||{viewport:{width:390,height:844}},{reducedMotion:'no-preference',serviceWorkers:'block'}));const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());
  await p.clock.install({time:new Date('2026-11-27T10:00:00')});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');},[cfg,prog,pre]);
  await p.goto(U+route);await p.waitForTimeout(1300);await shut(p);
  await p.evaluate(()=>{const b=document.querySelector('#tabbar [data-go="hoje"]');if(b)b.click();});await p.waitForTimeout(250);return {ctx,p,errs};}
const txt=(p,s)=>p.evaluate(s=>{const e=document.querySelector(s);return e?e.textContent:'';},s);
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']]){const tag=route?'/comecar/':'/';
  // idade: substância só para adulto
  for(const [age,adult] of [['teen',false],['adult',true]]){const {ctx,p}=await open(route,pre,CFG(age),P());
    await p.evaluate(()=>{const b=[...document.querySelectorAll('#chPanel button')].find(x=>/Escolher um hábito/.test(x.textContent));if(b)b.click();});await p.waitForTimeout(150);
    const t=await txt(p,'#chPanel');ok(tag+' '+age+': cigarro/álcool/apostas/pornografia '+(adult?'aparecem':'escondidos'),adult?/Cigarro/.test(t)&&/Álcool/.test(t)&&/Apostas/.test(t)&&/Pornografia/.test(t):!/Cigarro|Álcool|Apostas|Pornografia/.test(t),t.slice(0,200));await ctx.close();}
  if(route)await (async()=>{const {ctx,p}=await open(route,pre,CFG(null),P());await p.evaluate(()=>{const b=[...document.querySelectorAll('#chPanel button')].find(x=>/Escolher um hábito/.test(x.textContent));if(b)b.click();});await p.waitForTimeout(150);
    {const t=await txt(p,'#chPanel');ok(tag+' sem idade = menor: sem substância',!/Cigarro|Álcool|Apostas|Pornografia/.test(t),t.slice(0,300));}await ctx.close();})();
  // adulto com corrente de cigarro (6 dias até ontem)
  let {ctx,p,errs}=await open(route,pre,CFG('adult'),P(CH));
  let t=await txt(p,'#chPanel .chc');
  ok(tag+' card: sequência, recorde, total limpo, 136 com link',/6 dias/.test(t)&&/Recorde: 6 dias/.test(t)&&/Limpo no total: 6 dias/.test(t)&&await p.locator('#chPanel .chapoio a[href="tel:136"]').count()===1,t);
  // Por que vale
  await p.click('#chPanel button:has-text("Por que vale")');await p.waitForTimeout(200);t=await txt(p,'#chSheet');
  const why=await p.evaluate(()=>{const s=document.getElementById('chSheet');const sups=[...s.querySelectorAll('.chfacts sup')].map(x=>+x.textContent.replace(/\D/g,''));const refs=s.querySelectorAll('.chrefs li a').length;
    return {sups,refs,on:s.querySelectorAll('.chtl li.on').length,next:(s.querySelector('.chtl li.next')||{}).textContent||'',ext:[...s.querySelectorAll('.chrefs a')].every(a=>a.target==='_blank'&&/^https:/.test(a.href))};});
  ok(tag+' por que vale: toda afirmação tem [n] e toda [n] existe na lista de fontes',why.sups.length>=5&&why.sups.every(n=>n>=1&&n<=why.refs)&&why.ext,JSON.stringify(why));
  ok(tag+' linha do tempo OMS: 6 dias = 20 min e 12 h feitos, próximo = 2 a 12 semanas',why.on===2&&/2 a 12 semanas/.test(why.next),JSON.stringify(why));
  ok(tag+' por que vale: não é médico, Anvisa vape, SUS gratuito, CVV 188',/não é médico/.test(t)&&/RDC 855\/2024/.test(t)&&/UBS/.test(t)&&/CVV 188/.test(t));
  await p.keyboard.press('Escape');await p.waitForTimeout(150);ok(tag+' Esc fecha a janela',await p.evaluate(()=>document.getElementById('chSheet').hidden));
  // check-in de hoje: dia 7 = marco, cofre paga
  await p.click('#chPanel .chc button.go');await p.waitForTimeout(250);await shut(p);let st=await LS(p,pre+'-prog');
  ok(tag+' dia 7 pago, total 7',st.chains[0].run===7&&st.chains[0].tot===7&&st.chains[0].bank===0);
  // fissura: 5 min, venci = +2 XP (até 3/dia)
  const xp0=JSON.stringify(st.log).length;
  await p.click('#chPanel button:has-text("Fissura agora")');await p.waitForTimeout(200);
  ok(tag+' fissura: relógio 5:00, círculo e fonte NHS',/^(5:00|4:59)$/.test(await txt(p,'#chSheet .smclock'))&&await p.locator('#chSheet .chorb').count()===1&&await p.locator('#chSheet a[href*="nhs.uk"]').count()===1);
  await p.clock.runFor(301000);await p.waitForTimeout(100);ok(tag+' fissura: relógio zera e pergunta',/0:00/.test(await txt(p,'#chSheet .smclock'))&&/Como está/.test(await txt(p,'#chSheet .chsay')));
  await p.keyboard.press('Escape');await p.waitForTimeout(100);
  for(let i=0;i<4;i++){await p.click('#chPanel button:has-text("Fissura agora")');await p.waitForTimeout(80);await p.click('#chSheet button:has-text("Venci a fissura")');await p.waitForTimeout(120);await shut(p);}
  st=await LS(p,pre+'-prog');const ue=Object.values(st.log).flat().filter(e=>/^chu:/.test(e.q||''));
  ok(tag+' 4 fissuras vencidas: conta 4, XP só nas 3 primeiras',st.chains[0].urges===4&&ue.length===3&&ue.every(e=>e.xp===2),JSON.stringify(ue));
  // plano se-então
  await p.click('#chPanel button:has-text("Plano se-então")');await p.waitForTimeout(150);
  await p.click('#chSheet .chip:has-text("se bater o estresse")');await p.click('#chSheet .chip:has-text("então beber um copo")');
  await p.fill('#chSheet input[aria-label="Reais por dia"]','12,5');await p.fill('#chSheet input[aria-label="Minutos por dia"]','60');
  await p.click('#chSheet button:has-text("Salvar plano")');await p.waitForTimeout(150);await p.click('#chSheet .chcost button');await p.waitForTimeout(150);
  st=await LS(p,pre+'-prog');ok(tag+' plano salvo + contador',st.chains[0].plans.length===1&&st.chains[0].plans[0].se==='bater o estresse'&&st.chains[0].cost===12.5&&st.chains[0].mins===60,JSON.stringify(st.chains[0]));
  await p.click('#chSheet button:has-text("Fechar")');await p.waitForTimeout(150);
  ok(tag+' contador: 7 dias × R$ 12,50 = R$ 87,50 e 7 h',/R\$\s?87,50 economizados/.test(await txt(p,'#chPanel .chsave'))&&/7 h de volta/.test(await txt(p,'#chPanel .chsave')),await txt(p,'#chPanel .chsave'));
  await p.click('#chPanel button:has-text("Fissura agora")');await p.waitForTimeout(100);ok(tag+' fissura mostra o plano',/Se bater o estresse, então beber um copo/.test(await txt(p,'#chSheet')));await p.keyboard.press('Escape');
  // recaída: sem punição
  const bank=st.chains[0].bank;
  await p.click('#chPanel button:has-text("Tive uma recaída")');await p.waitForTimeout(150);await p.click('#chSheet .chip:has-text("Tédio")');
  await p.click('#chSheet button:has-text("Registrar e seguir")');await p.waitForTimeout(150);st=await LS(p,pre+'-prog');const c=st.chains[0];
  ok(tag+' recaída: sequência 0, recorde 7, total 7, cofre intacto, gatilho anotado',c.run===0&&c.best===7&&c.tot===7&&c.bank===bank&&c.trig['Tédio']===1&&c.lapses.length===1,JSON.stringify(c));
  ok(tag+' recaída: oferece plano para o gatilho',/Criar plano se-então/.test(await txt(p,'#chSheet'))&&/Nada disso foi embora/.test(await txt(p,'#chSheet')));
  await p.click('#chSheet button:has-text("Criar plano se-então")');await p.waitForTimeout(100);
  ok(tag+' plano já vem com o gatilho',await p.inputValue('#chSheet input[aria-label="Se"]')==='tédio');await p.keyboard.press('Escape');await p.waitForTimeout(100);
  ok(tag+' card: recomeço hoje travado, recorde continua',/Recomeço hoje/.test(await txt(p,'#chPanel .chc'))&&/Recorde: 7 dias/.test(await txt(p,'#chPanel .chc')));
  ok(tag+' console limpo',errs.length===0,errs.join(' | '));await ctx.close();
  // álcool: ao criar, abre aviso de abstinência com SAMU 192
  ({ctx,p,errs}=await open(route,pre,CFG('adult'),P()));
  await p.click('#chPanel button:has-text("Escolher um hábito")');await p.click('#chPanel .chip:has-text("Álcool")');await p.waitForTimeout(200);t=await txt(p,'#chSheet');
  ok(tag+' álcool: aviso de abstinência, OMS, SAMU 192, CAPS AD',/abstinência perigosa/.test(t)&&/SAMU 192/.test(t)&&/CAPS AD/.test(t)&&/OMS/.test(t)&&await p.locator('#chSheet a[href="tel:192"]').count()===1);await p.keyboard.press('Escape');
  await p.click('#chPanel button:has-text("Outra corrente")');await p.click('#chPanel .chip:has-text("Apostas")');await p.waitForTimeout(150);
  ok(tag+' apostas: card leva à autoexclusão do gov.br',await p.locator('#chPanel .chapoio a[href*="autoexclusao"]').count()===1);
  ok(tag+' console limpo (álcool/apostas)',errs.length===0,errs.join(' | '));await ctx.close();
  // migração: corrente antiga (sem tot/plans/trig) abre sem erro
  ({ctx,p,errs}=await open(route,pre,CFG('adult'),P([{id:'o1',h:'tela',n:'Menos tempo de tela',ic:'📵',since:'2026-11-01',run:3,best:9,bank:4,restarts:2,last:'2026-11-26'}])));
  ok(tag+' corrente antiga: total = recorde (9), sem erro',/Limpo no total: 9 dias/.test(await txt(p,'#chPanel .chc'))&&errs.length===0,errs.join('|'));await ctx.close();
  // telas pequenas: janela rola e botões ≥ 44 px
  for(const d of ['iPhone SE','Pixel 7']){({ctx,p,errs}=await open(route,pre,CFG('adult'),P(CH),{dev:devices[d]}));
    await p.click('#chPanel button:has-text("Por que vale")');await p.waitForTimeout(200);
    const m=await p.evaluate(()=>{const s=document.getElementById('chSheet');const ok=s.querySelector('button.smgo');ok.scrollIntoView();const r=ok.getBoundingClientRect();return {h:r.height,vis:r.bottom<=innerHeight+1&&r.top>=0,ov:document.documentElement.scrollWidth<=innerWidth+1};});
    ok(tag+' '+d+': janela rola até o Entendi, sem estouro lateral',m.vis&&m.h>=44&&m.ov,JSON.stringify(m));
    if(!route)await p.screenshot({path:require('os').tmpdir()+'/ch-why-'+d.replace(/ /g,'')+'.png'});
    await p.keyboard.press('Escape');await p.waitForTimeout(100);
    if(!route){await p.evaluate(()=>document.getElementById('chPanel').scrollIntoView());await p.waitForTimeout(100);await p.screenshot({path:require('os').tmpdir()+'/ch-card-'+d.replace(/ /g,'')+'.png'});
      await p.click('#chPanel button:has-text("Fissura agora")');await p.waitForTimeout(5300);await p.screenshot({path:require('os').tmpdir()+'/ch-urge-'+d.replace(/ /g,'')+'.png'});}
    await ctx.close();}
}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL'));console.log(f.length?f.length+' FALHA(S)':'TUDO OK ('+R.length+')');process.exit(f.length?1:0);})();
