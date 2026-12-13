// Pix e caixinha (tools/caixinha.js + tools/ponte.js): atalho registra Pix e saldo da caixinha na ponte; o app soma no placar.
// ANTES: Pix só digitado no app, e o progresso subia para a planilha COM os valores em reais. Agora sobe só a % da meta.
// Rode com: python3 -m http.server 8000 & node qa/pix-caixinha.test.js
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
(async()=>{const b=await chromium.launch();let fila=[{id:'px1',v:250.5,dia:TK}];const ok_ids=[];const posts=[];
const S='https://script.google.com/macros/s/AKfycbSYNC1234567890abcdef/exec';
const P0=JSON.parse(JSON.stringify(PROG));P0.money=[{v:100,date:'2026-12-01'}];P0.updatedAt='2026-12-07T09:00:00Z';
const {p,errs}=await abrir(b,SEED({'ascensao-prog':JSON.stringify(P0)}),q=>{
  if(q.acao==='pixLer')return {ok:true,pix:fila,caixinha:{v:1200,dia:TK}};
  if(q.acao==='pixOk'){ok_ids.push(...q.ids);fila=fila.filter(x=>!q.ids.includes(x.id));return {ok:true};}});
let P=await prog(p);
ok('Pix do atalho entrou no placar',P.money.length===2&&P.money.some(x=>x.id==='px1'&&x.v===250.5),JSON.stringify(P.money));
ok('ganhou 50 XP pelo Pix',(P.log[TK]||[]).some(e=>e.q==='pix:px1'&&e.xp===50));
ok('confirmou para a ponte apagar',ok_ids.join()==='px1');
ok('caixinha na tela',/caixinha: R\$\s?1\.200/.test(await p.evaluate(()=>document.getElementById('moneyPanel').textContent)));
await p.evaluate(()=>{sessionStorage.removeItem('pt-last');document.getElementById('ptSave').click();});await p.waitForTimeout(800);
ok('buscar de novo não duplica',(await prog(p)).money.length===2);
// planilha de progresso ligada: o que sobe não tem valor em reais
await p.route(S+'**',r=>{if(r.request().method()==='POST'){posts.push(JSON.parse(r.request().postData()));return r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'});}
  return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({config:CFG,progress:Object.assign({},P0,{money:undefined,updatedAt:'2026-12-06T00:00:00Z'})})});});
await p.evaluate(S=>{localStorage.setItem('ascensao-sync',S);},S);await p.reload();await p.waitForTimeout(3000);
await p.evaluate(()=>{document.getElementById('addInput').value='algo';document.getElementById('addForm').requestSubmit();});await p.waitForTimeout(2500);
const last=posts[posts.length-1];
ok('subiu para a planilha sem valores em reais (só %)',!!last&&!('money' in last.progress)&&!('caixinha' in last.progress)&&last.progress.moneyPct===35,last&&JSON.stringify(last.progress).slice(0,200));
P=await prog(p);ok('dinheiro do aparelho continua com a planilha ligada',P.money.length===2&&P.caixinha&&P.caixinha.v===1200);
// planilha mais nova que o aparelho (outro aparelho subiu depois): os reais do aparelho não podem sumir
const {p:p2,errs:e2}=await (async()=>{const P1=JSON.parse(JSON.stringify(P0));P1.money=[{v:400,date:'2026-12-01'}];P1.caixinha={v:900,d:'2026-12-01'};
  const ctx=await b.newContext({viewport:{width:390,height:844}});const q=await ctx.newPage();const er=[];q.on('pageerror',e=>er.push(e.message));q.on('dialog',d=>d.accept());
  await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await ctx.route(S+'**',r=>r.request().method()==='POST'?r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'}):
    r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({config:CFG,progress:Object.assign({},PROG,{log:{'2026-12-01':P1.log['2026-12-01'],'2026-12-02':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'x'}]},moneyPct:40,updatedAt:'2026-12-07T09:30:00Z'})})}));
  await ctx.addInitScript(ls=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');for(const k in ls)localStorage.setItem(k,ls[k]);},{'ascensao-cfg':JSON.stringify(CFG),'ascensao-prog':JSON.stringify(P1),'ascensao-season':'2','ascensao-sync':S});
  await q.clock.install({time:new Date(TK+'T10:00:00')});await q.goto(U);await q.waitForTimeout(3500);return {p:q,errs:er};})();
const P2=await prog(p2);
ok('planilha mais nova: o dia novo chegou',!!(P2.log['2026-12-02']||[]).length,JSON.stringify(Object.keys(P2.log)));
ok('planilha mais nova: Pix e caixinha do aparelho continuam',P2.money.length===1&&P2.money[0].v===400&&P2.caixinha&&P2.caixinha.v===900,JSON.stringify(P2.money));
ok('planilha mais nova: moneyPct não fica no aparelho',!('moneyPct' in P2));
errs.push(...e2);
ok('sem erro no console',errs.length===0,errs.join('|'));
await fim(b);})();
