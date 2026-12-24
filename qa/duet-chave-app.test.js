// Tarefas do Duet: cada app guarda o link na SUA chave.
// ANTES: /comecar/ usava "ascensao-duet-url", a chave da raiz (gen.py não troca). No mesmo aparelho, o link do Duet do app do JV
// aparecia e puxava tarefas no /comecar/, e desligar num app desligava no outro.
// AGORA: raiz = ascensao-duet-url (igual, nada muda para o JV); /comecar/ = asc-u-duet-url. Quem salvou no /comecar/ antes
// (e nunca usou a raiz no aparelho) ganha uma cópia 1 vez; a chave velha nunca é apagada.
// Rode com: python3 -m http.server 8000 & node qa/duet-chave-app.test.js
const {chromium}=require('playwright');require('./hoje-aberto');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{'2026-12-01':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-12-01T10:00:00Z'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{}};
const RAIZ='https://docs.google.com/spreadsheets/d/e/RAIZ/pub?output=csv';
const MEU='https://docs.google.com/spreadsheets/d/e/MEU/pub?output=csv';
const CSV='data,tarefa,prioridade,tempo estimado,1º passo\n2026-12-07,Tarefa do JV,1,40 min,x\n';
async function abre(b,path,seed){const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];const hits=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});p.on('dialog',d=>d.accept());
  await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await ctx.route('https://docs.google.com/spreadsheets/**',r=>{hits.push(r.request().url());return r.fulfill({status:200,contentType:'text/csv',body:CSV});});
  await ctx.addInitScript(ls=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');for(const k in ls)localStorage.setItem(k,ls[k]);},seed);
  await p.clock.install({time:new Date('2026-12-07T10:00:00')});await p.goto(U+path);await p.waitForTimeout(2500);
  return {p,ctx,errs,hits,ls:k=>p.evaluate(k=>localStorage.getItem(k),k),campo:()=>p.evaluate(()=>document.getElementById('dtUrl').value)};}
const U_SEED=x=>Object.assign({'asc-u-cfg':JSON.stringify(CFG),'asc-u-prog':JSON.stringify(PROG),'asc-u-season':'2','asc-u-tele':JSON.stringify({asked:1}),'asc-d1-qa':'1','asc-gate-qa':'1'},x);
(async()=>{const b=await chromium.launch();const errs=[];
// 1) aparelho do JV: raiz usada com link do Duet; abre o /comecar/
let a=await abre(b,'comecar/',U_SEED({'ascensao-cfg':JSON.stringify(CFG),'ascensao-duet-url':RAIZ}));
ok('/comecar/ não mostra o link do Duet da raiz',(await a.campo())==='',await a.campo());
ok('/comecar/ não busca a planilha da raiz',!a.hits.some(h=>/RAIZ/.test(h)),a.hits.join(' '));
ok('/comecar/ não ganha tarefas do Duet da raiz',await a.p.evaluate(()=>!((JSON.parse(localStorage.getItem('asc-u-prog')).extra||{})['2026-12-07']||[]).length));
await a.p.evaluate(v=>{document.getElementById('dtUrl').value=v;document.getElementById('dtSave').click();},MEU);await a.p.waitForTimeout(500);
ok('/comecar/ salva na chave própria asc-u-duet-url',(await a.ls('asc-u-duet-url'))===MEU,await a.ls('asc-u-duet-url'));
ok('salvar no /comecar/ não troca o link da raiz',(await a.ls('ascensao-duet-url'))===RAIZ,await a.ls('ascensao-duet-url'));
await a.p.evaluate(()=>document.getElementById('dtOff').click());await a.p.waitForTimeout(300);
ok('desligar no /comecar/ não desliga a raiz',(await a.ls('ascensao-duet-url'))===RAIZ&&!(await a.ls('asc-u-duet-url')));
errs.push(...a.errs);await a.ctx.close();
// 2) raiz continua lendo a mesma chave de sempre
a=await abre(b,'',{'ascensao-cfg':JSON.stringify(CFG),'ascensao-prog':JSON.stringify(PROG),'ascensao-season':'2','ascensao-duet-url':RAIZ,'asc-u-duet-url':MEU});
ok('raiz segue com o link dela (ascensao-duet-url)',(await a.campo())===RAIZ,await a.campo());
ok('raiz não lê o link do /comecar/',!a.hits.some(h=>/MEU/.test(h)));
errs.push(...a.errs);await a.ctx.close();
// 3) testador que salvou no /comecar/ antes da correção (raiz nunca usada no aparelho): link não se perde
a=await abre(b,'comecar/',U_SEED({'ascensao-duet-url':MEU}));
ok('link salvo antes no /comecar/ é copiado para a chave nova',(await a.ls('asc-u-duet-url'))===MEU&&(await a.campo())===MEU,await a.campo());
ok('chave velha não é apagada',(await a.ls('ascensao-duet-url'))===MEU);
await a.p.evaluate(()=>document.getElementById('dtOff').click());await a.p.waitForTimeout(300);
await a.p.reload();await a.p.waitForTimeout(2000);
ok('depois de desligar, a cópia não volta sozinha',(await a.campo())===''&&!(await a.ls('asc-u-duet-url')),await a.campo());
ok('progresso intacto',await a.p.evaluate(()=>JSON.parse(localStorage.getItem('asc-u-prog')).log['2026-12-01'].length===1));
errs.push(...a.errs);await a.ctx.close();
ok('sem erro no console',errs.length===0,errs.join('|'));
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);await b.close();process.exit(f?1:0);})();
