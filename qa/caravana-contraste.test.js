// Vitrine Caravana (/achados/perfumes/): todo texto passa no contraste WCAG AA nos dois temas e todo toque tem 44px.
// Antes de 01/12 16h23 ela nasceu com as cores velhas da /achados/ (o conserto do #276 não chegou nela): no tema claro
// a marca "Caravana · perfume árabe" ficava em 2,96:1 e o selo verde de avaliações em 3,91:1; os filtros
// (Tudo/Unissex/Feminino/Masculino) tinham 37px de altura e o "← Ver os outros achados" só 20px.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/caravana-contraste.test.js
const {chromium}=require('playwright');const U=(process.env.QA_URL||'http://localhost:8000')+'/achados/perfumes/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
(async()=>{const b=await chromium.launch();
for(const scheme of ['light','dark'])for(const vp of [{width:390,height:844},{width:1280,height:800}]){
  const nome=scheme+' '+vp.width;
  const c=await b.newContext({viewport:vp,colorScheme:scheme});const p=await c.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_TUNNEL|ERR_PROXY|Failed to load resource/.test(m.text()))errs.push(m.text());});
  const r=await p.goto(U);ok(nome+': abre',r&&r.status()===200);await p.waitForTimeout(800);
  // mostra o aviso de Black Friday também (fica escondido fora da data)
  await p.evaluate(()=>{const e=document.getElementById('bf');if(e)e.hidden=false;});
  const res=await p.evaluate(()=>{
    const lum=c=>{const m=c.match(/[\d.]+/g);if(!m)return null;const [r,g,b]=m.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return {L:.2126*r+.7152*g+.0722*b,a:m[3]===undefined?1:+m[3]};};
    // fundo: o primeiro ancestral com cor sólida; gradiente conta pela cor mais clara E pela mais escura (pior caso)
    const bgOf=e=>{while(e){const s=getComputedStyle(e);if(s.backgroundImage&&s.backgroundImage!=='none'){const cs=(s.backgroundImage.match(/#[0-9a-f]{3,6}|rgba?\([^)]+\)/gi)||[]);
        return cs.map(x=>{if(x[0]==='#'){const h=x.length===4?x.slice(1).split('').map(y=>y+y).join(''):x.slice(1);return lum('rgb('+[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)).join(',')+')').L;}return lum(x).L;});}
      const l=lum(s.backgroundColor);if(l&&l.a>0.9)return [l.L];e=e.parentElement;}return [1];};
    const bad=[];let n=0;const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let t;const seen=new Set();
    while(t=w.nextNode()){if(!t.textContent.trim())continue;const e=t.parentElement;if(seen.has(e)||!e.getClientRects().length)continue;seen.add(e);
      const s=getComputedStyle(e);if(s.visibility==='hidden'||+s.opacity<0.5)continue;const f=lum(s.color);if(!f||f.a<0.8)continue;n++;
      const big=parseFloat(s.fontSize)>=18.66||(parseFloat(s.fontSize)>=14&&+s.fontWeight>=700);
      for(const bg of bgOf(e)){const hi=Math.max(f.L,bg),lo=Math.min(f.L,bg),cr=(hi+.05)/(lo+.05);
        if(cr<(big?3:4.5)){bad.push((e.className||e.tagName)+' "'+t.textContent.trim().slice(0,24)+'" '+cr.toFixed(2));break;}}}
    return {n,bad:[...new Set(bad)].slice(0,8)};});
  ok(nome+': mediu texto da vitrine',res.n>20,res.n);
  ok(nome+': todo texto com contraste AA',!res.bad.length,res.bad.join(' | '));
  const peq=await p.evaluate(()=>[...document.querySelectorAll('a,button,[role=button],summary,input,select')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden')
    .map(e=>[e,e.getBoundingClientRect()]).filter(([e,r])=>r.height<44||r.width<44).map(([e,r])=>(e.textContent||e.tagName).trim().slice(0,20)+' '+Math.round(r.width)+'x'+Math.round(r.height)));
  ok(nome+': todo toque com 44px',!peq.length,peq.join(' | '));
  ok(nome+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  ok(nome+': sem erro de console',!errs.length,errs.join(' | '));
  await c.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
