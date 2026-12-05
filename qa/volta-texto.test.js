// Cartão "Que bom te ver de volta" (tools/noite.js ntVolta): antes dizia só o mínimo da tarefa, sem o nome
// ("Recomeçar leva 1 minuto: 5 cards."). Agora vai o nome curto da tarefa e o mínimo: "Revisão ativa (só 5 cards)".
// Também confere: horário com dois-pontos não corta o nome ("Estudar até 19:30") e "só" não repete ("só só").
// E a volta sem culpa por inteiro (DEBT_IDLE): 4 dias sem abrir o app, o XP total não cai.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/volta-texto.test.js
const {chromium}=require('playwright');const R=[];
const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const noise=t=>/TUNNEL|fonts\.g|docs\.google|script\.google|Failed to load resource|vibrate/.test(t);
const CASOS=[
  ['Revisão ativa: 15 min de perguntas ou flashcards da última aula','5 cards',/Recomeçar leva 1 minuto: Revisão ativa \(só 5 cards\)\.$/],
  ['Estudar até 19:30 com o caderno aberto','10 min',/Recomeçar leva 1 minuto: Estudar até 19:30 com o caderno aberto \(só 10 min\)\.$/],
  ['Antes de dormir: marcar o que fiz hoje','só marcar o que fiz',/Recomeçar leva 1 minuto: Antes de dormir \(só marcar o que fiz\)\.$/],
  ['Ler 10 páginas',null,/Recomeçar leva 1 minuto: Ler 10 páginas\.$/]];
const soma=g=>{let s=0;for(const k in g.log)for(const e of g.log[k])s+=(e.xp||0)+(e.bonus||0);return s;};
(async()=>{const b=await chromium.launch();
  for(const [base,pre] of [['http://127.0.0.1:8000/comecar/','asc-u-'],['http://127.0.0.1:8000/','ascensao-']])for(const [w,h] of [[390,844],[320,640]])for(const [tit,min,re] of CASOS){
    const tag=(pre==='asc-u-'?'/comecar/':'raiz')+' '+w+' «'+tit.slice(0,18)+'»';
    const q1=Object.assign({id:'q1',title:tit,xp:20,stat:'mente',main:true},min?{minTitle:min}:{});
    const CFG={version:3,name:'Ana',startDate:'2026-11-20',profile:{age:'adult'},quests:[q1,{id:'q2',title:'Beber água',xp:10,stat:'corpo',main:true}]};
    const PROG={log:{'2026-11-26':[{q:'q1',kind:'full',xp:20,stat:'mente',bonus:0,t:Date.parse('2026-11-26T10:00:00-03:00')},{q:'q2',kind:'full',xp:10,stat:'corpo',bonus:0,t:Date.parse('2026-11-26T11:00:00-03:00')}]},
      rpg:{cls:{id:'mago',style:'fant',name:'Mago'}},gd:{off:1},simple:{off:'2026-11-01'}};
    const errs=[];const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,timezoneId:'America/Sao_Paulo'});
    await ctx.route(/docs\.google|script\.google|googleusercontent|fonts\.(googleapis|gstatic)/,r=>r.abort());
    await ctx.addInitScript(([c,g,pre])=>{if(!localStorage.getItem(pre+'cfg')){localStorage.setItem(pre+'cfg',c);localStorage.setItem(pre+'prog',g);localStorage.setItem(pre+'season','2');localStorage.setItem(pre+'tele',JSON.stringify({asked:1}));localStorage.setItem('asc-d1-qa','1');}},[JSON.stringify(CFG),JSON.stringify(PROG),pre]);
    const p=await ctx.newPage();p.on('console',m=>{if(m.type()==='error'&&!noise(m.text()))errs.push(m.text());});p.on('pageerror',e=>errs.push('PE '+e.message));
    await p.clock.install({time:new Date('2026-12-01T21:30:00-03:00')});await p.goto(base);await p.waitForTimeout(2500);
    const d=await p.evaluate(()=>{const c=document.getElementById('ntVolta');const x=(document.getElementById('xptext')||{}).textContent||'';
      return {vis:!!c&&!c.hidden&&c.getClientRects().length>0,t:c?(c.querySelector('p')||{}).textContent||'':'',xp:x,
        sw:c?c.scrollWidth-c.clientWidth:0};});
    ok(tag+': cartão de volta aparece',d.vis);
    ok(tag+': diz o nome da tarefa e o mínimo',re.test(d.t),d.t);
    ok(tag+': sem "só só" nem nome cortado no horário',!/só só/.test(d.t)&&!/até 19\s*\(/.test(d.t),d.t);
    ok(tag+': cabe na largura',d.sw<=1,String(d.sw));
    const g=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'prog');const tot=+((d.xp.match(/total (\d+)/)||[])[1]);
    ok(tag+': 4 dias sem abrir não tiram XP (total = soma do log)',tot===soma(g),d.xp+' · log '+soma(g));
    ok(tag+': console limpo',!errs.length,errs.join(' | '));await ctx.close();}
  await b.close();console.log(R.join('\n'));const f=R.filter(r=>r.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' passaram');process.exit(f?1:0);})();
