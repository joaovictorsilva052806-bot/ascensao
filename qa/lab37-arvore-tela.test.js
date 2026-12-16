// LAB 37: árvore de habilidades na tela (16/12/2026), no modo teste local (nada sai deste navegador).
// Antes: a aba Trilha era uma lista única de missões e o professor não tinha como criar missão. Agora: o professor cria uma
// unidade com missão em Ajustes > Editar a trilha; o aluno vê a unidade nova na Trilha, trancada até terminar a anterior ou
// até o teste de nível chegar ao nível dela, e aí faz a missão.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/lab37-arvore-tela.test.js
const {chromium}=require('playwright');const BASE=process.env.QA_URL||'http://localhost:8000';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+x:''));
(async()=>{const b=await chromium.launch();let onde=null;
try{
const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
await ctx.route(/\/lab37\/missoes\.js(\?|$)/,async r=>{try{const res=await r.fetch();await r.fulfill({response:res,body:(await res.text()).replace(/api:\s*"[^"]*"/,'api: ""')})}catch(e){}});
await ctx.route(/^https:\/\/script\.google(usercontent)?\.com\//,r=>r.abort());
const errs=[];const nova=async()=>{const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));return p};
const pr=await nova();onde=pr;await pr.goto(BASE+'/lab37/prof/');await pr.waitForSelector('#em');
await pr.fill('#em','prof@teste.lab');await pr.click('#pe');await pr.waitForSelector('#tc');
await pr.fill('#cd',await pr.locator('#tc').innerText());await pr.click('#en');await pr.waitForSelector('nav:not(.hide)');
await pr.click('nav button[data-t="ajustes"]');await pr.click('#etr');await pr.waitForSelector('#nu');
ok('o editor mostra a unidade 1 com as missões de sempre',/Unidade 1 · Primeiros passos/.test(await pr.textContent('#app')));
await pr.click('#nu');await pr.fill('#ut','No trabalho');await pr.selectOption('#un','A1');
await pr.click('#nm2');await pr.click('#sm');ok('missão sem título é barrada',/título/.test(await pr.textContent('#er')));
await pr.fill('#mt','Primeira reunião');await pr.fill('#mp','meeting = reunião\ndeadline = prazo');await pr.fill('#mf','Let\'s start the meeting.');
await pr.fill('#mq','Como se diz prazo?');await pr.fill('#mo0','deadline');await pr.fill('#mo1','dead time');await pr.check('input[name=mc][value="0"]');
await pr.click('#sm');await pr.waitForSelector('#su');
ok('a missão guardada aparece na unidade',/Primeira reunião/.test(await pr.textContent('#app'))&&/3 passos/.test(await pr.textContent('#app')));
await pr.click('#su');await pr.waitForSelector('#nu');
ok('a unidade salva aparece na trilha do painel',/Unidade 2 · No trabalho/.test(await pr.textContent('#app')));
const al=await nova();onde=al;await al.goto(BASE+'/lab37/');await al.waitForSelector('#cod');
await al.fill('#cod','tst-aluno1');await al.click('#en');await al.waitForSelector('#nome');await al.click('#go');await al.waitForSelector('#nav:not(.hide)');
if(await al.locator('#obs').count())await al.click('#obs');
await al.click('nav button[data-t="trilha"]');await al.waitForSelector('.un');
ok('o aluno vê a unidade nova na Trilha',/Unidade 2 · No trabalho/.test(await al.textContent('#app')));
const trancada=await al.locator('.node[data-u]:not([data-u="u1"])').count()===0;
ok('a unidade nova começa trancada e explica como abrir',trancada&&/Abre quando você terminar a unidade anterior/.test(await al.textContent('#app')));
await al.evaluate(()=>{const s=JSON.parse(localStorage.getItem('ge-v1'));s.cefr='A1';localStorage.setItem('ge-v1',JSON.stringify(s))});
await al.reload();await al.waitForSelector('#nav:not(.hide)');if(await al.locator('#obs').count())await al.click('#obs');
await al.click('nav button[data-t="trilha"]');await al.waitForSelector('.un');
const n2=al.locator('.node[data-u]:not([data-u="u1"])').first();
ok('com o teste de nível em A1, a unidade A1 abre',await n2.count()===1&&!(await n2.isDisabled()));
await n2.click();await al.waitForSelector('.stepn');
ok('a missão criada pelo professor abre no app do aluno',/Passo 1/.test(await al.textContent('.stepn')));
ok('nenhum erro de script nas duas telas',errs.length===0,errs.join(' | '));
}catch(e){let t='';try{t=(await onde.locator('#app').innerText()).replace(/\s+/g,' ').slice(0,200)}catch(_){}R.push('FAIL roteiro parou: '+String(e.message).split('\n')[0]+' · tela['+t+']');}
await b.close();R.forEach(x=>console.log(x));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' PASS');process.exit(f?1:0);})();
