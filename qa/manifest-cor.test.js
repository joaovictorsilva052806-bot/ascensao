// Cor de abertura do app instalado: todos os manifestos que instalam o MESMO app (id /ascensao/comecar/)
// usam a cor de fundo do próprio app. O #360 (04/12) trocou o fundo para #02070d em /comecar/ e na raiz,
// mas /convite/ e /x/ (por onde os testadores instalam) ficaram com o #070c17 antigo: no Android a tela
// de abertura piscava outra cor antes do app. Confere também que a cor bate com o <meta theme-color>
// e com o fundo real da página /comecar/ (390x844).
// Rode com: python3 -m http.server 8000 & node qa/manifest-cor.test.js
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const U=(process.env.QA_URL||'http://localhost:8000')+'/';const ROOT=path.join(__dirname,'..');
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const rd=f=>JSON.parse(fs.readFileSync(path.join(ROOT,f),'utf8'));
const hex=c=>{const m=c.match(/\d+/g).map(Number);return '#'+m.slice(0,3).map(x=>x.toString(16).padStart(2,'0')).join('');};
(async()=>{
  const app=rd('comecar/manifest.webmanifest');const cor=app.background_color.toLowerCase();
  ok('manifesto do app: fundo e barra com a mesma cor',cor===app.theme_color.toLowerCase(),app.background_color+' / '+app.theme_color);
  for(const f of ['manifest.webmanifest','convite/manifest.webmanifest','x/manifest.webmanifest']){
    const m=rd(f);
    if(f!=='manifest.webmanifest')ok(f+': instala o mesmo app (id /ascensao/comecar/)',m.id==='/ascensao/comecar/',m.id);
    ok(f+': fundo de abertura = fundo do app ('+cor+')',(m.background_color||'').toLowerCase()===cor,m.background_color);
    ok(f+': cor da barra = fundo do app ('+cor+')',(m.theme_color||'').toLowerCase()===cor,m.theme_color);
  }
  const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},colorScheme:'dark'});const p=await ctx.newPage();
  await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:'nome,xp,nivel\n'}));
  await ctx.route('https://script.google.com/**',r=>r.fulfill({status:200,body:'[]'}));
  await p.goto(U+'comecar/');await p.waitForTimeout(800);
  const s=await p.evaluate(()=>({meta:(document.querySelector('meta[name="theme-color"]')||{}).content||'',bg:getComputedStyle(document.documentElement).backgroundColor,body:getComputedStyle(document.body).backgroundColor}));
  ok('/comecar/: <meta theme-color> = manifesto',s.meta.toLowerCase()===cor,s.meta);
  const real=/rgba\(0, 0, 0, 0\)/.test(s.bg)?s.body:s.bg;
  ok('/comecar/: fundo real da página = manifesto (sem piscar na abertura)',hex(real)===cor,real);
  await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
