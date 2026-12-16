// LAB 37: aulas agendadas na tela (ideia do Dudu em 10/12/2026), no modo teste local (nada sai deste navegador).
// Antes: o aluno só tinha "Quero marcar uma aula", que abria uma mensagem pedindo os horários ao professor.
// Agora: o professor abre um horário na aba Aulas do painel, o aluno logado vê o horário livre na aba Professor e marca;
// o painel mostra quem marcou. Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/lab37-aulas-tela.test.js
const {chromium}=require('playwright');const BASE=process.env.QA_URL||'http://localhost:8000';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+x:''));
(async()=>{const b=await chromium.launch();let onde=null;
try{
const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
await ctx.route(/\/lab37\/missoes\.js(\?|$)/,async r=>{try{const res=await r.fetch();await r.fulfill({response:res,body:(await res.text()).replace(/api:\s*"[^"]*"/,'api: ""')})}catch(e){}});
await ctx.route(/^https:\/\/script\.google(usercontent)?\.com\//,r=>r.abort());
const errs=[];const nova=async()=>{const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));return p};
// painel: entra pelo código e abre um horário amanhã às 19h
const pr=await nova();onde=pr;await pr.goto(BASE+'/lab37/prof/');await pr.waitForSelector('#em');
await pr.fill('#em','prof@teste.lab');await pr.click('#pe');await pr.waitForSelector('#tc');
await pr.fill('#cd',await pr.locator('#tc').innerText());await pr.click('#en');await pr.waitForSelector('nav:not(.hide)');
ok('o painel tem a aba Aulas',await pr.locator('nav button[data-t="aulas"]').count()===1);
await pr.click('nav button[data-t="aulas"]');await pr.waitForSelector('#ab');
await pr.click('#ab');ok('sem dia e hora, a tela pede os dois',/dia e a hora/.test(await pr.textContent('#er')));
const amanha=await pr.evaluate(()=>{const d=new Date(Date.now()+864e5);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')});
await pr.fill('#ad',amanha);await pr.fill('#ah','19:00');await pr.selectOption('#du','30');await pr.click('#ab');
await pr.waitForFunction(()=>/Livre/.test((document.querySelector('#la')||{}).textContent||''));
ok('o horário aberto aparece como livre',/19:00/.test(await pr.textContent('#la'))&&/30 min/.test(await pr.textContent('#la')));
await pr.fill('#ad',amanha);await pr.fill('#ah','19:15');await pr.click('#ab');await pr.waitForFunction(()=>document.querySelector('#er').textContent.length>0);
ok('horário que se cruza com outro é barrado com explicação',/se cruza/.test(await pr.textContent('#er')));
// aluno: entra com o código de teste e marca o horário na aba Professor
const al=await nova();onde=al;await al.goto(BASE+'/lab37/');await al.waitForSelector('#cod');
await al.fill('#cod','tst-aluno1');await al.click('#en');await al.waitForSelector('#nome');await al.click('#go');await al.waitForSelector('#nav:not(.hide)');
if(await al.locator('#obs').count())await al.click('#obs');
await al.click('nav button[data-t="prof"]');await al.waitForSelector('[data-au]');
ok('o aluno vê o horário livre com dia, hora e duração',/19:00 · 30 min/.test(await al.locator('[data-au]').first().innerText()));
ok('o botão do horário tem altura de toque (44 px)',(await al.locator('[data-au]').first().boundingBox()).height>=44);
await al.locator('[data-au]').first().click();await al.waitForSelector('#dsm');
ok('depois de marcar, o aluno vê a própria aula e pode desmarcar',/Sua aula/.test(await al.textContent('#hor')));
// painel: mostra quem marcou
onde=pr;await pr.click('nav button[data-t="turma"]');await pr.click('nav button[data-t="aulas"]');
await pr.waitForFunction(()=>/Marcada por/.test((document.querySelector('#la')||{}).textContent||''));
ok('o painel mostra o aluno que marcou e troca Apagar por Cancelar',await pr.locator('[data-ap][data-al]:not([data-al=""])').count()===1&&/Cancelar/.test(await pr.textContent('#la')));
ok('nenhum erro de script nas duas telas',errs.length===0,errs.join(' | '));
}catch(e){let t='';try{t=(await onde.locator('#app').innerText()).replace(/\s+/g,' ').slice(0,200)}catch(_){}R.push('FAIL roteiro parou: '+String(e.message).split('\n')[0]+' · tela['+t+']')}
await b.close();R.forEach(x=>console.log(x));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' PASS');process.exit(f?1:0)})();
