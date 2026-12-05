// Tasks Lendárias (tools/tasks.*): aba própria só 18+, trancada até a 1ª missão, tasks se revelam uma a uma,
// 3 passos marcados pelo jogador, Ouro pela raridade uma vez por task, links oficiais, 1ª task concluída abre a Carteira
// (só no aparelho, fora do prog), meta do dia, nada de link do criador; raiz e /comecar/.
// Rode com: python3 -m http.server 8000 & node qa/tasks.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG=age=>({version:3,name:'Teste',startDate:'2026-11-01',profile:age==null?{}:{age},quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true}]});
const MISSAO={'2026-11-26':[{q:'q1',xp:10}]};
const P=(extra={})=>Object.assign({log:MISSAO,extra:{},velho:'fica',rpg:{cls:{id:'mago',style:'fant',name:'Mago'},spent:0},ouroX:{t0:'2026-11-01',d:{},got:{},buy:{},h:[],mig:{d:'2026-11-01',c:0}}},extra);
const LS=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
(async()=>{const b=await chromium.launch();
async function open(route,pre,cfg,prog,o={}){const ctx=await b.newContext({viewport:o.vp||{width:390,height:844},reducedMotion:o.rm||'no-preference'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.clock.install({time:new Date('2026-11-27T10:00:00')});await p.goto(U+route+'__seed__');
  await p.evaluate(([c,o,pre,x])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify(Object.assign({asked:1},x)));localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');},[cfg,prog,pre,o.tele||{}]);
  await p.goto(U+route);await p.waitForTimeout(1300);
  await shut(p);
  if(o.tab!==false){await p.evaluate(()=>{const b=document.querySelector('#tabbar [data-go="lenda"]');if(b)b.click();});await p.waitForTimeout(300);}
  return {ctx,p,errs};}
const vis=p=>p.evaluate(()=>{const e=document.getElementById('tpPanel');return !!e&&!e.hidden&&e.getClientRects().length>0;});
const tabOn=p=>p.evaluate(()=>{const b=document.querySelector('#tabbar [data-go="lenda"]');return !!b&&!b.hidden&&b.getClientRects().length>0;});
// fecha as janelas do Sistema pelo botão (remover do DOM deixaria a fila do sysPop travada)
async function shut(p){let t='';for(let i=0;i<8;i++){const x=await p.evaluate(()=>{const m=document.querySelector('.sysmodal');if(!m)return null;const t=m.textContent;const b=m.querySelector('button.go');if(b)b.click();else m.remove();return t;});if(x==null)break;t+=x+' | ';await p.waitForTimeout(120);}return t;}
const pop=shut;
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']]){const tag=route?'/comecar/':'/';
  for(const [nm,age,o] of [['até 13','kid',{}],['14-17','teen',{}],['18+ com parent','young',{tele:{parent:1}}]].concat(route?[['sem idade (/comecar/)',null,{}]]:[])){
    let {ctx,p}=await open(route,pre,CFG(age),P(),o);
    // 1.2: 14-17 (e 18+ com responsável) vê a aba só com as Provas Lendárias (tools/provas.js), nunca as tasks que pagam
    const teen=age==='teen'||!!o.tele;
    ok(tag+' '+nm+(teen?': só as Provas, nada que paga, sem linha em Hoje':': sem aba, sem painel e sem linha em Hoje'),(teen?(await tabOn(p))&&!!(await p.locator('#tpPanel.pvsolo').count())&&!(await p.locator('#tpPanel .tpm,#tpPanel .tpwallet,#tpPanel a').count()):!(await tabOn(p))&&!(await vis(p)))&&!(await p.locator('text=Tasks Lendárias').count())&&!(await p.evaluate(()=>{const l=document.getElementById('tpLine');return !!l&&!l.hidden;})));await ctx.close();}
  // 18+ sem nenhuma missão: aba trancada, com mistério
  let {ctx,p,errs}=await open(route,pre,CFG('adult'),P({log:{}}),{tab:false});
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="hoje"]').click());await p.waitForTimeout(250);
  ok(tag+' 18+ sem missão: Hoje mostra a linha selada',await p.evaluate(()=>{const l=document.getElementById('tpLine');return !!l&&!l.hidden&&l.getClientRects().length>0&&/\?\?\?/.test(l.textContent)&&/Falta 1 missão para abrir/.test(l.textContent)&&document.body.classList.contains('asc-fresh');}));
  await p.click('#tpLine button');await p.waitForTimeout(300);
  ok(tag+' a linha leva à aba Lendárias trancada, sem nenhuma task à vista',await tabOn(p)&&await p.evaluate(()=>document.body.dataset.tab==='lenda'&&!!document.querySelector('#tpPanel .tpvault')&&!document.querySelector('#tpPanel .tpm')&&!document.querySelector('#tpPanel a')));
  ok(tag+' console limpo (trancada)',errs.length===0,errs.join(' | '));await ctx.close();
  // 18+ com 1 missão: aberta
  ({ctx,p,errs}=await open(route,pre,CFG('adult'),P()));
  ok(tag+' com 1 missão feita: ranking e correntes voltam (sem asc-fresh)',!(await p.evaluate(()=>document.body.classList.contains('asc-fresh'))));
  ok(tag+' 18+: aba aberta, as 7 Comuns à vista e as outras raridades seladas',await vis(p)&&(await p.locator('#tpPanel .tpm[data-tp]').count())===7&&(await p.locator('#tpPanel .tpseal').count())===15);
  ok(tag+' escada: 4 degraus, só Comum aberta, e o próximo andar diz quanto falta',await p.evaluate(()=>{const li=[...document.querySelectorAll('#tpPanel .tpstair li')];return li.length===4&&li[0].classList.contains('on')&&li.slice(1).every(l=>!l.classList.contains('on'))&&/Faltam 2 Comuns para abrir as RARAS/.test(document.querySelector('#tpPanel .tpup').textContent);}));
  ok(tag+' comece aqui: Desapega no topo, com o passo 1 num toque e o prêmio à vista',await p.evaluate(()=>{const h=document.getElementById('tpHero');return !!h&&/COMECE AQUI/.test(h.textContent)&&/Desapega/.test(h.textContent)&&/\+20/.test(h.textContent)&&/abre a Carteira/.test(h.textContent)&&/Passo 1 de 3/.test(h.querySelector('.tphgo').textContent);}));
  ok(tag+' ordem: Desapega (cai hoje) primeiro e o cashback (compra) por último',await p.evaluate(()=>[...document.querySelectorAll('#tpPanel .tpm[data-tp]')].map(e=>e.dataset.tp).join()==='desapega,pinion,yougov,clickworker,banco,inter,cashback'&&/Cai hoje/.test(document.querySelector('#tpPanel .tpm[data-tp="desapega"] .tpwhen').textContent)));
  ok(tag+' cada card tem raridade, quanto paga e quando cai',await p.evaluate(()=>[...document.querySelectorAll('#tpPanel .tpm[data-tp]')].every(c=>c.querySelector('.tptier')&&/💰/.test(c.querySelector('.tpsub').textContent)&&c.querySelector('.tpwhen').textContent.length>8&&c.querySelectorAll('.tpbtn').length===3)));
  ok(tag+' selada não mostra nome nem link',await p.evaluate(()=>[...document.querySelectorAll('#tpPanel .tpseal')].every(s=>!s.querySelector('a')&&/\?\?\?/.test(s.textContent)&&!/Prolific|Outlier|Inter/.test(s.textContent))));
  ok(tag+' Carteira trancada até a 1ª task (sem caixa de cadeado: o prêmio aparece no próximo passo)',!(await p.locator('#tpPanel .tpwallet').count())&&!(await p.locator('#tpPanel .tpwlock').count())&&!(await p.locator('#tpPanel .tpgot').count()));
  const txt=await p.textContent('#tpPanel');
  ok(tag+' sem promessa de ganho',!/ganhe R\$|renda garantida|garantid/i.test(txt));
  ok(tag+' avisos de segurança e de regras',/Nunca entregue antes/.test(txt)&&/Proibido criar conta no lugar de outra pessoa/.test(txt));
  const hrefs=await p.$$eval('#tpPanel a',as=>as.map(a=>[a.href,a.target,a.rel]));
  ok(tag+' links só para páginas oficiais, sem parâmetro de indicação, em aba nova',hrefs.length===11&&hrefs.every(([h,t,r])=>/^https:\/\/(www\.)?(olx\.com\.br|facebook\.com|enjoei\.com\.br|cuponomia\.com\.br|meliuz\.com\.br|pinion\.app|yougov\.com|clickworker\.com|picpay\.com|c6bank\.com\.br|inter\.co)\/[a-z\/]*$/.test(h)&&t==='_blank'&&/noopener/.test(r)),JSON.stringify(hrefs));
  ok(tag+' uma seção por raridade, na ordem da escada',await p.evaluate(()=>[...document.querySelectorAll('#tpPanel .tpsec')].map(s=>s.dataset.tier).join()==='c,r,e,l'&&document.querySelectorAll('#tpPanel .tpsec.shut').length===3));
  // Hoje: linha com o próximo passo; tocar abre a task
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="hoje"]').click());await p.waitForTimeout(250);
  ok(tag+' Hoje: 1 linha com o próximo passo que paga',await p.evaluate(()=>{const l=document.getElementById('tpLine');return !!l&&!l.hidden&&l.getClientRects().length>0&&/Comum · Venda 1 coisa parada \(Desapega\) · passo 1 de 3/.test(l.textContent)&&!l.classList.contains('fold')&&l.getBoundingClientRect().height>=44;}));
  await p.click('#tpLine button');await p.waitForTimeout(400);
  ok(tag+' tocar na linha abre a aba com Desapega aberta',await p.evaluate(()=>{const c=document.querySelector('#tpPanel .tpm[data-tp="desapega"]');return document.body.dataset.tab==='lenda'&&!!c&&c.open&&c.getClientRects().length>0;}));
  // 2 de 3 passos: sem Ouro; 3º: +20 (Comum), Carteira abre, próximo andar anda
  for(let i=0;i<2;i++){await p.click('#tpPanel .tpm[data-tp="desapega"] .tpbtn[data-i="'+i+'"]');await p.waitForTimeout(120);}
  let st=await LS(p,pre+'-prog');ok(tag+' 2 de 3 passos: sem Ouro ainda',!(st.ouro>0)&&Object.keys(st.tp.desapega.s).length===2,JSON.stringify(st.tp));
  ok(tag+' a task continua aberta depois de marcar',await p.evaluate(()=>document.querySelector('#tpPanel .tpm[data-tp="desapega"]').open));
  await p.click('#tpPanel .tpm[data-tp="desapega"] .tpbtn[data-i="2"]');await p.waitForTimeout(300);
  const pp=await pop(p);
  st=await LS(p,pre+'-prog');ok(tag+' 3/3: +20 Ouro (Comum) e task concluída',st.ouro===20&&!!st.tp.desapega.f,JSON.stringify({o:st.ouro,tp:st.tp}));
  ok(tag+' 1ª task concluída: aviso de Carteira desbloqueada e quanto falta para as Raras',/CARTEIRA DESBLOQUEADA/.test(pp)&&/Faltam 1 Comum para abrir as RARAS/.test(pp)&&!!st.tpwal&&/Faltam 1 Comum/.test(await p.textContent('#tpPanel .tpup')),pp);
  await p.click('#tpPanel .tpm[data-tp="desapega"] .tpbtn[data-i="2"]');await p.waitForTimeout(150);
  await p.click('#tpPanel .tpm[data-tp="desapega"] .tpbtn[data-i="2"]');await p.waitForTimeout(300);await pop(p);
  st=await LS(p,pre+'-prog');ok(tag+' desmarcar e marcar de novo não paga de novo',st.ouro===20,String(st.ouro));
  ok(tag+' dados antigos intactos',st.velho==='fica'&&st.rpg.cls.id==='mago');
  // Carteira
  ok(tag+' meta de hoje aparece com a Carteira',/Meta de hoje: seus primeiros R\$ 50/.test(await p.textContent('#tpPanel .tpmeta')));
  await p.click('#tpPanel .tpwallet .tpwreg summary');await p.waitForTimeout(100);
  await p.fill('#tpPanel .tpwallet .tpwf input','25,50');await p.click('#tpPanel .tpwallet .tpwadd');await p.waitForTimeout(800);
  const w=await LS(p,pre+'-real');st=await LS(p,pre+'-prog');
  ok(tag+' carteira anota fora do prog',Array.isArray(w)&&w.length===1&&w[0].v===25.5&&!JSON.stringify(st).includes('25.5'),JSON.stringify(w));
  ok(tag+' total aparece em destaque',/R\$ 25,50/.test(await p.textContent('#tpPanel .tpwallet .tpwbig')));
  ok(tag+' 1º dinheiro: convite para 1 amigo, sem o valor',await p.locator('#tpPanel .tpshare .tpshgo').isVisible()&&!/R\$/.test(await p.textContent('#tpPanel .tpshare')));
  await p.click('#tpPanel .tpshare .tpshx');await p.waitForTimeout(300);
  ok(tag+' "Agora não" some com o convite e lembra',!(await p.locator('#tpPanel .tpshare').count())&&await p.evaluate(k=>localStorage.getItem(k),pre+'-real-sh')==='1');
  await p.fill('#tpPanel .tpwallet .tpwf input','-3');await p.click('#tpPanel .tpwallet .tpwadd');await p.waitForTimeout(200);
  ok(tag+' valor inválido não entra',(await LS(p,pre+'-real')).length===1);
  // pendente não soma; "Caiu ✓" passa para recebido
  await p.selectOption('#tpPanel .tpwallet .tpwst','p');await p.fill('#tpPanel .tpwallet .tpwf input','10');await p.click('#tpPanel .tpwallet .tpwadd');await p.waitForTimeout(400);
  ok(tag+' pendente aparece mas não soma no total',/Pendente: R\$ 10,00/.test(await p.textContent('#tpPanel .tpwallet'))&&/R\$ 25,50/.test(await p.textContent('#tpPanel .tpwbig')));
  await p.click('#tpPanel .tpwallet .tpwok');await p.waitForTimeout(800);
  ok(tag+' "Caiu ✓" move para recebido',/R\$ 35,50/.test(await p.textContent('#tpPanel .tpwbig'))&&!(await p.locator('#tpPanel .tpwok').count()));
  await p.evaluate(k=>{const a=JSON.parse(localStorage.getItem(k));a.shift();localStorage.setItem(k,JSON.stringify(a));},pre+'-real');
  // cashback depende de compra: concluir não dá Ouro
  {const o0=(await LS(p,pre+'-prog')).ouro;await p.evaluate(()=>{const c=document.querySelector('#tpPanel .tpm[data-tp="cashback"]');c.open=true;});await p.waitForTimeout(100);
   for(let i=0;i<3;i++){await p.click('#tpPanel .tpm[data-tp="cashback"] .tpbtn[data-i="'+i+'"]');await p.waitForTimeout(150);}await pop(p);
   const s2=await LS(p,pre+'-prog');ok(tag+' cashback (compra) concluído não dá Ouro',s2.ouro===o0&&!!s2.tp.cashback.f&&/nunca premia compra/.test(await p.textContent('#tpPanel .tpm[data-tp="cashback"]')),JSON.stringify({o0,o:s2.ouro}));}
  ok(tag+' meta de hoje soma o anotado hoje',/Anotado hoje: R\$ 25,50 de R\$ 50,00/.test(await p.textContent('#tpPanel .tpmeta')));
  await p.evaluate(()=>{const c=document.querySelector('#tpPanel .tpm[data-tp="cashback"]');c.open=true;});await p.waitForTimeout(100);
  await p.fill('#tpPanel .tpm[data-tp="cashback"] .tpgot input','30');await p.click('#tpPanel .tpm[data-tp="cashback"] .tpgot .tpwadd');await p.waitForTimeout(800);
  const w2=await LS(p,pre+'-real');
  ok(tag+' "quanto ganhei" do card entra na Carteira com a origem certa e bate a meta',w2.length===2&&w2[0].src==='cashback'&&w2[0].v===30&&/Meta batida/.test(await p.textContent('#tpPanel .tpmeta')),JSON.stringify(w2));
    await p.click('#tpPanel .tpwclr');await p.waitForTimeout(100);await p.click('#tpPanel .tpwclr');await p.waitForTimeout(200);
  ok(tag+' apagar a carteira pede 2 toques e apaga',(await p.evaluate(k=>localStorage.getItem(k),pre+'-real'))===null);
  // 2ª Comum (sem compra) pelo "próximo passo" do topo: abre as RARAS com cena, título fixo e +35 por Rara
  for(let i=0;i<3;i++){await p.click('#tpHero .tphgo');await p.waitForTimeout(200);if(i<2){const x=await pop(p);}}
  const up=await pop(p);st=await LS(p,pre+'-prog');
  ok(tag+' 2 Comuns: RARIDADE RARA DESBLOQUEADA, título « Explorador » e as Raras à vista',/RARIDADE RARA DESBLOQUEADA/.test(up)&&/Explorador/.test(up)&&st.ouro===40&&!!(await p.locator('#tpPanel .tpm[data-tp="prolific"]').count())&&!!(await p.locator('#tpPanel .tpstair li.t-r.on').count()),up+' '+st.ouro);
  ok(tag+' título da escada entrou na coleção',JSON.stringify(st.chest||{}).includes('tp_t_r'),JSON.stringify(st.chest||{}).slice(0,200));
  ok(tag+' console limpo',errs.length===0,errs.join(' | '));await ctx.close();
  for(const vp of [{width:320,height:640},{width:1280,height:800}]){({ctx,p,errs}=await open(route,pre,CFG('adult'),P(),{vp,rm:'reduce'}));
    await p.click('#tpPanel .tpm[data-tp="banco"] summary');await p.waitForTimeout(150);
    ok(tag+' '+vp.width+'px: sem rolagem lateral, toques de 44 px, barra com a aba',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('#tpPanel .tpm[open] .tpbtn,#tpPanel .tplink,#tpPanel summary,#tpPanel .tpchip')].every(e=>e.getBoundingClientRect().height>=44))&&await tabOn(p)&&errs.length===0,errs.join('|'));await ctx.close();}
}
const src=require('fs').readFileSync(__dirname+'/../tools/tasks.js','utf8');
ok('repositório: nenhum link com código de indicação',!/[?&](ref|aff|indica|codigo|code|invite|convite)=/i.test(src));
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(f?f+' FALHA(S)':'TODOS PASSARAM ('+R.length+')');process.exit(f?1:0);})();
