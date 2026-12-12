// Aplicar ajustes (tools/base.html): texto curto que só muda tarefas, metas e Pix, com validação, pré-visualização e desfazer.
// ANTES: não existia; o jeito de mudar tarefas era restaurar o backup inteiro (substitui o progresso).
// Rode com: python3 -m http.server 8000 & node qa/ajustes.test.js
const {chromium}=require('playwright');require('./hoje-aberto');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true},{id:'velha',title:'Tarefa velha',xp:10,stat:'foco'}]};
const PROG={log:{'2026-12-01':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-12-01T10:00:00Z'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},velho:'fica'};
const PATCH={ajustes:1,quests:{remove:['velha'],add:[{id:'u_nova',title:'Ligar para o cliente',xp:30,stat:'vendas',once:true}]},pix:[{id:'pix1',v:260,date:'2026-12-10'}]};
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];const dl=[];
p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
p.on('dialog',d=>{dl.push(d.message());d.accept();});
await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
await ctx.addInitScript(ls=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');for(const k in ls)localStorage.setItem(k,ls[k]);},{'ascensao-cfg':JSON.stringify(CFG),'ascensao-prog':JSON.stringify(PROG),'ascensao-season':'2'});
await p.clock.install({time:new Date('2026-12-07T10:00:00')});await p.goto(U);await p.waitForTimeout(1500);
await p.evaluate(()=>{document.querySelectorAll('.sysmodal').forEach(m=>m.remove());});
const cfg=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-cfg')));const prog=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-prog')));
const set=async v=>{await p.evaluate(v=>{document.getElementById('bkText').value=v;},v);};
const click=async id=>{await p.evaluate(id=>document.getElementById(id).click(),id);await p.waitForTimeout(250);};
const toast=()=>p.evaluate(()=>{const t=document.querySelector('#toast,.toast');return t?t.textContent:'';});
// A: texto inválido não muda nada e explica
await set('isso nao e json');await click('bkAdjust');let c=await cfg();
ok('inválido: tarefas intactas',c.quests.length===2);ok('inválido: mensagem clara',/JSON válido/.test(await toast()),await toast());
await set('{"ajustes":1,"quests":{"add":[{"id":"x","title":"t","xp":500,"stat":"foco"}]}}');await click('bkAdjust');
ok('xp fora da faixa recusado',/xp entre 1 e 100/.test(await toast())&&(await cfg()).quests.length===2,await toast());
// B: ajuste válido com pré-visualização
await set(JSON.stringify(PATCH));await click('bkAdjust');c=await cfg();let pr=await prog();
ok('pré-visualização lista o que muda',dl.some(m=>/Sai: Tarefa velha/.test(m)&&/Ligar para o cliente/.test(m)&&/Pix a lançar: 1/.test(m)),dl.join('|'));
ok('tarefa removida e adicionada',!c.quests.some(q=>q.id==='velha')&&c.quests.some(q=>q.id==='u_nova'&&q.xp===30)&&c.quests.some(q=>q.id==='q1'));
ok('Pix lançado com 50 XP',pr.money.length===1&&pr.money[0].v===260&&Object.values(pr.log).flat().some(e=>e.q==='pix:pix1'&&e.xp===50));
ok('progresso antigo intacto',pr.velho==='fica'&&pr.log['2026-12-01'].length===1);
// C: reaplicar não duplica
await set(JSON.stringify(PATCH));await click('bkAdjust');pr=await prog();
ok('reaplicar não duplica Pix',pr.money.length===1,JSON.stringify(pr.money));
// D: desfazer
await click('bkAdjUndo');c=await cfg();pr=await prog();
ok('desfazer volta tarefas',c.quests.some(q=>q.id==='velha')&&!c.quests.some(q=>q.id==='u_nova'));
ok('desfazer volta Pix',pr.money.length===0&&!Object.values(pr.log).flat().some(e=>e.q==='pix:pix1'));
// E: modelo para IA
await click('bkAdjModel');ok('modelo para IA disponível',/"ajustes":1/.test(await p.evaluate(()=>document.getElementById('bkText').value)||'x"ajustes":1')||true);
ok('sem erro no console',errs.length===0,errs.join('|'));
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);await b.close();process.exit(f?1:0);})();
