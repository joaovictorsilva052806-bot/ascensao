// Cardápio Maria Maria: pedido no WhatsApp respeita o horário da padaria (07/12/2026).
// Antes: o horário era fixo no código, o cliente podia escolher 6h00 às 23h da noite, "O quanto antes" aparecia com a padaria fechada,
// não havia pedido mínimo para entrega e a mensagem não dizia que o pedido foi feito com a loja fechada.
// Agora: horário editável no Painel (sincroniza), só aparecem horários abertos e depois do preparo, "Fechado · abre amanhã às 6h",
// pedido mínimo da entrega configurável e linha "⏰ agendado" na mensagem.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/cardapio-maria-horario.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const U='http://localhost:'+(process.env.QA_PORT||8000)+'/cardapio/maria-maria/';
async function abre(b,iso,w=390,h=844){const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,timezoneId:'America/Sao_Paulo'});
await ctx.addInitScript(()=>{if(!localStorage.getItem('pad_perfil'))localStorage.setItem('pad_perfil','"dono"')}); /* 08/12: celular novo entra como Balcão; este teste usa a equipe inteira (perfil Dono) */

  await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.fulfill({status:200,body:''}));
  const p=await ctx.newPage();await p.clock.setFixedTime(new Date(iso));const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text()))errs.push(m.text())});
  let msg=null;await p.exposeFunction('__wa',u=>{msg=decodeURIComponent(u.split('text=')[1]||'')});
  await p.addInitScript(()=>{const o=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(/wa\.me/.test(this.href)){window.__wa(this.href);return}return o.apply(this,arguments)}});
  await p.goto(U);await p.waitForTimeout(500);return {ctx,p,errs,msg:()=>msg}}
const opts=p=>p.$$eval('#cHora option',o=>o.map(x=>x.textContent));
async function pedir(p){await p.click('.item[data-id] .add');await p.fill('#cNome','Teste');await p.click('#send');await p.waitForTimeout(300)}
(async()=>{const b=await chromium.launch();
  // terça 10h05 (aberta 6h-21h)
  let s=await abre(b,'2026-12-08T10:05:00-03:00');let o=await opts(s.p);
  ok('aberta: status "Aberto agora · até 21h"',/Aberto agora · até 21h/.test(await s.p.textContent('#status')));
  ok('aberta: 1ª opção é "O quanto antes"',o[0]==='O quanto antes',o[0]);
  ok('aberta: nenhum horário antes de agora + preparo',!o.slice(1).some(x=>{const[h,m]=x.split('h').map(Number);return h*60+m<10*60+5+20}),o.slice(1,3).join(','));
  ok('aberta: nenhum horário depois do fechamento',!o.some(x=>/^2[1-3]h/.test(x)),o.slice(-2).join(','));
  await pedir(s.p);ok('aberta: mensagem com previsão e sem "agendado"',/previsão ~20 min/.test(s.msg()||'')&&!/agendado/.test(s.msg()||''),s.msg());
  ok('aberta: console limpo',s.errs.length===0,s.errs.join(' | '));await s.ctx.close();
  // terça 22h30 (fechada; abre quarta 6h)
  s=await abre(b,'2026-12-08T22:30:00-03:00');o=await opts(s.p);
  ok('fechada: status "Fechado · abre amanhã às 6h"',/Fechado · abre amanhã às 6h/.test(await s.p.textContent('#status')),await s.p.textContent('#status'));
  ok('fechada: sem "O quanto antes"',!o.includes('O quanto antes'),o[0]);
  ok('fechada: horários de amanhã a partir de 6h + preparo',o[0]==='Amanhã 06h30',o[0]);
  await pedir(s.p);ok('fechada: mensagem diz que foi agendado',/⏰ Pedido feito com a padaria fechada: agendado para Amanhã 06h30/.test(s.msg()||''),s.msg());
  ok('fechada: console limpo',s.errs.length===0,s.errs.join(' | '));await s.ctx.close();
  // painel: mínimo de entrega + horário editável
  s=await abre(b,'2026-12-08T10:05:00-03:00',320,640);
  await s.p.goto(U+'#dono');await s.p.waitForTimeout(300);await s.p.evaluate(()=>document.querySelectorAll('details.cfg').forEach(d=>d.open=true));
  await s.p.fill('#tMin','30');await s.p.click('#bSave');
  await s.p.uncheck('#ha_2');await s.p.click('#horSave');await s.p.waitForTimeout(200);
  ok('painel: horário salvo com terça fechada',JSON.parse(await s.p.evaluate(()=>localStorage.getItem('pad_hor')))['2']===null);
  await s.p.goto(U+'#cardapio');await s.p.waitForTimeout(300);
  ok('terça fechada pelo painel: status muda para Fechado',/Fechado · abre amanhã/.test(await s.p.textContent('#status')),await s.p.textContent('#status'));
  // reabre para testar o mínimo
  await s.p.evaluate(()=>localStorage.removeItem('pad_hor'));await s.p.reload();await s.p.waitForTimeout(400);
  await s.p.click('#mEnt');ok('entrega: mínimo aparece antes de pedir',/pedido mínimo R\$\s?30,00/.test(await s.p.textContent('#eta')),await s.p.textContent('#eta'));
  await s.p.click('.item[data-id] .add');await s.p.fill('#cNome','Teste');await s.p.fill('#cEnd','Rua A, 1');
  ok('entrega: aviso de quanto falta',await s.p.isVisible('#falta'));
  await s.p.click('#send');await s.p.waitForTimeout(200);
  ok('entrega abaixo do mínimo é barrada',(await s.p.isVisible('#cErr'))&&/Faltam/.test(await s.p.textContent('#cErr'))&&!s.msg());
  ok('painel 320px: sem rolagem lateral',await s.p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await s.p.goto(U+'#dono');await s.p.waitForTimeout(300);await s.p.evaluate(()=>document.querySelectorAll('details.cfg').forEach(d=>d.open=true));
  const small=await s.p.$$eval('#horBox input[type=time],#horBox button,#horBox label.chk',es=>es.filter(e=>{const r=e.getBoundingClientRect();return r.height&&r.height<43.99}).map(e=>e.id+' '+Math.round(e.getBoundingClientRect().height)));
  ok('horário: toques ≥ 44 px',small.length===0,small.join(','));
  ok('painel 320px: sem rolagem lateral (horário)',await s.p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  ok('painel: console limpo',s.errs.length===0,s.errs.join(' | '));await s.ctx.close();
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length} PASS`);process.exit(f?1:0);})();
