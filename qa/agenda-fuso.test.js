// Link do Google Agenda com o fuso do aparelho, não São Paulo fixo.
// Problema (revisão horária 13/12): Mais > "Lembretes na agenda" (tools/base.html, gcalLink) e o "Aviso diário do Sistema"
// no Android (tools/lemb.js, gcal) montavam o link com a hora do relógio do aparelho, mas com &ctz=America/Sao_Paulo fixo.
// Quem mora em Manaus (-1 h), Rio Branco (-2 h), Noronha (+1 h) ou fora do Brasil recebia o aviso fora da hora escolhida.
// Antes: ctz=America/Sao_Paulo em todo fuso. Depois: ctz = fuso do aparelho (o tools/apps.js já fazia assim), São Paulo só de reserva.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/agenda-fuso.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const QS=[{id:'q1',title:'Ler 10 páginas',xp:20,stat:'mente',main:true},{id:'q2',title:'Treino 20 min',xp:20,stat:'forca',main:true}];
const CFG={version:3,name:'Teste',startDate:'2026-11-20',profile:{name:'Ana',age:'18 a 29',wake:'07:00',sleep:'23:00'},quests:QS};
const PROG={log:{'2026-12-12':[{q:'q1',kind:'full',xp:20,stat:'mente',bonus:0,t:'2026-12-12T10:00:00'}]},rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'}},simple:{off:'2026-11-01'}};
const AND='Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const tz of ['America/Manaus','America/Rio_Branco','Europe/Lisbon','America/Sao_Paulo']){
  const N=(route?'/comecar/':'/')+' '+tz;
  const ctx=await b.newContext({viewport:{width:390,height:844},timezoneId:tz,userAgent:AND,serviceWorkers:'block'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,body:''}));
  await ctx.addInitScript(()=>{window.__abertos=[];window.open=(u)=>{window.__abertos.push(String(u));return null;};});
  await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));
    for(const k of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide'])localStorage.setItem(k,'1');localStorage.setItem('asc-sm-last',String(Date.now()));},[CFG,PROG,pre]);
  await p.goto(U+route);await p.waitForTimeout(2000);
  for(let i=0;i<10;i++){const m=p.locator('.sysmodal:not(#lembOffer) button.go');if(!(await m.count()))break;await m.first().dispatchEvent('click');await p.waitForTimeout(250);}
  // 1) Mais > Lembretes na agenda: um link por lembrete
  const hrefs=await p.$$eval('#calList a.calrow',as=>as.map(a=>a.href));
  ok(N+' Lembretes: há links do Google Agenda',hrefs.length>=2,'só '+hrefs.length);
  const tzs=[...new Set(hrefs.map(h=>decodeURIComponent((h.match(/[?&]ctz=([^&]*)/)||[,''])[1])))];
  ok(N+' Lembretes: ctz = fuso do aparelho',tzs.length===1&&tzs[0]===tz,'ctz '+tzs.join(','));
  // 2) Aviso diário do Sistema (Android abre o Google Agenda)
  await p.evaluate(()=>{const b=document.getElementById('lembMais');if(b)b.click();});await p.waitForTimeout(300);
  const temOferta=await p.locator('#lembOffer').count();ok(N+' Aviso diário: janela abre',temOferta===1);
  if(temOferta){await p.locator('#lembOffer .lembchip[data-v="19:00"]').click().catch(()=>{});await p.locator('#lembAdd').click();await p.waitForTimeout(300);}
  const ab=await p.evaluate(()=>window.__abertos);const g=ab.find(u=>u.includes('calendar.google.com'))||'';
  ok(N+' Aviso diário: abriu o Google Agenda',!!g,ab.join(' | ').slice(0,120));
  ok(N+' Aviso diário: ctz = fuso do aparelho',decodeURIComponent((g.match(/[?&]ctz=([^&]*)/)||[,''])[1])===tz,(g.match(/ctz=[^&]*/)||['sem ctz'])[0]);
  ok(N+' Aviso diário: hora escolhida no link (19h)',/dates=\d{8}T190000\//.test(g),(g.match(/dates=[^&]*/)||[''])[0]);
  ok(N+' console sem erro',!errs.length,errs.join(' | ').slice(0,200));
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(r=>r.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' PASS');process.exit(f?1:0);})();
