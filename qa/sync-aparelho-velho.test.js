// Aparelho velho (cópia parada há dias, já ligada à planilha) não sobrescreve a planilha (pedido da EVA na #22, 05/12).
// 1) nada sobe antes do 1º pull da sessão; 2) planilha com dias que o aparelho não tem -> pergunta antes de subir.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/sync-aparelho-velho.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>{R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));};
const SID='AKfycbTESTE_1234567890abcdefghij';const EXEC='https://script.google.com/macros/s/'+SID+'/exec';
const E=(q)=>[{q,kind:'full',xp:10,stat:'mente',bonus:0,t:'x'}];
const CFG={version:3,name:'JV',startDate:'2026-11-01',quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const RPG={cls:{id:'mago',style:'fant',name:'Mago'}};
// planilha certa: 10 dias (21/11 a 30/11); aparelho velho: só até 22/11
const sheetLog={};for(let d=21;d<=30;d++)sheetLog['2026-11-'+d]=E('q1');
const SHEET0={log:sheetLog,extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},rpg:RPG,updatedAt:'2026-12-05T11:00:00.000Z',daPlanilha:1};
const OLD={log:{'2026-11-21':E('q1'),'2026-11-22':E('q1')},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},rpg:RPG,updatedAt:'2026-11-25T09:00:00.000Z'};
async function clear(p){for(let i=0;i<10;i++){const m=p.locator('.sysmodal button.go');if(await m.count()){await m.first().dispatchEvent('click');await p.waitForTimeout(80);continue;}if(await p.locator('#levelup').isVisible()){await p.locator('#luClose').dispatchEvent('click');continue;}break;}}
async function run(b,resp){
  const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  const S={prog:JSON.parse(JSON.stringify(SHEET0))};const ops=[];let gotGet=false;
  await ctx.route('https://script.google.com/**',async r=>{const q=r.request();
    if(q.method()==='POST'){ops.push(gotGet?'POST':'POST-antes');S.prog=JSON.parse(q.postData()).progress;return r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'});}
    ops.push('GET');await new Promise(x=>setTimeout(x,2500));gotGet=true;return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({config:CFG,progress:S.prog})});});
  await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,e])=>{localStorage.setItem('ascensao-cfg',JSON.stringify(c));localStorage.setItem('ascensao-prog',JSON.stringify(o));localStorage.setItem('ascensao-sync',e);localStorage.setItem('ascensao-season','2');},[CFG,OLD,EXEC]);
  const dl=[];p.on('dialog',d=>{dl.push(d.message());resp==='ok'?d.accept():d.dismiss();});
  await p.goto(U);await p.waitForTimeout(500);
  // jogador mexe antes de a planilha responder (check-in / quest do dia): grava local
  await clear(p);const bt=p.locator('[data-q="q1"] button, button[data-q="q1"]').first();if(await bt.count())await bt.dispatchEvent('click');
  await p.waitForTimeout(1200);await clear(p);
  const localMexeu=await p.evaluate(()=>{const o=JSON.parse(localStorage.getItem('ascensao-prog')||'{}');return o.updatedAt>'2026-12-05T11:00:00.000Z';});
  await p.waitForTimeout(4000);await clear(p);
  return {p,ctx,S,ops,dl,errs,localMexeu};}
(async()=>{const b=await chromium.launch();
  // A) responde OK: traz a planilha
  {const {p,ctx,S,ops,dl,errs,localMexeu}=await run(b,'ok');
    ok('A: aparelho velho mexeu antes do pull (cenário real)',localMexeu);
    ok('A: nenhum POST antes do 1º GET terminar',!ops.includes('POST-antes'),ops.join(','));
    ok('A: perguntou antes de subir',dl.some(m=>/planilha tem 8 dias/.test(m)),dl.join(' / ')||'nenhuma pergunta');
    ok('A: planilha manteve os 10 dias',S.prog&&['2026-11-23','2026-11-30'].every(k=>S.prog.log[k]&&S.prog.log[k].length),JSON.stringify(Object.keys((S.prog||{}).log||{})));
    ok('A: planilha manteve campo próprio',S.prog&&S.prog.daPlanilha===1);
    const st=await p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-prog')||'{}'));
    ok('A: aparelho recebeu os dias da planilha',st.log&&st.log['2026-11-30']&&st.log['2026-11-30'].length);
    const bak=await p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-prog-antes-sync')||'null'));
    ok('A: cópia do aparelho guardada antes de trocar',bak&&bak.log&&bak.log['2026-11-22']);
    ok('A: console sem erros',errs.length===0,errs.join(' | '));await ctx.close();}
  // B) responde Cancelar: mantém o aparelho, mas a planilha fica guardada como cópia
  {const {p,ctx,S,ops,dl,errs}=await run(b,'cancel');
    ok('B: nenhum POST antes do 1º GET terminar',!ops.includes('POST-antes'),ops.join(','));
    ok('B: perguntou antes de subir',dl.length>0);
    const sb=await p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-prog-planilha')||'null'));
    ok('B: planilha guardada como cópia no aparelho',sb&&sb.log&&sb.log['2026-11-30']&&sb.daPlanilha===1);
    ok('B: escolha do jogador respeitada (subiu o do aparelho)',ops.includes('POST')&&S.prog&&!S.prog.log['2026-11-30']);
    ok('B: console sem erros',errs.length===0,errs.join(' | '));await ctx.close();}
  // C) aparelho em dia (planilha sem dia a mais): sobe sem perguntar, como antes
  {const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const ops=[];const dl=[];p.on('dialog',d=>{dl.push(d.message());d.dismiss();});
    const same=JSON.parse(JSON.stringify(SHEET0));same.updatedAt='2026-11-30T09:00:00.000Z';
    await ctx.route('https://script.google.com/**',async r=>{const q=r.request();ops.push(q.method());if(q.method()==='POST')return r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'});
      return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({config:CFG,progress:same})});});
    const loc=JSON.parse(JSON.stringify(SHEET0));loc.updatedAt='2026-12-01T09:00:00.000Z';
    await p.goto(U+'privacidade/');await p.evaluate(([c,o,e])=>{localStorage.setItem('ascensao-cfg',JSON.stringify(c));localStorage.setItem('ascensao-prog',JSON.stringify(o));localStorage.setItem('ascensao-sync',e);localStorage.setItem('ascensao-season','2');},[CFG,loc,EXEC]);
    await p.goto(U);await p.waitForTimeout(3000);
    ok('C: aparelho em dia não pergunta',dl.length===0,dl.join('/'));
    ok('C: aparelho em dia sobe normalmente',ops.includes('POST'),ops.join(','));await ctx.close();}
  await b.close();console.log(R.join('\n'));process.exit(R.some(x=>x.startsWith('FAIL'))?1:0);})();
