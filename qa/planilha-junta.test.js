// Planilha mais nova não apaga o que foi feito offline neste aparelho (16/12/2026, achado alto da revisão).
// Antes: no pull, se a planilha tinha updatedAt mais novo (outro aparelho salvou depois), o progresso local era TROCADO
// inteiro pelo da planilha (tools/base.html, ramo "planilha mais nova"), sem cópia. Tarefas feitas offline sumiam.
// No código antigo: A1 (dia offline continua), A2 (tarefa a mais no mesmo dia), A3 (cópia antes) e A4 (sobe a junção) falham.
// E quando o app grava algo ao abrir (o aparelho fica "mais novo"), a pergunta só contava dias inteiros: a tarefa do outro
// aparelho num dia que este também tinha sumia calada. Agora a pergunta aparece e, com OK, junta tudo.
// Agora: cópia "ascensao-prog-antes-sync", a planilha vale e o que só este aparelho tem volta; a junção sobe para a planilha.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/planilha-junta.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const EXEC='https://script.google.com/macros/s/AKfycbTESTE_1234567890abcdefghij/exec';
const CFG={version:3,name:'JV',startDate:'2026-11-01',quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true},{id:'q2',title:'Treinar',xp:10,stat:'corpo'}]};
const B={extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'}}};
const E=(q,t)=>({q,kind:'full',xp:40,stat:'mente',bonus:0,t});
// este aparelho: dia 3 inteiro offline + q2 no dia 4 · planilha (outro aparelho, salvo depois): só q1 no dia 4
const LOCAL=Object.assign({},B,{log:{'2026-12-03':[E('q1','a')],'2026-12-04':[E('q2','b')]},velho:'fica',updatedAt:'2026-12-04T08:00:00.000Z'});
const SHEET=Object.assign({},B,{log:{'2026-12-04':[E('q1','c')]},updatedAt:'2026-12-04T20:00:00.000Z'});
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[],posts=[];
  p.on('pageerror',e=>errs.push(e.message));const dl=[];p.on('dialog',d=>{dl.push(d.message());d.accept();});
  await ctx.route('https://script.google.com/**',r=>{if(r.request().method()==='POST'){posts.push(r.request().postData()||'');return r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'});}
    return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({config:CFG,progress:SHEET})});});
  await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,e])=>{localStorage.setItem('ascensao-cfg',JSON.stringify(c));localStorage.setItem('ascensao-prog',JSON.stringify(o));localStorage.setItem('ascensao-sync',e);localStorage.setItem('ascensao-season','2');},[CFG,LOCAL,EXEC]);
  await p.goto(U);await p.waitForTimeout(4000);
  const st=await p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-prog')));const bk=await p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-prog-antes-sync')||'null'));
  const d4=((st.log||{})['2026-12-04']||[]).map(e=>e.q).sort().join(',');
  ok('A1: dia feito offline neste aparelho continua',!!(st.log&&st.log['2026-12-03']&&st.log['2026-12-03'].length),JSON.stringify(Object.keys(st.log||{})));
  ok('A2: no mesmo dia, a tarefa deste aparelho e a da planilha ficam (sem duplicar)',d4==='q1,q2',d4);
  ok('A3: guarda a cópia de antes da junção',!!(bk&&bk.log&&bk.log['2026-12-03']),JSON.stringify(bk&&Object.keys(bk.log||{})));
  const up=posts.map(x=>{try{return JSON.parse(x).progress}catch(e){return null}}).filter(Boolean).pop();
  ok('A4: a junção sobe para a planilha',!!(up&&up.log&&up.log['2026-12-03']&&(up.log['2026-12-04']||[]).length===2),String(posts.length)+' envio(s)');
  ok('A5: progresso deste aparelho guardado',bk&&bk.velho==='fica');
  ok('A7: se perguntou, foi sobre o progresso da planilha',dl.every(m=>/planilha tem 1 dia/.test(m)),dl.join(' / '));
  ok('A6: sem erro no console',!errs.length,errs.join(' | '));
  await b.close();const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(R.join('\n'));console.log((R.length-f)+'/'+R.length+' PASS');process.exit(f?1:0);
})().catch(e=>{console.error('FAIL',e);process.exit(1);});
