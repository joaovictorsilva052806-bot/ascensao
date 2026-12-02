// Backup de ida e volta: o jogador joga (marca tarefas, ganha XP, ouro e sequência), toca em "Copiar backup" em Mais
// e depois, num celular novo (ou depois de o iPhone apagar os dados), cola o texto em "Já jogava? Recuperar meu progresso"
// no primeiro acesso. O progresso tem que voltar IDÊNTICO (todo campo de prog, inclusive os que os módulos novos somam),
// com as tarefas, sem cair no onboarding de novo depois de recarregar e sem a temporada nova zerar o save.
// Nenhum teste cobria o botão Copiar backup nem o caminho do onboarding com um backup real (só o Restaurar de Mais com save de mentira).
// Rode com: python3 -m http.server 8000 & node qa/backup-ida-volta.test.js
const {chromium}=require('playwright');const B=process.env.QA_URL||'http://localhost:8000';const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
async function onboard(p){for(let i=0;i<16;i++){if(await p.$('.quest:visible'))break;
  for(const [s,v] of [['#q_name','Teste'],['#q_goal','Estudar 20 min']]){const e=await p.$(s+':visible');if(e&&!(await e.inputValue()))await e.fill(v);}
  let btn=null;for(const t of ['18 a 29','Faculdade']){btn=await p.$(`button:visible:has-text("${t}")`);if(btn)break;}
  if(!btn)for(const x of await p.$$('button:visible')){const id=(await x.getAttribute('id'))||'';if(['q_bk','q_full'].includes(id))continue;if(id.startsWith('q_')){btn=x;break;}}
  if(btn)await btn.click();await p.waitForTimeout(900);}
  for(let i=0;i<8;i++){await p.waitForTimeout(600);const m=await p.$('#clsModal button.go:visible')||await p.$('#clsModal .clsbtn:visible');if(m){await m.click();continue;}
    const bs=await p.$$('.sysmodal button.go:visible');if(!bs.length)break;await bs[bs.length-1].click();}}
const fecha=async p=>{for(let i=0;i<8;i++){const bs=await p.$$('.sysmodal button.go:visible, #luClose:visible');if(!bs.length)break;await bs[bs.length-1].dispatchEvent('click');await p.waitForTimeout(400);}};
const ls=p=>p.evaluate(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k);}return o;});
async function novo(b,vp){const c=await b.newContext({viewport:vp,timezoneId:'America/Sao_Paulo'});
  await c.addInitScript(()=>{if(!localStorage.getItem('asc-u-tele'))localStorage.setItem('asc-u-tele','{"asked":1}');localStorage.setItem('asc-d1-qa','1');});
  await c.clock.install({time:new Date('2026-12-01T12:00:00-03:00')});
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/ERR_TUNNEL|ERR_PROXY|Failed to load resource|vibrate/.test(m.text()))errs.push(m.text());});
  p.on('dialog',d=>d.accept());return {c,p,errs};}
(async()=>{const b=await chromium.launch();
for(const [nome,vp] of [['celular',{width:390,height:844}],['desktop',{width:1280,height:800}]]){
  // 1) aparelho antigo: joga e copia o backup
  const A=await novo(b,vp);const p=A.p;
  await p.goto(B+'/comecar/');await p.waitForTimeout(800);await onboard(p);await p.waitForTimeout(2500);await fecha(p);
  for(let k=0;k<2;k++){const fe=await p.$('#quests .quest:not(.qtlock) .btns button.go');if(fe){await fe.dispatchEvent('click');await p.waitForTimeout(900);}await fecha(p);}
  const antes=await ls(p);const P0=JSON.parse(antes['asc-u-prog']||'{}');
  const dias=Object.keys(P0.log||{}).filter(k=>(P0.log[k]||[]).length).length;
  ok(nome+': jogou (há dia com tarefa feita no progresso)',dias>=1,JSON.stringify(P0.log||{}).slice(0,120));
  await p.evaluate(()=>{try{Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true});}catch(e){}});
  await p.evaluate(()=>document.querySelector('[data-go="mais"]').click());await p.waitForTimeout(600);
  // abre pelo toque: o painel (se estiver dobrado) e depois "Backup do progresso"
  if(!(await p.$('#bkCopy').then(e=>e.evaluate(x=>!!x.closest('section').querySelector('details>summary').getClientRects().length)))){
    const h=await p.$('#bkCopy').then(e=>e.evaluateHandle(x=>x.closest('section').querySelector('h2')));await h.asElement().click();await p.waitForTimeout(500);}
  const sm=await p.$('#bkCopy').then(e=>e.evaluateHandle(x=>x.closest('details').querySelector('summary')));
  await sm.asElement().scrollIntoViewIfNeeded();await sm.asElement().click();await p.waitForTimeout(400);
  const cp=await p.$('#bkCopy');await cp.scrollIntoViewIfNeeded();await cp.click({force:true});await p.waitForTimeout(400);
  const txt=await p.inputValue('#bkText');let bk=null;try{bk=JSON.parse(txt);}catch(e){}
  ok(nome+': Copiar backup entrega o texto (sem área de transferência, cai na caixa)',!!(bk&&bk.prog&&bk.cfg),txt.slice(0,80));
  ok(nome+': backup leva o progresso inteiro',!!bk&&JSON.stringify(bk.prog)===JSON.stringify(P0));
  ok(nome+': aparelho antigo sem erro de console',!A.errs.length,A.errs.join(' | '));await A.c.close();
  if(!bk)continue;
  // 2) celular novo: recupera pelo primeiro acesso
  const N=await novo(b,vp);const q=N.p;
  await q.goto(B+'/comecar/');await q.waitForTimeout(1200);
  const dsp=await q.$('button:visible:has-text("Despertar")');if(dsp){await dsp.click();await q.waitForTimeout(1200);}
  const lk=await q.$('#q_bk:visible');ok(nome+': 1º acesso mostra "Recuperar meu progresso"',!!lk);
  if(lk){await lk.click();await q.waitForTimeout(700);}
  await q.fill('#o_bk',txt);await q.click('#o_bkGo');await q.waitForTimeout(1500);await fecha(q);
  ok(nome+': depois de restaurar, cai em Hoje com as tarefas',!!(await q.$('.quest:visible')));
  await q.reload();await q.waitForTimeout(2500);await fecha(q);
  const depois=await ls(q);const P1=JSON.parse(depois['asc-u-prog']||'{}');
  const dif=[];for(const k of new Set([...Object.keys(P0),...Object.keys(P1)])){if(k==='updatedAt')continue;if(JSON.stringify(P0[k])!==JSON.stringify(P1[k]))dif.push(k);}
  ok(nome+': progresso volta idêntico depois de recarregar (nenhum campo some nem muda)',!dif.length,'campos diferentes: '+dif.join(','));
  ok(nome+': tarefas voltam junto',JSON.stringify(JSON.parse(depois['asc-u-cfg']||'{}').quests||[])===JSON.stringify(bk.cfg.quests||[]));
  ok(nome+': recarregar não abre o onboarding de novo',(await q.evaluate(()=>{const o=document.getElementById('onb');return o?o.getClientRects().length:0;}))===0&&!!(await q.$('.quest:visible')));
  const xt=await q.$eval('#xpbarBox',e=>e.getAttribute('aria-valuenow')).catch(()=>null);
  ok(nome+': XP aparece na tela',xt!==null&&Number(xt)>0,String(xt));
  ok(nome+': página sem rolagem lateral',await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  ok(nome+': celular novo sem erro de console',!N.errs.length,N.errs.join(' | '));await N.c.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
