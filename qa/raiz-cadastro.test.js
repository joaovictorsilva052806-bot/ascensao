// Cadastro rápido de jogador novo sobrevive ao reabrir o app, na raiz (/ascensao/) e no /comecar/.
// Antes de 04/12 a raiz gravava o perfil com version:1, mas só aceitava cfg com version>=3 (a da planilha do JV):
// ao reabrir, o jogador voltava para "Como eu te chamo?" (achado da EVA, #22 7401052038).
// Confere: cadastro → recarregar → cai em Hoje com o nome; cfg salvo com a versão da página; quem já tinha o perfil
// salvo com version:1 (antes do conserto) recupera as tarefas sem refazer nada; cfg da planilha do JV (v3, sem profile)
// continua igual; cfg em branco/velho sem profile continua ignorado. 390x844 e 1280x800, sem erro de JS.
// Rode com: python3 -m http.server 8000 & node qa/raiz-cadastro.test.js
const {chromium}=require('playwright');const U=(process.env.QA_URL||'http://localhost:8000')+'/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const ROTAS=[['raiz','',"ascensao-cfg",3],['comecar','comecar/',"asc-u-cfg",1]];
async function ctxNova(b,w,h){const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:w<700,hasTouch:w<700});
  await ctx.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
  await ctx.route('https://script.google.com/**',r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
  await ctx.addInitScript(()=>{try{localStorage.setItem('asc-d1-qa','1');localStorage.setItem('asc-u-tele','{"asked":1}');localStorage.setItem('ascensao-tele','{"asked":1}');}catch(e){}});return ctx;}
const estado=p=>p.evaluate(()=>{const v=id=>{const e=document.getElementById(id);return !!(e&&e.getClientRects().length&&!e.hidden);};
  return {quick:v('quick'),onb:v('onb'),nome:(document.getElementById('titleName')||{}).textContent||''};});
(async()=>{const b=await chromium.launch();
for(const [w,h] of [[390,844],[1280,800]])for(const [rot,path,KEY,VER] of ROTAS){const tag=rot+' '+w;
  // 1) cadastro rápido pela tela e reabrir
  {const ctx=await ctxNova(b,w,h);const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
    await p.goto(U+path);await p.waitForSelector('#quick:not([hidden])',{timeout:8000}).catch(()=>{});
    if(await p.locator('#q_perm').isVisible().catch(()=>false))await p.click('#q_perm');
    await p.fill('#q_name','Lari');await p.click('#q_n0');
    await p.locator('#q_age button[data-v="young"]').click();await p.locator('#q_occ button').first().click();
    await p.click('#q_done');await p.waitForFunction(()=>document.getElementById('quick').hidden,null,{timeout:8000}).catch(()=>{});
    const c=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),KEY);
    ok(tag+': cadastro grava o perfil com as tarefas',!!(c&&c.profile&&c.quests&&c.quests.length&&c.name==='Lari'),JSON.stringify(c&&{v:c.version,n:c.name}));
    ok(tag+': cfg salvo com a versão que a página aceita (v'+VER+')',!!c&&c.version===VER,'version '+(c&&c.version));
    await p.reload();await p.waitForTimeout(1500);let s=await estado(p);
    ok(tag+': ao reabrir não volta para "Como eu te chamo?"',!s.quick&&!s.onb,JSON.stringify(s));
    ok(tag+': ao reabrir mostra o nome do jogador',s.nome.trim()==='Lari',s.nome);
    ok(tag+': Hoje mostra as tarefas',await p.locator('#list .q, #list li, #list [data-q]').count()>0||await p.locator('[data-q]').count()>0);
    await p.reload();await p.waitForTimeout(1200);s=await estado(p);
    ok(tag+': 2ª reabertura continua no app',!s.quick&&!s.onb&&s.nome.trim()==='Lari',JSON.stringify(s));
    ok(tag+': sem erro de JS',!errs.length,errs.join(' | '));await ctx.close();}
  // 2) quem fez o cadastro antes do conserto: perfil salvo com version:1 é recuperado (só ganha a versão nova)
  {const ctx=await ctxNova(b,w,h);const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
    await p.goto(U+'privacidade/');
    const velho={version:1,name:'Bia',startDate:'2026-12-01',profile:{age:'young',name:'Bia',occ:'estudante',focus:['sono']},faith:false,quests:[{id:'g1',title:'Beber água ao acordar',xp:10,stat:'corpo'},{id:'g2',title:'Deitar até 23h',xp:15,stat:'corpo'}]};
    await p.evaluate(([k,v])=>{localStorage.setItem(k,JSON.stringify(v));localStorage.setItem('asc-u-perm','asked');localStorage.setItem('asc-u-intro','1');},[KEY,velho]);
    await p.goto(U+path);await p.waitForTimeout(1500);const s=await estado(p);
    ok(tag+': perfil antigo (v1) abre direto no app',!s.quick&&!s.onb&&s.nome.trim()==='Bia',JSON.stringify(s));
    const c=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),KEY);
    ok(tag+': perfil antigo mantém nome, perfil e as 2 tarefas',!!c&&c.name==='Bia'&&c.profile&&c.profile.occ==='estudante'&&c.quests.length===2&&c.quests[0].title==='Beber água ao acordar',JSON.stringify(c).slice(0,160));
    ok(tag+': sem erro de JS (perfil antigo)',!errs.length,errs.join(' | '));await ctx.close();}
  // 3) cfg velho SEM perfil (não veio do cadastro) segue ignorado na raiz, como antes
  if(rot==='raiz'){const ctx=await ctxNova(b,w,h);const p=await ctx.newPage();
    await p.goto(U+'privacidade/');
    await p.evaluate(()=>{localStorage.setItem('ascensao-cfg',JSON.stringify({version:2,name:'Velho',quests:[{id:'x',title:'Quest velha da planilha',xp:10,stat:'foco'}]}));localStorage.setItem('asc-u-perm','asked');});
    await p.goto(U);await p.waitForTimeout(1500);const s=await estado(p);
    ok(tag+': cfg v2 sem perfil (planilha antiga) continua ignorado',s.nome.trim()!=='Velho',JSON.stringify(s));await ctx.close();}
  // 4) cfg da planilha do JV (v3, sem profile) abre igual
  if(rot==='raiz'){const ctx=await ctxNova(b,w,h);const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
    await p.goto(U+'privacidade/');
    const jv={version:3,name:'JV',quests:[{id:'a1',title:'Quest da planilha',xp:20,stat:'foco'}]};
    await p.evaluate(v=>{localStorage.setItem('ascensao-cfg',JSON.stringify(v));localStorage.setItem('asc-u-perm','asked');localStorage.setItem('asc-u-intro','1');},jv);
    await p.goto(U);await p.waitForTimeout(1500);
    const c=await p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-cfg')||'null'));
    ok(tag+': cfg v3 do JV intacto',!!c&&c.version===3&&c.name==='JV'&&!c.profile&&c.quests.length===1,JSON.stringify(c));
    ok(tag+': sem erro de JS (cfg do JV)',!errs.length,errs.join(' | '));await ctx.close();}
}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log((R.length-f.length)+'/'+R.length+' passaram');process.exit(f.length?1:0);})();
