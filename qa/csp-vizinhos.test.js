// CSP nos apps vizinhos (LAB 37, convite do Dudu e os 9 cardápios): até 07/12 nenhum tinha Content-Security-Policy,
// então um texto injetado podia rodar script ou mandar dado para fora. Agora cada página traz a sua CSP por <meta>,
// liberando só o que usa (LAB 37: planilha do Google; Maria Maria: Google Fonts).
// Confere: 1 CSP por página, ZERO violação de CSP ao abrir e ao tocar em todos os botões visíveis (celular e desktop),
// script de fora bloqueado (prova de que a CSP vale) e console sem erro novo.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/csp-vizinhos.test.js
const fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const B=(process.env.QA_URL||'http://localhost:8000/');const ROOT=path.join(__dirname,'..');
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
process.on('unhandledRejection',e=>{console.log(R.join('\n'));console.log('ERRO',String(e.message).split('\n')[0]);process.exit(1);});
const PAGS=['lab37/','lab37/convite-dudu/',...fs.readdirSync(path.join(ROOT,'cardapio')).filter(d=>fs.existsSync(path.join(ROOT,'cardapio',d,'index.html'))).map(d=>'cardapio/'+d+'/')];
(async()=>{const b=await chromium.launch();
for(const pg of PAGS){
  const html=fs.readFileSync(path.join(ROOT,pg,'index.html'),'utf8');
  ok(pg+': 1 CSP por <meta>',(html.match(/http-equiv="Content-Security-Policy"/g)||[]).length===1);
  for(const vp of [{width:390,height:844},{width:1280,height:800}]){
    const ctx=await b.newContext({viewport:vp,serviceWorkers:'block'});const p=await ctx.newPage();const errs=[];const tag=pg+' '+vp.width+': ';
    await ctx.route(/fonts\.googleapis\.com/,r=>r.fulfill({status:200,contentType:'text/css',body:'/* fontes */'}));
    await ctx.route(/fonts\.gstatic\.com|docs\.google\.com|googleusercontent\.com/,r=>r.fulfill({status:200,body:''}));
    await ctx.addInitScript(()=>{window.__v=[];document.addEventListener('securitypolicyviolation',e=>window.__v.push(e.violatedDirective+' '+(e.blockedURI||'')));
      window.open=()=>null;window.alert=()=>{};window.confirm=()=>false;window.prompt=()=>null;
      try{navigator.mediaDevices.getUserMedia=()=>Promise.reject(new Error('sem microfone no teste'));}catch(e){}});
    p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate|sem microfone|exemplo\.invalid/.test(m.text()))errs.push(m.text())});
    await p.goto(B+pg);await p.waitForTimeout(700);
    const v0=await p.evaluate(()=>window.__v.slice());ok(tag+'abre sem violação de CSP',!v0.length,v0.join(' | '));
    // toca em tudo que estiver visível (até 3 passadas, porque abas revelam botões novos); links não navegam
    let toques=0;
    for(let k=0;k<3;k++){const n=await p.locator('button:visible,[role=tab]:visible').count();
      for(let i=0;i<n&&toques<120;i++){const el=p.locator('button:visible,[role=tab]:visible').nth(i);
        try{await el.click({timeout:800,trial:false,noWaitAfter:true});toques++;}catch(e){}
        if(!p.url().startsWith(B+pg)){await p.goto(B+pg);await p.waitForTimeout(300);}}}
    await p.waitForTimeout(400);
    const v1=await p.evaluate(()=>window.__v.slice());ok(tag+'nenhuma violação depois de '+toques+' toques',!v1.length,v1.slice(0,4).join(' | ')+' toques='+toques);
    // prova de que a CSP vale: script de fora é bloqueado
    const bloq=await p.evaluate(()=>new Promise(r=>{const s=document.createElement('script');s.src='https://exemplo.invalid/x.js';s.onerror=()=>r(window.__v.some(v=>/script-src/.test(v)));document.head.append(s);setTimeout(()=>r(window.__v.some(v=>/script-src/.test(v))),1500);}));
    ok(tag+'script de outro site é bloqueado',bloq);
    ok(tag+'console sem erro',!errs.length,errs.join(' | ').slice(0,200));
    await ctx.close();}}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log('\n'+(R.length-f)+'/'+R.length+' PASS');process.exit(f?1:0);})();
