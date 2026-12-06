// Mais > Minhas tarefas: ao tocar em Apagar, o botão vira "Toque de novo para apagar" e empurrava Salvar e Cancelar até 49px;
// o texto "Cancelar" vazava para fora do botão e ficava por cima do aviso vermelho. Agora os botões não encolhem abaixo do texto
// e o aviso desce para a linha de baixo. Confere também que o 2º toque ainda apaga.
// Rode com: python3 -m http.server 8000 & node qa/editar-botoes.test.js
const {chromium}=require('playwright');const B=process.env.QA_URL||'http://localhost:8000';const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
async function onboard(p){for(let i=0;i<16;i++){if(await p.$('.quest:visible'))break;
  for(const [s,v] of [['#q_name','Teste'],['#q_goal','Estudar 20 min']]){const e=await p.$(s+':visible');if(e&&!(await e.inputValue()))await e.fill(v);}
  let btn=null;for(const t of ['18 a 29','Faculdade']){btn=await p.$(`button:visible:has-text("${t}")`);if(btn)break;}
  if(!btn)for(const x of await p.$$('button:visible')){const id=(await x.getAttribute('id'))||'';if(['q_bk','q_full'].includes(id))continue;if(id.startsWith('q_')){btn=x;break;}}
  if(btn)await btn.click();await p.waitForTimeout(900);}
  for(let i=0;i<8;i++){await p.waitForTimeout(600);const m=await p.$('#clsModal button.go:visible')||await p.$('#clsModal .clsbtn:visible');if(m){await m.click();continue;}
    const bs=await p.$$('.sysmodal button.go:visible');if(!bs.length)break;await bs[bs.length-1].click();}}
const fecha=async p=>{for(let i=0;i<6;i++){const bs=await p.$$('.sysmodal button.go:visible, #luClose:visible');if(!bs.length)break;await bs[bs.length-1].dispatchEvent('click');await p.waitForTimeout(350);}};
// cada botão da linha: texto cabe dentro dele e nenhum se sobrepõe a outro
const mede=p=>p.$$eval('#edForm .row > *',es=>{const v=es.filter(e=>e.getClientRects().length);const r=v.map(e=>e.getBoundingClientRect());
  const vaza=v.filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent.trim()+' '+e.clientWidth+'<'+e.scrollWidth);const sob=[];
  for(let i=0;i<r.length;i++)for(let j=i+1;j<r.length;j++){const a=r[i],b=r[j];if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)sob.push(v[i].textContent.trim()+' x '+v[j].textContent.trim());}
  return {vaza,sob,alt:r.map(x=>Math.round(x.height)),cabe:r.every(x=>x.right<=document.querySelector('#edForm').getBoundingClientRect().right+1)};});
(async()=>{const b=await chromium.launch();
for(const [nome,vp,rm] of [['celular',{width:390,height:844},'no-preference'],['celular 320',{width:320,height:700},'reduce'],['desktop',{width:1280,height:800},'no-preference']]){
  const c=await b.newContext({viewport:vp,timezoneId:'America/Sao_Paulo',reducedMotion:rm});
  await c.addInitScript(()=>{if(!localStorage.getItem('asc-u-tele'))localStorage.setItem('asc-u-tele','{"asked":1}');localStorage.setItem('asc-d1-qa','1');});
  await c.clock.install({time:new Date('2026-12-01T12:00:00-03:00')});
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/ERR_TUNNEL|ERR_PROXY|Failed to load resource|vibrate/.test(m.text()))errs.push(m.text());});
  await p.goto(B+'/comecar/');await p.waitForTimeout(800);await onboard(p);
  const s3=await p.$('.s3off:visible');if(s3){await s3.click();await p.waitForTimeout(600);}
  await fecha(p);
  await p.locator('#tabbar button:has-text("Mais")').dispatchEvent('click');await p.waitForTimeout(600);await fecha(p);
  if(!(await p.$('#edList > *:visible'))){const h=await p.$('#edPanel [aria-expanded=false]');if(h){await h.dispatchEvent('click');await p.waitForTimeout(400);}}
  const itens=await p.$$('#edList > *');ok(nome+': Minhas tarefas lista as tarefas',itens.length>1,String(itens.length));
  const antes=itens.length;const alvo=(await itens[0].textContent()).trim().slice(0,20);
  await itens[0].dispatchEvent('click');await p.waitForTimeout(500);
  ok(nome+': formulário de edição abre',await p.isVisible('#edForm'));
  let m=await mede(p);ok(nome+': Salvar, Cancelar e Apagar com o texto dentro do botão',!m.vaza.length,m.vaza.join(' | '));
  ok(nome+': botões sem sobreposição',!m.sob.length,m.sob.join(' | '));ok(nome+': botões dentro do formulário',m.cabe);
  await p.locator('#edDel').dispatchEvent('click');await p.waitForTimeout(400);
  ok(nome+': 1º toque pede confirmação',/Toque de novo/.test(await p.textContent('#edDel')));
  m=await mede(p);ok(nome+': com "Toque de novo para apagar", texto dentro dos botões',!m.vaza.length,m.vaza.join(' | '));
  ok(nome+': com "Toque de novo para apagar", nada sobreposto',!m.sob.length,m.sob.join(' | '));ok(nome+': com aviso, botões dentro do formulário',m.cabe);
  ok(nome+': botões com ≥ 44px de altura',m.alt.every(h=>h>=44),m.alt.join(','));
  await p.locator('#edDel').dispatchEvent('click');await p.waitForTimeout(600);await fecha(p);
  const depois=await p.$$('#edList > *');ok(nome+': 2º toque apaga a tarefa',depois.length===antes-1,antes+'→'+depois.length+' '+alvo);
  ok(nome+': página sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  ok(nome+': sem erro de console',!errs.length,errs.join(' | '));await c.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
