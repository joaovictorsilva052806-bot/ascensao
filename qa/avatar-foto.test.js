// Avatar pela foto (tools/avfoto.js), item 3 do recado da EVA de 02/12: só 18+, consentimento explícito antes da foto,
// tudo no aparelho (nenhuma requisição de rede, nada no localStorage), a foto some da tela e da memória depois de usar.
// Rode com: python3 -m http.server 8000 & node qa/avatar-foto.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const cfg=age=>({version:3,name:'Ana Teste',startDate:'2026-11-01',profile:{name:'Ana',age,wake:'07:00',sleep:'23:00'},
  quests:[{id:'u_agua',title:'Beber 6 copos de água',xp:10,stat:'corpo',main:true}]});
const prog=age=>({log:{'2026-11-20':[{q:'u_agua',kind:'full',xp:10,stat:'corpo',bonus:0,t:'2026-11-20T10:00:00'}]},rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'}},simple:{off:'2026-11-01'},
  avatar:{s:0,h:1,hc:7,c:0,a:0,f:0,y:0,r:0,o:0,bt:1,ok:1},idade:{a:age,t0:'2026-11-01'},velho:'fica'});
async function abre(b,route,pre,age,vp){const ctx=await b.newContext({viewport:vp,timezoneId:'America/Sao_Paulo'});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.clock.install({time:new Date('2026-11-30T10:00:00-03:00')});
  await p.goto(U+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));
    for(const k of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide'])localStorage.setItem(k,'1');localStorage.setItem('asc-sm-last',String(Date.now()));localStorage.setItem('asc-d1-qa','1');},[cfg(age),prog(age),pre]);
  await p.goto(U+route);await p.waitForTimeout(1800);
  for(let i=0;i<8;i++){const m=p.locator('.sysmodal:not(#tlModal):visible button.go, #levelup:visible #luClose');if(!(await m.count()))break;await m.first().dispatchEvent('click');await p.waitForTimeout(300);}
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="prog"]').click());await p.waitForTimeout(500);
  const ed=p.locator('#avPanel button.go');await ed.scrollIntoViewIfNeeded();await ed.click();await p.waitForTimeout(600);
  return {ctx,p,errs};}
// foto sintética: fundo cinza, cabelo castanho escuro em cima, pele média no meio
async function foto(p){return Buffer.from(await p.evaluate(async()=>{const c=new OffscreenCanvas(300,400),x=c.getContext('2d');
  x.fillStyle='#9aa0a6';x.fillRect(0,0,300,400);x.fillStyle='#3b2416';x.fillRect(60,10,180,100);x.fillStyle='#c98e66';x.fillRect(80,150,140,130);
  const bl=await c.convertToBlob({type:'image/png'});return [...new Uint8Array(await bl.arrayBuffer())];}));}
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const [nome,vp] of [['celular',{width:390,height:844}],['desktop',{width:1280,height:800}]]){
  const N=(route?'/comecar/ ':'/ ')+nome;
  // 14 a 17: o botão nem aparece
  if(nome==='celular'&&route){const T=await abre(b,route,pre,'teen',vp);ok(N+': 14 a 17 não vê "Criar pela foto"',await T.p.locator('#afBtn').count()===0);await T.ctx.close();}
  const {ctx,p,errs}=await abre(b,route,pre,'young',vp);
  const net=[];p.on('request',r=>{const u=r.url();if(!u.startsWith(U.replace(/\/$/,''))&&!u.startsWith('data:')&&!u.startsWith('blob:'))net.push(u);});
  const before=await p.evaluate(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k).length;}return o;});
  ok(N+': 18+ vê "📸 Criar pela foto" no criador',await p.locator('#afBtn').isVisible());
  await p.click('#afBtn');await p.waitForTimeout(300);
  ok(N+': abre a tela de consentimento',await p.locator('.affoto').isVisible()&&/só neste aparelho/.test(await p.locator('.affoto').textContent()));
  ok(N+': sem marcar a caixa, os botões de foto ficam travados',await p.locator('#afSelfie').isDisabled()&&await p.locator('#afPickBtn').isDisabled());
  await p.click('.affoto .afck');ok(N+': marcou o consentimento, libera',!(await p.locator('#afPickBtn').isDisabled()));
  const t44=await p.$$eval('.affoto button, .affoto .afck',x=>x.filter(e=>e.getClientRects().length).every(e=>e.getBoundingClientRect().height>=44));ok(N+': tudo com 44px de toque',t44);
  await p.setInputFiles('#afFile',{name:'eu.png',mimeType:'image/png',buffer:await foto(p)});await p.waitForTimeout(900);
  ok(N+': mostra a foto pequena (no máximo 160 px) só na tela',await p.evaluate(()=>{const c=document.querySelector('.affoto canvas');return !!c&&Math.max(c.width,c.height)<=160;}));
  const lido=await p.locator('.affoto .afres').textContent();
  ok(N+': lê cabelo castanho escuro',/Cabelo · Castanho escuro/.test(lido),lido);
  ok(N+': lê o tom de pele da foto',/Pele · Tom 5/.test(lido),lido);
  if(nome==='celular'&&!route)await p.screenshot({path:process.env.QA_SHOT||'/tmp/avfoto.png'});
  // ajuste por toque: toca no fundo cinza como "cabelo" → vira Prata/Branco/Cinza, nunca castanho
  await p.click('.affoto .afres button:has-text("Ajustar cabelo")');const cv=p.locator('.affoto canvas');const bx=await cv.boundingBox();
  await p.mouse.click(bx.x+bx.width*.08,bx.y+bx.height*.5);await p.waitForTimeout(200);
  ok(N+': ajuste com 1 toque troca a cor lida',!/Castanho escuro/.test(await p.locator('.affoto .afres').textContent()));
  await p.click('.affoto .afres button:has-text("Ajustar cabelo")');await p.mouse.click(bx.x+bx.width*.5,bx.y+bx.height*.12);await p.waitForTimeout(200);
  await p.click('#afUse');await p.waitForTimeout(400);
  ok(N+': a tela da foto fecha e nenhum canvas com a foto sobra',await p.evaluate(()=>!document.querySelector('.affoto')&&!document.querySelector('canvas.afcv')));
  const pv=await p.evaluate(()=>{const on=l=>{const r=[...document.querySelectorAll('.avmk .avrow')].find(x=>x.querySelector('.avrl').textContent.trim()===l);const b=r&&r.querySelector('button.avchip.on');return b?+b.dataset.i:-1;};return {s:on('Tom de pele'),hc:on('Cor do cabelo e da barba')};});
  ok(N+': criador já marca pele e cabelo da foto (prévia)',pv.s===2&&pv.hc===1,JSON.stringify(pv));
  await p.click('.avmk .avmkf button.go');await p.waitForTimeout(400);
  const P=await p.evaluate(pre=>JSON.parse(localStorage.getItem(pre+'-prog')),pre);
  ok(N+': Pronto salva só pele e cabelo, resto igual',P.avatar.s===2&&P.avatar.hc===1&&P.avatar.h===1&&P.velho==='fica'&&!!P.log['2026-11-20']);
  const after=await p.evaluate(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k);}return o;});
  const big=Object.keys(after).filter(k=>/data:image|blob:/.test(after[k])||(after[k].length-(before[k]||0))>4000);
  ok(N+': nada da foto foi guardado no aparelho (sem imagem, sem chave crescendo)',!big.length,big.join(','));
  ok(N+': nenhuma requisição de rede durante a foto',!net.length,net.join(' '));
  ok(N+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  ok(N+': sem erro de console',!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
