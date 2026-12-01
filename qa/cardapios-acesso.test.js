// Cardápios demo (/cardapio/*): botões e selos na cor da loja passam no contraste WCAG AA (4,5:1)
// e os atalhos de categoria do topo têm 44px de toque, nos dois temas, nas 8 lojas.
// Antes de 01/12 20h23: no Hot Point a cor da loja #D84315 com texto branco dava 4,43:1 (selos "MAIS PEDIDO"
// e botões "Adicionar" dos destaques) e os atalhos de categoria (Combos, Bebidas...) tinham 40px de altura nas 8 lojas.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/cardapios-acesso.test.js
const {chromium}=require('playwright');const B=(process.env.QA_URL||'http://localhost:8000')+'/cardapio/';
const LOJAS=['altas-horas-lanches','araujo-burger','bbb-hamburgueria','churrasquinho-do-queijinho','hot-point','ideal-burguer','kirya-acai','tio-dede-andre'];
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
(async()=>{const b=await chromium.launch();
for(const scheme of ['light','dark']){const c=await b.newContext({viewport:{width:390,height:844},colorScheme:scheme});
for(const l of LOJAS){const nome=scheme+' '+l;const p=await c.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_TUNNEL|ERR_PROXY|Failed to load resource/.test(m.text()))errs.push(m.text());});
  const r=await p.goto(B+l+'/');ok(nome+': abre',r&&r.status()===200);await p.waitForTimeout(400);
  const res=await p.evaluate(()=>{
    const rgb=c=>(c.match(/[\d.]+/g)||[]).map(Number);
    const L=a=>{const [r,g,b]=a.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b;};
    // a cor da loja: o fundo de um botão "Adicionar"
    const ref=document.querySelector('.dadd,.add,button');const acc=getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
    const probe=document.createElement('i');probe.style.color=acc;document.body.appendChild(probe);const accRgb=getComputedStyle(probe).color;probe.remove();
    const bad=[];let n=0;
    document.querySelectorAll('body *').forEach(e=>{const s=getComputedStyle(e);if(s.backgroundColor!==accRgb||!e.getClientRects().length)return;
      if(!e.textContent.trim())return;const f=rgb(s.color);if(f.length>3&&f[3]<0.8)return;n++;
      const a=L(f),bg=L(rgb(s.backgroundColor)),cr=(Math.max(a,bg)+.05)/(Math.min(a,bg)+.05);
      const big=parseFloat(s.fontSize)>=18.66||(parseFloat(s.fontSize)>=14&&+s.fontWeight>=700);
      if(cr<(big?3:4.5))bad.push((e.className||e.tagName)+' "'+e.textContent.trim().slice(0,18)+'" '+cr.toFixed(2));});
    const cats=[...document.querySelectorAll('nav.cats a')].filter(e=>e.getClientRects().length).map(e=>[e.textContent.trim().slice(0,16),e.getBoundingClientRect().height]);
    return {n,bad:[...new Set(bad)].slice(0,6),cats,ref:!!ref};});
  ok(nome+': achou textos na cor da loja',res.n>0,res.n);
  ok(nome+': texto na cor da loja com contraste AA',!res.bad.length,res.bad.join(' | '));
  ok(nome+': tem atalhos de categoria',res.cats.length>2,res.cats.length);
  const peq=res.cats.filter(([,h])=>h<44).map(([t,h])=>t+' '+Math.round(h)+'px');
  ok(nome+': atalhos de categoria com 44px',!peq.length,peq.join(' | '));
  ok(nome+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  ok(nome+': sem erro de console',!errs.length,errs.join(' | '));
  await p.close();}
await c.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
