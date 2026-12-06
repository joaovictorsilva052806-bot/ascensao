// IA de 1 toque (tools/ai1.js), módulo que ainda não tinha teste próprio.
// Cobre: até 13 anos o painel fica escondido e nenhum toque abre ChatGPT/Claude (o pedido leva idade e rotina);
// 14-17 e 18+ veem o painel; trocar o modo marca aria-checked e muda o pedido; abrir a IA soma aiUse sem apagar campo antigo.
// Raiz e /comecar/, celular 390x844. Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/ia-menor14.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG=age=>({version:3,name:'Teste',startDate:'2026-11-01',profile:{age,wake:'07:00',sleep:'23:00'},quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true}]});
const PROG={log:{'2026-11-25':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-11-25T10:00:00'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},
  ach:{a_first:'2026-11-01'},rpg:{cls:{id:'mago',style:'fant',name:'Mago'},cg:1},simple:{off:'2026-11-01'},velho:'fica'};
process.on('unhandledRejection',e=>{console.log(R.join('\n'));console.log('ERRO',String(e.message).split('\n')[0]);process.exit(1);});
async function calm(p){let quiet=0;for(let i=0;i<30&&quiet<4;i++){await p.evaluate(()=>{const t=document.getElementById('tlModal');if(t){const g=t.querySelector('button.ghost');g?g.click():t.remove();}});
  const m=p.locator('.sysmodal:not(#tlModal) button.go:visible');if(await m.count()){quiet=0;await m.first().dispatchEvent('click');await p.waitForTimeout(150);continue;}
  if(await p.locator('#levelup').isVisible().catch(()=>false)){quiet=0;await p.locator('#luClose').dispatchEvent('click');continue;}quiet++;await p.waitForTimeout(200);}}
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const age of ['kid','teen','adult']){const tag=(route?'/comecar/':'/')+' '+age;
  const ctx=await b.newContext({viewport:{width:390,height:844}});await ctx.grantPermissions(['clipboard-read','clipboard-write'],{origin:U.replace(/\/$/,'')});
  const p=await ctx.newPage();const errs=[],outs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/,r=>{const u=r.request().url();if(/chatgpt\.com|claude\.ai|gemini\.google/.test(u)){outs.push(u);return r.fulfill({status:200,contentType:'text/html',body:'ok'});}return r.abort();});
  await p.clock.install({time:new Date('2026-11-26T10:00:00')});
  await p.goto(U+'__seed__');await p.evaluate(([c,s,pre])=>{localStorage.clear();localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(s));localStorage.setItem(pre+'-season','2');localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');localStorage.setItem(pre+'-tele',JSON.stringify({asked:'2026-11-01'}));},[CFG(age),PROG,pre]);
  await p.goto(U+route);await p.waitForTimeout(1500);await calm(p);
  await p.evaluate(()=>{const b=document.querySelector('nav button[data-go="mais"]');if(b)b.click();});await p.waitForTimeout(400);await calm(p);
  const vis=await p.evaluate(()=>{const e=document.getElementById('aiPanel');return !!e&&!e.hidden&&e.getClientRects().length>0;});
  if(age==='kid'){ok(tag+': painel da IA escondido',!vis);
    // mesmo com o painel à força na tela, o toque não abre a IA nem conta uso
    await p.evaluate(()=>{const e=document.getElementById('aiPanel');e.hidden=false;e.style.display='block';});
    await p.evaluate(()=>{const x=document.querySelector('#aiPanel [data-ai="chatgpt"]');x&&x.click();});await p.waitForTimeout(700);
    ok(tag+': toque não abre ChatGPT',outs.length===0,outs.join(' ').slice(0,60));
    const st=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');ok(tag+': não conta uso',!st.aiUse,String(st.aiUse));
  }else{ok(tag+': painel da IA aparece',vis);
    await p.evaluate(()=>document.querySelector('#aiMode button[data-m="treino"]').click());
    ok(tag+': modo Treino marcado',await p.$eval('#aiMode button[data-m="treino"]',x=>x.getAttribute('aria-checked')==='true'&&x.classList.contains('on')));
    ok(tag+': Dia desmarcado',await p.$eval('#aiMode button[data-m="dia"]',x=>x.getAttribute('aria-checked')==='false'));
    const [pop]=await Promise.all([ctx.waitForEvent('page',{timeout:4000}).catch(()=>null),p.evaluate(()=>document.querySelector('#aiPanel [data-ai="chatgpt"]').click())]);
    await p.waitForTimeout(600);const url=pop?pop.url():'';if(pop)await pop.close();
    ok(tag+': abre o ChatGPT com o pedido',/chatgpt\.com\/\?q=/.test(url),url.slice(0,80));
    ok(tag+': pedido é o plano de treino',decodeURIComponent(url).includes('PLANO DE TREINO'));
    ok(tag+': mensagem de próximo passo',/Colar resposta/.test(await p.textContent('#aiMsg')));
    const st=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
    ok(tag+': conta 1 uso',st.aiUse===1,String(st.aiUse));
    ok(tag+': campos antigos intactos',st.velho==='fica'&&st.log['2026-11-25']&&st.rpg.cls.id==='mago'&&st.ach.a_first);}
  ok(tag+': sem erro de console',errs.length===0,errs.join(' | ').slice(0,200));
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
