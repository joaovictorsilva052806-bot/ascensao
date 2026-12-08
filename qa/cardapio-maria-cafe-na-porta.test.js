// Cardápio Maria Maria: CAFÉ NA PORTA, a assinatura de café da manhã (08/12/2026, camada B; spec 8-cafe-na-porta-spec.md).
// Antes: não havia assinatura. O cliente pedia todo dia de novo; a padaria não sabia de véspera quantas cestas separar.
// Agora: no Painel a equipe cola as cestas ("nome | itens | preço"); cesta sem preço fica escondida. O cliente monta em 1 tela
// (cesta, dias com mínimo 3, horário, retirar) e manda "Quero assinar" com #CN-XXXX, valor da semana e Pix. Colar essa mensagem
// em Pedidos cria o assinante; "Lista de amanhã" soma a produção e separa por cliente; pausado e domingo ficam fora; pular só até 18h.
// A entrega começa DESLIGADA (só retirada) e liga no Painel com taxa configurável.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/cardapio-maria-cafe-na-porta.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const U='http://localhost:'+(process.env.QA_PORT||8000)+'/cardapio/maria-maria/';
const clock=iso=>`(()=>{const T=new Date('${iso}').getTime();const off=T-Date.now();const D=Date;class F extends D{constructor(...a){a.length?super(...a):super(D.now()+off)}static now(){return D.now()+off}}globalThis.Date=F})()`;
const errs=[];
async function nova(b,iso,w=390,seed=null){const ctx=await b.newContext({viewport:{width:w,height:844},isMobile:true,hasTouch:true,timezoneId:'America/Sao_Paulo'});
await ctx.addInitScript(()=>{if(!localStorage.getItem('pad_perfil'))localStorage.setItem('pad_perfil','"dono"')}); /* 08/12: celular novo entra como Balcão; este teste usa a equipe inteira (perfil Dono) */

  await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:''}));await ctx.addInitScript(clock(iso));
  if(seed)await ctx.addInitScript(s=>{if(!sessionStorage.getItem('__s')){for(const k in s)localStorage.setItem('pad_'+k,JSON.stringify(s[k]));sessionStorage.setItem('__s','1')}},seed);
  await ctx.addInitScript(()=>{window.__cp=[];try{Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{window.__cp.push(t);return Promise.resolve()}},configurable:true})}catch(e){}});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text()))errs.push(m.text())});
  p.wa=[];await p.exposeFunction('__wa',u=>p.wa.push(decodeURIComponent(u.split('text=')[1]||'')));
  await p.addInitScript(()=>{const o=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(/wa\.me/.test(this.href)){window.__wa(this.href);return}return o.apply(this,arguments)}});
  return {ctx,p}}
