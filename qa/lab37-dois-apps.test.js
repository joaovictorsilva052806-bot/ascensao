// LAB 37 dividido em dois apps, cada um com login próprio (13/12/2026): aluno em /lab37/, professor e admin em /lab37/prof/.
// Antes: /lab37/ abria direto num cadastro sem conta ("Seu nome") e /lab37/prof/ não existia (404).
// Agora (no modo teste local, CONFIG.api vazio): o aluno entra com o código que o professor gera; o professor entra com
// e-mail + código de 6 dígitos, vê a turma, cria aluno e o código criado abre o app do aluno. Quem já usava sem conta
// continua entrando direto com o progresso intacto (dado salvo é sagrado).
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/lab37-dois-apps.test.js
const {chromium}=require('playwright');const BASE=process.env.QA_URL||'http://localhost:8000';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+x:''));
(async()=>{const b=await chromium.launch();
try{
const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
const errs=[];const nova=async()=>{const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});return p};

// ---------- app do aluno: pede o código, não o cadastro solto ----------
const al=await nova();await al.goto(BASE+'/lab37/');await al.waitForSelector('#cod');
ok('aluno novo cai na tela de código (não no cadastro)',await al.locator('#cod').count()===1&&await al.locator('#nome').count()===0);
ok('barra de abas escondida antes de entrar',await al.locator('#nav.hide').count()===1);
await al.fill('#cod','TST-ERRADO1');await al.click('#en');await al.waitForFunction(()=>/não confere/i.test(document.querySelector('#er').textContent));
ok('código errado: aviso claro e continua fora',await al.locator('#cod').count()===1&&!(await al.evaluate(()=>localStorage.getItem('lab37-sessao'))));
await al.fill('#cod','tst-aluno1');await al.click('#en');await al.waitForSelector('#nome');
ok('código certo: entra e o nome vem da conta',(await al.inputValue('#nome'))==='Você (teste)');
await al.click('#go');await al.waitForSelector('#nav:not(.hide)');
if(await al.locator('#obs').count())await al.click('#obs'); // fecha a ajuda do 1º uso (ela cobre a tela)
const st=await al.evaluate(()=>({s:JSON.parse(localStorage.getItem('lab37-sessao')||'null'),p:JSON.parse(localStorage.getItem('ge-v1')||'null')}));
ok('sessão do aluno fica em chave própria e o progresso em ge-v1, ligado à conta',!!st.s&&st.s.id==='TST'&&!!st.p&&st.p.conta==='TST',JSON.stringify(st));
await al.click('nav button[data-t="perfil"]');
ok('Perfil mostra a conta conectada e o botão de sair',await al.locator('#sai').count()===1&&/Conectado como/.test(await al.locator('#app').innerText()));
await al.click('nav button[data-t="guilda"]');
ok('Guilda mostra o ranking real da turma (sem aviso de exemplo)',await al.locator('.demo').count()===0&&/Ana/.test(await al.locator('#app').innerText()));
await al.waitForTimeout(3200); // o progresso sobe para a conta 2,5 s depois de salvar
ok('progresso do aluno chegou na conta (banco do modo teste)',await al.evaluate(()=>JSON.parse(localStorage.getItem('lab37-teste-db')).progresso.some(x=>x.id==='TST')));

// ---------- app do professor: login próprio, turma, criar aluno ----------
const pr=await nova();const r404=await pr.goto(BASE+'/lab37/prof/');await pr.waitForSelector('#em');
ok('/lab37/prof/ existe e abre no login do professor',r404.status()===200&&await pr.locator('#nav.hide').count()===1);
ok('sessão do aluno não abre o painel do professor',!(await pr.evaluate(()=>localStorage.getItem('lab37-prof-sessao'))));
await pr.fill('#em','curioso@exemplo.com');await pr.click('#pe');await pr.waitForSelector('#cd');
ok('e-mail de fora: mesma tela, sem código à mostra',await pr.locator('#tc').count()===0);
await pr.fill('#cd','123456');await pr.click('#en');await pr.waitForFunction(()=>/não confere/i.test(document.querySelector('#er').textContent));
ok('e-mail de fora não entra',await pr.locator('#nav.hide').count()===1);
await pr.click('#vt');await pr.fill('#em','prof@teste.lab');await pr.click('#pe');await pr.waitForSelector('#tc');
await pr.fill('#cd',await pr.locator('#tc').innerText());await pr.click('#en');await pr.waitForSelector('.al');
ok('professor entra com e-mail + código e vê a turma',await pr.locator('.al').count()>=4&&/Ana/.test(await pr.locator('#app').innerText()));
ok('o aluno que acabou de treinar aparece na turma',/Você \(teste\)/.test(await pr.locator('#app').innerText()));
await pr.click('.al[data-id="ANA"]');await pr.waitForSelector('#nc');
ok('ficha do aluno mostra treino e fala',/Missões na semana/.test(await pr.locator('#app').innerText())&&/Palavras que mais travam/.test(await pr.locator('#app').innerText()));
await pr.click('nav button[data-t="novo"]');await pr.fill('#nm','Zeca');await pr.click('#cr');
ok('sem confirmar a idade não cria a conta',/confirmação de idade/.test(await pr.locator('#er').innerText()));
await pr.check('#au');await pr.click('#cr');await pr.waitForSelector('#cod');
const cod=(await pr.locator('#cod').innerText()).trim();
ok('professor cria aluno e recebe o código de acesso',/^[A-Z0-9]{3}-[A-Z0-9]{6}$/.test(cod),cod);
ok('código não fica guardado em claro no banco',!(await pr.evaluate(c=>localStorage.getItem('lab37-teste-db').includes(c.slice(4)),cod)));
await pr.click('nav button[data-t="ajustes"]');await pr.waitForSelector('#sc');
await pr.fill('#c2','Fala primeiro, corrige depois.');await pr.click('#sc');await pr.waitForFunction(()=>!document.querySelector('#toast').classList.contains('hide'));
ok('admin vê e salva os ajustes do app',/Equipe/.test(await pr.locator('#app').innerText()));
await pr.fill('#pp0','R$ 49/mês');await pr.click('#sp');await pr.waitForFunction(()=>/Planos salvos/.test(document.querySelector('#toast').textContent));
ok('painel salva planos e preços',(await pr.inputValue('#pp0'))==='R$ 49/mês');
const alvos=await pr.evaluate(()=>[...document.querySelectorAll('button,input:not([type=checkbox]),select')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<44).map(e=>e.id||e.textContent.slice(0,12)));
ok('painel: todo toque tem 44 px ou mais',alvos.length===0,alvos.join(','));

// ---------- o código criado pelo professor abre o app do aluno ----------
await al.evaluate(()=>{localStorage.removeItem('ge-v1');localStorage.removeItem('lab37-sessao')});
await al.goto(BASE+'/lab37/');await al.waitForSelector('#cod');await al.fill('#cod',cod);await al.click('#en');await al.waitForSelector('#nome');
ok('código do professor entra no app do aluno com o nome dele',(await al.inputValue('#nome'))==='Zeca');
await al.click('#go');await al.waitForSelector('#nav:not(.hide)');await al.click('nav button[data-t="prof"]');
ok('ajuste do admin chega no app do aluno (recado do professor)',/Fala primeiro, corrige depois\./.test(await al.locator('#app').innerText()));
ok('preço mudado no painel aparece para o aluno',/R\$ 49\/mês/.test(await al.locator('#app').textContent())); // textContent: a etiqueta do preço é exibida em MAIÚSCULAS pelo CSS

// ---------- quem já usava sem conta não perde nada nem fica trancado ----------
await al.evaluate(()=>{localStorage.removeItem('lab37-sessao');localStorage.setItem('ge-v1',JSON.stringify({nome:'Antiga',nivel:2,obj:'Viagem',duo:0,inicio:'2026-12-01',xp:777,feitos:['2026-12-01','2026-12-02'],acertos:5}))});
await al.goto(BASE+'/lab37/');await al.waitForSelector('#nav:not(.hide)');
ok('save antigo sem conta abre direto, com o progresso intacto',/Antiga/.test(await al.locator('#app').innerText())&&(await al.evaluate(()=>JSON.parse(localStorage.getItem('ge-v1')).xp))===777);
await al.click('nav button[data-t="perfil"]');
ok('...e o Perfil oferece conectar o código',await al.locator('#con').count()===1);

const sw=await (await ctx.request.get(BASE+'/lab37/sw.js')).text();
ok('cache do app do aluno não engole o app do professor',sw.includes('/lab37/prof/')&&sw.includes('"api.js"'));
ok('sem erro de JS nem de CSP nos dois apps',!errs.length,errs.join(' | '));
}catch(e){ok('o teste chegou até o fim (parou depois de '+R.length+' checagens)',false,String(e.message).split('\n')[0])} // erro de roteiro vira FAIL com o motivo no placar
await b.close();
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} PASS`);process.exit(f?1:0);})();
