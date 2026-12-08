// ⌨️ Entrada do Guardião pelo teclado (tools/imersao.js).
// Problema: ao começar a luta num andar de Guardião, a cena de 1,9 s cobre a arena, mas o foco fica no botão de ação
// por baixo. Antes: Enter/Espaço durante a cena ATACAVA às cegas (rolava o dado sem o jogador ver) e a cena seguia na tela.
// Agora: Enter, Espaço ou Esc durante a cena só pulam a cena; o próximo Enter, com a arena à vista, ataca.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/guardiao-teclado.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'18 a 29'},quests:[{id:'q1',title:'Treino de 20 min',xp:20,stat:'corpo',main:true}]};
const base=x=>Object.assign({log:{'2026-11-24':[{q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},rpg:{cls:{id:'guerreiro',style:'fant',name:'Guerreiro',stat:'corpo'},seen:{foco:1,vendas:1,mente:1,corpo:1}},simple:{off:'2026-11-01'},velho:'fica'},x||{});
async function abre(b,prog,route='comecar/',pre='asc-u',vp,rm){const ctx=await b.newContext({viewport:vp||{width:390,height:844},reducedMotion:rm?'reduce':'no-preference'});await ctx.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false})});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));
  await p.clock.install({time:new Date('2026-11-26T15:00:00-03:00')});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,k])=>{localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');localStorage.setItem(k+'-tele','{"asked":1}');
    for(const x of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide','ascensao-news'])localStorage.setItem(x,'9');},[CFG,prog,pre]);
  await p.goto(U+route);await p.clock.runFor(3500);
  for(let i=0;i<8;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal:not([hidden]):not(#clsModal) button, #levelup:not([hidden]) #luClose')].find(x=>x.getClientRects().length);if(m){m.click();return 1;}return 0;});if(!n)break;await p.clock.runFor(300);}
  await p.evaluate(()=>{const t=document.querySelector('#tabbar [data-go="foco"]');if(t)t.click();});await p.clock.runFor(500);return {ctx,p,errs};}

const P=()=>base({arena:{fl:40,best:39}});
const luta=p=>p.evaluate(()=>{const s=document.getElementById('smSheet');if(s)s.hidden=true;document.getElementById('arGo').click();});
// "Estado da luta": texto do dado e do palco (muda quando alguém ataca) + quem tem o foco
const est=p=>p.evaluate(()=>{const a=document.activeElement;return {roll:(document.getElementById('arRoll')||{}).textContent||'',stage:(document.getElementById('arStage')||{}).textContent||'',intro:!!document.querySelector('#arModal .imintro:not(.imout)'),foco:a&&(a.id||a.className||a.tagName),acao:!!(a&&a.closest&&a.closest('#arActs'))};});
(async()=>{const b=await chromium.launch();
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']]){
  for(const [tecla,nome] of [['Enter','Enter'],[' ','Espaço'],['Escape','Esc']]){
    const {ctx,p,errs}=await abre(b,P(),route,pre);
    await luta(p);await p.clock.runFor(300);
    // garante foco numa ação da arena (como fica pelo teclado)
    await p.evaluate(()=>{const x=document.querySelector('#arActs button:not([disabled]),#arActs [role=button]');if(x)x.focus();});
    const A=await est(p);
    ok(tag+' '+nome+': cena do Guardião na tela e foco numa ação da arena',A.intro&&A.acao,JSON.stringify(A));
    await p.keyboard.press(tecla);await p.clock.runFor(60);
    const B=await est(p);
    ok(tag+' '+nome+': tecla durante a cena não ataca (dado e palco iguais)',B.roll===A.roll&&B.stage===A.stage,JSON.stringify({antes:A.roll+'|'+A.stage.slice(0,60),depois:B.roll+'|'+B.stage.slice(0,60)}));
    ok(tag+' '+nome+': tecla pula a cena na hora',!B.intro,JSON.stringify(B));
    await p.clock.runFor(800);
    ok(tag+' '+nome+': cena some do DOM',await p.evaluate(()=>!document.querySelector('.imintro')));
    if(tecla==='Enter'){
      await p.evaluate(()=>{const x=document.querySelector('#arActs button:not([disabled]),#arActs [role=button]');if(x)x.focus();});
      await p.keyboard.press('Enter');await p.clock.runFor(200);
      const C=await est(p);
      ok(tag+': sem a cena, Enter volta a atacar',C.roll!==B.roll||C.stage!==B.stage,JSON.stringify(C).slice(0,200));}
    ok(tag+' '+nome+': sem erros na página',errs.length===0,errs.join(' | '));await ctx.close();}}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' PASS');process.exit(f?1:0);})();