const CESTAS=[["ce1","Pão nosso","6 pães franceses + 4 pães de queijo",15],["ce2","Mesa farta","10 pães franceses + 1 bolo de fubá",30]];
const assin=(id,n,dias,st='ativo',it='6 pães franceses + 4 pães de queijo',j='07h00')=>({id,n,ce:'ce1',ceN:'Pão nosso',it,pr:15,dias,j,mo:'ret',b:'',e:'',st,pg:{},pula:[],t:1});
(async()=>{const b=await chromium.launch();
// 1. Fluxo completo, terça 08/12 10h (amanhã = quarta)
{const {ctx,p}=await nova(b,'2026-12-08T10:00:00-03:00');const W=(t=250)=>p.waitForTimeout(t);
await p.goto(U);await W(500);
ok('sem cesta com preço, o cartão não aparece',await p.locator('#cnCard').isHidden());
await p.goto(U+'#dono');await W(400);await p.click('#gCn>summary');await W();
await p.fill('#cnTxt','Pão nosso | 6 pães franceses + 4 pães de queijo | 15\nMesa farta | 10 pães franceses + 1 bolo de fubá | A CONFERIR');await p.click('#cnAdd');await W();
const lst=await p.textContent('#cnList');ok('Painel lista as 2 cestas, a sem preço marcada "escondida"',/Pão nosso/.test(lst)&&/R\$ 15,00/.test(lst)&&/A CONFERIR \(escondida\)/.test(lst),lst);
ok('entrega da assinatura vem desligada',!(await p.isChecked('#cnEntOn')));
await p.goto(U);await W(500);
ok('com cesta com preço, o cartão aparece',await p.locator('#cnCard').isVisible());
await p.click('#cnCard>summary');await W();
const ces=await p.$$eval('#cnCestas label b:first-child',a=>a.map(x=>x.textContent));ok('cliente só vê a cesta com preço',ces.join('|')==='Pão nosso',ces.join('|'));
ok('só retirada: o botão Entregar não aparece',await p.locator('#cnModo').isHidden());
const dh=await p.$$eval('#cnDias button',a=>a.map(x=>x.getBoundingClientRect().height));ok('dias com toque de 44 px ou mais',dh.length===6&&dh.every(x=>x>=44),dh.join(','));
ok('soma da semana: 3 dias × R$ 15 = R$ 45',/Por semana\s*R\$ 45,00/.test(await p.textContent('#cnSum')),await p.textContent('#cnSum'));
await p.click('[data-cnd="5"]');await W();await p.fill('#cnNome','Ana');await p.click('#cnSend');await W();
ok('com 2 dias, pede pelo menos 3',/pelo menos 3/.test(await p.textContent('#cnErr'))&&!p.wa.length);
await p.click('[data-cnd="5"]');await W();await p.click('#cnSend');await W();const m1=p.wa.at(-1)||'';
ok('mensagem "Quero assinar" com #CN-XXXX',/Quero assinar o Café na Porta\* · #CN-[A-Z0-9]{4}/.test(m1),m1);
ok('mensagem com dias, horário, retirada, valor da semana e Pix',/Dias: seg, qua, sex/.test(m1)&&/Horário: 07h00/.test(m1)&&/Retirar no balcão/.test(m1)&&/Valor da semana: R\$ 45,00/.test(m1)&&/26\.969\.109\/0001-25/.test(m1),m1);
await p.fill('#cnNome','Bia');await p.click('#cnSend');await W();const m2=p.wa.at(-1)||'';
// equipe
await p.goto(U+'#pedidos');await W(400);
await p.fill('#pdTxt',m1);await p.click('#pdAdd');await W();await p.fill('#pdTxt',m2);await p.click('#pdAdd');await W();
ok('colar a mensagem cria o assinante (não vira pedido na fila)',(await p.locator('.cnrow').count())===2&&!/Quero assinar/.test(await p.textContent('#pdList')));
await p.fill('#pdTxt',m1);await p.click('#pdAdd');await W();ok('colar de novo não duplica',(await p.locator('.cnrow').count())===2);
const ass=await p.evaluate(()=>JSON.parse(localStorage.getItem('pad_ass')));ok('assinante guarda só o mínimo (nome, cesta, dias, horário)',ass[0].n==='Ana'&&ass[0].dias.join()==='1,3,5'&&ass[0].j==='07h00'&&ass[0].pr===15&&!('tel' in ass[0]),JSON.stringify(ass[0]));
ok('amanhã (qua): 2 cestas',/Amanhã: 2 cestas/.test(await p.textContent('#cnEqBox')));
await p.click('#cnLista');await W();const L=(await p.evaluate(()=>window.__cp)).at(-1)||'';
ok('lista soma a produção: 12 pães franceses e 8 pães de queijo',/12 pães franceses/.test(L)&&/8 pães de queijo/.test(L),L);
ok('lista separa por cliente com horário',/07h00 · Ana · Pão nosso · 🏪 balcão/.test(L)&&/Bia/.test(L),L);
await p.locator('.cnrow').filter({has:p.locator('.nm',{hasText:/^Bia /})}).locator('[data-cnpa]').click();await W();
ok('pausado sai da lista de amanhã',/Amanhã: 1 cesta(?!s)/.test(await p.textContent('#cnEqBox')));
await p.locator('.cnrow').filter({has:p.locator('.nm',{hasText:/^Ana /})}).locator('[data-cnpu]').click();await W();
ok('pular amanhã (antes das 18h) tira da lista',/Amanhã: 0 cestas/.test(await p.textContent('#cnEqBox')));
await p.locator('.cnrow').filter({has:p.locator('.nm',{hasText:/^Ana /})}).locator('[data-cnpu]').click();await W();
await p.locator('.cnrow').filter({has:p.locator('.nm',{hasText:/^Ana /})}).locator('[data-cnpg]').click();await W();
ok('Pix da semana marca pago',(await p.locator('.cnrow').filter({has:p.locator('.nm',{hasText:/^Ana /})}).locator('[data-cnpg]').getAttribute('aria-pressed'))==='true');
const bh=await p.$$eval('#cnEqBox button',a=>a.filter(x=>x.offsetParent).map(x=>x.getBoundingClientRect().height));ok('botões da equipe com 44 px ou mais',bh.every(x=>x>=44),bh.join(','));
await p.goto(U+'#dono');await W(400);const k=await p.textContent('#cnKpi').catch(()=>'');
ok('Painel: 1 ativo, R$ 45/semana, Pix 1 de 1, janela de amanhã',/1 assinante ativo/.test(k)&&/R\$ 45,00\/semana/.test(k)&&/1 de 1/.test(k)&&/07h00 · balcão: 1/.test(k),k);
// liga entrega
await p.click('#gCn>summary');await W();await p.check('#cnEntOn');await p.fill('#cnTaxa','4');await p.click('#cnCfgSave');await W();
await p.goto(U);await W(500);await p.click('#cnCard>summary');await W();
ok('entrega ligada: botão Entregar aparece',await p.locator('#cnEntB').isVisible());
await p.click('#cnEntB');await W();ok('entrega soma taxa: 3 × (15 + 4) = R$ 57',/Por semana\s*R\$ 57,00/.test(await p.textContent('#cnSum')),await p.textContent('#cnSum'));
await p.fill('#cnNome','Caio');await p.click('#cnSend');await W();ok('entrega sem endereço pede bairro e endereço',/bairro e endereço/.test(await p.textContent('#cnErr')));
const ov=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok('sem rolagem lateral (390 px)',ov<=1,ov);
await ctx.close()}
// 2. Depois das 18h não pula
{const {ctx,p}=await nova(b,'2026-12-08T18:30:00-03:00',320,{cestas:CESTAS,ass:[assin('CN-AAAA','Ana',[1,3,5])]});
await p.goto(U+'#pedidos');await W2(p);
ok('depois das 18h, "Pular amanhã" fica desligado',await p.locator('[data-cnpu]').isDisabled());
const ov=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok('sem rolagem lateral (320 px)',ov<=1,ov);await ctx.close()}
// 3. Virada da meia-noite: 23h59 de ter = lista de qua; 00h01 de qua = lista de qui
for(const [iso,n,tag] of [['2026-12-08T23:59:00-03:00',1,'23h59 ter → qua'],['2026-12-09T00:01:00-03:00',0,'00h01 qua → qui']]){
const {ctx,p}=await nova(b,iso,390,{cestas:CESTAS,ass:[assin('CN-AAAA','Ana',[1,3,5])]});await p.goto(U+'#pedidos');await W2(p);
ok('meia-noite ('+tag+'): '+n+' cesta(s)',new RegExp('Amanhã: '+n+' cesta').test(await p.textContent('#cnEqBox')),await p.textContent('#cnEqBox'));await ctx.close()}
// 4. Domingo fica fora: sábado 10h, amanhã domingo
{const {ctx,p}=await nova(b,'2026-12-12T10:00:00-03:00',390,{cestas:CESTAS,ass:[assin('CN-AAAA','Ana',[1,2,3,4,5,6])]});await p.goto(U+'#pedidos');await W2(p);
ok('domingo: lista vazia e sem "Pular amanhã"',/Amanhã: 0 cestas/.test(await p.textContent('#cnEqBox'))&&!(await p.locator('[data-cnpu]').count()));await ctx.close()}
// 5. Na mesa o cartão não aparece
{const {ctx,p}=await nova(b,'2026-12-08T10:00:00-03:00',390,{cestas:CESTAS});await p.goto(U+'?o=mesa&m=2');await W2(p);
ok('na mesa, o Café na Porta não aparece',await p.locator('#cnCard').isHidden());await ctx.close()}
ok('console sem erro',!errs.length,errs.join(' | '));
await b.close();R.forEach(x=>console.log(x));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length} PASS`);process.exit(f?1:0)})();
function W2(p){return p.waitForTimeout(500)}
