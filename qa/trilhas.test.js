// Trilhas "Editor de Reels" e "Pré-venda responsável" na escada v2.0 (tools/trilhas.js): pedidos da EVA na #22 de 02/12/2026.
// 4 degraus cada, em ordem; quiz com porquê; XP 1 vez (tr:<id>) + Ouro da raridade 1 vez; Lendária só fecha com código cujo
// SHA-256 está no missoes-lendarias.json; sem campo de nome, telefone ou link; 14-17 não vê; nada sorteado; console limpo.
// Rode com: python3 -m http.server 8000 & node qa/trilhas.test.js
const fs=require('fs'),crypto=require('crypto');const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG=age=>({version:3,name:'Teste',startDate:'2026-11-01',profile:age==null?{}:{age},quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true}]});
const LOG={'2026-11-26':[{q:'q1',xp:10}]};
const P=(extra={})=>Object.assign({log:LOG,extra:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'},spent:0},ouroX:{t0:'2026-11-01',d:{},got:{},buy:{},h:[],mig:{d:'2026-11-01',c:0}}},extra);
const H=x=>crypto.createHash('sha256').update(x).digest('hex');
const JS={missoes:[],trilhas:{reels:{codigos_sha256:[H('LOJA2026')]},prevenda:{codigos_sha256:[H('FORNEC88')]}}};
// escada toda aberta (6 tasks fixas feitas), para testar os degraus de cima
const D='2026-11-30',S3={s:{0:D,1:D,2:D},f:D};const BASE={};for(const k of ['desapega','pinion','prolific','userlytics','dataann','outlier'])BASE[k]=S3;
const UP={up:{r:D,e:D,l:D},v2:D,bk:1};
(async()=>{const b=await chromium.launch();
async function shut(p){let t='';for(let i=0;i<8;i++){const x=await p.evaluate(()=>{const m=document.querySelector('.sysmodal');if(!m)return null;const t=m.textContent;const b=m.querySelector('button.go');if(b)b.click();else m.remove();return t;});if(x==null)break;t+=x+' | ';await p.waitForTimeout(120);}return t;}
async function open(route,pre,cfg,prog,o={}){const ctx=await b.newContext({viewport:o.vp||{width:390,height:844},serviceWorkers:'block'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.route('**/missoes-lendarias.json',r=>r.fulfill({contentType:'application/json',body:JSON.stringify(o.json||{missoes:[]})}));
  await p.clock.install({time:new Date('2026-12-02T10:00:00')});await p.goto(U+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.clear();localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');},[cfg,prog,pre]);
  await p.goto(U+route);await p.waitForTimeout(1300);await shut(p);
  await p.evaluate(()=>{const b=document.querySelector('#tabbar [data-go="lenda"]');if(b)b.click();});await p.waitForTimeout(400);
  return {ctx,p,errs};}
const prog=(p,pre)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
const card=id=>'#tpPanel .tpm[data-tp="'+id+'"]';
const openC=(p,id)=>p.evaluate(s=>{const c=document.querySelector(s);if(c)c.open=true;},card(id));
const click=async(p,sel)=>{await p.evaluate(s=>{const e=document.querySelector(s);if(!e)throw new Error('sem '+s);e.click();},sel);await p.waitForTimeout(90);};
const trXP=(g,id)=>Object.values(g.log).flat().filter(e=>e.q==='tr:'+id);
// 0) fonte: nada sorteado, nenhum campo de nome/telefone/link, sem ganho por clique/venda/indicado
const src=fs.readFileSync(__dirname+'/../tools/trilhas.js','utf8');
ok('trilhas sem Math.random, getRandomValues ou baú',!/Math\.random|getRandomValues|bxRnd|bxPick/.test(src));
ok('trilhas sem campo de telefone, e-mail ou link (só o input do código)',!/type="?(tel|email|url)|inputMode="?tel/.test(src)&&(src.match(/createElement|tpEl\("input"/g)||[]).length<=1);
ok('regra escrita: nada por clique, venda, seguidor ou indicado',/Nada por clique, venda, seguidor ou indicado/.test(src));
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']]){const tag=route?'/comecar/':'/';
  // 1) começo: as 2 Regras na Comum, os degraus de cima selados
  let {ctx,p,errs}=await open(route,pre,CFG('adult'),P());
  const vis=await p.$$eval('#tpPanel .tpm[data-tp]',a=>a.map(e=>e.dataset.tp));
  ok(tag+' começo: Regras do Editor e Regras da pré-venda na Comum',vis.includes('rl_regras')&&vis.includes('pr_regras')&&!vis.some(x=>/^(rl|pr)_(?!regras)/.test(x)),vis.join());
  // 2) quiz do Editor: errado não fecha e mostra o porquê; certo fecha com +15 XP e +20 Ouro
  await openC(p,'rl_regras');
  await click(p,card('rl_regras')+' .mcopt[data-q="0"][data-v="1"]');
  ok(tag+' Reels: resposta errada mostra o porquê (direito de imagem)',/Quase.*autorização/.test(await p.textContent(card('rl_regras'))));
  await click(p,card('rl_regras')+' .mcnext');g=await prog(p,pre);
  ok(tag+' Reels: não fecha com erro',!(g.tp&&g.tp.rl_regras&&g.tp.rl_regras.f));
  for(const [q,v] of [[0,0],[1,0],[2,1]])await click(p,card('rl_regras')+' .mcopt[data-q="'+q+'"][data-v="'+v+'"]');
  await click(p,card('rl_regras')+' .mcnext');await p.waitForTimeout(200);let pop=await shut(p);var g=await prog(p,pre);
  ok(tag+' Reels Regras: feita, +15 XP (1 vez) e +20 Ouro',!!g.tp.rl_regras.f&&trXP(g,'rl_regras').length===1&&trXP(g,'rl_regras')[0].xp===15&&g.ouro===20,JSON.stringify([g.ouro,trXP(g,'rl_regras')]));
  // 3) quiz da pré-venda: CDC art. 49
  await openC(p,'pr_regras');
  ok(tag+' Pré-venda: regras citam prazo escrito, 7 dias e produto original',await p.evaluate(s=>{const t=document.querySelector(s).textContent;return /por escrito/.test(t)&&/7 dias/.test(t)&&/original/.test(t);},card('pr_regras')));
  for(const [q,v] of [[0,0],[1,1],[2,0]])await click(p,card('pr_regras')+' .mcopt[data-q="'+q+'"][data-v="'+v+'"]');
  ok(tag+' Pré-venda: porquê cita o CDC art. 49',/CDC, art\. 49/.test(await p.textContent(card('pr_regras'))));
  await click(p,card('pr_regras')+' .mcnext');await p.waitForTimeout(200);await shut(p);g=await prog(p,pre);
  ok(tag+' Pré-venda Regras: feita, +15 XP, +20 Ouro (40 no total)',!!g.tp.pr_regras.f&&trXP(g,'pr_regras').length===1&&g.ouro===40,JSON.stringify(g.ouro));
  ok(tag+' 2 Regras abrem as Raras (contam como Comuns feitas)',!!(await p.locator('#tpPanel .ldtier.t-r .tpm[data-tp]').count()));
  ok(tag+' console limpo (quiz)',errs.length===0,errs.join(' | '));await ctx.close();
  // 4) Raras e Épicas: lista de 5 (só contador), Reel de 15 s com roteiro, portfólio de 3, 1º lote
  ({ctx,p,errs}=await open(route,pre,CFG('adult'),P({tp:Object.assign({},BASE,{rl_regras:{s:{0:D},f:D},pr_regras:{s:{0:D},f:D}}),ld:UP})));
  await openC(p,'pr_lista');
  ok(tag+' Lista de 5: sem campo de nome ou telefone',!(await p.locator(card('pr_lista')+' input').count())&&/sem nome, sem telefone/.test(await p.textContent(card('pr_lista'))));
  for(let i=0;i<4;i++)await click(p,card('pr_lista')+' .trplus');
  await click(p,card('pr_lista')+' .trminus');g=await prog(p,pre);
  ok(tag+' Lista: conta e desfaz (3 de 5), ainda não feita',g.tp.pr_lista.n===3&&!g.tp.pr_lista.f,JSON.stringify(g.tp.pr_lista));
  for(let i=0;i<2;i++)await click(p,card('pr_lista')+' .trplus');await p.waitForTimeout(200);await shut(p);g=await prog(p,pre);
  ok(tag+' Lista: 5 de 5 fecha a Rara (+35 Ouro, +25 XP)',!!g.tp.pr_lista.f&&trXP(g,'pr_lista')[0].xp===25&&g.ouroX.got['tp:pr_lista'],JSON.stringify(g.tp.pr_lista));
  await openC(p,'rl_reel');
  ok(tag+' Reel de 15 s: roteiro-modelo com gancho, mostra e chamada',/GANCHO[\s\S]*MOSTRA[\s\S]*CHAMADA/.test(await p.textContent(card('rl_reel')+' .trroteiro')));
  for(let i=0;i<3;i++)await click(p,card('rl_reel')+' .trc[data-i="'+i+'"]');
  await click(p,card('rl_reel')+' .mcnext');await p.waitForTimeout(200);await shut(p);g=await prog(p,pre);
  ok(tag+' Reel de 15 s: 3 passos + Pronto fecham a Rara',!!g.tp.rl_reel.f&&Object.keys(g.tp.rl_reel.c).length===3);
  await openC(p,'rl_port');
  ok(tag+' Portfólio: não pede o link',!(await p.locator(card('rl_port')+' input').count()));
  for(let i=0;i<3;i++){await click(p,card('rl_port')+' .trplus');await shut(p);}g=await prog(p,pre);
  ok(tag+' Portfólio de 3 Reels: 3 marcados fecham a Épica (+40 XP)',!!g.tp.rl_port.f&&trXP(g,'rl_port')[0].xp===40);
  await openC(p,'pr_lote');for(let i=0;i<3;i++)await click(p,card('pr_lote')+' .trc[data-i="'+i+'"]');
  await click(p,card('pr_lote')+' .mcnext');await p.waitForTimeout(200);await shut(p);g=await prog(p,pre);
  ok(tag+' 1º lote: 3 passos (prazo escrito, Pix no banco, entrega) fecham a Épica',!!g.tp.pr_lote.f);
  // 5) Lendária sem código cadastrado: mostra o caminho, não fecha, sem campo
  await openC(p,'pr_tres');
  ok(tag+' Lendária sem código no JSON: sem campo e com aviso',!(await p.locator(card('pr_tres')+' .tpcod').count())&&/Ainda não há parceiro com código/.test(await p.textContent(card('pr_tres'))));
  ok(tag+' console limpo (degraus)',errs.length===0,errs.join(' | '));await ctx.close();
  // 6) Lendárias com código: só depois dos passos; código errado não fecha; certo fecha com +100 Ouro e +60 XP
  const T4=Object.assign({},BASE);for(const k of ['rl_regras','rl_reel','rl_port','pr_regras','pr_lista','pr_lote'])T4[k]={s:{0:D},f:D};
  ({ctx,p,errs}=await open(route,pre,CFG('adult'),P({tp:T4,ld:UP}),{json:JS}));
  await openC(p,'pr_tres');
  ok(tag+' Pré-venda Lendária: código travado até 3 lotes + sem devolução',await p.evaluate(s=>{const i=document.querySelector(s+' .tpcod input');return !!i&&i.disabled;},card('pr_tres')));
  for(let i=0;i<3;i++)await click(p,card('pr_tres')+' .trplus');await click(p,card('pr_tres')+' .trc[data-i="0"]');
  g=await prog(p,pre);ok(tag+' 3 lotes contados não fecham sozinhos (falta o código)',g.tp.pr_tres.n===3&&!g.tp.pr_tres.f);
  await p.evaluate(s=>{const f=document.querySelector(s+' .tpcod');f.querySelector('input').value='LOJA2026';f.requestSubmit();},card('pr_tres'));await p.waitForTimeout(300);
  g=await prog(p,pre);ok(tag+' código de outra trilha não fecha a Pré-venda',!g.tp.pr_tres.f);
  await p.evaluate(s=>{const f=document.querySelector(s+' .tpcod');f.querySelector('input').value='fornec88';f.requestSubmit();},card('pr_tres'));await p.waitForTimeout(400);await shut(p);
  g=await prog(p,pre);ok(tag+' código certo fecha a Pré-venda Lendária (+100 Ouro, +60 XP)',!!g.tp.pr_tres.f&&g.ouroX.got['tp:pr_tres']&&trXP(g,'pr_tres')[0].xp===60,JSON.stringify(g.tp.pr_tres));
  await openC(p,'rl_pago');for(let i=0;i<3;i++)await click(p,card('rl_pago')+' .trc[data-i="'+i+'"]');
  await p.evaluate(s=>{const f=document.querySelector(s+' .tpcod');f.querySelector('input').value='LOJA2026';f.requestSubmit();},card('rl_pago'));await p.waitForTimeout(400);await shut(p);
  g=await prog(p,pre);ok(tag+' Reel pago: 3 passos + código do comércio fecham a Lendária',!!g.tp.rl_pago.f);
  ok(tag+' nenhum código salvo no aparelho (só o "feito")',!JSON.stringify(g).includes('LOJA2026')&&!JSON.stringify(g).includes('FORNEC88'));
  ok(tag+' Ouro 1 vez: reabrir não paga de novo',(()=>{const n=Object.keys(g.ouroX.got).filter(k=>/^tp:(rl|pr)_/.test(k)).length;return n===2;})());
  ok(tag+' console limpo (Lendárias)',errs.length===0,errs.join(' | '));await ctx.close();
  // 7) 14-17: não vê nenhuma das trilhas
  ({ctx,p,errs}=await open(route,pre,CFG('teen'),P()));
  ok(tag+' 14-17: sem Editor de Reels nem Pré-venda',!(await p.locator('#tpPanel [data-tp^="rl_"],#tpPanel [data-tp^="pr_"]').count())&&!/Editor de Reels|Pré-venda/.test(await p.evaluate(()=>document.body.innerText)));
  await ctx.close();
  // 8) desktop sem rolagem lateral, com as trilhas abertas
  ({ctx,p,errs}=await open(route,pre,CFG('adult'),P({tp:T4,ld:UP}),{vp:{width:1280,height:900},json:JS}));
  await openC(p,'rl_pago');await openC(p,'pr_tres');
  ok(tag+' desktop: sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await ctx.close();
  ({ctx,p,errs}=await open(route,pre,CFG('adult'),P({tp:T4,ld:UP}),{json:JS}));
  await openC(p,'rl_pago');await openC(p,'pr_tres');
  ok(tag+' celular 390: sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await ctx.close();
}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL'));console.log(`\n${R.length-f.length}/${R.length} passaram`);process.exit(f.length?1:0);})();
