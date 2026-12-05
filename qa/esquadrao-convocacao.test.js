// Convite de Esquadrão (tools/sqinv.js), módulo que ainda não tinha teste próprio.
// Cobre: convite recente abre a janela [SISTEMA] CONVOCAÇÃO; Aceitar cria o esquadrão sem apagar campo antigo;
// Agora não lembra a escolha; convite velho (>8 dias) ou com data inválida nunca abre; no máximo 3 janelas por dia;
// aceite (J) só entra sozinho se eu convidei ou é amigo; menor de 14 não lê nem envia nada.
// Raiz e /comecar/, celular 390x844. Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/esquadrao-convocacao.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG=age=>({version:3,name:'Teste',startDate:'2026-11-01',profile:{age},quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true},{id:'q2',title:'Treinar',xp:20,stat:'corpo',main:true}]});
const PROG=x=>Object.assign({log:{'2026-11-25':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-11-25T10:00:00'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},
  ach:{a_first:'2026-11-01'},rpg:{cls:{id:'mago',style:'fant',name:'Mago'},cg:1},simple:{off:'2026-11-01'},velho:'fica',rank:{on:true,nick:'Teste'}},x||{});
// CSV público do ranking: colunas 0-3 = jogador; 4-8 = convite (tipo|de|para|esquadrão|data)
const CSV=rows=>'nome,xp,nivel,cel,k,de,para,esq,data\n'+rows.map(r=>',,,,'+r.join(',')).join('\n')+'\n';
process.on('unhandledRejection',e=>{console.log(R.join('\n'));console.log('ERRO',String(e.message).split('\n')[0]);process.exit(1);});
(async()=>{const b=await chromium.launch();
async function open(route,pre,o){const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[],posts=[],gets=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.route(/^https?:\/\/(?!localhost)/,r=>{const u=r.request().url();
    if(/docs\.google\.com\/spreadsheets/.test(u)){gets.push(u);return r.fulfill({status:200,contentType:'text/csv',body:CSV(o.rows||[])});}
    if(/docs\.google\.com\/forms/.test(u)){posts.push(r.request().postData()||'');return r.fulfill({status:200,body:''});}
    return r.abort();});
  await p.clock.install({time:new Date('2026-11-26T10:00:00')});
  if(o.seed!==false){await p.goto(U+'__seed__');await p.evaluate(([c,s,pre])=>{localStorage.clear();localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(s));localStorage.setItem(pre+'-season','2');localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');localStorage.setItem(pre+'-tele',JSON.stringify({asked:'2026-11-01'}));},[CFG(o.age||'adult'),PROG(o.prog),pre]);}
  await p.goto(U+route);await calm(p);await p.waitForTimeout(4500);return {ctx,p,errs,posts,gets};}
// fecha avisos do Sistema (menos a convocação e o aceite do painel do criador)
async function calm(p){let quiet=0;for(let i=0;i<30&&quiet<4;i++){await p.evaluate(()=>{const t=document.getElementById('tlModal');if(t){const g=t.querySelector('button.ghost');g?g.click():t.remove();}});
  const m=p.locator('.sysmodal:not(#sqiModal):not(.avmk):not(#tlModal) button.go');if(await m.count()){quiet=0;await m.first().dispatchEvent('click');await p.waitForTimeout(150);continue;}
  if(await p.locator('#levelup').isVisible().catch(()=>false)){quiet=0;await p.locator('#luClose').dispatchEvent('click');continue;}quiet++;await p.waitForTimeout(250);}}
// espera a convocação (o app lê o ranking ~3,5 s depois de abrir; outros avisos podem segurar a janela)
async function waitInv(p){for(let i=0;i<20;i++){if(await p.locator('#sqiModal').count())return true;await calm(p);await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await p.waitForTimeout(500);}return false;}
const LS=(p,pre)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
const keep=(st,tag,what)=>ok(tag+' '+what+': campos antigos intactos',st&&st.velho==='fica'&&st.log['2026-11-25']&&st.rpg.cls.id==='mago'&&st.ach.a_first&&st.rank.nick==='Teste',JSON.stringify(st||{}).slice(0,200));
const FRESH='20261125',OLD='20261110';
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']]){const tag=route?'/comecar/':'/';
  // 1. convite recente: janela acessível; Aceitar cria o esquadrão
  let {ctx,p,errs,posts}=await open(route,pre,{rows:[['I','Ana','Teste','Lobos',FRESH]]});
  ok(tag+' convite recente abre a convocação',await waitInv(p));
  const m=p.locator('#sqiModal');await p.waitForTimeout(250);
  // foco no Aceitar fica de fora: com outra janela do Sistema empilhada por cima e fechada, o foco cai no body (achado à parte, tools/dialogo.js)
  ok(tag+' convocação é diálogo modal',await m.getAttribute('role')==='dialog'&&await m.getAttribute('aria-modal')==='true');
  ok(tag+' texto diz quem chamou e o esquadrão',/Ana te chamou para o esquadrão Lobos/.test(await m.innerText()));
  await m.locator('button.go').click();await p.waitForTimeout(600);
  let st=await LS(p,pre);
  ok(tag+' Aceitar cria o esquadrão com quem chamou',st.squad&&st.squad.n==='Lobos'&&st.squad.m.includes('Ana'),JSON.stringify(st.squad));
  ok(tag+' Aceitar lembra o convite visto',st.sqInv&&st.sqInv.seen['i:ana:lobos']===1);
  ok(tag+' Aceitar avisa o líder (J|Teste|Ana|Lobos)',posts.some(x=>decodeURIComponent(x.replace(/\+/g,' ')).includes('J|Teste|Ana|Lobos|')),posts.join(' ; '));
  keep(st,tag,'Aceitar');
  await p.reload();await calm(p);await p.waitForTimeout(4500);await calm(p);
  ok(tag+' convite aceito não volta ao reabrir',!(await p.locator('#sqiModal').count()));
  ok(tag+' esquadrão continua salvo ao reabrir',((await LS(p,pre)).squad||{}).n==='Lobos');
  ok(tag+' sem erro de console (aceitar)',!errs.length,errs.join(' | '));await ctx.close();
  // 2. Agora não: não entra e não pergunta de novo
  ({ctx,p,errs,posts}=await open(route,pre,{rows:[['I','Bia','Teste','Corvos',FRESH]]}));
  ok(tag+' 2º convite abre',await waitInv(p));
  await p.locator('#sqiModal button.ghost').click();await p.waitForTimeout(600);st=await LS(p,pre);
  ok(tag+' Agora não: não entra em esquadrão nem envia aceite',!st.squad&&!posts.some(x=>/J%7C|J\|/.test(x)),JSON.stringify(st.squad));
  ok(tag+' Agora não: lembra a escolha',st.sqInv&&st.sqInv.seen['i:bia:corvos']===1);keep(st,tag,'Agora não');
  await p.reload();await calm(p);await p.waitForTimeout(4500);await calm(p);
  ok(tag+' recusado não volta ao reabrir',!(await p.locator('#sqiModal').count()));await ctx.close();
  // 3. convite velho, data inválida, para outra pessoa: nunca abre
  ({ctx,p,errs}=await open(route,pre,{rows:[['I','Caio','Teste','Velhos',OLD],['I','Duda','Teste','Errado','abc'],['I','Edu','Outro','Alheio',FRESH]]}));
  await p.waitForTimeout(1500);
  ok(tag+' convite velho, sem data ou de outra pessoa não abre',!(await waitInv(p)));
  ok(tag+' sem erro de console (convites ignorados)',!errs.length,errs.join(' | '));await ctx.close();
  // 4. no máximo 3 convocações por dia
  const many=['A1','A2','A3','A4','A5'].map((n,i)=>['I',n,'Teste','Sq'+i,FRESH]);
  ({ctx,p}=await open(route,pre,{rows:many}));let shown=0;
  for(let i=0;i<6;i++){if(!(await waitInv(p)))break;shown++;await p.locator('#sqiModal button.ghost').click();await p.waitForTimeout(700);}
  st=await LS(p,pre);ok(tag+' no máximo 3 convocações por dia',shown===3&&st.sqInv.ask.n===3,'abriu '+shown);await ctx.close();
  // 5. aceite (J): entra sozinho quem eu convidei; estranho não
  ({ctx,p}=await open(route,pre,{prog:{squad:{n:'Meu',m:[],won:{}},sqInv:{seen:{},sent:{gabi:'2026-11-25T09:00:00.000Z'}}},rows:[['J','Gabi','Teste','Meu',FRESH],['J','Intruso','Teste','Meu',FRESH]]}));
  await p.waitForTimeout(1500);st=await LS(p,pre);
  ok(tag+' quem eu convidei entra sozinho no esquadrão',st.squad.m.includes('Gabi'),JSON.stringify(st.squad));
  ok(tag+' estranho não se força no meu esquadrão',!st.squad.m.includes('Intruso'),JSON.stringify(st.squad));keep(st,tag,'aceite J');await ctx.close();
  // 6. menor de 14: não lê o ranking, não abre convite, não envia nada
  ({ctx,p,errs,posts}=await open(route,pre,{age:'kid',prog:{rank:{on:true,nick:'Teste'}},rows:[['I','Ana','Teste','Lobos',FRESH]]}));
  const kidInv=await waitInv(p);
  ok(tag+' menor de 14: nenhuma convocação',!kidInv);
  ok(tag+' menor de 14: nada enviado ao formulário',!posts.length,posts.join(' ; '));await ctx.close();
}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
