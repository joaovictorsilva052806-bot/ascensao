// Vigia do LAB 37 contra o site PUBLICADO (roda no robô semanal .github/workflows/lab37-vigia.yml).
// Uso: node qa/vigia/lab37-vigia.js https://dono.github.io/repo
// Só lê: abre as páginas públicas, pergunta "config" ao servidor (ação pública de leitura) e mede acessibilidade e nota.
// Nunca entra com conta, nunca cria aluno, nunca pede código por e-mail.
const {chromium}=require('playwright');const fs=require('fs');const {execFileSync}=require('child_process');
const SITE=(process.argv[2]||'').replace(/\/$/,'');if(!/^https:\/\//.test(SITE)){console.log('FAIL endereço do site ausente');process.exit(1);}
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const PISO={performance:0.7,accessibility:0.9,'best-practices':0.8};
(async()=>{
  const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  const axe=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
  try{
    const cfg=await (await ctx.request.get(SITE+'/lab37/missoes.js')).text();
    const api=(cfg.match(/api:\s*"([^"]*)"/)||[])[1]||'';
    ok('missoes.js publicado aponta para um App da Web do Apps Script',/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(api),api||'vazio');
    if(api){let j={};try{j=await (await ctx.request.post(api,{headers:{'Content-Type':'text/plain;charset=utf-8'},data:JSON.stringify({acao:'config'})})).json()}catch(e){j={erro:String(e.message).split('\n')[0]}}
      ok('servidor responde à pergunta pública "config"',j.ok===true,JSON.stringify(j).slice(0,120))}
    for(const [nome,cam,sel] of [['app do aluno','/lab37/','#cod, #nav'],['painel do professor','/lab37/prof/','#em'],['convite do Dudu','/lab37/convite-dudu/','a.btn']]){
      const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
      const r=await p.goto(SITE+cam,{waitUntil:'load'}).catch(e=>null);
      ok(nome+' abre (HTTP 200)',!!r&&r.status()===200,r?String(r.status()):'sem resposta');
      const achou=await p.waitForSelector(sel,{timeout:15000}).then(()=>true).catch(()=>false);
      ok(nome+' mostra a tela de entrada',achou);
      ok(nome+' sem erro de JavaScript',!errs.length,errs.join(' | ').slice(0,160));
      await p.evaluate(axe);   // evaluate, e não addScriptTag: a CSP do painel (script-src 'self') barra script embutido
      const v=await p.evaluate(async()=>(await axe.run(document,{runOnly:['wcag2a','wcag2aa']})).violations.map(x=>x.impact+':'+x.id+'('+x.nodes.length+')'));
      const graves=v.filter(x=>/^(critical|serious)/.test(x));
      ok(nome+' sem falha grave de acessibilidade (axe, WCAG A/AA)',!graves.length,graves.join(', '));
      if(v.length)R.push('NOTA '+nome+' · avisos do axe: '+v.join(', '));
      await p.close();
    }
  }catch(e){ok('vigia chegou ao fim',false,String(e.message).split('\n')[0])}
  await b.close();
  try{ // Lighthouse no app do aluno, perfil celular (padrão do Lighthouse)
    const out=execFileSync('lighthouse',[SITE+'/lab37/','--quiet','--output=json','--only-categories=performance,accessibility,best-practices','--chrome-flags=--headless=new --no-sandbox'],{env:{...process.env,CHROME_PATH:chromium.executablePath()},maxBuffer:64e6}).toString();
    const c=JSON.parse(out).categories;
    for(const k of Object.keys(PISO)){const s=c[k]&&c[k].score;R.push('NOTA Lighthouse '+k+': '+Math.round((s||0)*100));ok('Lighthouse '+k+' acima do piso de '+Math.round(PISO[k]*100),s>=PISO[k],String(Math.round((s||0)*100)))}
  }catch(e){ok('Lighthouse rodou',false,String(e.message).split('\n')[0])}
  console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.filter(x=>x.startsWith('PASS')).length}/${R.length-R.filter(x=>x.startsWith('NOTA')).length} PASS`);process.exit(f?1:0);
})();
