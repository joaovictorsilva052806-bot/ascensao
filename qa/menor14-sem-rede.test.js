// Menor de 14: nada sai do aparelho e nada é buscado sozinho ao abrir o app (revisão horária 07/12/2026 20h23).
// Antes: toda abertura (e o lembrete de fundo a cada 15 min) baixava o CSV do ranking da planilha do Google, mesmo para
// quem tem até 13 anos, que não vê a guilda nem a aba Amigos: o celular da criança falava com o Google sem ela tocar em nada.
// Agora: para "kid" a abertura não busca nada; a lista só carrega se ele mesmo tocar em Progresso (onde ela aparece).
// Adulto e 14-17 seguem iguais: o ranking da semana em Hoje continua carregando na abertura.
// Raiz e /comecar/, celular 390x844. Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/menor14-sem-rede.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG=age=>({version:3,name:'Teste',startDate:'2026-11-01',profile:{age},quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true},{id:'q2',title:'Treinar',xp:20,stat:'corpo',main:true}]});
const PROG=()=>({log:{'2026-11-25':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-11-25T10:00:00'}]},extra:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'},cg:1},simple:{off:'2026-11-01'},velho:'fica'});
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const age of ['kid','teen','adult']){const tag='/'+route+' '+age+':';
  const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});const p=await ctx.newPage();const errs=[],out=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.route(/^https?:\/\/(?!localhost)/,r=>{const u=r.request().url();if(/fonts\.(googleapis|gstatic)/.test(u))return r.abort();out.push(r.request().method()+' '+u.slice(0,90));
    return /docs\.google\.com\/spreadsheets/.test(u)?r.fulfill({status:200,contentType:'text/csv',body:'nome,xp,nivel\nAna,50,2\n'}):r.fulfill({status:200,body:''});});
  await p.goto(U+'__seed__');
  await p.evaluate(([c,s,pre])=>{localStorage.clear();localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(s));localStorage.setItem(pre+'-season','2');
    localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');localStorage.setItem('asc-d1-qa','1');},[CFG(age),PROG(),pre]);
  await p.goto(U+route);await p.waitForSelector('.quest',{state:'attached'});await p.waitForTimeout(5000);
  const csv=out.filter(x=>/spreadsheets/.test(x));
  if(age==='kid'){ok(tag+' abrir o app não baixa o ranking',csv.length===0,csv.join(' | '));ok(tag+' abrir o app não fala com nenhum servidor',out.length===0,out.join(' | '));
    await p.evaluate(()=>document.querySelector('#tabbar [data-go="prog"]').click());await p.waitForTimeout(800);
    ok(tag+' tocar em Progresso ainda mostra a lista',out.some(x=>/spreadsheets/.test(x))&&/Ana/.test(await p.textContent('#rkList')));}
  else ok(tag+' ranking da semana ainda carrega ao abrir',csv.length>=1);
  const st=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');ok(tag+' dados antigos intactos',st&&st.velho==='fica'&&!!st.log['2026-11-25']);
  ok(tag+' console limpo',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length} PASS`);process.exit(f?1:0);})();
