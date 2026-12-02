// Provas Lendárias 14+ (tools/provas.*; v2.0 = Trilha Ouro na escada Comum → Rara → Épica → Lendária, 21 provas): antes 15 provas (desenho, estudo, corpo), aba Lendárias também para 14-17
// só com as Provas (nada de dinheiro, link, Carteira ou Pix), até 13 e "sem idade" no /comecar/ = some; desenho em ordem 1 por dia;
// Ouro 1x por prova e nunca cortado pelo teto do dia; contagem por dias com rodada que recomeça; "Senti dor, parei" conta o dia;
// 18+ vê as Provas dentro das Tasks Lendárias; só adiciona prog.pv; raiz e /comecar/; 390x844 sem rolagem lateral; reduce-motion.
// Rode com: python3 -m http.server 8000 & node qa/provas.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG=age=>({version:3,name:'Teste',startDate:'2026-11-01',profile:age==null?{}:{age},quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true}]});
const MISSAO={'2026-11-26':[{q:'q1',xp:10}]};
const OX=(d={})=>({t0:'2026-11-01',d,got:{},buy:{},h:[],mig:{d:'2026-11-01',c:0}});
const P=(extra={})=>Object.assign({log:MISSAO,extra:{},velho:'fica',tp:{desapega:{s:{0:'2026-11-20'}}},rpg:{cls:{id:'mago',style:'fant',name:'Mago'},spent:0},ouroX:OX()},extra);
const LS=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
(async()=>{const b=await chromium.launch();
async function open(route,pre,cfg,prog,o={}){const ctx=await b.newContext({viewport:o.vp||{width:390,height:844},reducedMotion:o.rm||'no-preference'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.clock.install({time:new Date(o.t||'2026-11-27T10:00:00')});await p.goto(U+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');},[cfg,prog,pre]);
  await p.goto(U+route);await p.waitForTimeout(1300);await shut(p);
  if(o.tab!==false){await p.evaluate(()=>{const b=document.querySelector('#tabbar [data-go="lenda"]');if(b)b.click();});await p.waitForTimeout(300);}
  return {ctx,p,errs};}
async function shut(p){let t='';for(let i=0;i<8;i++){const x=await p.evaluate(()=>{const m=document.querySelector('.sysmodal');if(!m)return null;const t=m.textContent;const b=m.querySelector('button.go');if(b)b.click();else m.remove();return t;});if(x==null)break;t+=x+' | ';await p.waitForTimeout(150);}return t;}
const tabOn=p=>p.evaluate(()=>{const b=document.querySelector('#tabbar [data-go="lenda"]');return !!b&&!b.hidden&&b.getClientRects().length>0;});
const card=(p,id)=>'#tpPanel [data-pv="'+id+'"]';
async function abre(p,id){await p.evaluate(s=>{const c=document.querySelector(s);if(c&&c.tagName==='DETAILS')c.open=true;},card(p,id));await p.waitForTimeout(80);}
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']]){const tag=route?'/comecar/':'/';
  // até 13 (e sem idade no /comecar/): nada
  for(const [nm,age] of [['até 13','kid']].concat(route?[['sem idade','__none__']]:[])){
    const {ctx,p}=await open(route,pre,CFG(age==='__none__'?null:age),P());
    ok(tag+' '+nm+': sem aba Lendárias e sem Provas',!(await tabOn(p))&&!(await p.locator('#pvSec,.pvsolo').count()));await ctx.close();}
  // 14-17 sem missão: aba trancada com mistério, sem dinheiro
  let {ctx,p,errs}=await open(route,pre,CFG('teen'),P({log:{}}));
  ok(tag+' 14-17 sem missão: aba aparece trancada (21 provas)',await tabOn(p)&&await p.evaluate(()=>{const v=document.querySelector('#tpPanel.pvsolo .tpvault');return !!v&&/21 provas lendárias/.test(v.textContent)&&/14\+ confirmado/.test(v.textContent)&&!document.querySelector('#tpPanel .pvm');}));
  await ctx.close();
  // 14-17 com 1 missão: só as Provas, nenhuma palavra de dinheiro
  ({ctx,p,errs}=await open(route,pre,CFG('teen'),P()));
  ok(tag+' 14-17: aba abre só com as Provas',await tabOn(p)&&await p.evaluate(()=>document.body.dataset.tab==='lenda'&&!!document.querySelector('#tpPanel.pvsolo #pvSec')&&document.querySelectorAll('#tpPanel .ldtier').length===4));
  let txt=await p.textContent('#tpPanel');
  ok(tag+' 14-17: sem dinheiro, Pix, saque, Carteira ou link',!/R\$|Pix|saque|sacar|Carteira|pagam|dinheiro de verdade|cashback/i.test(txt)&&!(await p.locator('#tpPanel a,#tpPanel .tpm[data-tp],#tpPanel .tpwallet,#tpPanel input').count()),txt.slice(0,200));
  ok(tag+' 14-17: sem linha de Tasks que pagam em Hoje',await p.evaluate(()=>{const l=document.getElementById('tpLine');return !l||l.hidden;}));
  ok(tag+' Comuns: 3 provas à vista e as outras 18 seladas',await p.evaluate(()=>[...document.querySelectorAll('#tpPanel details.pvm')].map(e=>e.dataset.pv).join()==='o_mao,r_quarto,r_cama'&&document.querySelectorAll('#tpPanel .tpseal').length===18));
  ok(tag+' selada não mostra o próprio nome',await p.evaluate(()=>[...document.querySelectorAll('#tpPanel .tpseal')].every(s=>/\?\?\?/.test(s.textContent)&&!/Escala|Quarto|Fuga|2050/.test(s.textContent))));
  ok(tag+' aviso: prova sem rosto e fica no aparelho',/sem rosto, mão, documento ou endereço/.test(txt)&&/o app só marca o check/.test(txt));
  await abre(p,'o_mao');
  for(let i=0;i<2;i++){await p.click(card(p,'o_mao')+' .pvbtn[data-i="'+i+'"]');await p.waitForTimeout(120);}
  let st=await LS(p,pre+'-prog');ok(tag+' 2 de 3 passos: sem Ouro',!(st.ouro>0)&&Object.keys(st.pv.o_mao.s).length===2&&!st.pv.o_mao.f);
  await p.click(card(p,'o_mao')+' .pvbtn[data-i="2"]');await p.waitForTimeout(250);
  const pop=await shut(p);st=await LS(p,pre+'-prog');
  ok(tag+' 3º passo: +20 Ouro (Comum) uma vez e janela do Sistema',st.ouro===20&&st.ouroX.got['pv:o_mao']==='2026-11-27'&&st.pv.o_mao.f==='2026-11-27'&&/PROVA LENDÁRIA CONCLUÍDA/.test(pop),JSON.stringify(st.pv.o_mao)+' '+st.ouro+' '+pop);
  ok(tag+' Escala Mestre (Rara) segue selada com 1 Comum',!(await p.locator(card(p,'o_escala')).count()));
  await abre(p,'o_mao');await p.click(card(p,'o_mao')+' .pvbtn[data-i="2"]');await p.waitForTimeout(120);await p.click(card(p,'o_mao')+' .pvbtn[data-i="2"]');await p.waitForTimeout(200);await shut(p);
  st=await LS(p,pre+'-prog');ok(tag+' desmarcar e marcar de novo não dá Ouro de novo',st.ouro===20);
  await abre(p,'r_quarto');for(let i=0;i<3;i++){await p.click(card(p,'r_quarto')+' .pvbtn[data-i="'+i+'"]');await p.waitForTimeout(120);}const up=await shut(p);
  ok(tag+' 2ª Comum abre as Raras com cena; Escala Mestre abre só amanhã (1 desenho em escala por dia)',/RARIDADE DESBLOQUEADA/.test(up)&&/Abre amanhã/.test(await p.textContent(card(p,'o_escala'))),up);
  ok(tag+' dados antigos intactos (só adiciona prog.pv)',st.velho==='fica'&&st.tp&&st.tp.desapega.s[0]==='2026-11-20'&&st.log['2026-11-26'].length===1);
  // Corpo: aviso fixo, check-in 1x por dia, dor conta o dia
  txt=await p.textContent('#tpPanel');
  ok(tag+' Corpo: aviso de água e lugar movimentado, sem ranking',/Leve água/.test(txt)&&/lugar movimentado/.test(txt)&&/Sem ranking/.test(txt));
  await abre(p,'r_cama');await p.click(card(p,'r_cama')+' .pvgo');await p.waitForTimeout(200);await shut(p);
  st=await LS(p,pre+'-prog');ok(tag+' Comandante da Manhã: 1 de 7 e o botão some até amanhã',st.pv.r_cama.c['2026-11-27']===1&&st.pv.r_cama.r==='2026-11-27'&&!(await p.locator(card(p,'r_cama')+' .pvgo').count())&&/1\/7/.test(await p.textContent(card(p,'r_cama')+' summary')));
  await p.click(card(p,'r_cama')+' .pvundo');await p.waitForTimeout(150);st=await LS(p,pre+'-prog');
  ok(tag+' Desfazer hoje tira o dia',!st.pv.r_cama.c['2026-11-27']&&!st.pv.r_cama.r);
  ok(tag+' Comandante e Água em dia sem botão de dor e sem dado de saúde',await p.evaluate(()=>['r_cama','r_agua'].every(id=>!document.querySelector('#tpPanel [data-pv="'+id+'"] .pvdor')))&&!(await p.locator('#tpPanel input,#tpPanel select,#tpPanel textarea').count()));
  ok(tag+' 390px sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
  ok(tag+' alvos de toque de 44px',await p.evaluate(()=>[...document.querySelectorAll('#tpPanel .pvchip,#tpPanel .pvgo,#tpPanel .pvdor,#tpPanel .pvt')].filter(e=>e.getClientRects().length).every(e=>e.getBoundingClientRect().height>=44)));
  ok(tag+' console limpo (14-17)',errs.length===0,errs.join(' | '));
  const saved=await LS(p,pre+'-prog');await ctx.close();
  // dia seguinte: a 2ª prova de desenho abre
  ({ctx,p,errs}=await open(route,pre,CFG('teen'),saved,{t:'2026-11-28T09:00:00'}));
  ok(tag+' no dia seguinte a Escala Mestre abre',await p.evaluate(()=>!!document.querySelector('#tpPanel details[data-pv="o_escala"]')));await ctx.close();
  // contagem: rodada que fecha, rodada vencida, corrente de 3 semanas
  const PV={r_forja:{c:{'2026-11-24':1,'2026-11-25':1},r:'2026-11-24'},r_passos:{c:{'2026-11-10':1},r:'2026-11-10'},
    r_corrente:{c:{'2026-11-09':1,'2026-11-10':1,'2026-11-11':1,'2026-11-12':1,'2026-11-13':1,'2026-11-16':1,'2026-11-17':1,'2026-11-18':1,'2026-11-19':1,'2026-11-20':1,'2026-11-23':1,'2026-11-24':1,'2026-11-25':1,'2026-11-26':1},r:'2026-11-09'}};
  ({ctx,p,errs}=await open(route,pre,CFG('teen'),P({pv:PV})));
  ok(tag+' rodada vencida: avisa sem culpa',/A rodada passou\. Sem problema/.test(await p.textContent(card(p,'r_passos'))));
  await abre(p,'r_forja');await p.click(card(p,'r_forja')+' .pvgo');await p.waitForTimeout(250);await shut(p);st=await LS(p,pre+'-prog');
  ok(tag+' progresso antigo abre a raridade; 3º treino em 7 dias fecha a Forja de Ferro (Épica): +60 Ouro',st.pv.r_forja.f==='2026-11-27'&&st.ouro===60,JSON.stringify(st.pv.r_forja)+' '+st.ouro);
  await abre(p,'r_passos');await p.click(card(p,'r_passos')+' .pvgo');await p.waitForTimeout(250);await shut(p);st=await LS(p,pre+'-prog');
  ok(tag+' rodada vencida recomeça no toque, sem apagar o histórico',st.pv.r_passos.r==='2026-11-27'&&st.pv.r_passos.c['2026-11-10']===1&&!st.pv.r_passos.f&&/1\/5/.test(await p.textContent(card(p,'r_passos')+' summary')));
  await abre(p,'r_corrente');ok(tag+' corrente: semana 3, folgas explicadas',/Semana 3: até 2 folgas não quebram/.test(await p.textContent(card(p,'r_corrente'))));
  await p.click(card(p,'r_corrente')+' .pvgo');await p.waitForTimeout(250);await shut(p);st=await LS(p,pre+'-prog');
  ok(tag+' Corrente Inquebrável (Lendária): 5 dias em cada uma das 3 semanas fecha, +100',st.pv.r_corrente.f==='2026-11-27'&&st.ouro===160&&!!st.ouroX.got['pv:r_corrente'],st.ouro+' '+JSON.stringify(st.ouroX.d));
  await abre(p,'r_noite');ok(tag+' Guardião da Noite sem botão de dor',!(await p.locator(card(p,'r_noite')+' .pvdor').count()));
  await ctx.close();
  ({ctx,p,errs}=await open(route,pre,CFG('teen'),P({pv:{r_passos:{c:{'2026-11-26':1},r:'2026-11-26'}}})));
  await abre(p,'r_passos');await p.click(card(p,'r_passos')+' .pvdor');await p.waitForTimeout(250);const dor=await shut(p);st=await LS(p,pre+'-prog');
  ok(tag+' Senti dor, parei: conta o dia e manda procurar um profissional',st.pv.r_passos.c['2026-11-27']==='d'&&/profissional de saúde se a dor continuar/.test(dor),dor);await ctx.close();
  // teto do dia cheio: Ouro não é cortado, entra inteiro no dia seguinte
  ({ctx,p,errs}=await open(route,pre,CFG('teen'),P({ouro:190,ouroX:OX({'2026-11-27':190})})));await abre(p,'o_mao');
  for(let i=0;i<3;i++){await p.click(card(p,'o_mao')+' .pvbtn[data-i="'+i+'"]');await p.waitForTimeout(120);}
  const capPop=await shut(p);st=await LS(p,pre+'-prog');
  ok(tag+' teto cheio: prova concluída e Ouro guardado para amanhã',st.pv.o_mao.f==='2026-11-27'&&st.ouro===190&&!st.ouroX.got['pv:o_mao']&&/entram inteiros amanhã/.test(capPop),st.ouro+' '+capPop);
  const s2=st;await ctx.close();
  ({ctx,p,errs}=await open(route,pre,CFG('teen'),s2,{t:'2026-11-28T09:00:00'}));await p.waitForTimeout(300);st=await LS(p,pre+'-prog');
  ok(tag+' no dia seguinte os 20 entram inteiros',st.ouro===210&&st.ouroX.got['pv:o_mao']==='2026-11-28',st.ouro);await ctx.close();
  // 18+: Provas dentro das Tasks Lendárias, sem mexer nas tasks que pagam
  ({ctx,p,errs}=await open(route,pre,CFG('adult'),P(),{rm:'reduce'}));
  ok(tag+' 18+: Trilha Renda primeiro, sem Provas misturadas',!(await p.locator('#pvSec').count())&&(await p.locator('#tpPanel .tpm[data-tp]').count())===4);
  await p.click('#tpPanel .ldtr[data-trail="ouro"]');await p.waitForTimeout(250);
  ok(tag+' 18+ Trilha Ouro: Provas dentro do painel, sem tasks que pagam',!!(await p.locator('#tpPanel #pvSec').count())&&!(await p.locator('#tpPanel.pvsolo,#tpPanel .tpm[data-tp]').count()));
  await abre(p,'o_mao');
  for(let i=0;i<3;i++){await p.click(card(p,'o_mao')+' .pvbtn[data-i="'+i+'"]');await p.waitForTimeout(120);}await shut(p);st=await LS(p,pre+'-prog');
  ok(tag+' 18+ Mão Firme: +20 Ouro',st.pv.o_mao.f==='2026-11-27'&&st.ouro===20,st.ouro);
  ok(tag+' reduce-motion: nada pulsando nas Provas',await p.evaluate(()=>[...document.querySelectorAll('#pvSec *')].every(e=>getComputedStyle(e).animationName==='none')));
  ok(tag+' console limpo (18+)',errs.length===0,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));process.exit(R.some(x=>x.startsWith('FAIL'))?1:0);})();
