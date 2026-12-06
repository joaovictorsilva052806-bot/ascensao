// Seletor de guildas (aba Amigos, tools/grupos.js) com teclado (padrão ARIA de abas): só a guilda aberta entra no Tab
// (tabindex 0, as outras -1); ←/→ (com volta) e Home/End abrem a guilda vizinha e o foco segue a aba nova, mesmo com o
// painel redesenhado. Trocar pelo teclado grava só prog.turmas.cur (nada some do save). Enter na aba aberta continua
// abrindo a ficha da guilda. Raiz e /comecar/, celular 390x844, console limpo.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/guildas-teclado.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-20',profile:{age:'adult'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const ROWS='nome,xp,nivel\nAna,120,3\nBia,60,2\nTeste,40,1\n';
const PROG=()=>({log:{'2026-11-25':[{q:'q1',kind:'full',xp:40,stat:'mente',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},
  rpg:{cls:{id:'mago',style:'fant',name:'Mago'},cg:1},simple:{off:'2026-11-01'},rank:{on:true,asked:true,uid:'abc12345',nick:'Teste'},
  friends:{l:['Ana','Bia'],pend:{},seen:{}},turma:{inv:'legado01',view:'turma'},velho:'fica',
  turmas:{l:[{id:'t0',n:'Minha guilda',e:'⭐',c:'',m:['Ana','Bia']},{id:'tf',n:'Família',e:'🏠',c:'fam00001',m:['Ana']},{id:'ti',n:'Igreja',e:'⛪',c:'igr00001',m:[]}],cur:'t0'}});
process.on('unhandledRejection',e=>{console.log(R.join('\n'));console.log('ERRO',String(e.message).split('\n')[0]);process.exit(1);});
(async()=>{const b=await chromium.launch();
async function calm(p){let quiet=0;for(let i=0;i<30&&quiet<4;i++){await p.evaluate(()=>{const t=document.getElementById('tlModal');if(t){const g=t.querySelector('button.ghost');g?g.click():t.remove();}});
  const m=p.locator('.sysmodal:not(.avmk):not(#tlModal):not(.gtmodal):not(#gtAge) button.go');if(await m.count()){quiet=0;await m.first().dispatchEvent('click');await p.waitForTimeout(150);continue;}
  if(await p.locator('#levelup').isVisible().catch(()=>false)){quiet=0;await p.locator('#luClose').dispatchEvent('click');continue;}quiet++;await p.waitForTimeout(250);}}
const tab=(p,t)=>p.evaluate(t=>{const x=document.querySelector('#tabbar [data-go="'+t+'"]');if(x)x.click();},t);
const st=p=>p.evaluate(()=>{const T=[...document.querySelectorAll('#tmPanel .gtbar [role="tab"]')];const a=document.activeElement;
  return {n:T.length,sel:T.filter(x=>x.getAttribute('aria-selected')==='true').map(x=>x.dataset.t),z:T.filter(x=>x.tabIndex===0).map(x=>x.dataset.t),
    menos:T.filter(x=>x.tabIndex===-1).length,foco:a&&a.getAttribute('role')==='tab'?a.dataset.t:(a?a.tagName+'.'+a.className:'')};});
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']]){const tag=route?'/comecar/':'/';
  const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route('https://docs.google.com/**',r=>r.request().method()==='POST'?r.fulfill({status:200,body:''}):r.fulfill({status:200,contentType:'text/csv',body:ROWS}));
  await ctx.route(/^https?:\/\/(?!localhost|docs\.google\.com)/,r=>r.abort());
  await p.clock.install({time:new Date('2026-11-26T10:00:00')});
  await p.goto(U+route+'__seed__');await p.evaluate(([c,o,pre])=>{localStorage.clear();localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');localStorage.setItem(pre+'-tele',JSON.stringify({asked:'2026-11-01'}));},[CFG,PROG(),pre]);
  await p.goto(U+route);await p.waitForTimeout(1600);await calm(p);
  await tab(p,'amigos');await p.waitForTimeout(500);await calm(p);
  let s=await st(p);ok(tag+' 3 guildas no seletor',s.n===3,JSON.stringify(s));
  ok(tag+' só a guilda aberta entra no Tab',s.z.join()==='t0'&&s.sel.join()==='t0'&&s.menos===2,JSON.stringify(s));
  await p.locator('#tmPanel .gtbar [data-t="t0"]').focus();
  const passos=[['ArrowRight','tf'],['ArrowRight','ti'],['ArrowRight','t0'],['ArrowLeft','ti'],['Home','t0'],['End','ti'],['ArrowLeft','tf']];
  for(const [k,want] of passos){await p.keyboard.press(k);await p.waitForTimeout(200);s=await st(p);
    const cur=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).turmas.cur,pre+'-prog');
    ok(tag+' '+k+' → '+want+' (aba, foco e save)',s.sel.join()===want&&s.foco===want&&s.z.join()===want&&cur===want,JSON.stringify(s)+' cur='+cur);}
  // Enter na aba aberta abre a ficha (comportamento antigo do toque)
  await p.keyboard.press('Enter');await p.waitForTimeout(300);
  ok(tag+' Enter na guilda aberta abre a ficha',await p.locator('.gtmodal').count()===1);
  await p.keyboard.press('Escape');await p.waitForTimeout(200);if(await p.locator('.gtmodal').count())await p.locator('.gtmodal button.ghost').first().click().catch(()=>{});
  const o=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
  ok(tag+' save intacto (3 guildas, membros, campos antigos)',o.turmas.l.length===3&&o.turmas.l[0].m.join()==='Ana,Bia'&&o.turmas.l[1].m.join()==='Ana'&&o.velho==='fica'&&o.friends.l.join()==='Ana,Bia'&&o.turma.inv==='legado01'&&o.rank.uid==='abc12345'&&!!o.log['2026-11-25'],JSON.stringify(o.turmas));
  ok(tag+' console sem erros',!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
