// LAB 37: no cadastro, os campos nome/nível/Duolingo/objetivo tinham <label> solto, sem ligação com o campo:
// o leitor de tela lia só "caixa de seleção" e tocar no texto não focava o campo. Agora cada <label> tem for=.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/lab37-rotulos.test.js
const {chromium}=require('playwright');const BASE=process.env.QA_URL||'http://localhost:8000/';
// lab37.exemplo = este servidor visto como endereço publicado: em localhost o LAB 37 liga o modo teste das contas (#552) e abre na tela de código
const U='http://lab37.exemplo:'+(new URL(BASE).port||'80')+'/lab37/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
(async()=>{const b=await chromium.launch({args:['--host-resolver-rules=MAP lab37.exemplo 127.0.0.1']});const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  // desde #555 o missoes.js vem com o servidor ligado (1ª tela = código): aqui ele chega com api vazio, contas desligadas, como em qa/lab37-dois-apps
  await ctx.route(/\/lab37\/missoes\.js(\?|$)/,async r=>{try{const res=await r.fetch({url:BASE.replace(/\/$/,'')+new URL(r.request().url()).pathname});await r.fulfill({response:res,body:(await res.text()).replace(/api:\s*"[^"]*"/,'api: ""')})}catch(e){}});
  const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));
  await p.goto(U);await p.evaluate(()=>{for(const k of Object.keys(localStorage))if(k.startsWith('lab37'))localStorage.removeItem(k);});await p.reload();await p.waitForTimeout(500);
  for(const [id,nome] of [['nome','Seu nome'],['niv','Seu nível hoje'],['duo','Duolingo'],['obj','Por que você quer inglês']]){
    const el=p.locator('#'+id);if(!(await el.count())){ok(id+' existe na 1ª tela',false);continue;}
    const acc=await el.evaluate(e=>[...(e.labels||[])].map(l=>l.textContent).join(' '));
    ok('#'+id+' tem rótulo ligado ("'+nome+'")',acc.includes(nome),acc||'sem label');
    await p.locator('label[for="'+id+'"]').click();const foco=await p.evaluate(()=>document.activeElement&&document.activeElement.id);
    ok('tocar no rótulo foca #'+id,foco===id,String(foco));}
  ok('console sem erro',!errs.length,errs.join(' | '));
  await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log('\n'+(R.length-f)+'/'+R.length+' PASS');process.exit(f?1:0);})();
