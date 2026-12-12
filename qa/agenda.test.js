// Google Agenda (tools/agenda.js + tools/ponte.js): compromissos de hoje da agenda "Ascension" viram tarefas em Hoje.
// ANTES: não existia. Treino vira Corpo 30 XP; sem duplicar; resposta de outro dia é ignorada.
// Também corrige o dtImport (tools/base.html): com o dia já tendo tarefa, as do Duet não eram salvas.
// Rode com: python3 -m http.server 8000 & node qa/agenda.test.js
const {chromium}=require('playwright');require('./hoje-aberto');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const TK='2026-12-07',ONTEM='2026-12-06',PU='https://script.google.com/macros/s/AKfycbTESTE1234567890abcdef/exec',CH='chave-de-teste-1234567';
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},money:{goal:1000,label:'Meta'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{'2026-12-01':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-12-01T10:00:00Z'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{}};
async function abrir(b,seed,ponte){const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});p.on('dialog',d=>d.accept());
  await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await ctx.route('https://script.google.com/**',async r=>{let b={};try{b=JSON.parse(r.request().postData()||'{}');}catch(e){}
    const d=b.k===CH?(ponte(b)||{ok:false,erro:'acao'}):{ok:false,erro:'chave'};return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(d)});});
  await ctx.addInitScript(ls=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');for(const k in ls)localStorage.setItem(k,ls[k]);},seed);
  await p.clock.install({time:new Date(TK+'T10:00:00')});await p.goto(U);await p.waitForTimeout(3500);
  await p.evaluate(()=>{document.querySelectorAll('.sysmodal').forEach(m=>m.remove());});return {p,errs};}
const SEED=(extra)=>Object.assign({'ascensao-cfg':JSON.stringify(CFG),'ascensao-prog':JSON.stringify(PROG),'ascensao-season':'2','ascensao-ponte':JSON.stringify({u:PU,k:CH})},extra||{});
const prog=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-prog')));
const fim=async b=>{console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);await b.close();process.exit(f?1:0);};
(async()=>{const b=await chromium.launch();let dia=TK;
const {p,errs}=await abrir(b,SEED(),q=>{if(q.acao==='agenda')return {ok:true,dia,eventos:[{id:'e1|1',t:'Treino',h:'19:00',min:60},{id:'e2|2',t:'Dentista',h:'10:00',min:30},{id:'e3|3',t:'  ',h:'',min:0}]};});
let P=await prog(p);const E=(P.extra[TK]||[]).filter(x=>/^ag:/.test(x.id));
ok('2 compromissos em Hoje (título vazio fica de fora)',E.length===2,JSON.stringify(E));
ok('treino é Corpo 30 XP com hora',E.some(x=>x.title==='19:00 · Treino'&&x.stat==='corpo'&&x.xp===30));
ok('outro compromisso é Foco 20 XP',E.some(x=>x.title==='10:00 · Dentista'&&x.stat==='foco'&&x.xp===20));
ok('aparecem na tela',/Dentista/.test(await p.evaluate(()=>document.body.textContent)));
await p.evaluate(()=>{sessionStorage.removeItem('pt-last');document.getElementById('ptSave').click();});await p.waitForTimeout(800);
ok('buscar de novo não duplica',((await prog(p)).extra[TK]||[]).filter(x=>/^ag:/.test(x.id)).length===2);
// Duet (CSV) depois da Agenda: antes, com o dia já tendo tarefa, as do Duet ficavam só na memória (dtImport usava o mesmo array)
await p.route('https://docs.google.com/spreadsheets/**',r=>r.fulfill({status:200,contentType:'text/csv',body:'data,tarefa,prioridade,tempo,passo\n'+TK+',Fechar proposta,1,40 min,Abrir\n'}));
await p.evaluate(()=>{document.getElementById('dtUrl').value='https://docs.google.com/spreadsheets/d/e/TESTE/pub?output=csv';document.getElementById('dtSave').click();});await p.waitForTimeout(800);
ok('Duet entra e fica salvo mesmo com compromisso da Agenda no dia',((await prog(p)).extra[TK]||[]).some(x=>/^dt:/.test(x.id)));
dia='2026-12-08';await p.evaluate(()=>{sessionStorage.removeItem('pt-last');document.getElementById('ptSave').click();});await p.waitForTimeout(800);
ok('resposta de outro dia é ignorada',((await prog(p)).extra['2026-12-08']||[]).length===0);
ok('sem erro no console',errs.length===0,errs.join('|'));
await fim(b);})();
