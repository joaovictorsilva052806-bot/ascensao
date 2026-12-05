// Crônicas do Véu com teclado e leitor de tela (05/12): trocar de capítulo (índice, Anterior, Próxima) mantém o foco no botão
// em vez de jogar no topo da página; capítulos com alvo de 44 px; raiz e /comecar/; reduce-motion; console limpo.
// Rode com: python3 -m http.server 8000 & node qa/cronicas-foco.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const E=(q)=>({q,kind:'full',xp:10,stat:'foco',bonus:0,t:'x'});
const CFG={version:3,name:'Ana Lima',startDate:'2026-11-01',profile:{age:'18 a 29'},quests:[{id:'q1',title:'Ler 10 páginas',xp:10,stat:'mente',main:true}]};
const PROG={log:{'2026-11-20':[E('q1')],'2026-11-21':[E('q1')],'2026-11-22':[E('q1')]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},rpg:{cls:{id:'mago',style:'fant',name:'Mago'}},simple:{off:'2026-11-01'},gd:{off:1},velho:'fica'};
const foco=p=>p.evaluate(()=>{const a=document.activeElement,c=document.getElementById('cnPanel');return {dentro:!!(c&&c.contains(a)),cls:a.className,txt:(a.getAttribute('aria-label')||a.textContent||'').trim().slice(0,40)};});
async function abre(b,pre,url,rm){const ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:rm?'reduce':'no-preference'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts\.g|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));
  await p.clock.install({time:new Date('2026-11-26T15:00:00-03:00')});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre==='ascensao'?'ascensao-season':'asc-u-season','2');
    localStorage.setItem('asc-u-tele',JSON.stringify({asked:1}));for(const k of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide'])localStorage.setItem(k,'9');},[CFG,PROG,pre]);
  await p.goto(U+url);await p.clock.runFor(3000);
  for(let i=0;i<10;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal:not([hidden]) button, #levelup:not([hidden]) #luClose')].find(x=>x.getClientRects().length);if(m){m.click();return 1;}const s=document.getElementById('smSheet');if(s&&!s.hidden){s.hidden=true;document.body.classList.remove('insm');}return 0;});if(!n)break;await p.clock.runFor(400);}
  await p.evaluate(()=>{const t=document.querySelector('#tabbar [data-go="mais"]');if(t)t.click();});await p.clock.runFor(400);return {ctx,p,errs};}
(async()=>{const b=await chromium.launch();
for(const [nome,pre,url,rm] of [['comecar','asc-u','comecar/',0],['raiz','ascensao','',0],['comecar reduce-motion','asc-u','comecar/',1]]){
  const {ctx,p,errs}=await abre(b,pre,url,rm);
  if(!(await p.locator('#cnPanel').isVisible())){ok(nome+': Crônicas aparecem',false);await ctx.close();continue;}
  const dots=p.locator('#cnPanel .crdot');
  const h=await dots.evaluateAll(a=>a.map(e=>e.offsetHeight));ok(nome+': capítulos com 44 px de altura',h.length===8&&h.every(x=>x>=43.5),h.join(','));
  await dots.nth(2).focus();await p.keyboard.press('Enter');await p.clock.runFor(100);
  let f=await foco(p);ok(nome+': Enter no capítulo 3 abre e o foco fica nele',f.dentro&&/crdot/.test(f.cls)&&/Capítulo 3/.test(f.txt)&&/cap\. 3 de 8/.test(await p.textContent('#cnPanel')),JSON.stringify(f));
  await p.keyboard.press('Tab');await p.keyboard.press('Space');await p.clock.runFor(100);
  f=await foco(p);ok(nome+': Tab + Espaço vai ao capítulo 4 sem perder o foco',f.dentro&&/Capítulo 4/.test(f.txt)&&/cap\. 4 de 8/.test(await p.textContent('#cnPanel')),JSON.stringify(f));
  await p.locator('#cnPanel .crnav .go').focus();await p.keyboard.press('Enter');await p.clock.runFor(100);
  f=await foco(p);ok(nome+': Próxima mantém o foco em Próxima',f.dentro&&/go/.test(f.cls)&&/Próxima/.test(f.txt)&&/cap\. 5 de 8/.test(await p.textContent('#cnPanel')),JSON.stringify(f));
  await p.locator('#cnPanel .crnav .ghost').focus();await p.keyboard.press('Enter');await p.clock.runFor(100);
  f=await foco(p);ok(nome+': Anterior mantém o foco em Anterior',f.dentro&&/ghost/.test(f.cls)&&/cap\. 4 de 8/.test(await p.textContent('#cnPanel')),JSON.stringify(f));
  await dots.nth(1).click();await p.clock.runFor(60);await p.locator('#cnPanel .crnav .ghost').focus();await p.keyboard.press('Enter');await p.clock.runFor(100);
  f=await foco(p);ok(nome+': no capítulo 1 o Anterior some e o foco vai para Próxima',f.dentro&&/Próxima/.test(f.txt)&&/cap\. 1 de 8/.test(await p.textContent('#cnPanel')),JSON.stringify(f));
  for(let i=0;i<7;i++){await p.keyboard.press('Enter');await p.clock.runFor(60);}
  f=await foco(p);ok(nome+': última página: foco em Voltar ao início',f.dentro&&/Voltar ao início/.test(f.txt),JSON.stringify(f));
  await p.keyboard.press('Enter');await p.clock.runFor(60);ok(nome+': Voltar ao início volta ao cap. 1',/cap\. 1 de 8/.test(await p.textContent('#cnPanel'))&&(await foco(p)).dentro);
  // foco fora das Crônicas: redesenho não rouba o foco
  await p.focus('#tabbar [data-go="mais"]');await p.evaluate(()=>document.querySelector('#cnPanel .crdot').dispatchEvent(new MouseEvent('click',{bubbles:true})));await p.clock.runFor(60);
  ok(nome+': clique sem foco nas Crônicas não puxa o foco da barra de abas',await p.evaluate(()=>document.activeElement.dataset.go)==='mais');
  ok(nome+': save intacto',await p.evaluate(pre=>{const s=JSON.parse(localStorage.getItem(pre+'-prog'));return s.velho==='fica'&&Object.keys(s.log).length>=3;},pre));
  ok(nome+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  ok(nome+': console sem erros',errs.length===0,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const n=R.filter(x=>x.startsWith('FAIL')).length;console.log(n?n+' FALHAS':'TUDO OK ('+R.length+')');process.exit(n?1:0);})();
