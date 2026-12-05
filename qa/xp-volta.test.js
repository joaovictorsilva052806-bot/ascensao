// XP depois de dias sem abrir (pedido da EVA, issue #22, 02/12/2026): "totalXP caiu de 870 para 810, o log soma 880".
// Diagnóstico: não é perda no merge. totalXP = XP do log − Dívida (−10 XP por principal não feita nos últimos 3 dias,
// tools/base.html penalties/debtXP). A Dívida é só cálculo de tela: o log salvo continua somando 880.
// Cenário igual ao do JV: 3 principais, dia 28/11 com 2 de 3, 29 e 30 em branco, abre em 01/12 → 880 − 70 = 810.
// 05/12/2026: chave DEBT_IDLE LIGADA por padrão (dia sem abrir o app não cobra). O cenário da regra antiga desliga a chave
// reescrevendo a página servida.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/xp-volta.test.js
const {chromium}=require('playwright');const R=[];
const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const noise=t=>/TUNNEL|fonts\.g|docs\.google|script\.google|Failed to load resource|vibrate/.test(t);
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},quests:[
  {id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true},{id:'q2',title:'Treinar',xp:10,stat:'corpo',main:true},{id:'q3',title:'Prospectar',xp:10,stat:'vendas',main:true}]};
const t=s=>new Date(s).toISOString();
const PROG={log:{
  '2026-11-20':[{q:'q1',kind:'full',xp:850,stat:'mente',bonus:10,t:t('2026-11-20T10:00:00-03:00')}],
  '2026-11-28':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:t('2026-11-28T10:00:00-03:00')},{q:'q2',kind:'full',xp:10,stat:'corpo',bonus:0,t:t('2026-11-28T11:00:00-03:00')}]},
  rpg:{cls:{style:'mago',id:'mago',name:'Mago',stat:'mente'}},gd:{off:1},simple:{off:1},updatedAt:t('2026-11-28T11:00:00-03:00')};
const soma=g=>{let s=0;for(const k in g.log)for(const e of g.log[k])s+=(e.xp||0)+(e.bonus||0);return s;};
async function abre(b,base,pre,velha){const errs=[];const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,timezoneId:'America/Sao_Paulo'});
  await ctx.route(/docs\.google|script\.google|googleusercontent/,r=>r.abort());
  // Chave DEBT_IDLE (tools/base.html): o teste DESLIGA a chave (regra antiga) reescrevendo a página servida, sem gancho no app.
  if(velha)await ctx.route(u=>/\/(comecar\/)?(index\.html)?$/.test(new URL(u).pathname),async r=>{const res=await r.fetch();const tx=await res.text();
    if(!tx.includes('const DEBT_IDLE=true;'))throw new Error('chave DEBT_IDLE não encontrada');await r.fulfill({response:res,body:tx.replace('const DEBT_IDLE=true;','const DEBT_IDLE=false;')});});
  await ctx.addInitScript(([c,g,pre])=>{if(!localStorage.getItem(pre+'cfg')){localStorage.setItem(pre+'cfg',c);localStorage.setItem(pre+'prog',g);localStorage.setItem(pre+'season','2');localStorage.setItem(pre+'tele',JSON.stringify({asked:1}));localStorage.setItem('asc-d1-qa','1');}},[JSON.stringify(CFG),JSON.stringify(PROG),pre]);
  const p=await ctx.newPage();p.on('console',m=>{if(m.type()==='error'&&!noise(m.text()))errs.push(m.text());});p.on('pageerror',e=>errs.push('PE '+e.message));
  await p.clock.install({time:new Date('2026-12-01T09:00:00-03:00')});await p.goto(base);await p.waitForTimeout(2500);
  return {ctx,p,errs};}
(async()=>{const b=await chromium.launch();
  for(const [nome,base,pre] of [['raiz','http://127.0.0.1:8000/','ascensao-'],['/comecar/','http://127.0.0.1:8000/comecar/','asc-u-']]){
    const {ctx,p,errs}=await abre(b,base,pre,true);
    const d=await p.evaluate(()=>({xp:(document.getElementById('xptext')||{}).textContent||'',debt:(()=>{const e=document.getElementById('debt');return e&&!e.hidden?e.textContent:'';})()}));
    const tot=+((d.xp.match(/total (\d+)/)||[])[1]);
    const g=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'prog');const hoje=(g.log['2026-12-01']||[]).map(e=>e.q+':'+((e.xp||0)+(e.bonus||0)));
    // Ao abrir, o app pode somar XP de hoje (ex.: bônus de volta); o que importa: total = log − Dívida, e o log antigo intacto.
    ok(nome+' [regra antiga]: total mostrado = XP do log − 70 de Dívida (no caso do JV: 880 − 70 = 810)',tot===soma(g)-70,d.xp+' · log '+soma(g)+' · hoje '+hoje.join(','));
    ok(nome+' [regra antiga]: aviso explica a Dívida (−70 XP) e o que dá para recuperar hoje (30 XP)',/−70 XP/.test(d.debt)&&/Recupere 30 XP/.test(d.debt),d.debt);
    const velho={log:{'2026-11-20':g.log['2026-11-20'],'2026-11-28':g.log['2026-11-28']}};
    ok(nome+' [regra antiga]: dias antigos do log intactos, somam 880 (nada perdido)',soma(velho)===880,String(soma(velho)));
    ok(nome+' [regra antiga]: nenhum dia do log some',!!(g.log['2026-11-20']&&g.log['2026-11-28']&&g.log['2026-11-28'].length===2));
    ok(nome+' [regra antiga]: console limpo',!errs.length,errs.join(' | '));await ctx.close();}
  // Chave ligada: 29 e 30/11 sem nenhum registro (app fechado) não cobram; 28/11 abriu e deixou 1 principal → −10.
  for(const [nome,base,pre] of [['raiz','http://127.0.0.1:8000/','ascensao-'],['/comecar/','http://127.0.0.1:8000/comecar/','asc-u-']]){
    const {ctx,p,errs}=await abre(b,base,pre,false);
    const d=await p.evaluate(()=>({xp:(document.getElementById('xptext')||{}).textContent||'',debt:(()=>{const e=document.getElementById('debt');return e&&!e.hidden?e.textContent:'';})()}));
    const tot=+((d.xp.match(/total (\d+)/)||[])[1]);const g=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'prog');
    ok(nome+' [padrão, chave ligada]: dias sem abrir não cobram, só o dia aberto (log − 10)',tot===soma(g)-10,d.xp+' · log '+soma(g));
    ok(nome+' [padrão, chave ligada]: aviso mostra −10 XP',/−10 XP/.test(d.debt),d.debt);
    ok(nome+' [padrão, chave ligada]: dias antigos do log intactos (880)',soma({log:{a:g.log['2026-11-20'],b:g.log['2026-11-28']}})===880);
    ok(nome+' [padrão, chave ligada]: console limpo',!errs.length,errs.join(' | '));await ctx.close();}
  await b.close();console.log(R.join('\n'));const f=R.filter(r=>r.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
