// Levar o progresso em arquivo (tools/base.html): "Salvar em arquivo" baixa o backup; "Abrir arquivo" restaura em outro aparelho/endereço.
// ANTES: só existia copiar/colar o texto (30 mil caracteres). Rode com: python3 -m http.server 8000 & node qa/levar-progresso.test.js
const {chromium}=require('playwright');require('./hoje-aberto');const fs=require('fs');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{'2026-12-01':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-12-01T10:00:00Z'},{q:'q1b',kind:'full',xp:20,stat:'foco',bonus:0,t:'2026-12-01T11:00:00Z'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[{v:260,date:'2026-12-10'}],rest:{},ach:{}};
(async()=>{const b=await chromium.launch();
async function open(ls){const ctx=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true});const p=await ctx.newPage();const errs=[];
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});p.on('dialog',d=>d.accept());
 await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
 await ctx.addInitScript(ls=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');for(const k in ls)localStorage.setItem(k,ls[k]);},ls);
 await p.clock.install({time:new Date('2026-12-07T10:00:00')});await p.goto(U);await p.waitForTimeout(1500);await p.evaluate(()=>document.querySelectorAll('.sysmodal').forEach(m=>m.remove()));return {p,errs};}
const A=await open({'ascensao-cfg':JSON.stringify(CFG),'ascensao-prog':JSON.stringify(PROG),'ascensao-season':'2'});
const [dl]=await Promise.all([A.p.waitForEvent('download'),A.p.evaluate(()=>document.getElementById('bkFile').click())]);
const path=await dl.path();const txt=fs.readFileSync(path,'utf8');const d=JSON.parse(txt);
ok('baixa arquivo .json com nome do dia',/^ascension-progresso-.*\.json$/.test(dl.suggestedFilename()),dl.suggestedFilename());
ok('arquivo tem tarefas e progresso',d.ascensao===2&&d.cfg.quests.length===1&&d.prog.money[0].v===260&&d.prog.log['2026-12-01'].length===2);
const B=await open({'ascensao-season':'2'});
await B.p.setInputFiles('#bkOpen',path);await B.p.waitForTimeout(600);
const pr=await B.p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-prog')));const cf=await B.p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-cfg')));
ok('abrir arquivo restaura o progresso no aparelho novo',pr.log['2026-12-01'].length===2&&pr.money.length===1,JSON.stringify(Object.keys(pr.log||{})));
ok('abrir arquivo restaura as tarefas',cf&&cf.quests.some(q=>q.id==='q1'));
fs.writeFileSync(path+'.ruim','isso nao e backup');await B.p.setInputFiles('#bkOpen',path+'.ruim');await B.p.waitForTimeout(400);
ok('arquivo inválido não apaga nada',(await B.p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-prog')))).log['2026-12-01'].length===2);
ok('sem erro no console',A.errs.length+B.errs.length===0,A.errs.concat(B.errs).join('|'));
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);await b.close();process.exit(f?1:0);})();
