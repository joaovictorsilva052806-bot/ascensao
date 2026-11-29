// Forja (29/11): quando o descanso entre séries acaba, o aviso FICA na tela ("✓ Descanso feito · bora a série N") e o leitor de tela anuncia.
// Antes: o contador sumia em silêncio (no iPhone não há vibração) e quem largou o celular não sabia que era hora da próxima série.
// Rode com: python3 -m http.server 8000 & node qa/forja-descanso.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true},{id:'s_treino',title:'Mexer o corpo 20 min',xp:25,stat:'corpo',minTitle:'5 min'}]};
const P=()=>({log:{'2026-11-20':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-11-20T10:00:00'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},rpg:{cls:{id:'mago',style:'fant',name:'Mago'}},velho:'fica',forja:{ok:true,pt:1,pil:false,lv:{},last:{},ses:[],dias:[0,2,4]}});
async function drain(p){for(let k=0;k<2;k++){for(let i=0;i<10;i++){const m=p.locator('.sysmodal button.go');if(await m.count()){await m.first().dispatchEvent('click');await p.waitForTimeout(150);continue;}
  if(await p.locator('#levelup').isVisible()){await p.locator('#luClose').dispatchEvent('click');continue;}await p.waitForTimeout(250);if(!(await p.locator('.sysmodal button.go').count()))break;}await p.waitForTimeout(700);}}
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const [vw,vh] of [[390,844],[1280,800]])for(const rm of ['no-preference','reduce']){
  const tag=(route?'/comecar/':'/')+' '+vw+(rm==='reduce'?' reduce':'');
  const ctx=await b.newContext({viewport:{width:vw,height:vh},reducedMotion:rm});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.clock.install({time:new Date('2026-11-25T10:00:00')});await p.goto(U+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');localStorage.setItem('asc-u-tele','{"asked":1}');},[CFG,P(),pre]);
  await p.goto(U+route);await p.waitForTimeout(1200);await drain(p);
  const tap=async s=>{await p.locator(s).first().dispatchEvent('click');await p.waitForTimeout(80);};
  const st=()=>p.evaluate(()=>{const r=document.getElementById('fjRest'),o=document.getElementById('fjRestOk');const vis=e=>!!e&&!e.hidden&&e.getClientRects().length>0;
    return {rest:vis(r)?r.textContent:'',ok:vis(o)?o.textContent:'',role:o&&o.getAttribute('role'),btn:(document.getElementById('fjSet')||{}).textContent||''};});
  await tap('#fjStart');if(await p.locator('#fjGo').count())await tap('#fjGo');await p.waitForTimeout(200);
  let s=await st();ok(tag+': treino aberto, sem aviso de descanso no começo',/Série 1/.test(s.btn)&&!s.ok,JSON.stringify(s));
  await tap('#fjSet');await p.waitForTimeout(200);s=await st();
  ok(tag+': depois da série 1, contador do descanso',/^Descanso \d\d:\d\d/.test(s.rest)&&!s.ok,JSON.stringify(s));
  await p.clock.runFor(95000);await p.waitForTimeout(200);s=await st();
  ok(tag+': descanso acabou → "bora a série 2" fica na tela',s.ok==='✓ Descanso feito · bora a série 2'&&!s.rest,JSON.stringify(s));
  ok(tag+': aviso é role=status (leitor de tela anuncia)',s.role==='status',String(s.role));
  await p.clock.runFor(60000);await p.waitForTimeout(150);s=await st();
  ok(tag+': aviso continua 1 min depois (não some sozinho)',s.ok==='✓ Descanso feito · bora a série 2',JSON.stringify(s));
  const ok1=await p.evaluate(()=>{const o=document.getElementById('fjRestOk'),b=document.getElementById('fjSet');if(!o||!b)return false;const a=o.getBoundingClientRect(),c=b.getBoundingClientRect();
    return a.width>0&&a.right<=innerWidth&&parseFloat(getComputedStyle(o).fontSize)>=12&&a.top>=c.bottom-1;});
  ok(tag+': aviso visível, abaixo do botão da série, dentro da tela',ok1);
  await tap('#fjSet');await p.waitForTimeout(200);s=await st();
  ok(tag+': registrar a série 2 tira o aviso e recomeça o descanso',!s.ok&&/^Descanso/.test(s.rest),JSON.stringify(s));
  await tap('#fjSet');await p.waitForTimeout(200);await p.clock.runFor(95000);await p.waitForTimeout(200);s=await st();
  ok(tag+': no exercício seguinte o aviso diz "série 1"',s.ok==='✓ Descanso feito · bora a série 1'&&/Série 1/.test(s.btn),JSON.stringify(s));
  const pr=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
  ok(tag+': dados antigos intactos e nada novo salvo pelo aviso',pr.velho==='fica'&&pr.log['2026-11-20'].length===1&&pr.forja.ok===true&&!JSON.stringify(pr).includes('Descanso feito'));
  ok(tag+': sem erro de console',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
