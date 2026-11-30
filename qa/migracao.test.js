// Migração: um save real gerado pelo app de 25/11/2026 (commit 309103c, cache u-v52/v42) abre na versão atual sem perder nada.
// Fixture: qa/fixtures/save-2511.json (localStorage inteiro de /comecar/ e da raiz depois de marcar 2 quests com 3 dias de log).
// Também confere a temporada: save sem a marca de temporada vira cópia em asc-u-prog-t1 e "Recuperar" traz o log de volta.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/migracao.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const SAVE=require('./fixtures/save-2511.json');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const IGN=/Failed to load resource|ERR_|navigator\.vibrate|docs\.google|fonts\.g|Content Security Policy/;
// todos os caminhos-folha do objeto antigo (array conta como folha: comparado inteiro)
const leaves=(o,p='')=>o&&typeof o==='object'&&!Array.isArray(o)?Object.entries(o).flatMap(([k,v])=>leaves(v,p?p+'.'+k:k)):[[p,o]];
const get=(o,p)=>p.split('.').reduce((a,k)=>a==null?a:a[k],o);
function perdidos(velho,novo){return leaves(velho).filter(([p,v])=>{if(/^updatedAt$/.test(p))return false;const n=get(novo,p);if(v===null||v===undefined)return false;return JSON.stringify(n)!==JSON.stringify(v);}).map(([p])=>p);}
async function abre(b,route,store,vp,rm,semTemporada){const ctx=await b.newContext({viewport:vp,reducedMotion:rm});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!IGN.test(m.text()))errs.push(m.text())});
  await p.clock.install({time:new Date('2026-11-30T10:00:00')});
  await p.goto(U+'qa/__seed__');
  await p.evaluate(([s,sem])=>{localStorage.clear();for(const [k,v] of Object.entries(s))localStorage.setItem(k,v);
    if(sem){localStorage.removeItem('asc-u-season');}localStorage.setItem('asc-d1-qa','1');localStorage.setItem('asc-u-tele',JSON.stringify({asked:1}));},[store,!!semTemporada]);
  await p.goto(U+route);await p.waitForTimeout(2500);return {ctx,p,errs};}
const LS=p=>p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])));
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']]){const store=SAVE[route||'/'];const old=JSON.parse(store[pre+'-prog']);
  for(const [vn,vp] of [['390',{width:390,height:844}],['1280',{width:1280,height:800}]])for(const rm of ['no-preference','reduce']){
    const tag=`/${route} ${vn} ${rm}:`;const {ctx,p,errs}=await abre(b,route,store,vp,rm);
    await p.waitForTimeout(800);const now=await LS(p);const novo=JSON.parse(now[pre+'-prog']||'null');
    const faltam=Object.keys(store).filter(k=>!(k in now));ok(`${tag} nenhuma chave antiga sumiu`,!faltam.length,faltam.join(','));
    ok(`${tag} progresso existe`,!!novo);
    const lost=novo?perdidos(old,novo):['(sem prog)'];ok(`${tag} 0 campos antigos perdidos ou trocados (${leaves(old).length} folhas)`,!lost.length,lost.join(','));
    ok(`${tag} log dos 4 dias igual`,novo&&JSON.stringify(novo.log)===JSON.stringify(old.log));
    ok(`${tag} classe igual`,novo&&JSON.stringify(novo.rpg&&novo.rpg.cls)===JSON.stringify(old.rpg.cls));
    ok(`${tag} campo desconhecido "velho" fica`,novo&&novo.velho==='fica');
    ok(`${tag} tarefas (cfg) iguais`,JSON.stringify(JSON.parse(now[pre+'-cfg']).quests)===JSON.stringify(JSON.parse(store[pre+'-cfg']).quests));
    ok(`${tag} só adiciona campos (${Object.keys(old).length} → ${novo?Object.keys(novo).length:0})`,novo&&Object.keys(old).every(k=>k in novo));
    ok(`${tag} app abriu (barra de abas visível)`,await p.evaluate(()=>!!document.querySelector('#tabbar, .tabbar, nav')&&document.body.innerText.length>50));
    ok(`${tag} console limpo`,!errs.length,errs.join(' | '));await ctx.close();}}
// temporada: save de antes da temporada 2 no /comecar/
{const store=SAVE['comecar/'];const old=JSON.parse(store['asc-u-prog']);const {ctx,p,errs}=await abre(b,'comecar/',store,{width:390,height:844},'reduce',true);
  const now=await LS(p);const t1=JSON.parse(now['asc-u-prog-t1']||'null');
  ok('temporada: cópia de segurança asc-u-prog-t1 antes de zerar',t1&&JSON.stringify(t1.log)===JSON.stringify(old.log)&&t1.velho==='fica');
  ok('temporada: marca asc-u-season = 2',now['asc-u-season']==='2');
  ok('temporada: tarefas mantidas',JSON.stringify(JSON.parse(now['asc-u-cfg']).quests)===JSON.stringify(JSON.parse(store['asc-u-cfg']).quests));
  const r=await p.evaluate(()=>{const b=document.getElementById('seasonUndo');if(!b)return 'sem botão';if(b.hidden)return 'escondido';b.click();b.click();return 'ok';});
  await p.waitForTimeout(800);const back=JSON.parse((await LS(p))['asc-u-prog']);
  ok('temporada: "Recuperar" (2 toques) traz o log antigo de volta',r==='ok'&&JSON.stringify(back.log)===JSON.stringify(old.log),r);
  ok('temporada: console limpo',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();R.forEach(x=>console.log(x));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} passaram`);process.exit(f?1:0);})();
