// "Já jogava? Recuperar meu progresso" com o LINK da planilha (#417, 06/12): o #417 entrou sem teste no repo.
// Raiz (app do criador): aparelho vazio -> cola o link (com texto em volta) -> liga a planilha, baixa ANTES de subir,
// fecha o cadastro, mostra as tarefas e o histórico da planilha; recarregar continua restaurado.
// /comecar/ (multiusuário): o campo não fala de "Eva" nem de planilha (o público não tem planilha nem conhece a Eva).
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/recuperar-planilha.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>{R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));};
const SID='AKfycbTESTE_recupera_1234567890abc';const EXEC='https://script.google.com/macros/s/'+SID+'/exec';
const E=q=>[{q,kind:'full',xp:10,stat:'mente',bonus:0,t:'x'}];
const CFG={version:3,name:'JV',startDate:'2026-11-01',quests:[{id:'q1',title:'Ler 10 páginas',xp:10,stat:'mente',main:true},{id:'q2',title:'Caminhar 10 min',xp:10,stat:'corpo'}]};
const log={};for(let d=21;d<=30;d++)log['2026-11-'+d]=E('q1');
const SHEET={log,extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'}},updatedAt:'2026-12-05T11:00:00.000Z',daPlanilha:1};
(async()=>{const b=await chromium.launch();
for(const [nome,vp] of [['celular',{width:390,height:844}],['desktop',{width:1280,height:800}]]){
  const ctx=await b.newContext({viewport:vp,timezoneId:'America/Sao_Paulo'});
  await ctx.addInitScript(()=>{localStorage.setItem('asc-d1-qa','1');});
  const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  p.on('dialog',d=>d.accept());
  const S={prog:JSON.parse(JSON.stringify(SHEET))};const ops=[];let gotGet=false;
  await ctx.route('https://script.google.com/**',async r=>{const q=r.request();
    if(q.method()==='POST'){ops.push(gotGet?'POST':'POST-antes');try{S.prog=JSON.parse(q.postData()).progress||S.prog;}catch(e){}return r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'});}
    ops.push('GET');await new Promise(x=>setTimeout(x,1200));gotGet=true;return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({config:CFG,progress:S.prog})});});
  await p.goto(U);await p.waitForTimeout(900);
  const desp=p.locator('#q_perm');if(await desp.isVisible())await desp.click();await p.waitForTimeout(500);
  const qb=p.locator('#q_bk');ok(nome+': raiz mostra "Já jogava? Recuperar"',await qb.isVisible());
  await qb.click();await p.waitForTimeout(300);
  ok(nome+': caixa do backup aberta',await p.locator('#o_bkBox').evaluate(d=>d.open));
  await p.fill('#o_bk','Oi! Seu link: '+EXEC+' (guarde)');await p.click('#o_bkGo');
  await p.waitForFunction(()=>document.getElementById('onb').hidden,null,{timeout:15000}).catch(()=>{});
  await p.waitForTimeout(800);
  ok(nome+': cadastro fechou',await p.evaluate(()=>document.getElementById('onb').hidden&&document.getElementById('quick').hidden));
  ok(nome+': 1º acesso à planilha foi um GET',ops[0]==='GET',ops.join(','));
  ok(nome+': nada subiu antes de baixar',!ops.includes('POST-antes'),ops.join(','));
  const st=await p.evaluate(()=>({c:JSON.parse(localStorage.getItem('ascensao-cfg')||'{}'),p:JSON.parse(localStorage.getItem('ascensao-prog')||'{}'),s:localStorage.getItem('ascensao-sync')}));
  ok(nome+': link salvo só o /exec (sem o texto em volta)',st.s===EXEC,st.s);
  ok(nome+': tarefas da planilha chegaram',(st.c.quests||[]).length===2,JSON.stringify((st.c.quests||[]).map(q=>q.id)));
  ok(nome+': histórico da planilha adotado (10 dias)',Object.keys(st.p.log||{}).filter(k=>k<'2026-12').length===10,Object.keys(st.p.log||{}).join(','));
  ok(nome+': campo próprio da planilha mantido',st.p.daPlanilha===1);
  ok(nome+': tarefa aparece no Hoje',await p.locator('[data-q="q1"]').first().count()>0);
  ok(nome+': planilha não perdeu dias',S.prog&&Object.keys(S.prog.log||{}).filter(k=>k<'2026-12').length===10);
  await p.reload();await p.waitForTimeout(1500);
  ok(nome+': recarregar não volta ao cadastro',await p.evaluate(()=>document.getElementById('onb').hidden&&document.getElementById('quick').hidden));
  // backup em JSON inválido continua dando o aviso de sempre (o link não engoliu o caminho antigo)
  ok(nome+': sem erro de console',!errs.length,errs.join(' | '));
  await ctx.close();
  // JSON inválido no aparelho vazio: mensagem antiga
  {const c2=await b.newContext({viewport:vp});await c2.addInitScript(()=>{localStorage.setItem('asc-d1-qa','1');});const p2=await c2.newPage();
    await p2.goto(U);await p2.waitForTimeout(800);if(await p2.locator('#q_perm').isVisible())await p2.click('#q_perm');await p2.waitForTimeout(500);await p2.click('#q_bk');await p2.fill('#o_bk','isso não é backup');await p2.click('#o_bkGo');await p2.waitForTimeout(400);
    ok(nome+': texto qualquer = "não é um backup válido"',/não é um backup válido/.test(await p2.textContent('#o_msg')));await c2.close();}
  // /comecar/: sem "Eva" e sem planilha no campo de recuperar
  {const c3=await b.newContext({viewport:vp});await c3.addInitScript(()=>{localStorage.setItem('asc-d1-qa','1');localStorage.setItem('asc-u-tele','{"asked":1}');});const p3=await c3.newPage();
    await p3.goto(U+'comecar/');await p3.waitForTimeout(800);
    const ph=await p3.getAttribute('#o_bk','placeholder');
    ok(nome+': /comecar/ campo não cita a Eva',!/eva/i.test(ph||''),ph);
    ok(nome+': /comecar/ campo não cita planilha',!/planilha/i.test(ph||''),ph);
    const onbTxt=await p3.evaluate(()=>document.getElementById('onb').textContent+' '+document.getElementById('quick').textContent);
    ok(nome+': /comecar/ cadastro sem "Eva"',!/\bEva\b/.test(onbTxt),(onbTxt.match(/.{30}\bEva\b.{30}/)||[''])[0]);
    // link colado no /comecar/ não liga planilha nem manda nada para fora
    const hits=[];await c3.route('https://script.google.com/**',r=>{hits.push(r.request().method());r.fulfill({status:200,contentType:'application/json',body:'{}'});});
    if(await p3.locator('#q_perm').isVisible())await p3.click('#q_perm');await p3.waitForTimeout(500);
    await p3.click('#q_bk');await p3.fill('#o_bk',EXEC);await p3.click('#o_bkGo');await p3.waitForTimeout(1500);
    ok(nome+': /comecar/ link colado não fala com a planilha',!hits.length,hits.join(','));
    ok(nome+': /comecar/ link colado não salva planilha',!(await p3.evaluate(()=>localStorage.getItem('asc-u-sync'))));
    ok(nome+': /comecar/ link colado = "não é um backup válido"',/não é um backup válido/.test(await p3.textContent('#o_msg')));
    await c3.close();}
}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
