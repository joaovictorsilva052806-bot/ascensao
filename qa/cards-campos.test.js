// Missão ativa › Flashcards (1ª missão de estudo do onboarding): os campos "Pergunta", "Resposta" e "Cole vários"
// usam o visual do app (fundo escuro, borda do HUD), o texto de exemplo passa no contraste AA (4,5:1) e
// "+ Criar cards" tem 44px de toque. Antes de 03/12: cinza padrão do navegador, exemplo a 2,3:1 e resumo de 32px.
// Rode com: python3 -m http.server 8000 & node qa/cards-campos.test.js
const {chromium}=require('playwright');const B='http://localhost:8000';const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
async function onboard(p){for(let i=0;i<16;i++){if(await p.$('.quest:visible'))break;
  for(const [s,v] of [['#q_name','Teste'],['#q_goal','Estudar 20 min']]){const e=await p.$(s+':visible');if(e&&!(await e.inputValue()))await e.fill(v);}
  let btn=null;for(const t of ['18 a 29','Faculdade']){btn=await p.$(`button:visible:has-text("${t}")`);if(btn)break;}
  if(!btn)for(const x of await p.$$('button:visible')){const id=(await x.getAttribute('id'))||'';if(['q_bk','q_full'].includes(id))continue;if(id.startsWith('q_')){btn=x;break;}}
  if(btn)await btn.click();await p.waitForTimeout(900);}
  for(let i=0;i<8;i++){await p.waitForTimeout(600);const m=await p.$('#clsModal button.go:visible')||await p.$('#clsModal .clsbtn:visible');if(m){await m.click();continue;}
    const bs=await p.$$('.sysmodal button.go:visible');if(!bs.length)break;await bs[bs.length-1].click();}}
async function fecha(p){for(let i=0;i<6;i++){const bs=await p.$$('.sysmodal:visible button.go:visible, #levelup:visible #luClose');if(!bs.length)break;try{await bs[bs.length-1].click({timeout:1500});}catch(e){}await p.waitForTimeout(400);}}
// contraste WCAG entre duas cores rgb(a) (a cor de fundo translúcida é composta sobre o fundo do cartão)
function lum(c){return c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);}
function cr(a,b){const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
(async()=>{const b=await chromium.launch();
for(const [nome,vp,rm] of [['celular',{width:390,height:844},null],['desktop',{width:1280,height:800},null],['reduce-motion',{width:390,height:844},'reduce']]){
  const c=await b.newContext({viewport:vp,timezoneId:'America/Sao_Paulo',reducedMotion:rm||'no-preference'});
  await c.addInitScript(()=>{if(!localStorage.getItem('asc-u-tele'))localStorage.setItem('asc-u-tele','{"asked":1}');localStorage.setItem('asc-d1-qa','1');});
  const p=await c.newPage();await p.clock.install({time:new Date('2026-12-04T10:00:00-03:00')});const errs=[];// 10h fixo: de madrugada a Revisão ativa fica trancada até 5h e o teste caía por causa do relógio
  p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/ERR_TUNNEL|ERR_PROXY|Failed to load resource|fonts\.googleapis/.test(m.text()))errs.push(m.text());});
  await p.goto(B+'/comecar/');await p.waitForTimeout(800);await onboard(p);
  const s=await p.$('.s3off:visible');if(s){await s.click();await p.waitForTimeout(600);}await fecha(p);
  // abre a missão de revisão ativa (tem a ferramenta de flashcards)
  const t=await p.$('.quest:visible:has-text("Revisão ativa") .msgo');ok(nome+': há a missão Revisão ativa',!!t);if(!t){await c.close();continue;}
  await t.click();await p.waitForTimeout(700);
  const sh=await p.$('#msSheet:not([hidden]) .msadd');ok(nome+': ferramenta de cards aberta na missão',!!sh);if(!sh){await c.close();continue;}
  const m=await p.$$eval('#msSheet .msadd input,#msSheet .msadd textarea',es=>es.map(e=>{const s=getComputedStyle(e),ph=getComputedStyle(e,'::placeholder');
    const card=getComputedStyle(e.closest('.mstool'));const n=x=>(x.match(/[\d.]+/g)||[]).map(Number);
    return {ph:e.placeholder.split('\n')[0],bg:n(s.backgroundColor),card:n(card.backgroundColor),fg:n(s.color),phc:n(ph.color),h:e.getBoundingClientRect().height,bs:s.borderStyle,bc:s.borderColor};}));
  ok(nome+': 3 campos',m.length===3,String(m.length));
  for(const f of m){const a=f.bg[3]===undefined?1:f.bg[3];const bg=[0,1,2].map(i=>f.bg[i]*a+f.card[i]*(1-a));
    const lumBg=lum(bg);ok(nome+': "'+f.ph+'" com fundo escuro do app',lumBg<.03,'fundo rgb('+bg.map(Math.round)+')');
    ok(nome+': "'+f.ph+'" exemplo ≥ 4,5:1',cr(f.phc,bg)>=4.5,cr(f.phc,bg).toFixed(2)+':1');
    ok(nome+': "'+f.ph+'" texto ≥ 4,5:1',cr(f.fg,bg)>=4.5,cr(f.fg,bg).toFixed(2)+':1');
    ok(nome+': "'+f.ph+'" ≥ 44px',f.h>=44,f.h+'px');}
  const sm=await p.$eval('#msSheet .msadd summary',e=>({h:e.getBoundingClientRect().height,tr:getComputedStyle(e,'::before').transitionDuration}));
  ok(nome+': "+ Criar cards" ≥ 44px',sm.h>=44,sm.h+'px');
  if(rm)ok(nome+': seta sem transição',/^0s/.test(sm.tr),sm.tr);
  // fecha e reabre pelo resumo, e criar um card continua funcionando
  await p.click('#msSheet .msadd summary');await p.waitForTimeout(200);ok(nome+': resumo fecha',!(await p.$eval('#msSheet .msadd',d=>d.open)));
  await p.click('#msSheet .msadd summary');await p.waitForTimeout(200);ok(nome+': resumo reabre',await p.$eval('#msSheet .msadd',d=>d.open));
  await p.fill('#msSheet .msadd input >> nth=0','2+2?');await p.fill('#msSheet .msadd input >> nth=1','4');
  await p.click('#msSheet .msadd button.go');await p.waitForTimeout(500);
  const cards=await p.evaluate(()=>{try{return (JSON.parse(localStorage.getItem('asc-u-prog')).cards||[]).length;}catch(e){return -1;}});
  ok(nome+': card criado e salvo',cards===1,String(cards));
  ok(nome+': sem erro de console',!errs.length,errs.join(' | '));
  await c.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
