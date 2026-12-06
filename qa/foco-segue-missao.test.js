// Aba Foco: depois de concluir a 1ª missão, a lista "Quest ligada ao foco" ficava presa na missão já feita,
// enquanto o Sistema mandava "FOCAR NA MISSÃO" na próxima. "Começar 25 min" então não concluía nada no fim do bloco.
// Agora a lista segue a missão do Sistema quando a escolhida já foi feita hoje; escolha do jogador em quest aberta é mantida.
// Rode com: python3 -m http.server 8000 & node qa/foco-segue-missao.test.js
const {chromium}=require('playwright');const B=process.env.QA_URL||'http://localhost:8000';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
(async()=>{const b=await chromium.launch();
for(const [nome,vp,rm] of [['android 360',{width:360,height:800},'no-preference'],['iphone 390 reduce',{width:390,height:844},'reduce']]){
const c=await b.newContext({viewport:vp,isMobile:true,hasTouch:true,reducedMotion:rm,locale:'pt-BR',timezoneId:'America/Sao_Paulo'});
await c.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());await c.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
await c.addInitScript(()=>{try{localStorage.setItem('asc-d1-qa','1')}catch(e){}});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-12-05T10:00:00-03:00')});
await p.goto(B+'/comecar/');await p.clock.runFor(6000);
await p.click('#q_perm');await p.clock.runFor(1500);await p.fill('#q_name','Lia');await p.click('#q_n0');await p.clock.runFor(1500);
await p.getByRole('button',{name:/18 a 29/}).click();await p.clock.runFor(1500);await p.getByRole('button',{name:/Faculdade/}).click();await p.clock.runFor(1500);
await p.click('#q_done');await p.clock.runFor(7000);
const fechaTl=async()=>{const n=p.locator('#tlModal button.ghost').filter({visible:true});if(await n.count()){await n.first().click();await p.clock.runFor(1500);}};
const tab=async t=>{await fechaTl();await p.locator('button').filter({hasText:new RegExp('^\\s*'+t+'\\s*$','i')}).filter({visible:true}).first().click();await p.clock.runFor(1500);};
const st=()=>p.evaluate(()=>{const s=document.getElementById('focusQuest');const m=document.querySelector('#fzTop .fzt');return {val:s.value,txt:s.options[s.selectedIndex]&&s.options[s.selectedIndex].text,mis:m&&m.textContent};});
const log=()=>p.evaluate(()=>{const pr=JSON.parse(localStorage.getItem('asc-u-prog')||'{}');const d=Object.values(pr.log||{}).flat();return d.map(e=>e.q);});
await tab('foco');const a=await st();
ok(nome+': antes do 1º Feito a lista mostra a missão do Sistema',a.mis&&a.txt&&a.txt.startsWith(a.mis.replace(/…$/,'').slice(0,15)),JSON.stringify(a));
const q1=a.val;
await tab('hoje');for(let i=0;i<5&&!(await log()).includes(q1);i++){await p.getByRole('button',{name:/^Feito$/}).filter({visible:true}).first().click().catch(()=>{});await p.clock.runFor(2500);}
ok(nome+': 1ª missão concluída pelo Feito',(await log()).includes(q1));
const n=p.getByRole('button',{name:/Não, obrigado/}).filter({visible:true});if(await n.count()){await n.first().click();await p.clock.runFor(2000);}
await tab('foco');const b2=await st();
ok(nome+': depois do Feito a lista sai da missão já feita',b2.val&&b2.val!==q1,JSON.stringify(b2));
ok(nome+': lista e "FOCAR NA MISSÃO" mostram a mesma missão',b2.mis&&b2.txt&&b2.txt.startsWith(b2.mis.replace(/…$/,'').slice(0,15)),JSON.stringify(b2));
// escolha do jogador numa quest ainda aberta é mantida
const outra=await p.evaluate(v=>{const s=document.getElementById('focusQuest');const o=[...s.options].find(o=>o.value&&o.value!==v);return o&&o.value;},b2.val);
if(outra){await p.selectOption('#focusQuest',outra);await tab('hoje');await tab('foco');const c2=await st();ok(nome+': escolha do jogador em quest aberta continua',c2.val===outra,JSON.stringify(c2));
  await p.selectOption('#focusQuest',b2.val);}
// bloco de 25 min conclui a missão da vez
await p.locator('#focusStart').click();await p.clock.runFor(25*60000+5000);await p.clock.runFor(3000);
for(let i=0;i<4;i++){const j=p.locator('.sysmodal button.go').filter({visible:true});if(await j.count()){await j.first().click().catch(()=>{});await p.clock.runFor(1500);}}
ok(nome+': fim do bloco de 25 min conclui a missão da vez',(await log()).includes(b2.val),JSON.stringify(await log()));
ok(nome+': sem erro de JS',!errs.length,errs.join(' | '));await c.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
