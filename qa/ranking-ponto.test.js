// Aviso de entrada no ranking sem ponto dobrado (revisão horária 30/11 21h23).
// Achado: jogador "Ana Teste" tocava "Entrar no ranking" (Amigos > guilda) e o aviso dizia "No ranking você aparece
// como Ana T.." (o apelido já termina com ponto e o texto somava outro). Agora: "Ana T." com um ponto só; nome sem
// abreviação ("Ana") segue com o ponto final. Rede do ranking simulada (nada sai do aparelho). Só a tela muda.
// Rode com: python3 -m http.server 8000 & node qa/ranking-ponto.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const cfg=nome=>({version:3,name:nome,startDate:'2026-11-01',profile:{name:nome.split(' ')[0],age:'18 a 29',wake:'07:00',sleep:'23:00'},
  quests:[{id:'u_agua',title:'Beber 6 copos de água',xp:10,stat:'corpo',main:true}]});
const PROG={log:{'2026-11-29':[{q:'u_agua',kind:'full',xp:10,stat:'corpo',bonus:0,t:'2026-11-29T10:00:00'}]},rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'}},simple:{off:'2026-11-01'},age:'18',velho:'fica'};
const fecha=async p=>{for(let i=0;i<8;i++){const m=p.locator('.sysmodal:not(#tlModal):visible button.go, #levelup:visible #luClose');if(!(await m.count()))break;await m.first().dispatchEvent('click');await p.waitForTimeout(300);}};
(async()=>{const b=await chromium.launch();
for(const [nome,esp] of [['Ana Teste','Ana T.'],['Ana','Ana']])for(const [w,rm] of [[390,false],[390,true],[1280,false]]){
  const N=nome+' '+w+(rm?' rm':'');
  const ctx=await b.newContext({viewport:{width:w,height:844},timezoneId:'America/Sao_Paulo',reducedMotion:rm?'reduce':'no-preference'});
  await ctx.route(/fonts\.g/,r=>r.abort());await ctx.route(/script\.google|workers\.dev/,r=>r.fulfill({status:200,contentType:'application/json',body:'{"ok":true,"rows":[]}'}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.clock.install({time:new Date('2026-11-30T15:10:00-03:00')});
  await p.goto(U+'comecar/__seed__');
  await p.evaluate(([c,o])=>{const pre='asc-u';localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));
    for(const k of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide'])localStorage.setItem(k,'1');localStorage.setItem('asc-sm-last',String(Date.now()));localStorage.setItem('asc-d1-qa','1');},[cfg(nome),PROG]);
  await p.goto(U+'comecar/');await p.waitForTimeout(1800);await fecha(p);
  await p.evaluate(()=>{window.__t=[];const t=document.getElementById('toast');new MutationObserver(()=>window.__t.push(t.textContent)).observe(t,{childList:true,characterData:true,subtree:true});});
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="amigos"]').click());await p.waitForTimeout(700);await fecha(p);
  const bt=p.locator('.tmjoin button.go');ok(N+': botão "Entrar no ranking" na guilda',await bt.count()===1);
  if(await bt.count())await bt.click();await p.waitForTimeout(2000);
  const ts=await p.evaluate(()=>window.__t);const msg=ts.find(x=>/aparece como/.test(x))||'';
  ok(N+': aviso de entrada aparece',!!msg,JSON.stringify(ts));
  ok(N+': apelido "'+esp+'" com um ponto final só',msg.startsWith('No ranking você aparece como '+esp)&&/[^.]\.$/.test(msg),msg);
  ok(N+': nenhum aviso com ".."',!ts.some(x=>/\.\.(?!\.)/.test(x)),JSON.stringify(ts));
  const st=await p.evaluate(()=>JSON.parse(localStorage.getItem('asc-u-prog')));
  ok(N+': dados antigos intactos',st.velho==='fica'&&st.log['2026-11-29'].length===1&&st.rpg.cls.id==='mago',JSON.stringify(st).slice(0,160));
  ok(N+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  ok(N+': sem erro de console',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log((R.length-f.length)+'/'+R.length+' passaram');process.exit(f.length?1:0);})().catch(e=>{console.error(e);process.exit(1);});
