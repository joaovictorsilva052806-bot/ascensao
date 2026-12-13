// Cardápio Maria Maria: foto real do produto (07/12/2026). Pedido do JV: "eles têm que ter a opção de colocar realmente a foto do produto deles".
// Antes: só um campo de arquivo escondido dentro de "Editar" (sem botão de câmera, sem tirar a foto), foto de 180 px,
// miniatura de 60 px no cardápio e nenhum jeito de ver a foto grande.
// Agora: 📷 direto na lista de produtos (salva na hora), "Tirar foto" (câmera) e "Da galeria" no formulário, foto de 320 px em ~25 KB,
// foto maior no cardápio e toque abre a foto grande com "Pôr no pedido"; contador de produtos sem foto.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/cardapio-maria-fotos.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const U='http://localhost:'+(process.env.QA_PORT||8000)+'/cardapio/maria-maria/';
(async()=>{const b=await chromium.launch();
for(const [w,h] of [[390,844],[320,640]]){const tag=w+'px';
  const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true});
await ctx.addInitScript(()=>{if(!localStorage.getItem('pad_perfil'))localStorage.setItem('pad_perfil','"dono"')}); /* 08/12: celular novo entra como Balcão; este teste usa a equipe inteira (perfil Dono) */

  await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text()))errs.push(m.text())});
  await p.goto(U+'#dono');await p.waitForTimeout(500);await p.evaluate(()=>document.querySelectorAll('details.cfg').forEach(d=>d.open=true));
  // foto grande de celular (3000x2000) feita no próprio navegador
  const b64=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=3000;c.height=2000;const x=c.getContext('2d');for(let i=0;i<60;i++){x.fillStyle=`hsl(${i*6},70%,50%)`;x.fillRect(i*50,0,50,2000)}x.fillStyle='#fff';x.font='300px sans-serif';x.fillText('PÃO',900,1100);return c.toDataURL('image/jpeg',.95).split(',')[1]});
  const foto={name:'IMG_2034.jpg',mimeType:'image/jpeg',buffer:Buffer.from(b64,'base64')};
  const sem0=await p.textContent('#pSem');
  ok(tag+': painel conta produtos sem foto',/ainda sem foto/.test(sem0),sem0);
  const qf=p.locator('#pList [data-qf]').first();const id=await qf.getAttribute('data-qf');
  ok(tag+': botão 📷 na lista com nome acessível',/Pôr foto em/.test(await qf.getAttribute('aria-label')||''));
  const box=await qf.boundingBox();ok(tag+': 📷 com toque ≥ 44 px',box.width>=44&&box.height>=44,JSON.stringify(box));
  const [fc]=await Promise.all([p.waitForEvent('filechooser'),qf.click()]);await fc.setFiles(foto);await p.waitForTimeout(800);
  const it=await p.evaluate(id=>JSON.parse(localStorage.getItem('pad_menu')).flatMap(c=>c.itens).find(i=>i[0]===id),id);
  ok(tag+': foto da lista salva na hora',!!(it&&it[5]&&it[5].startsWith('data:image/jpeg')));
  const dim=await p.evaluate(d=>new Promise(r=>{const i=new Image();i.onload=()=>r([i.naturalWidth,i.naturalHeight]);i.src=d}),it[5]);
  ok(tag+': foto quadrada de 320 px',dim[0]===320&&dim[1]===320,dim.join('x'));
  ok(tag+': foto leve (≤ 34 mil caracteres)',it[5].length<=34000,it[5].length+'');
  ok(tag+': contador diminui',(await p.textContent('#pSem'))!==sem0);
  // formulário: câmera e galeria
  await p.click(`#pList [data-pe="${id}"]`);await p.waitForTimeout(200);
  ok(tag+': formulário tem "Tirar foto" e "Da galeria"',await p.isVisible('#pCam')&&await p.isVisible('#pGal'));
  ok(tag+': "Tirar foto" abre a câmera traseira',(await p.getAttribute('#pFoto','capture'))==='environment');
  ok(tag+': com foto aparece "Tirar a foto"',await p.isVisible('#pSemFoto'));
  const [fc2]=await Promise.all([p.waitForEvent('filechooser'),p.click('#pGal')]);await fc2.setFiles(foto);await p.waitForTimeout(600);
  ok(tag+': prévia da galeria no formulário',await p.evaluate(()=>!!document.querySelector('#pFotoPrev img')));
  await p.click('#pCancelar');
  // cardápio do cliente
  await p.goto(U+'#cardapio');await p.waitForTimeout(400);
  const z=p.locator(`#menu [data-zoom="${id}"]`);ok(tag+': cardápio mostra a foto do produto',await z.count()===1);
  const zb=await z.boundingBox();ok(tag+': foto do cardápio maior (≥ 80 px)',zb&&zb.width>=80,JSON.stringify(zb));
  await z.click();await p.waitForTimeout(200);
  ok(tag+': toque abre a foto grande',await p.evaluate(()=>document.getElementById('zoom').open));
  ok(tag+': janela com nome e foco no Fechar',await p.evaluate(()=>document.activeElement.id==='zFechar'&&!!document.getElementById('zNome').textContent));
  await p.click('#zAdd');await p.waitForTimeout(200);
  ok(tag+': "Pôr no pedido" põe 1 no carrinho',await p.evaluate(id=>{const n=document.querySelector(`.item[data-id="${id}"] .n`);return !document.getElementById('zoom').open&&n&&n.textContent==='1'},id));
  await z.click();await p.keyboard.press('Escape');await p.waitForTimeout(150);
  ok(tag+': Esc fecha a foto',await p.evaluate(()=>!document.getElementById('zoom').open));
  ok(tag+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  ok(tag+': console limpo',errs.length===0,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length} PASS`);process.exit(f?1:0);})();
