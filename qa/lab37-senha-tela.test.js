// LAB 37: tela da senha da equipe no painel do professor (16/12/2026), no modo teste local.
// Antes: a tela de entrada só tinha e-mail e "Receber código por e-mail".
// Agora: e-mail + senha com "Entrar com senha"; o código fica para o 1º acesso e "esqueci a senha". Depois de entrar pelo código,
// o painel convida a criar a senha; em Ajustes a pessoa cria/troca a própria senha; saindo, entra de novo só com e-mail e senha.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/lab37-senha-tela.test.js
const {chromium}=require('playwright');const BASE=process.env.QA_URL||'http://localhost:8000';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+x:''));
(async()=>{const b=await chromium.launch();
try{
const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
// modo teste local: o missoes.js publicado aponta para o servidor de verdade; aqui ele chega com api vazio, e nada sai deste navegador
await ctx.route(/\/lab37\/missoes\.js(\?|$)/,async r=>{try{const res=await r.fetch();await r.fulfill({response:res,body:(await res.text()).replace(/api:\s*"[^"]*"/,'api: ""')})}catch(e){}});
await ctx.route(/^https:\/\/script\.google(usercontent)?\.com\//,r=>r.abort());
const p=await ctx.newPage(),errs=[];
var onde=p; // se o roteiro parar, o FAIL leva o texto da tela (diagnóstico no placar do CI)
p.on('pageerror',e=>errs.push(e.message));
await p.goto(BASE+'/lab37/prof/');await p.waitForSelector('#em');
ok('tela de entrada tem e-mail, senha e o código como alternativa',await p.locator('#sn[type=password]').count()===1&&await p.locator('#es').count()===1&&await p.locator('#pe').count()===1);
ok('campo de senha pede ao navegador a senha salva (autocomplete current-password)',await p.getAttribute('#sn','autocomplete')==='current-password');
await p.fill('#em','prof@teste.lab');await p.fill('#sn','qualquer-coisa-1');await p.click('#es');
await p.waitForFunction(()=>document.querySelector('#er').textContent.length>0);
ok('sem senha criada, a tela explica que é para entrar pelo código',/código/.test(await p.textContent('#er')));
await p.click('#pe');await p.waitForSelector('#tc');const cod=await p.textContent('#tc');
await p.fill('#cd',cod);await p.click('#en');await p.waitForSelector('#cs');
ok('depois do código, o painel convida a criar a senha',/Crie sua senha/.test(await p.textContent('#cs')));
await p.click('#vcs');await p.waitForSelector('#ns');
await p.fill('#ns','curta1');await p.fill('#ns2','curta1');await p.click('#ss');
ok('senha curta é barrada na tela',/8 caracteres/.test(await p.textContent('#sme')));
await p.fill('#ns','Nossa-turma-2027');await p.fill('#ns2','Nossa-turma-2028');await p.click('#ss');
ok('senhas diferentes são barradas na tela',/não são iguais/.test(await p.textContent('#sme')));
await p.fill('#ns','Nossa-turma-2027');await p.fill('#ns2','Nossa-turma-2027');await p.click('#ss');
await p.waitForFunction(()=>/Trocar sua senha/.test(document.body.innerText));
ok('senha criada: Ajustes passa a oferecer trocar a senha',true);
ok('a senha não fica guardada no aparelho',!(await p.evaluate(()=>Object.keys(localStorage).map(k=>localStorage.getItem(k)).join('|'))).includes('Nossa-turma-2027'));
await p.click('#sai');await p.waitForSelector('#sn');
await p.fill('#em','prof@teste.lab');await p.fill('#sn','Nossa-turma-2027');await p.click('#es');
await p.waitForSelector('#nav:not(.hide)');
ok('sai e entra de novo só com e-mail e senha, sem código (painel abre na última aba usada)',await p.locator('#sn').count()===0&&await p.locator('#cd').count()===0&&/Trocar sua senha/.test(await p.textContent('#app')));
ok('sem erro de JS',!errs.length,errs.join(' | '));
await ctx.close();
}catch(e){let tela='';try{tela=await onde.evaluate(()=>{const er=document.querySelector('#er');return 'msg['+(er?er.textContent:'-')+'] fim['+document.querySelector('#app').innerText.replace(/\s+/g,' ').slice(-90)+']'})}catch(x){}
  ok('o teste chegou até o fim (parou depois de '+R.length+' checagens)',false,tela+' · '+String(e.message).split('\n')[0])}
await b.close();
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} PASS`);process.exit(f?1:0);})().catch(e=>{console.log('FAIL erro solto · '+e.message);process.exit(1);});
