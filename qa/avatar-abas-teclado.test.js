// Abas do criador de avatar com teclado (padrão ARIA de abas): só a aba ativa entra no Tab (tabindex 0, as outras -1),
// setas ←/→ e Home/End trocam de aba e levam o foco junto, cada aba aponta (aria-controls) para o seu painel role=tabpanel
// rotulado pela aba. Trocar de aba pelo teclado não muda o save. Raiz e /comecar/, celular 390x844, console limpo.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/avatar-abas-teclado.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true}]};
const AV={s:2,h:4,hc:1,c:3,a:0,f:0,y:1,r:1,bt:1,es:2,bw:1,mo:1,bd:0,o:2,hw:0,it:0,gl:0,er:0,ok:1,velhoAv:'fica'};
const PROG=()=>({log:{'2026-11-25':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-11-25T10:00:00'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},
  ach:{a_first:'2026-11-01'},rpg:{cls:{id:'mago',style:'fant',name:'Mago'},cg:1},simple:{off:'2026-11-01'},velho:'fica',avatar:JSON.parse(JSON.stringify(AV))});
process.on('unhandledRejection',e=>{console.log(R.join('\n'));console.log('ERRO',String(e.message).split('\n')[0]);process.exit(1);});
(async()=>{const b=await chromium.launch();
async function calm(p){let quiet=0;for(let i=0;i<30&&quiet<4;i++){await p.evaluate(()=>{const t=document.getElementById('tlModal');if(t){const g=t.querySelector('button.ghost');g?g.click():t.remove();}});
  const m=p.locator('.sysmodal:not(.avmk):not(#tlModal) button.go');if(await m.count()){quiet=0;await m.first().dispatchEvent('click');await p.waitForTimeout(150);continue;}
  if(await p.locator('#levelup').isVisible().catch(()=>false)){quiet=0;await p.locator('#luClose').dispatchEvent('click');continue;}quiet++;await p.waitForTimeout(250);}}
const tab=(p,t)=>p.evaluate(t=>{const x=document.querySelector('#tabbar [data-go="'+t+'"]');if(x)x.click();},t);
const st=p=>p.evaluate(()=>{const T=[...document.querySelectorAll('.avmk [role="tablist"] [role="tab"]')];const a=document.activeElement;
  const vis=[...document.querySelectorAll('.avmk .avpane')].filter(x=>!x.hidden).map(x=>x.dataset.t);
  return {n:T.length,sel:T.filter(x=>x.getAttribute('aria-selected')==='true').map(x=>x.dataset.t),z:T.filter(x=>x.tabIndex===0).map(x=>x.dataset.t),
    menos:T.filter(x=>x.tabIndex===-1).length,foco:a&&a.getAttribute('role')==='tab'?a.dataset.t:(a?a.tagName:''),vis,
    liga:T.every(x=>{const pn=document.getElementById(x.getAttribute('aria-controls')||'-');return pn&&pn.getAttribute('role')==='tabpanel'&&pn.getAttribute('aria-labelledby')===x.id&&pn.dataset.t===x.dataset.t;}),
    nome:(document.querySelector('.avmk [role="tablist"]')||{}).getAttribute?document.querySelector('.avmk [role="tablist"]').getAttribute('aria-label'):null};});
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']]){const tag=route?'/comecar/':'/';
  const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
  await p.clock.install({time:new Date('2026-11-26T10:00:00')});
  await p.goto(U+'__seed__');await p.evaluate(([c,o,pre])=>{localStorage.clear();localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');localStorage.setItem(pre+'-tele',JSON.stringify({asked:'2026-11-01'}));},[CFG,PROG(),pre]);
  await p.goto(U+route);await p.waitForTimeout(1200);await calm(p);
  const av0=await p.evaluate(k=>JSON.stringify(JSON.parse(localStorage.getItem(k)).avatar),pre+'-prog');
  await tab(p,'prog');await p.waitForTimeout(300);await p.locator('#avPanel button.go').click();await p.waitForTimeout(400);
  let s=await st(p);ok(tag+' criador com 4 abas',s.n===4,String(s.n));
  ok(tag+' lista de abas tem nome',!!s.nome,String(s.nome));
  ok(tag+' cada aba aponta para o seu painel (aria-controls/tabpanel/aria-labelledby)',s.liga);
  ok(tag+' só a aba ativa entra no Tab',s.z.length===1&&s.z[0]===s.sel[0]&&s.menos===s.n-1,JSON.stringify(s));
  const first=s.sel[0];await p.locator('.avmk .avtab[data-t="'+first+'"]').focus();
  const passos=[['ArrowRight','cabelo'],['ArrowRight','roupa'],['End','extra'],['ArrowRight','rosto'],['ArrowLeft','extra'],['Home','rosto']];
  for(const [k,want] of passos){await p.keyboard.press(k);await p.waitForTimeout(120);s=await st(p);
    ok(tag+' '+k+' → '+want+' (aba, painel e foco)',s.sel.join()===want&&s.vis.join()===want&&s.foco===want&&s.z.join()===want,JSON.stringify(s));}
  // Tab sai das abas para o painel (não passa pelas outras abas)
  await p.keyboard.press('Tab');await p.waitForTimeout(80);
  const fora=await p.evaluate(()=>{const a=document.activeElement;return a?(a.getAttribute('role')||'')+'|'+!!a.closest('.avmk .avpane:not([hidden])'):'';});
  ok(tag+' Tab sai da aba direto para as opções',fora==='|true',fora);
  const av1=await p.evaluate(k=>JSON.stringify(JSON.parse(localStorage.getItem(k)).avatar),pre+'-prog');
  ok(tag+' trocar de aba pelo teclado não mexe no save',av0===av1,av1);
  ok(tag+' console sem erro',errs.length===0,errs.slice(0,3).join(' | '));
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} passaram`);process.exit(f?1:0);})();
