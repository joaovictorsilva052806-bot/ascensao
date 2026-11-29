// Foco (29/11): o campo de anotar distração mostra o exemplo inteiro e tem espaço para digitar no celular.
// Antes: "Algo que apareceu na cabeça" (Estacionamento) e "Ex.: responder o Lucas, pesquisar tênis" (sala de foco, 💭) cortavam a 390 e 320 px;
// a 320 o campo do Estacionamento tinha só ~130 px. Agora o exemplo é curto e, se faltar espaço, o botão desce para a linha de baixo.
// Rode com: python3 -m http.server 8000 & node qa/estacionamento-campo.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true}]};
const P=()=>({log:{'2026-11-20':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-11-20T10:00:00'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},
  rpg:{cls:{id:'mago',style:'fant',name:'Mago'}},simple:{off:'2026-11-01'},velho:'fica',fz:{min:{},park:[{t:'antiga',d:'2026-11-20'}],ref:{}}});
async function drain(p){for(let i=0;i<12;i++){const m=p.locator('.sysmodal button.go:visible, #luClose:visible');if(await m.count()){await m.first().dispatchEvent('click');await p.waitForTimeout(250);continue;}await p.waitForTimeout(200);if(!(await m.count()))break;}}
// mede o exemplo com um span na mesma fonte do campo (canvas erra a fonte de sistema)
const medir=(p,id)=>p.evaluate(id=>{const e=document.getElementById(id);if(!e||!e.getClientRects().length)return null;const cs=getComputedStyle(e);const s=document.createElement('span');
  for(const k of ['fontFamily','fontSize','fontWeight','fontStyle','letterSpacing','fontStretch'])s.style[k]=cs[k];s.style.position='absolute';s.style.visibility='hidden';s.style.whiteSpace='pre';s.textContent=e.placeholder;document.body.append(s);
  const tw=s.getBoundingClientRect().width;s.remove();const avail=e.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);
  const b=e.form.querySelector('button').getBoundingClientRect(),r=e.getBoundingClientRect();
  return {tw:Math.round(tw),avail:Math.round(avail),w:Math.round(r.width),fs:parseFloat(cs.fontSize),bh:Math.round(b.height),bin:b.left>=0&&b.right<=innerWidth+0.5&&r.right<=innerWidth+0.5,scroll:document.documentElement.scrollWidth>innerWidth+1};},id);
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const [vw,vh] of [[390,844],[320,640],[1280,800]])for(const rm of (vw===390?['no-preference','reduce']:['no-preference'])){
  const tag=(route?'/comecar/':'/')+' '+vw+(rm==='reduce'?' reduce':'');
  const ctx=await b.newContext({viewport:{width:vw,height:vh},reducedMotion:rm});const p=await ctx.newPage();const errs=[];
  await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.clock.install({time:new Date('2026-11-29T10:30:00')});await p.goto(U+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');localStorage.setItem('asc-u-tele','{"asked":1}');localStorage.setItem(pre+'-tele','{"asked":1}');},[CFG,P(),pre]);
  await p.goto(U+route);await p.waitForTimeout(1200);await drain(p);
  await p.locator('.tabbar button',{hasText:'Foco'}).first().dispatchEvent('click');await p.waitForTimeout(500);
  let m=await medir(p,'fzIn');
  ok(tag+': Estacionamento mostra o exemplo inteiro',m&&m.tw<=m.avail,JSON.stringify(m));
  ok(tag+': Estacionamento com espaço para digitar (≥ 180 px) e letra ≥ 16 px',m&&m.w>=180&&m.fs>=16,JSON.stringify(m));
  ok(tag+': botão Anotar com 44 px e dentro da tela, sem rolagem lateral',m&&m.bh>=44&&m.bin&&!m.scroll,JSON.stringify(m));
  await p.fill('#fzIn','checar o grupo');await p.locator('#fzIn').press('Enter');await p.waitForTimeout(300);
  let pr=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
  ok(tag+': Anotar guarda a distração e mantém a antiga',pr.fz.park[0].t==='checar o grupo'&&pr.fz.park.some(x=>x.t==='antiga'),JSON.stringify(pr.fz.park));
  await p.locator('#focusStart').dispatchEvent('click');await p.waitForTimeout(600);await drain(p);
  if(await p.locator('#fzPk:visible').count())await p.locator('#fzPk').click();await p.waitForTimeout(300);
  m=await medir(p,'fzPi');
  ok(tag+': sala de foco (💭) mostra o exemplo inteiro',m&&m.tw<=m.avail,JSON.stringify(m));
  ok(tag+': sala de foco com espaço para digitar (≥ 180 px), Guardar com 44 px dentro da tela',m&&m.w>=180&&m.bh>=44&&m.bin&&!m.scroll,JSON.stringify(m));
  await p.fill('#fzPi','pesquisar tênis');await p.locator('#fzPf button').click();await p.waitForTimeout(300);
  pr=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
  ok(tag+': Guardar na sala grava e o campo antigo fica',pr.fz.park[0].t==='pesquisar tênis'&&pr.velho==='fica'&&pr.log['2026-11-20'].length===1,JSON.stringify(pr.fz.park));
  ok(tag+': sem erro de console',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
