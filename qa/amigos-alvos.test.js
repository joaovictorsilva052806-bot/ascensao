// Alvos de toque de 44px no card de jogador e na aba Amigos (WCAG 2.5.5 / guia da Apple).
// Antes: "Fechar" do card tinha 36px, "Copiar link" e "WhatsApp" do link da guilda 42px,
// e "Me avise quando alguém me passar" 40px. Agora todos têm pelo menos 44px de altura e de largura.
// Testa /comecar/ e a raiz, com e sem ranking ligado, em 390x844. O card continua abrindo e fechando.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/amigos-alvos.test.js
const {chromium}=require('playwright');const BASE=process.env.QA_URL||'http://localhost:8000';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste Silva',startDate:'2026-11-20',profile:{age:'adult'},quests:[{id:'q1',title:'Ler 10 páginas',xp:10,stat:'mente',main:true},{id:'q2',title:'Caminhar',xp:10,stat:'corpo'}]};
const PROG=on=>({log:{'2026-11-26':[{q:'q1',kind:'full',xp:40,stat:'mente',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},
  rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'},cg:1,ct0:Date.parse('2026-11-27T19:00:00')},simple:{off:'2026-11-21'},
  rank:on?{on:true,asked:true,name:'Teste'}:{on:false,asked:true},friends:{l:['Ana'],seen:{}}});
(async()=>{const b=await chromium.launch();
for(const [nome,url,P] of [['comecar',BASE+'/comecar/','asc-u-'],['raiz',BASE+'/','ascensao-']])for(const on of [false,true]){const tag=nome+(on?' ranking ligado':' ranking desligado');
  const ctx=await b.newContext({viewport:{width:390,height:844}});
  await ctx.route('https://**',r=>r.fulfill({status:200,body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.clock.install({time:new Date('2026-11-27T19:30:00')});
  await p.goto(BASE+'/privacidade/');
  await p.evaluate(([c,o,P])=>{localStorage.setItem(P+'cfg',JSON.stringify(c));localStorage.setItem(P+'prog',JSON.stringify(o));localStorage.setItem(P+'season','2');
    if(P==='asc-u-'){localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');localStorage.setItem('asc-u-tele',JSON.stringify({asked:1}));}},[CFG,PROG(on),P]);
  await p.goto(url);await p.waitForTimeout(1500);
  for(let i=0;i<8;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal')].find(x=>x.getClientRects().length);if(!m)return 0;const g=m.querySelector('button.ghost')||m.querySelector('button.go');if(g)g.click();else m.remove();return 1;});if(!n)break;await p.waitForTimeout(400);}
  const med=sel=>p.evaluate(sel=>[...document.querySelectorAll(sel)].filter(x=>x.getClientRects().length).map(x=>{const r=x.getBoundingClientRect();return {t:(x.textContent||'').trim().slice(0,30),h:Math.round(r.height),w:Math.round(r.width)};}),sel);
  const peq=l=>l.filter(o=>o.h<44||o.w<44);
  // card de jogador
  await p.evaluate(()=>document.getElementById('heroAv').click());await p.waitForTimeout(500);
  const cb=await med('.cdmodal button');
  ok(`${tag}: card abriu com botão Fechar`,cb.some(o=>o.t==='Fechar'),JSON.stringify(cb));
  ok(`${tag}: botões do card com 44px`,cb.length&&!peq(cb).length,JSON.stringify(peq(cb)));
  const fit=await p.evaluate(()=>{const c=document.querySelector('.cdmodal .cdcard').getBoundingClientRect();return c.bottom<=innerHeight+1&&c.top>=-1;});
  ok(`${tag}: card cabe na tela`,fit);
  await p.evaluate(()=>document.querySelector('.cdmodal .cdclose').click());await p.waitForTimeout(300);
  ok(`${tag}: Fechar fecha o card`,!(await p.evaluate(()=>[...document.querySelectorAll('.cdmodal')].some(x=>x.getClientRects().length))));
  // aba Amigos
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="amigos"]').click());await p.waitForTimeout(800);
  const am=await med('#tmPanel .cdacts button,#tmPanel .cdlbtn button,.dyntf');
  if(on)ok(`${tag}: link da guilda com Copiar e WhatsApp`,am.some(o=>/Copiar link/.test(o.t))&&am.some(o=>/WhatsApp/.test(o.t)),JSON.stringify(am));
  ok(`${tag}: botões de Amigos com 44px`,(on?am.length>=3:true)&&!peq(am).length,JSON.stringify(peq(am)));
  ok(`${tag}: sem erro de console`,!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} passaram`);process.exit(f?1:0);})();
