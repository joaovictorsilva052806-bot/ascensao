// Cardápio Maria Maria (/cardapio/maria-maria/, #405) acessível no celular (revisão horária 06/12 16h23).
// Achado: item "Acabou hoje" ficava com opacity .55 no cartão inteiro (nome 3,8:1, descrição 2,5:1, etiqueta 2,8:1),
// a barra do Café Fiel (role=progressbar) não tinha nome, e categorias/A+/+−/Recomeçar tinham 32 a 42 px de toque.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/cardapio-maria-acesso.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const U='http://localhost:'+(process.env.QA_PORT||8000)+'/cardapio/maria-maria/';
const lum=c=>{const m=c.match(/[\d.]+/g).map(Number);const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2])};
const cr=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
(async()=>{const b=await chromium.launch();
for(const [w,h] of [[390,844],[320,640]])for(const sc of ['light','dark']){const tag=`${w} ${sc}`;
  const ctx=await b.newContext({viewport:{width:w,height:h},colorScheme:sc});
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:''}));
  const p=await ctx.newPage();
  // cardápio real (07/12) não traz item esgotado: marca o Misto quente como "Acabou hoje" para medir o contraste do esgotado
  await p.addInitScript(()=>{if(!localStorage.getItem('pad_menuv')){localStorage.setItem('pad_menuv','2');localStorage.setItem('pad_out','["mq"]')}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text()))errs.push(m.text())});
  await p.goto(U);await p.waitForTimeout(800);
  // texto do item esgotado: sem transparência herdada e contraste AA contra o cartão
  const out=await p.evaluate(()=>{const it=document.querySelector('.item.out');if(!it)return null;const card=getComputedStyle(it).backgroundColor;
    return [...it.querySelectorAll('.t b,.t small,.tagout')].map(e=>{let o=1;for(let n=e;n&&n!==document.body;n=n.parentElement)o*=+getComputedStyle(n).opacity;return {c:getComputedStyle(e).color,o,bg:card,t:e.className||e.tagName}})});
  ok(tag+': cardápio tem item esgotado de exemplo',!!out&&out.length>0);
  for(const e of out||[]){ok(tag+': '+e.t+' do esgotado sem transparência',e.o===1,'opacity '+e.o);const r=cr(e.c,e.bg);ok(tag+': '+e.t+' do esgotado com contraste ≥ 4,5',r>=4.5,r.toFixed(2));}
  // alvos de toque ≥ 44 px em cada aba
  const tabs=p.locator('nav.tabs button,[role=tab]');const nt=Math.max(1,await tabs.count());
  for(let i=0;i<nt;i++){if(await tabs.count()){await tabs.nth(i).click();await p.waitForTimeout(300);}
    const small=await p.evaluate(()=>[...document.querySelectorAll('button,a[href],[role=button],input:not([type=checkbox]):not([type=radio]),select')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&getComputedStyle(e).visibility!=='hidden'&&(r.width<43.99||r.height<43.99)}).map(e=>(e.id||e.className||e.tagName)+' '+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height)));
    ok(tag+': aba '+i+' sem alvo de toque menor que 44 px',small.length===0,small.slice(0,5).join(', '));
    const pb=await p.evaluate(()=>[...document.querySelectorAll('[role=progressbar]')].filter(e=>e.getClientRects().length).map(e=>(e.getAttribute('aria-label')||'').trim()||(e.getAttribute('aria-labelledby')?'x':'')));
    if(pb.length)ok(tag+': aba '+i+' barra de progresso com nome',pb.every(Boolean));}
  ok(tag+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  ok(tag+': console limpo',errs.length===0,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})();
