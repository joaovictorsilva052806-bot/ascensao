// Efeitos do toque por baixo das janelas: o "+XP", o selo "CRÍTICO!" do bônus surpresa, o círculo rúnico e as faíscas
// nascem no ponto do "Feito" e vivem ~1,5 s. Quando o mesmo toque abre uma janela do Sistema (atributo, baú, chefão,
// Novidades), eles ficavam POR CIMA do cartão (z-index 69-71 contra 60 da janela) e cobriam o texto que o jogador ia ler.
// Antes: z-index 70/71/69/70 > 60 (9 de 15 checagens falhavam). Agora: 59, por baixo de toda janela e ainda acima da tela e do LEVEL UP.
// Rode com: python3 -m http.server 8000 & node qa/efeitos-sob-janela.test.js
const {chromium}=require('playwright');const B='http://localhost:8000';const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
async function onboard(p){for(let i=0;i<16;i++){if(await p.$('.quest:visible'))break;
  for(const [s,v] of [['#q_name','Teste'],['#q_goal','Estudar 20 min']]){const e=await p.$(s+':visible');if(e&&!(await e.inputValue()))await e.fill(v);}
  let btn=null;for(const t of ['18 a 29','Faculdade']){btn=await p.$(`button:visible:has-text("${t}")`);if(btn)break;}
  if(!btn)for(const x of await p.$$('button:visible')){const id=(await x.getAttribute('id'))||'';if(['q_bk','q_full'].includes(id))continue;if(id.startsWith('q_')){btn=x;break;}}
  if(btn)await btn.click();await p.waitForTimeout(900);}
  for(let i=0;i<8;i++){await p.waitForTimeout(600);const m=await p.$('#clsModal button.go:visible')||await p.$('#clsModal .clsbtn:visible');if(m){await m.click();continue;}
    const bs=await p.$$('.sysmodal button.go:visible');if(!bs.length)break;await bs[bs.length-1].click();}}
// z-index calculado de cada efeito (todos são filhos diretos do body, então comparar o número basta)
const Z=()=>{const z=c=>{const d=document.createElement('div');d.className=c;document.body.append(d);const v=parseInt(getComputedStyle(d).zIndex)||0;d.remove();return v;};
  return {janela:z('sysmodal'),levelup:z('levelup'),xpfloat:z('xpfloat'),rncrit:z('rncrit'),rncirc:z('rncirc'),spark:z('spark'),fjsheet:z('fjsheet')};};
(async()=>{const b=await chromium.launch();
for(const [nome,url] of [['comecar','/comecar/'],['raiz','/']]){
  const c=await b.newContext({viewport:{width:390,height:844},timezoneId:'America/Sao_Paulo'});
  await c.addInitScript(()=>{for(const k of ['asc-u-tele','ascensao-tele'])if(!localStorage.getItem(k))localStorage.setItem(k,'{"asked":1}');});
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/ERR_TUNNEL|ERR_PROXY|Failed to load resource/.test(m.text()))errs.push(m.text());});
  await p.goto(B+url);await p.waitForTimeout(900);
  const z=await p.evaluate(Z);R.push('INFO '+nome+': '+JSON.stringify(z));
  for(const k of ['xpfloat','rncrit','rncirc','spark'])ok(nome+': '+k+' fica por baixo da janela do Sistema',z[k]<z.janela,k+' '+z[k]+' >= '+z.janela);
  ok(nome+': efeitos seguem acima do LEVEL UP',['xpfloat','rncrit','rncirc','spark'].every(k=>z[k]>z.levelup),JSON.stringify(z));
  if(nome==='comecar'){
    await onboard(p);for(let i=0;i<4;i++){const bs=await p.$$('.sysmodal button.go:visible');if(!bs.length)break;await bs[bs.length-1].click();await p.waitForTimeout(400);}
    // toque real no "Feito" e, no mesmo instante, uma janela do Sistema abre (Novidades, pelo botão do rodapé de Mais)
    const q=await p.$('.quest:visible button.go:visible');const box=q&&await q.boundingBox();ok(nome+': há quest para marcar',!!box);
    if(box){await p.mouse.click(box.x+box.width/2,box.y+box.height/2);
      const r=await p.evaluate(()=>{const nb=document.querySelector('#vsFoot button');if(nb)nb.dispatchEvent(new MouseEvent('click',{bubbles:true}));
        const m=document.getElementById('vsModal');const zm=m?parseInt(getComputedStyle(m).zIndex):0;
        const ef=[...document.querySelectorAll('.xpfloat,.rncrit,.rncirc,.spark')].map(e=>({c:e.getAttribute('class'),z:parseInt(getComputedStyle(e).zIndex)||0}));
        return {janela:!!m,zm,ef};});
      R.push('INFO comecar toque: '+JSON.stringify(r));
      ok(nome+': janela abriu com os efeitos ainda vivos',r.janela&&r.ef.length>0,JSON.stringify(r));
      ok(nome+': nenhum efeito vivo por cima da janela',r.ef.every(e=>e.z<r.zm),JSON.stringify(r));
      await p.waitForTimeout(300);await p.evaluate(()=>{const g=document.querySelector('#vsModal button.go');if(g)g.click();});}}
  ok(nome+': sem erro de console',!errs.length,errs.join(' | '));await c.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.filter(x=>x.startsWith('PASS')).length)+'/'+(R.filter(x=>!x.startsWith('INFO')).length)+' PASS');process.exit(f?1:0);})();
