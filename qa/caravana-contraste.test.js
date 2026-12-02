// Caravana (/achados/perfumes/ e /achados/perfumes/presente/): desde o #302 (02/12) a vitrine mora em
// caravanaperfumes.github.io e, desde o #322, bellardiparfum.github.io; estes endereços só redirecionam. O teste antigo (contraste da vitrine, #294) media
// uma página que não existe mais e ficou vermelho na main. Agora confere o que importa no endereço velho:
// 1) leva para o endereço novo certo (com JS e, sem JS, pelo meta refresh), mantendo o #âncora;
// 2) sem loop (chega e para no host novo) e sem erro de console;
// 3) quem fica parado na página (JS desligado, leitor de tela) lê o aviso e o link com contraste AA, sem rolagem lateral.
// Rede externa é simulada (page.route), então roda offline.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/caravana-contraste.test.js
const {chromium}=require('playwright');const B=(process.env.QA_URL||'http://localhost:8000')+'/achados/perfumes/';
const NOVO='https://bellardiparfum.github.io/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CASOS=[{nome:'vitrine',de:B,para:NOVO},{nome:'presente',de:B+'presente/',para:NOVO+'presente/'}];
(async()=>{const b=await chromium.launch();
for(const k of CASOS){
  // 1) com JS: chega no endereço novo, com a âncora, sem loop
  {const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();const errs=[];const idas=[];
   p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
   await c.route('https://bellardiparfum.github.io/**',r=>{idas.push(r.request().url());r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>novo</title><p>ok</p>'});});
   const r=await p.goto(k.de+'#khamrah');ok(k.nome+': endereço velho responde 200',r&&r.status()===200);
   await p.waitForURL(u=>u.toString().startsWith(NOVO),{timeout:8000}).catch(()=>{});await p.waitForTimeout(1500);
   ok(k.nome+': chega no endereço novo certo',p.url().split('#')[0]===k.para,p.url());
   ok(k.nome+': mantém o #âncora',p.url().endsWith('#khamrah'),p.url());
   ok(k.nome+': sem loop (no máximo 2 pedidos ao host novo)',idas.length>=1&&idas.length<=2,idas.length+' pedidos');
   ok(k.nome+': sem erro de console',!errs.length,errs.join(' | '));
   await c.close();}
  // 2) sem JS: o meta refresh leva sozinho
  {const c=await b.newContext({viewport:{width:390,height:844},javaScriptEnabled:false});const p=await c.newPage();
   await c.route('https://bellardiparfum.github.io/**',r=>r.fulfill({status:200,contentType:'text/html',body:'<p>ok</p>'}));
   await p.goto(k.de);await p.waitForURL(u=>u.toString().startsWith(NOVO),{timeout:8000}).catch(()=>{});
   ok(k.nome+': sem JS, o meta refresh leva ao endereço novo',p.url()===k.para,p.url());
   await c.close();}
  // 3) quem fica na página: aviso legível, link certo, contraste AA nos dois temas
  for(const scheme of ['light','dark'])for(const vp of [{width:390,height:844},{width:1280,height:800}]){
    const nome=k.nome+' '+scheme+' '+vp.width;
    const c=await b.newContext({viewport:vp,colorScheme:scheme,javaScriptEnabled:false});const p=await c.newPage();
    // tira só o meta refresh para a página ficar parada e ser medida
    await c.route(k.de,async r=>{const res=await r.fetch();const t=(await res.text()).replace(/<meta http-equiv="refresh"[^>]*>/i,'');r.fulfill({response:res,body:t});});
    await p.goto(k.de);
    const res=await p.evaluate(()=>{
      const lum=c=>{const m=c.match(/[\d.]+/g);const [r,g,b]=m.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b;};
      const bgOf=e=>{while(e){const s=getComputedStyle(e);const m=s.backgroundColor.match(/[\d.]+/g);if(m&&(m[3]===undefined||+m[3]>0.9))return lum(s.backgroundColor);e=e.parentElement;}return 1;};
      const bad=[];let n=0;for(const e of document.querySelectorAll('p,a')){if(!e.getClientRects().length)continue;n++;
        const f=lum(getComputedStyle(e).color),bg=bgOf(e),cr=(Math.max(f,bg)+.05)/(Math.min(f,bg)+.05);if(cr<4.5)bad.push(e.tagName+' '+cr.toFixed(2));}
      const a=document.querySelector('a');return {n,bad,href:a&&a.href,txt:document.body.innerText,lang:document.documentElement.lang,
        canon:(document.querySelector('link[rel=canonical]')||{}).href,lateral:document.documentElement.scrollWidth>innerWidth};});
    ok(nome+': aviso do endereço novo visível',/mudou de endereço|agora é a/i.test(res.txt),res.txt.slice(0,60));
    ok(nome+': link e canonical apontam para o endereço novo',res.href===k.para&&res.canon===k.para,res.href+' / '+res.canon);
    ok(nome+': texto e link com contraste AA',res.n>=2&&!res.bad.length,res.n+' · '+res.bad.join(' | '));
    ok(nome+': lang pt-BR e sem rolagem lateral',res.lang==='pt-BR'&&!res.lateral);
    await c.close();}
}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
