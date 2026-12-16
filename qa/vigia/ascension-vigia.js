// Vigia semanal do Ascension contra o site PUBLICADO (roda no robô .github/workflows/ascension-vigia.yml).
// Uso: node qa/vigia/ascension-vigia.js https://dono.github.io/repo
// Só lê: abre as páginas públicas num celular simulado, mede acessibilidade (axe, WCAG A/AA) e a nota do Lighthouse.
// Não entra com conta, não liga planilha, ranking nem aviso, e bloqueia qualquer chamada ao Apps Script e aos Forms.
const {chromium}=require('playwright');const fs=require('fs');const {execFileSync}=require('child_process');
const SITE=(process.argv[2]||'').replace(/\/$/,'');if(!/^https:\/\//.test(SITE)){console.log('FAIL endereço do site ausente');process.exit(1)}
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
// Pisos que abrem issue. Desempenho só vira NOTA: o app inteiro mora num HTML grande e a nota oscila no robô.
const PISO={accessibility:0.85,'best-practices':0.75};
const PAGINAS=[['app (raiz)','/'],['/comecar/','/comecar/'],['convite','/convite/'],['privacidade','/privacidade/']];
const BLOQ=u=>{try{const x=new URL(u);return x.hostname==='script.google.com'||x.hostname==='script.googleusercontent.com'||(x.hostname==='docs.google.com'&&x.pathname.startsWith('/forms'));}catch(e){return false;}};
(async()=>{
  const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await ctx.route(u=>BLOQ(String(u)),r=>r.abort());
  const axe=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
  try{
    for(const [nome,cam] of PAGINAS){
      const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
      const r=await p.goto(SITE+cam,{waitUntil:'load'}).catch(()=>null);
      ok(nome+' abre (HTTP 200)',!!r&&r.status()===200,r?String(r.status()):'sem resposta');
      await p.waitForTimeout(2500);
      ok(nome+' mostra conteúdo',await p.evaluate(()=>document.body&&document.body.innerText.trim().length>20));
      ok(nome+' sem erro de JavaScript',!errs.length,errs.join(' | ').slice(0,160));
      await p.addScriptTag({content:axe});
      const v=await p.evaluate(async()=>(await axe.run(document,{runOnly:['wcag2a','wcag2aa']})).violations.map(x=>x.impact+':'+x.id+'('+x.nodes.length+')'));
      const graves=v.filter(x=>/^(critical|serious)/.test(x));
      ok(nome+' sem falha grave de acessibilidade (axe, WCAG A/AA)',!graves.length,graves.join(', '));
      if(v.length)R.push('NOTA '+nome+' · avisos do axe: '+v.join(', '));
      await p.close();
    }
  }catch(e){ok('vigia chegou ao fim',false,String(e.message).split('\n')[0])}
  await b.close();
  for(const [nome,cam] of [['app (raiz)','/'],['/comecar/','/comecar/']]){
    try{ // Lighthouse no perfil celular (padrão do Lighthouse)
      const out=execFileSync('lighthouse',[SITE+cam,'--quiet','--output=json','--only-categories=performance,accessibility,best-practices','--chrome-flags=--headless=new --no-sandbox'],{env:{...process.env,CHROME_PATH:chromium.executablePath()},maxBuffer:64e6}).toString();
      const j=JSON.parse(out),c=j.categories,a=j.audits||{};
      R.push(`NOTA Lighthouse ${nome}: desempenho ${Math.round((c.performance.score||0)*100)}, LCP ${(a['largest-contentful-paint']||{}).displayValue||'?'}, bloqueio ${(a['total-blocking-time']||{}).displayValue||'?'}, peso ${(a['total-byte-weight']||{}).displayValue||'?'}`);
      for(const k of Object.keys(PISO)){const s=c[k]&&c[k].score;R.push('NOTA Lighthouse '+nome+' '+k+': '+Math.round((s||0)*100));ok('Lighthouse '+nome+' '+k+' acima do piso de '+Math.round(PISO[k]*100),s>=PISO[k],String(Math.round((s||0)*100)))}
    }catch(e){ok('Lighthouse rodou em '+nome,false,String(e.message).split('\n')[0])}
  }
  console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.filter(x=>x.startsWith('PASS')).length}/${R.length-R.filter(x=>x.startsWith('NOTA')).length} PASS`);process.exit(f?1:0);
})();
