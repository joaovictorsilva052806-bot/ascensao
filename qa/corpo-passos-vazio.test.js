// Corpo de hoje: "✎ Passos de hoje" com o campo VAZIO apagava os passos do dia.
// Antes: abrir ✎ (vem com 6.230), apagar o número e tocar Salvar gravava passos=0 em silêncio
// (Math.round(+"")=0); o mesmo com texto que o campo numérico rejeita. Agora: campo vazio não grava,
// avisa "Digite os passos de hoje (0 zera)" e mantém o campo aberto e focado; "0" digitado continua zerando.
// Rode com: python3 -m http.server 8000 & node qa/corpo-passos-vazio.test.js
const {chromium}=require('playwright');require('./hoje-aberto');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const SYNC='https://script.google.com/macros/s/TESTE_sem_chave_real_0000000/exec';
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{'2026-12-01':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-12-01T10:00:00Z'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'}},velho:'fica'};
const DIA='2026-12-07';
(async()=>{const b=await chromium.launch();
async function open(pre,url){const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:'nome,xp,nivel\n'}));
  await ctx.route('https://script.google.com/**',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(r.request().method()==='POST'?{ok:true}:{config:CFG})}));
  const ls={[pre+'-cfg']:JSON.stringify(CFG),[pre+'-prog']:JSON.stringify(PROG),[pre+'-season']:'2',[pre+'-tele']:JSON.stringify({asked:1}),[pre+'-prog-corpo']:JSON.stringify({v:1,dias:{[DIA]:{agua:[],passos:6230,passosFonte:'manual'}}})};
  if(pre==='ascensao')ls['ascensao-sync']=SYNC;
  await ctx.addInitScript(ls=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');for(const k in ls)localStorage.setItem(k,ls[k]);},ls);
  await p.clock.install({time:new Date(DIA+'T10:00:00')});await p.goto(U+url);await p.waitForTimeout(1500);
  for(let i=0;i<6;i++){const g=p.locator('.sysmodal button.ghost, .sysmodal .go');if(await g.count()&&await g.first().isVisible())await g.first().dispatchEvent('click');await p.waitForTimeout(120);}
  await p.evaluate(()=>{document.querySelectorAll('.sysmodal').forEach(m=>m.remove());const l=document.getElementById('levelup');if(l)l.hidden=true;});
  return {ctx,p,errs};}
for(const [pre,url,nm] of [['ascensao','','raiz'],['asc-u','comecar/','/comecar/']]){
  const {ctx,p,errs}=await open(pre,url);const passos=()=>p.evaluate(k=>{const c=JSON.parse(localStorage.getItem(k)||'null');return c&&c.dias&&c.dias['2026-12-07']&&c.dias['2026-12-07'].passos;},pre+'-prog-corpo');
  const vis=await p.locator('#cpPanel').isVisible().catch(()=>false);ok(nm+': card Corpo de hoje visível',vis);
  if(!vis){await ctx.close();continue;}
  ok(nm+': começa com 6.230 passos',(await passos())===6230&&(await p.textContent('#cpPanel')).includes('6.230'),String(await passos()));
  await p.locator('#cpPanel button',{hasText:'Passos de hoje'}).first().dispatchEvent('click');await p.waitForTimeout(250);
  ok(nm+': ✎ abre o campo já com 6230',(await p.inputValue('#cpPas'))==='6230');
  await p.fill('#cpPas','');await p.locator('#cpPanel form .go').dispatchEvent('click');await p.waitForTimeout(250);
  ok(nm+': Salvar com campo vazio NÃO apaga os passos',(await passos())===6230,String(await passos()));
  ok(nm+': avisa o que fazer',/Digite os passos/.test(await p.textContent('#cpPanel .cpnote')),await p.textContent('#cpPanel .cpnote'));
  ok(nm+': campo continua aberto e com foco',await p.locator('#cpPas').count()===1&&await p.evaluate(()=>document.activeElement&&document.activeElement.id==='cpPas'));
  if(!await p.locator('#cpPas').count()){await p.locator('#cpPanel button',{hasText:'Passos de hoje'}).first().dispatchEvent('click');await p.waitForTimeout(200);}
  await p.fill('#cpPas','');await p.locator('#cpPas').focus();await p.keyboard.type('abc');await p.keyboard.press('Enter');await p.waitForTimeout(250);
  ok(nm+': letras (campo rejeita) + Enter também não apaga',(await passos())===6230,String(await passos()));
  if(!await p.locator('#cpPas').count()){await p.locator('#cpPanel button',{hasText:'Passos de hoje'}).first().dispatchEvent('click');await p.waitForTimeout(200);}
  await p.fill('#cpPas','0');await p.locator('#cpPanel form .go').dispatchEvent('click');await p.waitForTimeout(250);
  ok(nm+': "0" digitado continua zerando de propósito',(await passos())===0,String(await passos()));
  await p.locator('#cpPanel button',{hasText:'Passos de hoje'}).first().dispatchEvent('click');await p.waitForTimeout(200);
  await p.fill('#cpPas','8100');await p.locator('#cpPas').press('Enter');await p.waitForTimeout(250);
  ok(nm+': número válido grava (8100) e fecha o campo',(await passos())===8100&&await p.locator('#cpPas').count()===0,String(await passos()));
  const st=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
  ok(nm+': save antigo intacto',st.velho==='fica'&&st.log['2026-12-01'].length===1);
  ok(nm+': sem erro de console',!errs.length,errs.join('|'));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' PASS');process.exit(f?1:0);})();
