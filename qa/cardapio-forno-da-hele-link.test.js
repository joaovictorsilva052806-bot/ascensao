// Forno da Helê · prévia bonita do link no WhatsApp + link curto /hele/ (08/12/2026).
// Antes: og sem imagem (o WhatsApp mostrava só texto) e só o link longo. Agora: og:image 1200x630 (arte do Adapta ONE),
// título/descrição caprichados, capa e ícones em gravura (webp leves) e /ascensao/hele/ com as mesmas tags que leva ao site.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/cardapio-forno-da-hele-link.test.js
const {chromium}=require('playwright');const fs=require('fs');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const B='http://localhost:'+(process.env.QA_PORT||8000)+'/';
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});
await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:''}));
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
for(const [nome,path] of [['site','cardapio/forno-da-hele/'],['link curto','hele/']]){
  const html=await (await p.request.get(B+path)).text();const m=k=>(html.match(new RegExp('property="'+k+'" content="([^"]+)"'))||[])[1]||'';
  ok(nome+': og:image absoluto em og.jpg',/^https:\/\/.+\/cardapio\/forno-da-hele\/og\.jpg$/.test(m('og:image')),m('og:image'));
  ok(nome+': og:image 1200x630',m('og:image:width')==='1200'&&m('og:image:height')==='630');
  ok(nome+': título com o nome',/Forno da Helê/.test(m('og:title')));
  ok(nome+': descrição convida a encomendar',/encomende/i.test(m('og:description')));}
const og=fs.readFileSync('cardapio/forno-da-hele/og.jpg');ok('og.jpg existe e é leve (< 300 KB)',og.length>20000&&og.length<300000,og.length);
ok('og.jpg é 1200x630',og.readUInt16BE(og.indexOf(Buffer.from([0xFF,0xC0]))+5)===630&&og.readUInt16BE(og.indexOf(Buffer.from([0xFF,0xC0]))+7)===1200);
await p.goto(B+'hele/');await p.waitForURL(/cardapio\/forno-da-hele\//,{timeout:3000}).catch(()=>{});
ok('link curto leva ao site',/cardapio\/forno-da-hele\/$/.test(p.url()),p.url());
await p.waitForTimeout(400);
ok('capa em gravura carregada',await p.$eval('.ilus',i=>i.complete&&i.naturalWidth>=700&&/capa\.webp/.test(i.src)));
ok('ícones de sabor e do passo a passo carregam',(await p.$$eval('.sabor img,.como img',a=>a.length&&a.every(i=>i.complete&&i.naturalWidth>0))));
const peso=['capa.webp','f-chocolate.webp','bolo.webp'].map(f=>fs.statSync('cardapio/forno-da-hele/arte/'+f).size);
ok('arte leve (capa < 120 KB, ícones < 12 KB)',peso[0]<120000&&peso[1]<12000&&peso[2]<12000,peso.join(','));
ok('console sem erro',errs.length===0,errs.join(' | '));
await b.close();const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(R.join('\n'));console.log(`${R.length-f}/${R.length} PASS`);process.exit(f?1:0);})();
