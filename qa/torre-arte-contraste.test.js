// Torre do Véu com arte clara (08/12): textos do painel legíveis por cima da pintura do andar.
// Problema: a "Torre viva" (tools/imersao.css) põe a arte numa camada z-index:-1 DENTRO do painel. O escurecido ficava no fundo
// do próprio painel, que é pintado POR BAIXO dessa camada: a arte (opacidade .72) cobria o escurecido. No andar claro
// (Torre Dourada, 71-80; Coroa do Véu, 91-100) "Nível recomendado" ficava em ~2,3:1 e a legenda do Elite quase sumia.
// Antes: FAIL no andar 75 e 95. Agora: o véu escuro fica por cima da arte (.twlive::after) e tudo passa de 4,5:1.
// Mede pixel de verdade: foto com o texto e foto com o texto transparente; contraste da cor do texto contra o fundo real
// (percentil 25 dos pixels, para emoji e borda não mascararem).
// Rode com: python3 -m http.server 8000 & node qa/torre-arte-contraste.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'18 a 29'},quests:[{id:'q1',title:'Treino de 20 min',xp:20,stat:'corpo',main:true}]};
const E={q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'x'};
const ALVOS=[['título "Torre do Véu"','#arPanel .arhd h2'],['andar e recorde','#arPanel .arhd .mono'],['Nível recomendado','#arPanel .twlvl b'],
  ['aviso do nível','#arPanel .twlvl small'],['legenda do inimigo (Vida · Defesa)','#arPanel .artx small'],['Fôlego hoje','#arPanel .arfol .sm']];
async function contraste(p,sel){const L=p.locator(sel).first();if(!(await L.count())||!(await L.isVisible()))return null;
  await L.scrollIntoViewIfNeeded();const bb=await L.boundingBox();if(!bb||bb.width<4)return null;
  const cor=await L.evaluate(e=>getComputedStyle(e).color);
  await p.addStyleTag({content:sel+'{color:transparent!important;text-shadow:none!important}'});await p.waitForTimeout(60);
  const fundo=(await p.screenshot({clip:bb})).toString('base64');
  await p.evaluate(()=>{const s=[...document.querySelectorAll('style')].pop();s.remove();});
  return p.evaluate(async([b64,cor])=>{const im=new Image();im.src='data:image/png;base64,'+b64;await im.decode();
    const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);
    const d=x.getImageData(0,0,c.width,c.height).data;const lin=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);};
    const lum=(r,g,b)=>.2126*lin(r)+.7152*lin(g)+.0722*lin(b);const t=cor.match(/[\d.]+/g).map(Number),lt=lum(t[0],t[1],t[2]);const cs=[];
    for(let i=0;i<d.length;i+=4){const l=lum(d[i],d[i+1],d[i+2]);cs.push((Math.max(lt,l)+.05)/(Math.min(lt,l)+.05));}
    cs.sort((a,b)=>a-b);return +cs[Math.floor(cs.length*.25)].toFixed(2);},[fundo,cor]);}
(async()=>{const b=await chromium.launch();
for(const [route,pre,tag,andares] of [['comecar/','asc-u','/comecar/',[75,95]],['','ascensao','raiz',[75]]]){
  for(const fl of andares){
    const prog={log:{'2026-11-20':[E],'2026-11-21':[E],'2026-11-24':[E]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},
      rpg:{cls:{id:'guerreiro',style:'fant',name:'Guerreiro',stat:'corpo'},seen:{foco:1,vendas:1,mente:1,corpo:1}},simple:{off:'2026-11-01'},arena:{fl,best:fl-1},gd:{off:1}};
    const ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});const p=await ctx.newPage();const errs=[];
    p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
    await ctx.route(/fonts|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));
    await p.goto(U+'privacidade/');
    await p.evaluate(([c,o,k])=>{localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');localStorage.setItem(k+'-tele','{"asked":1}');
      for(const x of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide','ascensao-news'])localStorage.setItem(x,'9');},[CFG,prog,pre]);
    await p.goto(U+route);await p.waitForTimeout(2500);
    for(let i=0;i<8;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal:not([hidden]):not(#clsModal) button.go, .sysmodal:not([hidden]):not(#clsModal):not(#tlModal) button, #levelup:not([hidden]) #luClose')].find(x=>x.getClientRects().length);if(m){m.click();return 1;}return 0;});if(!n)break;await p.waitForTimeout(300);}
    await p.evaluate(()=>{const t=document.querySelector('#tabbar [data-go="foco"]');if(t)t.click();});await p.waitForTimeout(1200);
    const viva=await p.evaluate(()=>{const a=document.getElementById('arPanel');return !!a&&a.classList.contains('twviva')&&!!a.querySelector('.twlive .twlbg');});
    ok(tag+' andar '+fl+': painel da Torre com a arte viva',viva);
    for(const [nome,sel] of ALVOS){const c=await contraste(p,sel);if(c===null)continue;ok(tag+' andar '+fl+': '+nome+' legível sobre a arte ('+c+':1, mínimo 4,5)',c>=4.5,String(c));}
    ok(tag+' andar '+fl+': sem erro de JS',!errs.length,errs.join(' | '));await ctx.close();}}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
