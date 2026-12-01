// Página /parceiro/ (1º passo do Arc): comércio monta o pedido de missão paga e manda por e-mail, conferindo antes.
// Nada é enviado sozinho, nada é guardado, regras (sem avaliação paga, sem aposta, app não toca no dinheiro) visíveis.
// Rode com: python3 -m http.server 8000 & node qa/parceiro.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/parceiro/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
(async()=>{const b=await chromium.launch();
for(const vp of [{width:375,height:667},{width:1280,height:800}]){const tag=vp.width+'px';
const ctx=await b.newContext({viewport:vp});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const nav=[];p.on('request',r=>{if(!r.url().startsWith('http://localhost'))nav.push(r.url());});
await p.goto(U);const t=await p.textContent('body');
ok(tag+': regra do dinheiro visível',/nunca guarda nem transfere dinheiro/.test(t));
ok(tag+': proíbe avaliação paga e aposta',/Avaliação, nota ou comentário pago/.test(t)&&/Aposta, rifa, sorteio, pirâmide/.test(t));
ok(tag+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await p.click('button[type=submit]');ok(tag+': campos vazios: erro e nada montado',/Preencha/.test(await p.textContent('#er'))&&!(await p.isVisible('#out')));
await p.fill('#nm','Lanche do Zé');await p.fill('#cd','Divinópolis');await p.fill('#oq','Fotografar 12 lanches com boa luz');await p.fill('#vl','abc');
await p.click('button[type=submit]');ok(tag+': valor inválido barrado',/só números/.test(await p.textContent('#er')));
await p.fill('#vl','60');await p.fill('#pz','até sexta');await p.click('button[type=submit]');
const out=await p.textContent('#out');ok(tag+': pedido montado com os dados e o aviso do Pix direto',/Lanche do Zé/.test(out)&&/R\$ 60/.test(out)&&/até sexta/.test(out)&&/pago direto a quem fizer/.test(out),out);
let mail='';await p.exposeFunction('__m',u=>{mail=u;});await p.evaluate(()=>{const d=Object.getOwnPropertyDescriptor(Location.prototype,'href');});
await p.route('mailto:*',r=>r.abort());p.on('framenavigated',()=>{});
const req=p.waitForEvent('request',{predicate:r=>r.url().startsWith('mailto:'),timeout:2000}).catch(()=>null);
await p.click('#em');const rq=await req;const mu=rq?rq.url():await p.evaluate(()=>location.href);
ok(tag+': e-mail vai para o contato do app com assunto e texto',/^mailto:ascension\.app\.contato@gmail\.com\?subject=/.test(mu)&&/Lanche/.test(decodeURIComponent(mu)),mu.slice(0,120));
ok(tag+': nenhum dado sai para outro site',!nav.some(u=>!u.startsWith('mailto:')),nav.join(','));
ok(tag+': sem erro de JS',!errs.length,errs.join('|'));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
