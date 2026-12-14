// Painel do Criador: a chave guardada pelo link #k= sumia a cada sincronização com a planilha.
// Antes: pull() gravava config.painel da planilha POR CIMA de "ascensao-painel" (sem somar), então
// quem tinha a chave só no aparelho (#k=, como manda o README) via "Painel ainda não ligado" depois do 1º sync.
// E o /comecar/ (que nem tem Criador) gravava a mesma chave da raiz: a planilha de outro jogador apagava o painel do JV.
// Rode com: python3 -m http.server 8000 & node qa/painel-chave-sync.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>{R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));};
const EXEC='https://script.google.com/macros/s/AKfycbTESTE_painel_1234567890ab/exec';
const PURL='https://script.google.com/macros/s/AKfycbPAINEL_9876543210zyxwvut/exec';
const KEY='chave-do-painel-ABCDEFGHIJKLMNOP1234';
const CFG={version:3,name:'JV',startDate:'2026-11-01',painel:{url:PURL},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{"2026-12-10":[{q:"q1",kind:"full",xp:10,stat:"mente",bonus:0,t:"x"}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},rpg:{cls:{id:"mago",style:"fant",name:"Mago"}},updatedAt:"2026-12-10T10:00:00.000Z"};
(async()=>{const b=await chromium.launch();
for(const app of ['raiz','comecar']){
  const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  let gets=0,painelK='';
  await ctx.route('https://script.google.com/**',async r=>{const q=r.request();
    if(q.url().startsWith(PURL)){painelK=new URL(q.url()).searchParams.get('k')||'';return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ok:true,at:Date.now(),usuarios:[["a"],["1"]]})});}
    if(q.method()==='POST')return r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'});
    gets++;return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({config:CFG,progress:PROG})});});
  const pre=app==='raiz'?'ascensao-':'asc-u-';
  await p.goto(U+'privacidade/');
  await p.evaluate(([pre,EXEC,CFG,PROG,KEY,PURL])=>{localStorage.clear();
    localStorage.setItem(pre+'cfg',JSON.stringify(CFG));localStorage.setItem(pre+'prog',JSON.stringify(PROG));localStorage.setItem(pre+'season','2');
    localStorage.setItem(pre+'sync',EXEC);localStorage.setItem(pre+'tele',JSON.stringify({asked:1}));
    localStorage.setItem('asc-d1-qa','1');localStorage.setItem('asc-gate-qa','1');
    // o painel do JV já ligado neste aparelho (chave veio pelo #k=)
    localStorage.setItem('ascensao-painel',JSON.stringify(pre==='ascensao-'?{k:KEY}:{k:KEY,url:'https://script.google.com/macros/s/RAIZ_DO_JV/exec'}));
  },[pre,EXEC,CFG,PROG,KEY,PURL]);
  const antes=await p.evaluate(()=>localStorage.getItem('ascensao-painel'));
  await p.goto(U+(app==='raiz'?'':'comecar/'));await p.waitForTimeout(3500);
  ok(app+': sincronizou com a planilha',gets>0,'nenhum GET');
  const pn=await p.evaluate(()=>{try{return JSON.parse(localStorage.getItem('ascensao-painel')||'null');}catch(e){return null;}});
  if(app==='raiz'){
    ok('raiz: chave do #k= continua no aparelho depois do sync',pn&&pn.k===KEY,JSON.stringify(pn));
    ok('raiz: endereço do painel veio da planilha',pn&&pn.url===PURL,JSON.stringify(pn));
    // abre a aba Criador: o painel pede os dados com a chave
    await p.evaluate(()=>{const t=document.querySelector('#tabbar [data-go="criador"]');if(t)t.click();});await p.waitForTimeout(1500);
    const txt=await p.evaluate(()=>(document.getElementById('crData')||{}).textContent||'');
    ok('raiz: painel do Criador não diz "ainda não ligado"',!/ainda não ligado/.test(txt),txt.slice(0,80));
    ok('raiz: painel pediu os dados com a chave',painelK===KEY,painelK||'sem pedido');
  }else{
    const depois=await p.evaluate(()=>localStorage.getItem('ascensao-painel'));
    ok('comecar: painel da raiz intacto (o /comecar/ não grava a chave da raiz)',depois===antes,depois);
  }
  ok(app+': console sem erros',errs.length===0,errs.join(' | '));
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('PASS')).length;console.log(f+'/'+R.length+' PASS');process.exit(R.some(x=>x.startsWith('FAIL'))?1:0);})();
