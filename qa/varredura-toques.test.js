// Varredura "macaco" (07/12, revisão horária): em cada aba do /comecar/ (e na raiz), toca em todos os botões seguros, um por vez,
// fecha a janela que abrir e segue. Para 3 idades (18+, 14-17, menor de 14) e sem marca de robô (navigator.webdriver=false).
// Confere: 0 erro de JS/console; o save continua JSON válido e não perde nenhum campo nem registro do dia que já existia
// (regra: só ADICIONAR campos); e 14-17/menor de 14 não fazem NENHUM envio (POST) para fora do aparelho.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/varredura-toques.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+JSON.stringify(x).slice(0,600):''));
const B=process.env.QA_URL||'http://localhost:8000';const N=+process.env.QA_N||12;
const BAD=/apagar|zerar|resetar|come[çc]ar do zero|excluir|sair da conta|remover|baixar|exportar|copiar|compartilhar|whats|instalar|aceito|enviar|limpar/i;
const TABS=['Hoje','Foco','Progresso','Amigos','Lendárias','Mais'];
const cfg=age=>({version:3,name:'Lia',startDate:'2026-11-20',profile:{age,name:'Lia'},quests:[{id:'q1',title:'Ler 10 páginas',minTitle:'2 páginas',xp:15,stat:'mente',main:true},{id:'q2',title:'Caminhar',minTitle:'5 min',xp:10,stat:'corpo'},{id:'q3',title:'Beber água',xp:5,stat:'corpo'}]});
const PROG={log:{'2026-12-01':[{q:'q2',kind:'full',xp:10,stat:'corpo',bonus:0,t:'x'}],'2026-12-05':[{q:'q1',kind:'full',xp:15,stat:'mente',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'},cg:1},simple:{off:'2026-12-01'},rank:{on:false,asked:true},friends:{l:[],seen:{}},avAsk:1,campoVelhoQA:{x:1}};
async function run(b,tag,url,pre,age){
  const ctx=await b.newContext({viewport:{width:390,height:844},locale:'pt-BR',timezoneId:'America/Sao_Paulo'});
  await ctx.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});window.open=()=>null;window.print=()=>{};});
  const posts=[];await ctx.route(u=>!u.href.startsWith(B),r=>{const q=r.request();if(q.method()!=='GET')posts.push(q.method()+' '+q.url().slice(0,90));r.abort();});
  const p=await ctx.newPage();const errs=[];let cur='';p.on('pageerror',e=>errs.push(cur+' :: '+e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|vibrate/.test(m.text()))errs.push(cur+' :: '+m.text().slice(0,160));});p.on('dialog',d=>d.dismiss());
  await p.goto(B+'/privacidade/');
  await p.evaluate(([pre,c,o])=>{localStorage.clear();const s=(k,v)=>localStorage.setItem(pre+k,typeof v==='string'?v:JSON.stringify(v));
    s('cfg',c);s('prog',o);s('season','2');s('perm','1');s('intro','1');s('tele',{asked:1});},[pre,cfg(age),PROG]);
  await p.goto(B+url);await p.waitForTimeout(1500);let n=0;
  for(const t of TABS){for(let i=0;i<N;i++){
    await p.evaluate(t=>{const e=[...document.querySelectorAll('.tabbar button,nav button,[data-tab]')].find(e=>e.textContent.trim()===t);if(e)e.click();},t).catch(()=>{});
    await p.waitForTimeout(120);
    const lab=await p.evaluate(([i,bad])=>{const re=new RegExp(bad,'i');const L=[...document.querySelectorAll('button,[role=button],summary')].filter(e=>e.getClientRects().length&&!e.disabled&&!re.test(e.textContent+' '+(e.getAttribute('aria-label')||'')));
      const e=L[i];if(!e)return null;const s=(e.id||'')+'|'+e.textContent.trim().slice(0,30);e.click();return s;},[i,BAD.source]).catch(e=>'ERR '+e.message);
    if(lab===null)break;cur=tag+' '+t+'#'+i+' '+lab;n++;await p.waitForTimeout(200);
    for(let k=0;k<5;k++){const c=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal,.smsheet,.mssheet,.levelup,.froom,[role=dialog]')].filter(x=>!x.hidden&&x.getClientRects().length).pop();if(!m)return 0;
      const b=m.querySelector('[data-esc]')||m.querySelector('.smx')||m.querySelector('button.ghost')||m.querySelector('button.link')||[...m.querySelectorAll('button')].pop();if(b)b.click();return 1;}).catch(()=>0);if(!c)break;await p.waitForTimeout(120);}
  }}
  const sv=await p.evaluate(pre=>{try{return JSON.parse(localStorage.getItem(pre+'prog'));}catch(e){return null;}},pre);
  ok(tag+': tocou em pelo menos 30 botões',n>=30,n);
  ok(tag+': nenhum erro de JS/console',errs.length===0,errs.slice(0,5));
  ok(tag+': save continua JSON válido',!!sv);
  const lost=sv?Object.keys(PROG).filter(k=>!(k in sv)):['(save quebrado)'];ok(tag+': nenhum campo do save sumiu',lost.length===0,lost);
  ok(tag+': registros antigos do log intactos',!!sv&&sv.log&&['2026-12-01','2026-12-05'].every(d=>JSON.stringify(sv.log[d])===JSON.stringify(PROG.log[d])),sv&&sv.log);
  if(age!=='adult')ok(tag+': nenhum envio (POST) para fora do aparelho',posts.length===0,posts);
  await ctx.close();}
(async()=>{const b=await chromium.launch({args:['--disable-blink-features=AutomationControlled']});
  try{for(const a of ['adult','teen','kid'])await run(b,'/comecar/ '+a,'/comecar/','asc-u-',a);
    await run(b,'raiz','/','ascensao-','adult');}
  catch(e){ok('execução sem exceção',false,e.message);}
  await b.close();const f=R.filter(r=>r.startsWith('FAIL'));console.log(R.join('\n'));console.log(`\n${R.length-f.length}/${R.length} passaram`);process.exit(f.length?1:0);})();
