// Chefão da semana na 1ª semana do jogador (revisão horária 06/12 15h23).
// Antes: quem começava no domingo à tarde via "VAELGOR · 290 / 300 HP · até domingo · 6h" — luta perdida antes de começar
// (TDAH: meta impossível desanima no dia 1). Agora a vida do chefão na 1ª semana é proporcional aos dias que sobravam no
// 1º dia (o 1º dia conta, arredonda para cima em dezenas): domingo = 50, quarta = 220, segunda = 300. Da 2ª semana em
// diante, 300 como sempre. 1º dia = data mais antiga entre o log e o cfg.startDate. Nada novo é salvo além do que já era.
// Confere no /comecar/ (solo, sem ranking) e na raiz, 390x844; e que o save antigo não perde campo.
// Rode com: python3 -m http.server 8000 & node qa/chefe-primeira-semana.test.js
const {chromium}=require('playwright');const H=(process.env.QA_URL||'http://localhost:8000')+'/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const Q=[{id:'q1',title:'Ler 10 páginas',xp:20,stat:'mente',main:true},{id:'s_fech',title:'Antes de dormir: marcar o que fiz hoje',xp:15,stat:'foco',main:true}];
const ent=xp=>[{q:'q1',kind:'full',xp,stat:'mente',bonus:0,t:'x'}];
const prog=log=>({log,extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'}},rank:{on:false,asked:true},velho:'fica'});
(async()=>{const b=await chromium.launch();
async function open(root,cfg,pg,time){const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,timezoneId:'America/Sao_Paulo'});
  await ctx.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
  await ctx.route('https://script.google.com/**',r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.clock.install({time:new Date(time)});await p.goto(H+'privacidade/'); // semeia fora do app
  const P=root?'ascensao-':'asc-u-';
  await p.evaluate(([P,c,o])=>{localStorage.setItem(P+'cfg',JSON.stringify(c));localStorage.setItem(P+'prog',JSON.stringify(o));localStorage.setItem(P+'season','2');
    localStorage.setItem(P+'perm','1');localStorage.setItem(P+'intro','1');localStorage.setItem(P+'tele','{"asked":1}');localStorage.setItem('asc-d1-qa','1');},[P,cfg,pg]);
  await p.goto(H+(root?'':'comecar/'));await p.waitForTimeout(1800);
  for(let i=0;i<12;i++){const m=p.locator('.sysmodal:not([hidden]):not(#bxModal) button.go');if(!(await m.count()))break;await m.first().dispatchEvent('click');await p.waitForTimeout(200);}
  const hp=((await p.textContent('#tbPanel .tbhpn').catch(()=>''))||'').trim();
  const nw=((await p.textContent('#tbPanel .tbnew').catch(()=>''))||'').trim();
  const solo=((await p.textContent('#tbPanel').catch(()=>''))||'');
  const saved=await p.evaluate(P=>JSON.parse(localStorage.getItem(P+'prog')||'{}'),P);
  await ctx.close();return {hp,nw,solo,saved,errs};}
const cfgU=sd=>({version:3,name:'Lari',startDate:sd,profile:{age:'young'},quests:Q});
for(const root of [false,true]){const T=root?'raiz':'comecar';
  // 1) começou no domingo 06/12, fez 10 XP, 15h do mesmo domingo: 50 de vida (300 x 1/7 = 42,9 → 50)
  let r=await open(root,cfgU('2026-12-06'),prog({'2026-12-06':ent(10)}),'2026-12-06T15:00:00-03:00');
  ok(T+': domingo de estreia → vida máxima 50 (o check-in do dia já bate)',/^[1-4]0 \/ 50 HP$/.test(r.hp),r.hp);ok(T+': aviso da 1ª semana aparece',/1ª semana/.test(r.nw)&&/50/.test(r.nw),r.nw);
  ok(T+': sem erro de console (domingo)',!r.errs.length,r.errs.join(' | '));
  // 2) começou na quarta 02/12, olhando na sexta: 300 x 5/7 = 214,3 → 220 (não encolhe com os dias)
  r=await open(root,cfgU('2026-12-02'),prog({'2026-12-02':ent(20),'2026-12-04':ent(20)}),'2026-12-04T12:00:00-03:00');
  ok(T+': estreia na quarta → vida máxima 220',/^1\d0 \/ 220 HP$/.test(r.hp),r.hp);
  // 3) começou na segunda 30/11: semana inteira, 300
  r=await open(root,cfgU('2026-11-30'),prog({'2026-11-30':ent(20)}),'2026-12-02T12:00:00-03:00');
  ok(T+': estreia na segunda → vida máxima 300, sem aviso',/^2\d0 \/ 300 HP$/.test(r.hp)&&!r.nw,r.hp+' '+r.nw);
  // 4) veterano: 2ª semana em diante, 300 mesmo que o startDate tenha sido trocado ao editar tarefa nesta semana
  r=await open(root,cfgU('2026-12-03'),prog({'2026-11-25':ent(40),'2026-12-03':ent(20)}),'2026-12-03T12:00:00-03:00');
  ok(T+': veterano com startDate novo → vida máxima 300',/^2\d0 \/ 300 HP$/.test(r.hp)&&!r.nw,r.hp+' '+r.nw);
  // 5) estreante de domingo que bate 50: chefão cai (0 HP) e o save guarda a vitória sem perder campo antigo
  r=await open(root,cfgU('2026-12-06'),prog({'2026-12-06':ent(50)}),'2026-12-06T18:00:00-03:00');
  ok(T+': 50 de dano no domingo derruba o chefão',r.hp==='0 HP',r.hp);
  ok(T+': vitória salva em tboss.won da semana',!!(r.saved.tboss&&r.saved.tboss.won&&r.saved.tboss.won['2026-11-30']),JSON.stringify(r.saved.tboss));
  ok(T+': campo antigo do save continua',r.saved.velho==='fica'&&!!r.saved.log['2026-12-06']);
}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log((R.length-f.length)+'/'+R.length+' passaram');process.exit(f.length?1:0);})();
