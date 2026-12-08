// Cardápio Maria Maria: PERFIS DA EQUIPE (08/12/2026). JV: "duas versões... dos empregados, do Germano (gerente) e do Bernardo (dono)".
// Antes: qualquer celular que abria a equipe via tudo, inclusive o caixa do dia e o faturamento do mês.
// Agora: Balcão (Pedidos, Comanda, Salgados; sem valores do caixa), Gerente (+ Painel do dia e configurações) e
// Dono (+ visão da semana/mês, origem e Café na Porta). PIN de 4 números só no celular, guardado com hash; Balcão nunca pede PIN.
// Celular que já usava a equipe antes começa como Gerente (nada some de quem já usa).
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/cardapio-maria-perfis.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const U='http://localhost:'+(process.env.QA_PORT||8000)+'/cardapio/maria-maria/';
(async()=>{const b=await chromium.launch();const errs=[];
const nova=async(w,seed)=>{const ctx=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true});await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:''}));
  if(seed)await ctx.addInitScript(s=>{if(!sessionStorage.s){for(const k in s)localStorage.setItem('pad_'+k,JSON.stringify(s[k]));sessionStorage.s=1}},seed);
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_/.test(m.text()))errs.push(m.text())});p.dq=[];p.on('dialog',d=>{const v=p.dq.shift();v==null?d.dismiss():d.accept(v)});return {ctx,p}};
const W=(p,t=350)=>p.waitForTimeout(t);const tabs=p=>p.$$eval('#tabbar [data-go]',a=>a.map(x=>x.dataset.go));
const vis=(p,s)=>p.locator(s).first().isVisible();
for(const w of [390,320]){const T=w+'px: ';
{const {ctx,p}=await nova(w);
await p.goto(U);await W(p,500);ok(T+'no cardápio do cliente o botão de perfil não aparece',await p.locator('#perfBtn').isHidden());
await p.goto(U+'#pedidos');await W(p,500);
ok(T+'celular novo entra como Balcão',/Balcão/.test(await p.textContent('#perfBtn')));
ok(T+'Balcão: sem a aba Painel',!(await tabs(p)).includes('dono'),(await tabs(p)).join(','));
await p.goto(U+'#dono');await W(p);ok(T+'Balcão: #dono volta para Pedidos',await p.locator('#tab-pedidos').isVisible()&&await p.locator('#tab-dono').isHidden());
await p.goto(U+'#comanda');await W(p);ok(T+'Balcão: comanda sem o "Caixa de hoje"',!(await vis(p,'#caixa')));
const bh=(await p.locator('#perfBtn').boundingBox()).height;ok(T+'botão de perfil com 44 px ou mais',bh>=44,bh);
await p.click('#perfBtn');await W(p);ok(T+'janela de perfis com nome e 3 opções',await p.locator('#perfDlg[open]').count()===1&&await p.locator('#perfOps [data-perf]').count()===3);
await p.click('[data-perf="ger"]');await W(p);
ok(T+'Gerente (sem PIN criado) entra direto e vê o Painel',(await tabs(p)).includes('dono'));
await p.goto(U+'#dono');await W(p,500);
ok(T+'Gerente vê o caixa do dia',await vis(p,'#kpis .khero'));
ok(T+'Gerente não vê a visão do dono nem o mês',!(await vis(p,'#donoHero'))&&!(await vis(p,'#contaApp')));
await p.click('#perfBtn');await W(p);await p.click('[data-perf="dono"]');await W(p,500);
ok(T+'Dono vê a visão da semana',await vis(p,'#donoHero')&&/Visão do dono/i.test(await p.textContent('#donoHero')));
ok(T+'Dono vê os pedidos pelo app no mês',await vis(p,'#contaApp'));
// cria PINs
await p.click('#gPerf>summary');await W(p);
p.dq.push('1234');await p.click('[data-pinset="dono"]');await W(p,500);
p.dq.push('5678');await p.click('[data-pinset="ger"]');await W(p,500);
const pins=await p.evaluate(()=>localStorage.getItem('pad_pins')||'');ok(T+'PIN guardado com hash (não aparece "1234")',pins.length>20&&!/1234|5678/.test(pins),pins.slice(0,40));
await p.click('#perfBtn');await W(p);await p.click('[data-perf="balcao"]');await W(p,500);
ok(T+'voltar para Balcão não pede PIN',/Balcão/.test(await p.textContent('#perfBtn'))&&!(await tabs(p)).includes('dono'));
await p.click('#perfBtn');await W(p);await p.click('[data-perf="dono"]');await W(p);
ok(T+'Dono com PIN pede o PIN',await p.locator('#perfPin').isVisible());
await p.fill('#perfPin','1111');await p.click('#perfOk');await W(p);
ok(T+'PIN errado avisa e não entra',/PIN errado/.test(await p.textContent('#perfErr'))&&/Balcão/.test(await p.textContent('#perfBtn')));
await p.fill('#perfPin','1234');await p.click('#perfOk');await W(p,500);
ok(T+'PIN certo entra como Dono',/Dono/.test(await p.textContent('#perfBtn'))&&(await tabs(p)).includes('dono'));
await p.reload();await W(p,500);ok(T+'perfil fica guardado no celular',/Dono/.test(await p.textContent('#perfBtn')));
const ov=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok(T+'sem rolagem lateral',ov<=1,ov);
await ctx.close()}
{const {ctx,p}=await nova(w,{eqdev:1});await p.goto(U+'#dono');await W(p,500);
ok(T+'celular que já usava a equipe começa como Gerente (nada some)',/Gerente/.test(await p.textContent('#perfBtn'))&&await p.locator('#tab-dono').isVisible());await ctx.close()}
}
ok('console sem erro',!errs.length,errs.join(' | '));
await b.close();R.forEach(x=>console.log(x));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length} PASS`);process.exit(f?1:0)})();
