// Onboarding em tela pequena: no /comecar/, em 320x568 (iPhone SE 1ª geração), 360x640 (Android pequeno) e 390x844,
// cada passo do Despertar mostra o botão de agir inteiro na tela SEM rolar (Despertar, Bora, idade, rotina, foco,
// campo da meta e "Começar a jogar"), sem rolagem lateral e sem erro de console; no fim o jogo abre com as missões
// e o nome fica salvo. Guarda contra um texto ou opção nova empurrar o botão para fora da tela do celular pequeno.
// Rode com: python3 -m http.server 8000 & node qa/onboarding-tela-pequena.test.js
const {chromium}=require('playwright');const U=(process.env.QA_URL||'http://localhost:8000/')+'comecar/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
// todos os elementos visíveis do seletor, inteiros dentro da janela (sem rolar) e sem rolagem lateral
const cabe=(p,sel)=>p.evaluate(sel=>{const W=document.documentElement.clientWidth,H=innerHeight;
  const els=[...document.querySelectorAll(sel)].filter(e=>e.getClientRects().length);
  const fora=els.filter(e=>{const r=e.getBoundingClientRect();return r.top<0||r.left<0||r.bottom>H+0.5||r.right>W+0.5;}).map(e=>(e.id||e.textContent.trim().slice(0,16))+'@'+Math.round(e.getBoundingClientRect().bottom));
  return {n:els.length,fora,lado:document.documentElement.scrollWidth>W,rolou:scrollY};},sel);
(async()=>{const b=await chromium.launch();
for(const [w,h] of [[320,568],[360,640],[390,844]]){const tag=w+'x'+h+':';
  const ctx=await b.newContext({viewport:{width:w,height:h},serviceWorkers:'block',timezoneId:'America/Sao_Paulo'});
  await ctx.addInitScript(()=>{localStorage.setItem('asc-u-tele',JSON.stringify({asked:1}));localStorage.setItem('asc-d1-qa','1');});
  await ctx.route(/fonts\.googleapis|fonts\.gstatic|script\.google|workers\.dev/,r=>r.abort());
  const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.goto(U);await p.waitForSelector('#q_perm',{state:'visible'});await p.waitForTimeout(400);
  const passos=[['Despertar','#q_perm',()=>p.click('#q_perm')],
    ['nome + Bora','#q_name,#q_n0',async()=>{await p.fill('#q_name','Bia');await p.click('#q_n0');}],
    ['idade (5 opções)','#q_age button',()=>p.locator('#q_age button').nth(2).click()],
    ['rotina (todas as opções)','#q_occ button',()=>p.locator('#q_occ button').nth(1).click()],
    ['foco + meta + Começar a jogar','#q_focus button,#q_goal,#q_done',()=>p.click('#q_done')]];
  for(const [nome,sel,age] of passos){
    await p.waitForSelector(sel.split(',').pop(),{state:'visible'});await p.waitForTimeout(350);
    const c=await cabe(p,sel);
    ok(tag+' '+nome+': tudo à vista sem rolar',c.n>0&&!c.fora.length,'n='+c.n+' fora='+c.fora.join(' '));
    ok(tag+' '+nome+': sem rolagem lateral',!c.lado);
    await age();}
  await p.waitForSelector('.quest',{state:'attached',timeout:15000}).catch(()=>{});await p.waitForTimeout(800);
  const st=await p.evaluate(()=>({q:[...document.querySelectorAll('.quest')].filter(e=>e.getClientRects().length).length,
    cfg:JSON.parse(localStorage.getItem('asc-u-cfg')||'{}'),lado:document.documentElement.scrollWidth>document.documentElement.clientWidth}));
  ok(tag+' jogo abriu com missões',st.q>0,'quests='+st.q);
  ok(tag+' nome salvo',JSON.stringify(st.cfg).includes('Bia'));
  ok(tag+' app sem rolagem lateral',!st.lado);
  ok(tag+' console limpo',!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('PASS')).length+'/'+R.length);process.exit(R.some(x=>x.startsWith('FAIL'))?1:0);})();
