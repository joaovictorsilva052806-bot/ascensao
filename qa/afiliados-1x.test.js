// afiliados.json baixado UMA vez por abertura: o render do app roda várias vezes no load antes da resposta chegar,
// e o afLoad (tools/arsenal.js) disparava um pedido novo a cada render enquanto o primeiro ainda estava no ar (2x na rede
// normal, 4x na lenta). Agora: 1 pedido por vez; só tenta de novo (1 vez) se o pedido falhar. A vitrine continua lendo o arquivo.
// Rode com: python3 -m http.server 8000 & node qa/afiliados-1x.test.js
const {chromium}=require('playwright');const B=process.env.QA_URL||'http://localhost:8000';const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const JSONOK=JSON.stringify({amazon:'tagqa-20',mercadolivre:'',apoio:''});
async function abre(b,path,modo){const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  await c.addInitScript(()=>{localStorage.setItem('asc-d1-qa','1');if(!localStorage.getItem('asc-u-tele'))localStorage.setItem('asc-u-tele','{"asked":1}');});
  let n=0;await c.route(/afiliados\.json/,async r=>{n++;
    if(modo==='falha'&&n===1)return r.abort('failed');
    if(modo==='lenta')await new Promise(x=>setTimeout(x,2500));
    r.fulfill({status:200,contentType:'application/json',body:JSONOK});});
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/ERR_TUNNEL|ERR_PROXY|Failed to load resource|vibrate/.test(m.text()))errs.push(m.text());});
  await p.goto(B+path);await p.waitForTimeout(4500);
  // troca de aba força novos renders: não pode baixar de novo
  for(const t of ['mais','hoje','mais']){await p.evaluate(t=>{const e=document.querySelector('[data-go="'+t+'"]');if(e)e.click();},t);await p.waitForTimeout(300);}
  await p.waitForTimeout(800);
  const salvo=await p.evaluate(()=>localStorage.getItem('asc-u-vitrine')||localStorage.getItem('ascensao-vitrine'));
  return {c,p,n:()=>n,errs,salvo};}
(async()=>{const b=await chromium.launch();
for(const path of ['/comecar/','/']){
  for(const [modo,esp,txt] of [['normal',1,'rede normal: 1 pedido'],['lenta',1,'rede lenta (2,5 s): 1 pedido'],['falha',2,'1º pedido falha: tenta de novo 1 vez (2 pedidos)']]){
    const A=await abre(b,path,modo);
    ok(path+' · '+txt,A.n()===esp,'pedidos: '+A.n());
    ok(path+' · '+modo+': vitrine guarda o arquivo (asc-u-vitrine / ascensao-vitrine)',!!A.salvo&&JSON.parse(A.salvo).amazon==='tagqa-20',String(A.salvo));
    ok(path+' · '+modo+': sem erro de console',!A.errs.length,A.errs.join(' | '));
    await A.c.close();}}
await b.close();
const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log(`\n${R.length-f.length}/${R.length} passaram`);process.exit(f.length?1:0);})();
