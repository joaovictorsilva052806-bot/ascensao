// Vitrine /achados/ no leitor de tela e no teclado.
// Antes de 01/12 8h23: a busca e o cartão do WhatsApp ficavam fora de qualquer região (axe "region"),
// os filtros não diziam qual estava ligado, tocar num filtro pelo teclado jogava o foco para o topo
// da página e a busca sem resultado não era anunciada.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/achados-leitor.test.js
// (axe-core opcional: AXE=/caminho/axe.min.js)
const {chromium}=require('playwright');const U=(process.env.QA_URL||'http://localhost:8000')+'/achados/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+x:''));
(async()=>{const b=await chromium.launch();
for(const vp of [{width:390,height:844},{width:1280,height:800}]){const n=vp.width+'';
  const c=await b.newContext({viewport:vp,reducedMotion:'reduce'});const p=await c.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_TUNNEL|ERR_PROXY|Failed to load resource/.test(m.text()))errs.push(m.text());});
  await p.goto(U);await p.waitForTimeout(600);
  // regiões: todo texto visível mora em header/search/main/aside/footer
  const fora=await p.evaluate(()=>{const L='header,footer,main,aside,nav,[role=search],[role=main],[role=complementary],[role=banner],[role=contentinfo]';
    const bad=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let t;
    while(t=w.nextNode()){const e=t.parentElement;if(!t.textContent.trim()||!e.getClientRects().length||e.closest('script,style'))continue;if(!e.closest(L))bad.push(t.textContent.trim().slice(0,30));}
    const q=document.getElementById('q');if(!q.closest(L))bad.push('#q');return bad;});
  ok(n+': tudo dentro de uma região (busca, lista, cartão)',!fora.length,fora.join(' | '));
  ok(n+': só 1 main',await p.locator('main').count()===1);
  ok(n+': lista ainda em grade',await p.evaluate(()=>getComputedStyle(document.getElementById('g')).display==='grid'));
  // filtros dizem qual está ligado
  const st=await p.$$eval('#f button',bs=>bs.map(b=>b.getAttribute('aria-pressed')));
  ok(n+': filtros com aria-pressed',st.length>2&&st[0]==='true'&&st.slice(1).every(x=>x==='false'),st.join(','));
  // teclado: Enter num filtro mantém o foco no mesmo filtro
  const alvo=await p.$$eval('#f button',bs=>bs[bs.length-1].dataset.c);
  await p.locator('#f button').last().focus();await p.keyboard.press('Enter');await p.waitForTimeout(150);
  const foco=await p.evaluate(()=>{const a=document.activeElement;return a&&a.dataset?a.dataset.c||a.tagName:'';});
  ok(n+': foco fica no filtro tocado',foco===alvo,foco);
  ok(n+': filtro tocado vira aria-pressed=true',await p.evaluate(c=>[...document.querySelectorAll('#f button')].find(b=>b.dataset.c===c).getAttribute('aria-pressed')==='true',alvo));
  const st1=await p.evaluate(()=>(document.getElementById('qsr')||{}).textContent||null);
  ok(n+': filtro anuncia quantos achados',!!st1&&/^\d+ achados?$/.test(st1),st1);
  // busca sem resultado é anunciada; voltar a ter resultado também
  await p.locator('#f button').first().click();
  await p.fill('#q','zzqqxx');await p.waitForTimeout(150);
  const live=await p.evaluate(()=>{const e=document.getElementById('qsr');return e?{r:e.getAttribute('role'),t:e.textContent}:null;});
  ok(n+': busca vazia anunciada (role=status)',!!live&&live.r==='status'&&/Nada/.test(live.t),JSON.stringify(live));
  ok(n+': aviso visual de vazio segue na tela',await p.isVisible('#empty'));
  await p.fill('#q','trena');await p.waitForTimeout(150);
  ok(n+': busca com resultado anuncia a contagem',/^\d+ achados?$/.test(await p.evaluate(()=>(document.getElementById('qsr')||{}).textContent||'')));
  ok(n+': status fica escondido da vista',await p.evaluate(()=>{const e=document.getElementById('qsr');return !!e&&e.getBoundingClientRect().width<=1}));
  if(process.env.AXE){await p.fill('#q','');await p.addScriptTag({path:process.env.AXE});
    const v=await p.evaluate(async()=>(await axe.run(document,{resultTypes:['violations']})).violations.map(x=>x.id));
    ok(n+': axe sem violações',!v.length,v.join(','));}
  ok(n+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  ok(n+': sem erro de console',!errs.length,errs.join(' | '));
  await c.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
