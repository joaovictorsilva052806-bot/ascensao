// Cardápio Maria Maria: "AMANHÃ CEDO", CARDÁPIO PELA HORA e ADICIONAIS DENTRO DO LANCHE (08/12/2026, camada A do Café na Porta).
// Antes: só dava para escolher horário de hoje (com a padaria aberta); "Adicionais" era uma categoria solta no meio do cardápio;
// de manhã o cliente rolava lanches e burgers até achar o café.
// Agora: depois dos horários de hoje vem o grupo "📅 Amanhã cedo (dd/mm)" com 6h30-9h (dentro do horário de amanhã; domingo abre 6h30);
// a mensagem diz "📅 Para AMANHÃ (dd/mm) às 07h00" (sem previsão em minutos); o "Pedir de novo" ganha "📅 Amanhã cedo";
// até 11h "Bebidas quentes" vem primeiro; "Adicionais" abre dentro dos lanches (na busca aparece normal).
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/cardapio-maria-amanha.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const U='http://localhost:'+(process.env.QA_PORT||8000)+'/cardapio/maria-maria/';
const clock=iso=>`(()=>{const T=new Date('${iso}').getTime();const off=T-Date.now();const D=Date;class F extends D{constructor(...a){a.length?super(...a):super(D.now()+off)}static now(){return D.now()+off}}globalThis.Date=F})()`;
(async()=>{const b=await chromium.launch();
for(const [w,h,iso,tag0] of [[390,844,'2026-12-09T08:00:00-03:00','qua 8h'],[320,640,'2026-12-12T15:00:00-03:00','sáb 15h']]){const tag=w+'px '+tag0;
const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,timezoneId:'America/Sao_Paulo'});
await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:''}));
await ctx.addInitScript(clock(iso));
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text()))errs.push(m.text())});
const wa=[];await p.exposeFunction('__wa',u=>wa.push(decodeURIComponent(u.split('text=')[1]||'')));
await p.addInitScript(()=>{const o=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(/wa\.me/.test(this.href)){window.__wa(this.href);return}return o.apply(this,arguments)}});
const W=(t=250)=>p.waitForTimeout(t);const C=s=>p.evaluate(s=>document.querySelector(s).scrollIntoView({block:'center'}),s);
await p.goto(U);await W(500);
const cats=await p.$$eval('#cats a',a=>a.map(x=>x.textContent));
if(tag0==='qua 8h')ok(tag+': até 11h, "Bebidas quentes" é a 1ª categoria',cats[0]==='Bebidas quentes',cats.join('|'));
else ok(tag+': à tarde, ordem do cardápio impresso (Lanches primeiro)',cats[0]==='Lanches',cats.join('|'));
ok(tag+': "Adicionais" não é categoria solta',!cats.includes('Adicionais'),cats.join('|'));
ok(tag+': "Adicionais" abre dentro dos lanches',await p.locator('details.adic').count()===1&&/para o seu lanche/.test(await p.textContent('details.adic summary')));
const sh=(await p.locator('details.adic summary').boundingBox()).height;ok(tag+': resumo dos adicionais com 44 px ou mais',sh>=44,sh);
await p.fill('#busca','bacon');await W(300);
ok(tag+': na busca, adicional aparece normal',(await p.$$eval('#menu .item .t b',a=>a.map(x=>x.textContent))).includes('Bacon'));
await p.fill('#busca','');await W(300);
// horários
const opts=await p.$$eval('#cHora option',o=>o.map(x=>x.value));
const grp=await p.$$eval('#cHora optgroup',g=>g.map(x=>x.label));
ok(tag+': grupo "📅 Amanhã cedo (dd/mm)"',grp.length===1&&/Amanhã cedo \(\d\d\/\d\d\)/.test(grp[0]),grp.join('|'));
if(tag0==='qua 8h')ok(tag+': amanhã (qui) 6h às 21h: 06h30, 07h00, 07h30, 08h00, 09h00',opts.filter(x=>/^Amanhã/.test(x)).join(',')==='Amanhã 06h30,Amanhã 07h00,Amanhã 07h30,Amanhã 08h00,Amanhã 09h00',opts.join(','));
else ok(tag+': amanhã é domingo (abre 6h30): começa em 06h30',opts.filter(x=>/^Amanhã/.test(x))[0]==='Amanhã 06h30',opts.join(','));
ok(tag+': horários de hoje continuam antes',/^O quanto antes$/.test(opts[0]),opts[0]);
// pedido para amanhã
const add=n=>p.locator('#menu .item').filter({has:p.locator('.t b',{hasText:new RegExp('^'+n+'$')})}).locator('.add');
await add('Café coado').evaluate(e=>e.scrollIntoView({block:'center'}));await add('Café coado').click();await W();
await p.selectOption('#cHora','Amanhã 07h00');await p.fill('#cNome','Teste');await C('#send');await p.click('#send');await W();
const m=wa.at(-1)||'';
ok(tag+': mensagem "📅 Para AMANHÃ (dd/mm) às 07h00"',/📅 Para AMANHÃ \(\d\d\/\d\d\) às 07h00/.test(m),m);
ok(tag+': sem "previsão ~N min" em pedido de amanhã',!/previsão/.test(m),m);
// pedir de novo para amanhã cedo
await p.goto(U+'?x');await W(500);
ok(tag+': "Pedir de novo" tem "📅 Amanhã cedo"',await p.isVisible('#dnAm'));
const ab=await p.$$eval('#denovo button',a=>a.map(x=>x.getBoundingClientRect().height));ok(tag+': botões do "Pedir de novo" com 44 px ou mais',ab.every(x=>x>=44),ab.join(','));
await p.click('#dnAm');await W(500);
ok(tag+': "Amanhã cedo" repõe o pedido e escolhe amanhã 07h00',(await p.inputValue('#cHora'))==='Amanhã 07h00'&&(await p.inputValue('#cNome'))==='Teste',await p.inputValue('#cHora'));
ok(tag+': aviso troca "pronto em 20 min" por "Para amanhã às 07h00"',/Para amanhã às 07h00/.test(await p.textContent('#eta'))&&!/min/.test(await p.textContent('#eta')),await p.textContent('#eta'));
// equipe: pedido de amanhã mostra o horário
await p.goto(U+'#pedidos');await W(300);await p.fill('#pdTxt',m);await p.click('#pdAdd');await W();
ok(tag+': na equipe, o pedido mostra "Amanhã 07h00"',/Amanhã 07h00/.test(await p.textContent('#pdList')));
const ov=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok(tag+': sem rolagem lateral',ov<=1,ov);
ok(tag+': console sem erro',!errs.length,errs.join(' | '));
await ctx.close()}
await b.close();R.forEach(x=>console.log(x));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length} PASS`);process.exit(f?1:0)})();
