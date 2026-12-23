// "Ajuste sugerido" depois do Feito (revisão horária 07/12 22h23): a principal que ficou para trás 3+ vezes nos últimos dias
// mostrava o cartão "🔧 AJUSTE SUGERIDO · ficou para trás 5 vezes" no topo da aba Hoje MESMO DEPOIS de feita hoje, ao lado de
// "Missão diária completa": bronca na hora da vitória (regra TDAH: nada de culpa). Antes: o cartão continuava. Agora: some no
// Feito, volta se o Feito for desfeito, e o save não perde nada (nem ganha adiamento: prog.adj fica igual).
// Testa /comecar/ e a raiz em 390x844, sem marca de robô.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/ajuste-feito-hoje.test.js
const {chromium}=require('playwright');const B=process.env.QA_URL||'http://localhost:8000';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+JSON.stringify(x).slice(0,300):''));
const cfg={version:3,name:'Lia',startDate:'2026-11-20',profile:{age:'adult',name:'Lia'},quests:[{id:'q1',title:'Ler 10 páginas',minTitle:'2 páginas',xp:15,stat:'mente',main:true},{id:'q2',title:'Caminhar',minTitle:'5 min',xp:10,stat:'corpo'},{id:'q3',title:'Beber água',xp:5,stat:'corpo'}]};
const PROG={log:{'2026-12-04':[{q:'q2',kind:'full',xp:10,stat:'corpo',bonus:0,t:'x'}],'2026-12-05':[{q:'q2',kind:'full',xp:10,stat:'corpo',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'},cg:1},simple:{off:'2026-12-01'},rank:{on:false,asked:true},friends:{l:[],seen:{}},avAsk:1,campoVelhoQA:{x:1}};
const card=p=>p.evaluate(()=>{const c=document.getElementById('adjCard');return {vis:!!(c&&!c.hidden&&c.getClientRects().length),tx:(document.getElementById('adjText')||{}).textContent||''};});
const calm=async p=>{for(let k=0;k<12;k++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal,.smsheet,.mssheet,.levelup,.fjsheet,.secsheet')].filter(x=>!x.hidden&&x.getClientRects().length).pop();if(!m)return 0;
  const b=m.querySelector('[data-esc]')||m.querySelector('.smx')||m.querySelector('button.go')||[...m.querySelectorAll('button')].pop();if(b)b.click();return 1;});if(!n)break;await p.clock.runFor(700);}};
async function run(b,tag,url,pre){
  const ctx=await b.newContext({viewport:{width:390,height:844},timezoneId:'America/Sao_Paulo'});
  await ctx.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});});
  await ctx.route(u=>!u.href.startsWith(B),r=>r.abort());
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|vibrate/.test(m.text()))errs.push(m.text());});
  await p.clock.install({time:new Date('2026-12-07T19:00:00-03:00')});
  await p.goto(B+'/privacidade/');
  await p.evaluate(([pre,c,o])=>{localStorage.clear();const s=(k,v)=>localStorage.setItem(pre+k,typeof v==='string'?v:JSON.stringify(v));
    s('cfg',c);s('prog',o);s('season','2');s('perm','1');s('intro','1');s('tele',{asked:1});
    s('news','5');// Novidades antigas já vistas: Hoje mostra 1 dica por vez e esse cartão vem antes do Ajuste (23/12: escondia o que este teste mede)
  },[pre,cfg,PROG]);
  await p.goto(B+url);await p.clock.runFor(1500);await calm(p);
  // o portão do dia esconde os cartões até a 1ª ação: a 1ª ação é a própria principal atrasada (o caso real)
  let c=await card(p);
  await p.evaluate(()=>{const b=document.querySelector('.quest[data-q="q1"] .go');if(b)b.click();});await p.clock.runFor(900);await calm(p);
  const lg=await p.evaluate(pre=>(JSON.parse(localStorage.getItem(pre+'prog')).log['2026-12-07']||[]).map(e=>e.q),pre);
  ok(tag+': Feito gravou q1 hoje',lg.includes('q1'),lg);
  c=await card(p);ok(tag+': depois do Feito o cartão "ficou para trás" some',!c.vis,c);
  await p.reload();await p.clock.runFor(1500);await calm(p);
  c=await card(p);ok(tag+': e continua sumido ao reabrir o app',!c.vis,c);
  const sv=await p.evaluate(pre=>JSON.parse(localStorage.getItem(pre+'prog')),pre);
  ok(tag+': nenhum campo antigo do save sumiu',Object.keys(PROG).every(k=>k in sv),Object.keys(PROG).filter(k=>!(k in sv)));
  ok(tag+': não grava adiamento (prog.adj) por conta própria',!sv.adj||!sv.adj.q1,sv.adj);
  ok(tag+': log antigo intacto',JSON.stringify(sv.log['2026-12-04'])===JSON.stringify(PROG.log['2026-12-04']));
  // dia seguinte sem fazer: o cartão volta quando é de verdade (não foi desligado para sempre)
  await p.clock.setSystemTime(new Date('2026-12-08T19:00:00-03:00'));await p.reload();await p.clock.runFor(1500);await calm(p);
  await p.evaluate(()=>{const b=document.querySelector('.quest[data-q="q3"] .go');if(b)b.click();});await p.clock.runFor(900);await calm(p);
  c=await card(p);ok(tag+': no dia seguinte, sem fazer a principal, o cartão volta',c.vis&&/Ler 10 páginas/.test(c.tx),c);
  ok(tag+': console sem erro',errs.length===0,errs.slice(0,3));
  await ctx.close();}
(async()=>{const b=await chromium.launch({args:['--disable-blink-features=AutomationControlled']});
  try{await run(b,'/comecar/','/comecar/','asc-u-');await run(b,'raiz','/','ascensao-');}catch(e){ok('execução sem exceção',false,e.message);}
  await b.close();const f=R.filter(r=>r.startsWith('FAIL'));console.log(R.join('\n'));console.log(`\n${R.length-f.length}/${R.length} PASS`);process.exit(f.length?1:0);})();
