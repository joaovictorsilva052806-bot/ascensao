// Rótulo do jogador (29/11): sem apelido, o próprio nome vira "Você"; antes a lista do chefão (e amigos/turma/guilda/card)
// mostrava "Você (você)". Agora: sem apelido, só "Você"; com apelido, "Lia (você)".
// Rode com: python3 -m http.server 8000 & node qa/voce-rotulo.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true}]};
const P=nick=>Object.assign({log:{'2026-11-27':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-11-27T10:00:00'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},
  rpg:{cls:{id:'mago',style:'fant',name:'Mago'}},simple:{off:'2026-11-01'},velho:'fica'},nick?{rank:{nick}}:{});
async function drain(p){for(let i=0;i<12;i++){const m=p.locator('.sysmodal button.go:visible, #luClose:visible');if(await m.count()){await m.first().dispatchEvent('click');await p.waitForTimeout(250);continue;}await p.waitForTimeout(200);if(!(await m.count()))break;}}
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const [vw,vh,rm] of [[390,844,'no-preference'],[390,844,'reduce'],[1280,800,'no-preference']])for(const nick of ['','Lia']){
  const tag=(route?'/comecar/':'/')+' '+vw+(rm==='reduce'?' reduce':'')+(nick?' com apelido':' sem apelido');
  const ctx=await b.newContext({viewport:{width:vw,height:vh},reducedMotion:rm});const p=await ctx.newPage();const errs=[];
  await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.clock.install({time:new Date('2026-11-29T11:30:00')});await p.goto(U+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');localStorage.setItem('asc-u-tele','{"asked":1}');localStorage.setItem(pre+'-tele','{"asked":1}');},[CFG,P(nick),pre]);
  await p.goto(U+route);await p.waitForTimeout(1200);await drain(p);
  await p.locator('.tabbar button',{hasText:/progresso/i}).first().dispatchEvent('click');await p.waitForTimeout(500);
  const me=await p.evaluate(()=>{const li=document.querySelector('.tbm li.me .tbmn');return li?li.textContent:null;});
  ok(tag+': chefão mostra a sua linha',!!me,String(me));
  if(nick)ok(tag+': com apelido, "Lia (você)"',me&&/Lia \(você\)$/.test(me),me);
  else ok(tag+': sem apelido, nunca "Você (você)" (só "Você" ou "Nome (você)")',me&&!/Você \(você\)/.test(me)&&(/Você$/.test(me)||/\S \(você\)$/.test(me)),me);
  let dup=[];for(const t of await p.locator('.tabbar button').allInnerTexts()){await p.locator('.tabbar button',{hasText:t}).first().dispatchEvent('click');await p.waitForTimeout(400);
    if(await p.evaluate(()=>/Você \(você\)/i.test(document.body.innerText)))dup.push(t);}
  ok(tag+': nenhuma aba escreve "Você (você)"',!dup.length,dup.join(','));
  const pr=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
  ok(tag+': dados antigos intactos',pr.velho==='fica'&&pr.log['2026-11-27'].length===1&&(!nick||pr.rank.nick==='Lia'),JSON.stringify(pr.rank||{}));
  ok(tag+': sem erro de console',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
