// ⚔️ Torre: o nome do Guardião aparece inteiro na luta (até 2 linhas, sem "..."), em 390 e 320 px, nas duas rotas.
// Antes, "GUARDIÃO · Golem da Distração" virava "GUARDIÃO · Golem da Dist..." no celular.
// Rode com: python3 -m http.server 8000 & node qa/torre-nome.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste Silva',startDate:'2026-11-01',profile:{age:'18 a 29'},quests:[{id:'q1',title:'Treino de 20 min',xp:20,stat:'corpo',main:true}]};
const base=fl=>({log:{'2026-11-24':[{q:'q1',kind:'full',xp:700,stat:'corpo',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},rpg:{cls:{id:'guerreiro',style:'fant',name:'Guerreiro',stat:'corpo'},seen:{foco:1,vendas:1,mente:1,corpo:1}},simple:{off:'2026-11-01'},rank:{nick:'Lyra'},arena:{fl,best:fl-1,w:fl-1,l:0,day:{}}});
(async()=>{const b=await chromium.launch();
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']])for(const w of [390,320])for(const fl of [10,60]){
  const ctx=await b.newContext({viewport:{width:w,height:w===320?640:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));
  await p.clock.install({time:new Date('2026-11-26T15:00:00-03:00')});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,k])=>{localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');localStorage.setItem(k+'-tele','{"asked":1}');
    for(const x of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide','ascensao-news'])localStorage.setItem(x,'9');},[CFG,base(fl),pre]);
  await p.goto(U+route);await p.clock.runFor(3500);
  const drain=async()=>{for(let i=0;i<10;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal:not([hidden]):not(#clsModal) button, #levelup:not([hidden]) #luClose')].find(x=>x.getClientRects().length);if(m){m.click();return 1;}return 0;});if(!n)break;await p.clock.runFor(300);}};
  await drain();await p.evaluate(()=>document.querySelector('#tabbar [data-go="prog"]').click());await p.clock.runFor(2500);await drain();
  await p.evaluate(()=>document.getElementById('arGo').click());await p.clock.runFor(3000);
  const t=tag+' '+w+'px andar '+fl;
  const m=await p.evaluate(()=>{const e=document.querySelector('#arModal .arname');if(!e)return null;const s=getComputedStyle(e);const lh=parseFloat(s.lineHeight)||parseFloat(s.fontSize)*1.25;
    const f=document.querySelector('#arModal .arflee').getBoundingClientRect(),n=e.getBoundingClientRect();
    return {txt:e.textContent,sh:e.scrollHeight,ch:e.clientHeight,sw:e.scrollWidth,cw:e.clientWidth,lines:Math.round(e.scrollHeight/lh),fh:f.height,fw:f.width,fr:f.right,vw:innerWidth,over:document.documentElement.scrollWidth>innerWidth,gap:f.left-n.right};});
  ok(t+': luta abre com o nome do Guardião',!!m&&/GUARDIÃO · /.test(m.txt),JSON.stringify(m));
  if(m){ok(t+': nome inteiro, sem corte (altura e largura cabem)',m.sh<=m.ch+1&&m.sw<=m.cw+1,JSON.stringify(m));
    ok(t+': no máximo 2 linhas',m.lines<=2,JSON.stringify(m));
    // 43.99: sob carga o Chrome mede 43,999996 px (arredondamento de subpixel); 44 px de toque continuam exigidos.
    ok(t+': Fugir segue com 44px e dentro da tela',m.fh>=43.99&&m.fw>=43.99&&m.fr<=m.vw&&m.gap>=0,JSON.stringify(m));
    ok(t+': sem rolagem lateral',!m.over);}
  ok(t+': console limpo',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();R.forEach(x=>console.log(x));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' passou');process.exit(f?1:0);})();
