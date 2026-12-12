// Maria Maria (/cardapio/maria-maria/) sem internet: a cópia offline do sistema não pode virar o guia da planilha.
// Antes (#437, cache mm-v1): o service worker guardava TODA página aberta como "./". O Painel tem o link
// "Passo a passo de 5 minutos" (planilha/), dentro do mesmo escopo: depois de abri-lo, sem internet a equipe
// abria o app e via o guia no lugar do cardápio/sistema. Agora cada página fica guardada pelo próprio endereço.
// Service worker só registra em https ou localhost: o teste abre por localhost e registra o sw.js à mão.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/maria-offline.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const U='http://localhost:'+(process.env.QA_PORT||8000)+'/cardapio/maria-maria/';
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/vibrate|fonts|ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(m.text()))errs.push(m.text());});
  await p.goto(U);
  const sw=await p.evaluate(async()=>{const r=await navigator.serviceWorker.register('sw.js');
    return Promise.race([navigator.serviceWorker.ready.then(()=>'pronto'),new Promise(x=>setTimeout(()=>x('demorou'),8000))]);});
  ok('service worker instala',sw==='pronto',sw);
  await p.reload();await p.waitForTimeout(400);
  ok('página controlada pelo service worker',await p.evaluate(()=>!!navigator.serviceWorker.controller));
  // a equipe abre o guia da planilha (link do Painel) e depois uma mesa pelo QR
  await p.goto(U+'planilha/');await p.waitForTimeout(400);
  await p.goto(U+'?mesa=3');await p.waitForTimeout(400);
  await p.goto(U+'planilha/');await p.waitForTimeout(600);
  await ctx.setOffline(true);
  for(const [rota,nome] of [['','app'],['?mesa=3','mesa pelo QR'],['index.html','index.html']]){
    let t='';try{await p.goto(U+rota);t=await p.title();}catch(e){t='falhou: '+e.message.slice(0,60);}
    ok('sem internet, '+nome+' abre o sistema (não o guia)',t==='Maria Maria Padaria',t);}
  let g='';try{await p.goto(U+'planilha/');g=await p.title();}catch(e){g='falhou';}
  ok('sem internet, o guia continua abrindo como guia',/Planilha da equipe/.test(g),g);
  await ctx.setOffline(false);
  const ks=await p.evaluate(async()=>(await caches.keys()).filter(k=>k.startsWith('mm-')));
  ok('só um cache do Maria Maria (versão velha apagada)',ks.length===1&&ks[0]!=='mm-v1',ks.join(','));
  ok('console sem erro',!errs.length,errs.join(' | ').slice(0,200));
  await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));
  console.log(`\n${R.length-f.length}/${R.length} PASS`);process.exit(f.length?1:0);})();
