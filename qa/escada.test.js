// Escada v2.0 das Tasks Lendárias (tools/escada.js, tasks.js, mercador.js, provas.js): spec da EVA na #22 (7333765710 e 7333870004).
// Regra 2/2/2, compra não abre raridade, menor de 18 não vê Trilha Renda nem texto de saque, nenhuma recompensa aleatória,
// migração preserva XP e Ouro (com backup), Mercador em 4 degraus, código do comércio local, chama da semana e 1º real.
// Rode com: python3 -m http.server 8000 & node qa/escada.test.js
const fs=require('fs');const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG=age=>({version:3,name:'Teste',startDate:'2026-11-01',profile:age==null?{}:{age},quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true}]});
const LOG={'2026-11-26':[{q:'q1',xp:10}]};
const P=(extra={})=>Object.assign({log:LOG,extra:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'},spent:0},ouroX:{t0:'2026-11-01',d:{},got:{},buy:{},h:[],mig:{d:'2026-11-01',c:0}}},extra);
// comércio local de teste: código "PADARIA7" (só o SHA-256 vai no JSON)
const LOCAL={missoes:[{id:'padaria',local:true,parceiro:'Padaria Teste',titulo:'Cartaz da vitrine',ganho:'R$ 30 por Pix do comércio',passos:['Combinar o cartaz com o dono.','Fazer o cartaz.','Entregar e pegar o código.'],link:'https://example.com/',codigo_sha256:require('crypto').createHash('sha256').update('PADARIA7').digest('hex')}]};
(async()=>{const b=await chromium.launch();
async function open(route,pre,cfg,prog,o={}){const ctx=await b.newContext({viewport:o.vp||{width:390,height:844},reducedMotion:o.rm||'no-preference'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  if(o.json)await p.route('**/missoes-lendarias.json',r=>r.fulfill({contentType:'application/json',body:JSON.stringify(o.json)}));
  await p.clock.install({time:new Date(o.now||'2026-12-02T10:00:00')});await p.goto(U+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');},[cfg,prog,pre]);
  await p.goto(U+route);await p.waitForTimeout(1300);const pops=await shut(p);
  await p.evaluate(()=>{const b=document.querySelector('#tabbar [data-go="lenda"]');if(b)b.click();});await p.waitForTimeout(300);
  return {ctx,p,errs,pops};}
async function shut(p){let t='';for(let i=0;i<8;i++){const x=await p.evaluate(()=>{const m=document.querySelector('.sysmodal');if(!m)return null;const t=m.textContent;const b=m.querySelector('button.go');if(b)b.click();else m.remove();return t;});if(x==null)break;t+=x+' | ';await p.waitForTimeout(120);}return t;}
const prog=(p,pre)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
const ids=p=>p.$$eval('#tpPanel .tpm[data-tp]',a=>a.map(e=>e.dataset.tp));
const open3=async(p,id)=>{for(let i=0;i<3;i++){await p.evaluate(([id,i])=>{const c=document.querySelector('#tpPanel .tpm[data-tp="'+id+'"]');c.open=true;c.querySelectorAll('.tpbtn')[i].click();},[id,i]);await p.waitForTimeout(80);}return shut(p);};
// 0) nada sorteado: o código da escada não usa aleatório, e as molduras da subida nunca entram no baú (6º campo)
const src=['escada.js','mercador.js'].map(f=>fs.readFileSync(__dirname+'/../tools/'+f,'utf8')).join('\n');
ok('escada e Mercador sem Math.random, getRandomValues ou bxRnd',!/Math\.random|getRandomValues|bxRnd|bxPick/.test(src));
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']]){const tag=route?'/comecar/':'/';
  // 1) começo: só Comuns abertas, card do próximo andar, selos coloridos
  let {ctx,p,errs}=await open(route,pre,CFG('adult'),P());
  ok(tag+' começo: só Comuns à vista (3 + Mercador + Reels + Pré-venda), resto selado por raridade',JSON.stringify(await ids(p))===JSON.stringify(['desapega','m_regras','rl_regras','pr_regras','pinion','yougov'])&&(await p.locator('#tpPanel .ldtier.t-r .tpseal').count())===10&&(await p.locator('#tpPanel .ldtier.t-e .tpseal').count())===7);
  ok(tag+' próximo andar: "Faltam 2 Comuns para abrir as RARAS" com barra',await p.evaluate(()=>{const f=document.querySelector('#tpPanel .ldfloor');return !!f&&/Faltam 2 Comuns para abrir as RARAS/.test(f.textContent)&&!!f.querySelector('[role=progressbar]');}));
  ok(tag+' só o próximo selo da Comum pulsa',(await p.locator('#tpPanel .tpseal.nx').count())===1&&(await p.locator('#tpPanel .ldtier.t-c .tpseal.nx').count())===1);
  ok(tag+' Ouro por raridade: 20/35/60/100 no cabeçalho',await p.evaluate(()=>[...document.querySelectorAll('#tpPanel .ldtn')].map(e=>e.textContent.match(/\d+/)[0]).join()==='20,35,60,100'));
  // 2) 1 Comum: ainda fechada; 2 Comuns: Raras abrem com cena e recompensa fixa
  await open3(p,'desapega');
  ok(tag+' 1 Comum feita: Raras seguem fechadas, falta 1',await p.evaluate(()=>/Falta 1 Comum para abrir as RARAS/.test(document.querySelector('#tpPanel .ldfloor').textContent))&&!(await p.locator('#tpPanel .ldtier.t-r .tpm[data-tp]').count()));
  const pop=await open3(p,'pinion');
  ok(tag+' 2 Comuns: cena de RARIDADE DESBLOQUEADA com título Explorador',/RARIDADE DESBLOQUEADA/.test(pop)&&/Explorador/.test(pop),pop);
  ok(tag+' Raras abertas: 3 à vista + degraus do Mercador, Reels e Pré-venda (trancados até as Regras)',(await p.locator('#tpPanel .ldtier.t-r .tpm[data-tp]').count())===6&&/Conclua antes: Mercador · Regras do Mercador/.test(await p.textContent('#tpPanel .tpm[data-tp="m_conta"]')));
  let g=await prog(p,pre);
  ok(tag+' recompensa fixa entregue: título e moldura do Explorador, Ouro 20+20',g.chest.titles.some(t=>t.id==='ld_t_exp')&&g.chest.frames.includes('ld_f_exp')&&g.ouro===40&&!!g.ld.up.r,JSON.stringify([g.ouro,g.ld]));
  ok(tag+' Chama da semana acesa',/Chama da semana acesa/.test(await p.textContent('#tpPanel .ldflame')));
  // 3) Mercador: quiz → +15 XP e +20 Ouro, uma vez
  await p.evaluate(()=>{const c=document.querySelector('#tpPanel .tpm[data-tp="m_regras"]');c.open=true;});
  for(const [q,v] of [[0,0],[1,0],[2,1]]){await p.evaluate(([q,v])=>document.querySelector('#tpPanel .tpm[data-tp="m_regras"] .mcopt[data-q="'+q+'"][data-v="'+v+'"]').click(),[q,v]);await p.waitForTimeout(60);}
  await p.evaluate(()=>document.querySelector('#tpPanel .tpm[data-tp="m_regras"] .mcnext').click());await p.waitForTimeout(200);await shut(p);
  g=await prog(p,pre);const mx=Object.values(g.log).flat().filter(e=>e.q==='mc:m_regras');
  ok(tag+' Mercador Regras: feito, +15 XP (1 vez) e +20 Ouro',!!g.tp.m_regras.f&&mx.length===1&&mx[0].xp===15&&g.ouro===60,JSON.stringify([g.ouro,mx]));
  ok(tag+' Mercador Conta destrava depois das Regras, sem campo de ID ou senha',await p.evaluate(()=>{const c=document.querySelector('#tpPanel .tpm[data-tp="m_conta"]');return !!c.querySelector('.mcnext')&&!c.querySelector('input')&&/Publicidade/.test(c.textContent);}));
  // 4) "Já tenho conta" conta como feita, mas a task precisa estar à vista
  await p.evaluate(()=>{const c=document.querySelector('#tpPanel .tpm[data-tp="prolific"]');c.open=true;c.querySelector('.tpjat').click();});await p.waitForTimeout(200);await shut(p);
  g=await prog(p,pre);ok(tag+' "Já tenho conta" marca a task como feita (+35 Ouro)',!!g.tp.prolific.f&&g.tp.prolific.ja===1&&g.ouro===95,JSON.stringify(g.ouro));
  ok(tag+' console limpo',errs.length===0,errs.join(' | '));await ctx.close();
  // 5) compra não abre raridade e não dá Ouro (task começada fica à vista)
  ({ctx,p,errs}=await open(route,pre,CFG('adult'),P({tp:{desapega:{s:{0:'2026-11-30',1:'2026-11-30',2:'2026-11-30'},f:'2026-11-30'},yougov:{s:{0:'2026-11-30'}},cashback:{s:{0:'2026-11-30',1:'2026-11-30'}}}})));
  ok(tag+' task começada fica à vista (cashback)',(await ids(p)).includes('cashback'));
  await p.evaluate(()=>{const c=document.querySelector('#tpPanel .tpm[data-tp="cashback"]');c.open=true;c.querySelectorAll('.tpbtn')[2].click();});await p.waitForTimeout(200);const cp=await shut(p);
  g=await prog(p,pre);
  ok(tag+' compra (cashback) concluída: 0 Ouro e Raras seguem fechadas',!!g.tp.cashback.f&&!(g.ouroX.got||{})['tp:cashback']&&!(await p.locator('#tpPanel .ldtier.t-r .tpm[data-tp]').count())&&/Falta 1 Comum/.test(await p.textContent('#tpPanel .ldfloor'))&&/Compra não conta/.test(cp),cp);
  ok(tag+' console limpo (compra)',errs.length===0,errs.join(' | '));await ctx.close();
  // 6) migração: progresso antigo numa Épica abre tudo até ela, sem perder XP nem Ouro, com backup e sem cena
  const OLD=P({ouro:500,ouroX:{t0:'2026-11-01',d:{},got:{'tp:stock':'2026-11-20','tp:desapega':'2026-11-20'},buy:{},h:[],mig:{d:'2026-11-01',c:0}},log:Object.assign({},LOG,{'2026-11-20':[{q:'q1',xp:10},{q:'ach:x',xp:40}]}),tp:{desapega:{s:{0:'2026-11-20',1:'2026-11-20',2:'2026-11-20'},f:'2026-11-20'},stock:{s:{0:'2026-11-20',1:'2026-11-20',2:'2026-11-20'},f:'2026-11-20'},afiliado:{s:{0:'2026-11-21'}}},tpwal:'2026-11-20',lend:{x:1}});
  let pops;({ctx,p,errs,pops}=await open(route,pre,CFG('adult'),OLD));
  g=await prog(p,pre);const xp=o=>Object.values(o.log).flat().reduce((a,e)=>a+(+e.xp||0),0);
  ok(tag+' migração: Ouro e XP preservados',g.ouro>=500&&xp(g)>=xp(OLD),JSON.stringify([g.ouro,xp(g),xp(OLD)]));
  ok(tag+' migração: nenhum campo antigo some (tp, tpwal, lend, ouroX.got)',!!g.tp.stock.f&&!!g.tp.desapega.f&&g.tp.afiliado.s[0]==='2026-11-21'&&g.tpwal==='2026-11-20'&&g.lend.x===1&&g.ouroX.got['tp:stock']==='2026-11-20');
  ok(tag+' migração: backup antes em '+pre+'-prog-pretp2',await p.evaluate(k=>{const x=JSON.parse(localStorage.getItem(k)||'null');return !!x&&!!x.tp&&!!x.tp.stock&&!x.ld;},pre+'-prog-pretp2')&&!!g.ld.v2&&g.ld.bk===1);
  ok(tag+' migração: Raras e Épicas abertas pelo que já fez; Afiliado antigo segue à vista',await p.evaluate(()=>!!document.querySelector('#tpPanel .ldtier.t-r .tpm[data-tp]')&&!!document.querySelector('#tpPanel .tpm[data-tp="stock"]')&&!!document.querySelector('#tpPanel .tpm[data-tp="afiliado"]')));
  ok(tag+' migração: título/moldura entregues sem cena',g.chest.titles.some(t=>t.id==='ld_t_vet')&&!/RARIDADE DESBLOQUEADA/.test(pops||''),pops);
  ok(tag+' console limpo (migração)',errs.length===0,errs.join(' | '));
  // 7) 1º real: conquista e card de compartilhar sem valor
  await p.evaluate(()=>{const f=document.querySelector('#tpPanel .tpwallet .tpwf');f.closest('details').open=true;f.querySelector('input').value='12,50';f.querySelector('select.tpwst').value='r';f.requestSubmit();});
  await p.waitForTimeout(800);const p1=await shut(p);g=await prog(p,pre);
  ok(tag+' 1º real: conquista registrada uma vez, sem o valor no texto',!!g.tp1r&&/1º real/.test(p1)&&!/12,50/.test(p1),p1);
  ok(tag+' o texto de compartilhar nunca leva valor',!/R\$|\d+,\d\d/.test(src.match(/const LD_SHARE="([^"]*)"/)[1]));
  await ctx.close();
  // 8) comércio local: Lendária, fecha só com o código certo
  const L4={desapega:1,pinion:1,prolific:1,userlytics:1,dataann:1,outlier:1};const tp={};for(const k in L4)tp[k]={s:{0:'2026-11-30',1:'2026-11-30',2:'2026-11-30'},f:'2026-11-30'};
  ({ctx,p,errs}=await open(route,pre,CFG('adult'),P({tp,ld:{up:{r:'2026-11-30',e:'2026-11-30',l:'2026-11-30'},v2:'2026-11-30',bk:1}}),{json:LOCAL}));
  await p.waitForTimeout(400);await p.click('#tpPanel .tpchip:not([class*="t-"]):not(.ldtr)');await p.waitForTimeout(200);
  ok(tag+' comércio local entra na Lendária (não no bloco de parceiros)',!!(await p.locator('#tpPanel .ldtier.t-l .tpm[data-tp="p_padaria"]').count())&&!(await p.locator('#tpParc').count()));
  await p.evaluate(()=>{const c=document.querySelector('#tpPanel .tpm[data-tp="p_padaria"]');c.open=true;const f=c.querySelector('.tpcod');f.querySelector('input').value='errado';f.requestSubmit();});await p.waitForTimeout(300);
  g=await prog(p,pre);ok(tag+' código errado não fecha',!(g.tp.p_padaria||{}).f);
  await p.evaluate(()=>{const c=document.querySelector('#tpPanel .tpm[data-tp="p_padaria"]');c.open=true;const f=c.querySelector('.tpcod');f.querySelector('input').value='padaria7';f.requestSubmit();});await p.waitForTimeout(400);await shut(p);
  g=await prog(p,pre);ok(tag+' código certo fecha a Lendária (+100 Ouro)',!!g.tp.p_padaria.f&&g.ouroX.got['tp:p_padaria']&&g.ouro===100,JSON.stringify(g.ouro));
  ok(tag+' console limpo (comércio)',errs.length===0,errs.join(' | '));await ctx.close();
  // 9) menor de 18: só a Trilha Ouro, sem saque, Pix, R$ ou Carteira; mesma escada
  ({ctx,p,errs}=await open(route,pre,CFG('teen'),P()));
  const tt=await p.textContent('#tpPanel');
  ok(tag+' 14-17: sem Trilha Renda, sem texto de saque/Pix/R$',!(await p.locator('#tpPanel .tpm[data-tp],#tpPanel .tpwallet,#tpPanel .ldtrail').count())&&!/saque|sacar|Pix|R\$|Carteira|Trilha Renda/i.test(tt),tt.slice(0,200));
  ok(tag+' 14-17: Trilha Ouro com escada (3 Comuns à vista, resto selado)',(await p.locator('#tpPanel .ldtier.t-c .pvm[data-pv]').count())===3&&(await p.locator('#tpPanel .ldtier.t-r .tpseal').count())===5&&/Faltam 2 Comuns/.test(tt));
  ok(tag+' 14-17: Ouro da prova pela raridade (Comum 20)',/Comum · .* · 20 🪙/.test(await p.textContent('#tpPanel .pvm[data-pv="o_mao"] .pvd')));
  for(const id of ['o_mao','r_quarto']){await p.evaluate(id=>{const c=document.querySelector('#tpPanel .pvm[data-pv="'+id+'"]');c.open=true;},id);
    for(let i=0;i<3;i++){await p.evaluate(([id,i])=>document.querySelector('#tpPanel .pvm[data-pv="'+id+'"]').querySelectorAll('.pvbtn')[i].click(),[id,i]);await p.waitForTimeout(80);}}
  const tp2=await shut(p);g=await prog(p,pre);
  ok(tag+' 14-17: 2 Comuns abrem as Raras da Trilha Ouro com cena',/RARIDADE DESBLOQUEADA/.test(tp2)&&(await p.locator('#tpPanel .ldtier.t-r .pvm[data-pv]').count())>=3&&g.ouro===40,tp2);
  ok(tag+' console limpo (14-17)',errs.length===0,errs.join(' | '));await ctx.close();
  // 10) 18+ troca para a Trilha Ouro; até 13 não vê nada
  ({ctx,p,errs}=await open(route,pre,CFG('adult'),P()));
  await p.click('#tpPanel .ldtr[data-trail="ouro"]');await p.waitForTimeout(250);
  ok(tag+' 18+ na Trilha Ouro: provas, sem Carteira',!!(await p.locator('#pvSec .pvm').count())&&!(await p.locator('#tpPanel .tpm[data-tp],#tpPanel .tpwallet,#tpPanel .tpmeta').count()));
  await p.click('#tpPanel .ldtr[data-trail="renda"]');await p.waitForTimeout(250);
  ok(tag+' volta à Trilha Renda',!!(await p.locator('#tpPanel .tpm[data-tp="desapega"]').count())&&!(await p.locator('#pvSec').count()));
  await ctx.close();
  ({ctx,p}=await open(route,pre,CFG('kid'),P()));
  ok(tag+' até 13: sem aba',!(await p.evaluate(()=>{const b=document.querySelector('#tabbar [data-go="lenda"]');return !!b&&!b.hidden;})));await ctx.close();
  // 11) reduce-motion: o selo "próxima" não pulsa
  ({ctx,p}=await open(route,pre,CFG('adult'),P(),{rm:'reduce'}));
  ok(tag+' reduce-motion: selo da próxima sem animação',await p.evaluate(()=>getComputedStyle(document.querySelector('#tpPanel .tpseal.nx')).animationName==='none'));
  await ctx.close();
  // 12) desktop sem rolagem lateral
  ({ctx,p}=await open(route,pre,CFG('adult'),P(),{vp:{width:1280,height:900}}));
  ok(tag+' desktop: sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await ctx.close();
}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL'));console.log(`\n${R.length-f.length}/${R.length} passaram`);process.exit(f.length?1:0);})();
