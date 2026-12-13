// Tarefas do Duet (tools/base.html): o app lê a aba "Tarefas" de uma planilha publicada em CSV e põe as 3 de hoje em Hoje.
// ANTES: não existia (nada lia planilha de tarefas). Só aceita https://docs.google.com; link fica só no aparelho; sem duplicar.
// Rode com: python3 -m http.server 8000 & node qa/duet.test.js
const {chromium}=require('playwright');require('./hoje-aberto');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{'2026-12-01':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-12-01T10:00:00Z'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{}};
const URLC='https://docs.google.com/spreadsheets/d/e/TESTE/pub?gid=1&single=true&output=csv';
const CSV='data,tarefa,prioridade,tempo estimado,1º passo\n2026-12-07,"Fechar proposta, com vírgula",1,40 min,Abrir o rascunho\n07/12/2026,Responder lead,2,15 min,Abrir o WhatsApp\n2026-12-08,Tarefa de amanhã,1,10 min,x\n2026-12-07,Terceira,3,20 min,Anotar\n2026-12-07,Quarta (passa do limite),3,5 min,y\n';
(async()=>{const b=await chromium.launch();let hits=0;
const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];
p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});p.on('dialog',d=>d.accept());
await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
await ctx.route('https://docs.google.com/spreadsheets/**',r=>{if(/TESTE/.test(r.request().url()))hits++;return r.fulfill({status:200,contentType:'text/csv',body:CSV});});
await ctx.addInitScript(ls=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');for(const k in ls)localStorage.setItem(k,ls[k]);},{'ascensao-cfg':JSON.stringify(CFG),'ascensao-prog':JSON.stringify(PROG),'ascensao-season':'2'});
await p.clock.install({time:new Date('2026-12-07T10:00:00')});await p.goto(U);await p.waitForTimeout(1500);
await p.evaluate(()=>{document.querySelectorAll('.sysmodal').forEach(m=>m.remove());});
const ex=()=>p.evaluate(()=>(JSON.parse(localStorage.getItem('ascensao-prog')).extra||{})['2026-12-07']||[]);
const click=async id=>{await p.evaluate(id=>document.getElementById(id).click(),id);await p.waitForTimeout(400);};
const setUrl=v=>p.evaluate(v=>{document.getElementById('dtUrl').value=v;},v);
const toast=()=>p.evaluate(()=>{const t=document.querySelector('#toast,.toast');return t?t.textContent:'';});
await setUrl('https://exemplo.com/x.csv');await click('dtSave');
ok('link fora do Google é recusado',/docs\.google\.com/.test(await toast())&&hits===0&&(await ex()).length===0,await toast());
await setUrl(URLC);await click('dtSave');let e=await ex();
ok('3 tarefas de hoje entram (limite 3, ignora outro dia)',e.length===3&&e.every(x=>/^dt:2026-12-07:/.test(x.id)),JSON.stringify(e.map(x=>x.title)));
ok('vírgula entre aspas e data BR funcionam',e[0].title.startsWith('Fechar proposta, com vírgula')&&e[1].title.startsWith('Responder lead'));
ok('prioridade vira XP e 1º passo vira dica',e[0].xp===40&&e[1].xp===30&&/Abrir o rascunho/.test(e[0].ifThen||''));
ok('aparecem na tela',/Fechar proposta/.test(await p.evaluate(()=>document.body.textContent)));
await click('dtSave');ok('buscar de novo não duplica',(await ex()).length===3);
ok('progresso antigo intacto',await p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-prog')).log['2026-12-01'].length===1));
ok('link guardado só no aparelho',await p.evaluate(()=>!!localStorage.getItem('ascensao-duet-url')));
await click('dtOff');ok('desligar apaga o link',await p.evaluate(()=>!localStorage.getItem('ascensao-duet-url')));
ok('sem erro no console',errs.length===0,errs.join('|'));
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);await b.close();process.exit(f?1:0);})();
