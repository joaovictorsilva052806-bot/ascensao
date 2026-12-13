// Planilha ida e volta (tools/tarefas-volta.js + tools/ponte.js): marcou no app a tarefa que veio da aba Tarefas, a planilha recebe "feito".
// ANTES: a planilha só mandava (CSV do Duet); nada voltava. Desmarcar manda "desfeito"; sem internet fica na fila e vai depois.
// Rode com: python3 -m http.server 8000 & node qa/planilha-volta.test.js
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
(async()=>{const b=await chromium.launch();const feitos=[];let fora=false;
const P0=JSON.parse(JSON.stringify(PROG));P0.extra[TK]=[{id:'dt:'+TK+':1',title:'Fechar proposta, com vírgula · 40 min',xp:40,stat:'vendas'},{id:'x1',title:'Minha tarefa',xp:10,stat:'foco'}];
const {p,errs}=await abrir(b,SEED({'ascensao-prog':JSON.stringify(P0)}),q=>{if(q.acao==='feito'){if(fora)return {ok:false,erro:'fora'};feitos.push(q);return {ok:true,linha:2};}});
const marca=t=>p.evaluate(t=>{const c=[...document.querySelectorAll('.quest')].find(q=>q.textContent.includes(t));const f=[...c.querySelectorAll('button')].find(x=>/^Feito/.test(x.textContent));f.click();},t);
await marca('Fechar proposta');await p.waitForTimeout(800);
ok('planilha recebeu feito com data e nome (sem o tempo)',feitos.length===1&&feitos[0].data===TK&&feitos[0].tarefa==='Fechar proposta, com vírgula'&&feitos[0].feito===true,JSON.stringify(feitos));
await marca('Minha tarefa');await p.waitForTimeout(800);ok('tarefa do próprio app não vai para a planilha',feitos.length===1);
await marca('Fechar proposta');await p.waitForTimeout(800);ok('desmarcar manda desfeito',feitos.length===2&&feitos[1].feito===false);
fora=true;await marca('Fechar proposta');await p.waitForTimeout(800);
ok('ponte fora do ar: fica na fila',await p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-feito-fila')||'[]').length===1));
fora=false;await p.evaluate(()=>{sessionStorage.removeItem('pt-last');document.getElementById('ptSave').click();});await p.waitForTimeout(800);
ok('fila vai quando a ponte volta',feitos.length===3&&feitos[2].feito===true&&await p.evaluate(()=>!localStorage.getItem('ascensao-feito-fila')));
ok('sem erro no console',errs.length===0,errs.join('|'));
await fim(b);})();
