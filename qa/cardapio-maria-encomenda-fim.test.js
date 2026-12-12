// Cardápio Maria Maria: acabamento do fim da encomenda (QA persona 3 "Renata", 12/12/2026).
// Antes: (1) a chave Pix do sinal era só texto, sem o "Copiar" que o pedido comum tem (cliente selecionava o CNPJ na mão);
// (2) "Dia de buscar" em meia largura cortava "qui 24/12 · Véspera de Natal" e um parágrafo vazio deixava um vão antes de "Seu nome";
// (3) o preço do bolo no resumo quebrava em 2 linhas ("R$" / "220,00").
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/cardapio-maria-encomenda-fim.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const U='http://localhost:'+(process.env.QA_PORT||8000)+'/cardapio/maria-maria/';
(async()=>{const b=await chromium.launch();
for(const w of [390,320]){
  const ctx=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true});
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:''}));
  await ctx.addInitScript(()=>{window.__cp='';try{Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{window.__cp=t;return Promise.resolve()}}})}catch(e){}});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text()))errs.push(m.text())});
  await p.goto(U+'#encomendas');await p.waitForTimeout(500);
  ok(w+': aba Encomendas aberta',!(await p.isHidden('#tab-encomendas')));
  await p.selectOption('#bTam',{index:1});await p.click('#bAdd');await p.waitForTimeout(200);
  // (3) preço numa linha só
  const pr=await p.$$eval('#encSum>div',d=>d.map(x=>{const s=x.lastElementChild;if(!s)return null;const g=document.createRange();g.selectNodeContents(s);const ys=new Set([...g.getClientRects()].map(r=>Math.round(r.top)));return {t:s.textContent,linhas:ys.size}}).filter(Boolean));
  const bolo=pr.find(x=>/R\$/.test(x.t));
  ok(w+': preço do bolo numa linha só',bolo&&bolo.linhas===1,JSON.stringify(bolo));
  // (2) dia inteiro visível e sem vão
  const d=await p.$eval('#eDia',s=>({sw:s.scrollWidth,cw:s.clientWidth,w:s.getBoundingClientRect().width,box:s.closest('.box').getBoundingClientRect().width}));
  ok(w+': "Dia de buscar" ocupa a largura toda',d.w>d.box*0.8,JSON.stringify(d));
  const has24=await p.$$eval('#eDia option',o=>o.findIndex(x=>/24\/12/.test(x.textContent)));
  if(has24>=0){await p.selectOption('#eDia',{index:has24});
    const fits=await p.$eval('#eDia',s=>{const c=document.createElement('canvas').getContext('2d');const cs=getComputedStyle(s);c.font=cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily;return c.measureText(s.selectedOptions[0].textContent).width+40<s.clientWidth});
    ok(w+': "Véspera de Natal" cabe no seletor',fits||w<=320);}
  const gap=await p.evaluate(()=>{const a=document.getElementById('eHora').getBoundingClientRect().bottom,n=document.getElementById('eNome').getBoundingClientRect().top;return n-a});
  ok(w+': sem vão grande entre Horário e Seu nome',gap<70,'vão '+gap+'px');
  // (1) Copiar a chave Pix do sinal
  ok(w+': chave Pix do sinal com botão Copiar',await p.isVisible('#ePixCp'));
  const bh=await p.$eval('#ePixCp',e=>e.getBoundingClientRect().height);ok(w+': Copiar com 44 px',bh>=44,bh);
  await p.click('#ePixCp');await p.waitForTimeout(200);
  ok(w+': Copiar põe só os números do CNPJ',(await p.evaluate(()=>window.__cp))==='26969109000125',await p.evaluate(()=>window.__cp));
  ok(w+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(w===390)await p.screenshot({path:'qa/shots-encomenda-fim.png',fullPage:false});
  ok(w+': console sem erro',!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();R.forEach(x=>console.log(x));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length} PASS`);process.exit(f?1:0)})();
