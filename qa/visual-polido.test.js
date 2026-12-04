// Polimento visual de 04/12 (tools/visual.css seções 17-21 + tools/fontes.css + fonts/):
// 1) fontes servidas pelo próprio site (nenhum pedido ao Google Fonts) e a fonte do HUD já carregada;
// 2) título em frase (perguntas da entrada) não usa a fonte do HUD (em minúscula ela embaralha);
// 3) orbe da abertura só anima transform/opacity (box-shadow repintava a tela e deixava um quadrado em volta);
// 4) cartão do herói: "Rank · título" numa linha própria, selos na largura toda e a 1ª tarefa aparece sem rolar no Pixel 7.
// Rode com: python3 -m http.server 8000 & node qa/visual-polido.test.js
const {chromium,devices}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
(async()=>{const b=await chromium.launch();
for(const [nm,dev] of [['iphone',devices['iPhone 13']],['android',devices['Pixel 7']]]){
  const ctx=await b.newContext(dev);const p=await ctx.newPage();const errs=[];const ext=[];
  p.on('pageerror',e=>errs.push(e.message));
  p.on('request',r=>{if(/fonts\.(googleapis|gstatic)\.com/.test(r.url()))ext.push(r.url())});
  await ctx.route(/docs\.google|script\.google|googleusercontent/,r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
  await p.goto(U+'comecar/');await p.waitForTimeout(1200);
  const hud=await p.evaluate(async()=>{await document.fonts.ready;return document.fonts.check('16px "Ascension HUD"')&&[...document.fonts].some(f=>f.family.replace(/"/g,'')==='Ascension HUD'&&f.status==='loaded')});
  ok(nm+': fonte do HUD (fonts/hud.woff2) carregada do próprio site',hud);
  const orb=await p.evaluate(()=>{const o=document.querySelector('#qPerm .qorb');if(!o)return 'sem orbe';const props=new Set();for(const a of o.getAnimations({subtree:true}))for(const k of a.effect.getKeyframes())for(const x of Object.keys(k))if(!['offset','easing','composite','computedOffset'].includes(x))props.add(x);return [...props].join(',')});
  ok(nm+': orbe da abertura anima só transform/opacity',orb&&!/box|shadow|filter|background/i.test(orb),orb);
  await p.click('#q_perm');await p.waitForTimeout(800);
  const h2=await p.evaluate(()=>getComputedStyle(document.querySelector('.qstep:not([hidden]) h2')||document.querySelector('.qstep h2')).fontFamily);
  ok(nm+': pergunta da entrada em Chakra Petch (não na fonte do HUD)',/^"?Chakra Petch/.test(h2),h2);
  await p.fill('#q_name','Ana');await p.click('#q_n0');await p.waitForTimeout(600);
  const tap=async t=>{await p.evaluate(t=>{const x=[...document.querySelectorAll('#quick button')].find(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.top>=0&&r.bottom<=innerHeight&&e.textContent.includes(t)});x&&x.click()},t);await p.waitForTimeout(600)};
  await tap('18 a 29');await tap('Faculdade');await p.click('#q_done');await p.waitForTimeout(2500);
  for(let i=0;i<6;i++){const c=await p.evaluate(()=>{const x=[...document.querySelectorAll('.sysmodal:not([hidden]) button,.levelup:not([hidden]) button')].find(e=>/^(✕|×)$|fechar|depois|agora não|entendi|voltar/i.test((e.textContent.trim()||e.getAttribute('aria-label')||'')));if(x){x.click();return 1}return 0});if(!c)break;await p.waitForTimeout(500)}
  await p.keyboard.press('Escape').catch(()=>{});await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(800);
  const h=await p.evaluate(()=>{const pt=document.getElementById('ptitle'),lv=document.getElementById('lvl'),pills=document.querySelector('.status .pills'),av=document.getElementById('heroAv');
    const q=document.querySelector('#quests .quest');const tb=document.querySelector('.tabbar');
    return {ptBlock:getComputedStyle(pt).display==='block',ptOne:pt.getBoundingClientRect().height<=getComputedStyle(pt).lineHeight.replace('px','')*1.6||pt.getBoundingClientRect().height<24,
      ptBelow:pt.getBoundingClientRect().top>=lv.getBoundingClientRect().bottom-1,
      pillsWide:pills&&av?pills.getBoundingClientRect().left<=av.getBoundingClientRect().left+2:false,
      qTop:q?Math.round(q.getBoundingClientRect().top):9999,tbTop:tb?Math.round(tb.getBoundingClientRect().top):innerHeight}});
  ok(nm+': "Rank · título" numa linha própria, abaixo do nível',h.ptBlock&&h.ptBelow&&h.ptOne,JSON.stringify(h));
  ok(nm+': selos usam a largura toda do cartão (começam na coluna do avatar)',h.pillsWide,JSON.stringify(h));
  if(nm==='android')ok(nm+': 1ª tarefa aparece sem rolar (acima da barra de abas)',h.qTop<h.tbTop-40,JSON.stringify(h));
  // 5) nenhuma frase em minúscula na fonte do HUD, em nenhuma aba (painéis abertos, tela inteira)
  const bad=new Set();
  for(const t of ['hoje','foco','prog','amigos','lenda','mais']){await p.evaluate(t=>{const x=document.querySelector('#tabbar [data-go="'+t+'"]');x&&x.click();scrollTo(0,0);document.querySelectorAll('details').forEach(d=>d.open=true)},t);await p.waitForTimeout(500);
    for(const x of await p.evaluate(()=>{const o=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){const t=n.data.trim();if(!/[a-zà-ú]/.test(t))continue;const e=n.parentElement;if(e.closest('.srlive'))continue;const r=e.getBoundingClientRect();if(r.width<2)continue;const s=getComputedStyle(e);if(s.visibility==='hidden'||s.textTransform==='uppercase')continue;if(/Orbitron|Ascension HUD/.test(s.fontFamily.split(',')[0]))o.push((e.id?'#'+e.id:'.'+e.className)+' «'+t.slice(0,24)+'»')}return o}))bad.add(t+' '+x);}
  ok(nm+': nenhuma frase em minúscula na fonte do HUD (todas as abas)',bad.size===0,[...bad].slice(0,4).join(' | '));
  ok(nm+': nenhum pedido ao Google Fonts',ext.length===0,ext.slice(0,2).join(' '));
  ok(nm+': console limpo',errs.length===0,errs.slice(0,2).join(' | '));
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
