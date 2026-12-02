// Personalização do avatar (item 2 do recado da EVA de 02/12): cortes, cores, molduras, acessórios, roupas e POSE novos.
// Regra: as listas só crescem no FIM e a pose é um campo novo no fim do código público, então códigos e saves antigos continuam iguais.
// Rode com: python3 -m http.server 8000 & node qa/avatar-personaliza.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const cfg={version:3,name:'Ana Teste',startDate:'2026-11-01',profile:{name:'Ana',age:'18 a 29',wake:'07:00',sleep:'23:00'},
  quests:[{id:'u_agua',title:'Beber 6 copos de água',xp:10,stat:'corpo',main:true},{id:'u_ler',title:'Ler 10 páginas',xp:10,stat:'mente',main:true}]};
// save antigo: avatar sem o campo de pose, com roupa 5 (índice antigo) e cabelo 9
const AV0={s:2,h:9,hc:3,c:4,a:0,f:0,y:1,r:1,o:5,bd:0,bw:1,gl:0,er:0,bt:1,mo:1,es:0,hw:0,it:0,ok:1};
const prog={log:{'2026-11-29':[{q:'u_agua',kind:'full',xp:10,stat:'corpo',bonus:0,t:'2026-11-29T10:00:00'}]},rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'}},simple:{off:'2026-11-01'},avatar:AV0,velho:'fica'};
async function abre(b,route,pre,vp,rm){const ctx=await b.newContext({viewport:vp,timezoneId:'America/Sao_Paulo',reducedMotion:rm?'reduce':'no-preference'});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.clock.install({time:new Date('2026-11-30T10:00:00-03:00')});
  await p.goto(U+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));
    for(const k of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide'])localStorage.setItem(k,'1');localStorage.setItem('asc-sm-last',String(Date.now()));localStorage.setItem('asc-d1-qa','1');},[cfg,prog,pre]);
  await p.goto(U+route);await p.waitForTimeout(1800);
  for(let i=0;i<8;i++){const m=p.locator('.sysmodal:not(#tlModal):visible button.go, #levelup:visible #luClose');if(!(await m.count()))break;await m.first().dispatchEvent('click');await p.waitForTimeout(300);}
  await p.waitForTimeout(400);return {ctx,p,errs};}
// código público, fora do navegador: o código antigo (20 campos) continua igual e o novo (21, com a pose) volta igual
{const vm=require('vm'),fs=require('fs');const c={prog:{},cfg:{name:'a'},levelOf:()=>25,totalXP:()=>0,rpgState:()=>({cls:{id:'mago'}}),render:()=>{},setTimeout:()=>0,document:{addEventListener(){}},addEventListener(){}};vm.createContext(c);
 vm.runInContext(fs.readFileSync(__dirname+'/../tools/avatar.js','utf8')+';this.AP=avParse;this.AC=avCode;this.AF=AV_F;this.SV=avSvg;',c);
 const old='mago.2.9.3.4.0.0.0.1.1.6.0.1.0.0.1.1.0.0.0.0';const o=c.AP(old);
 ok('código antigo de 20 campos lido igual (cabelo 9, roupa 6, sem pose)',!!o&&o.h===9&&o.o===6&&o.po===0,JSON.stringify(o));
 c.prog.avatar=Object.assign({},AV0,{po:3,h:12,c:14});const code=c.AC();const n=c.AP(code);
 ok('código novo tem 21 campos e volta com pose, corte e cor novos',code.split('.').length===22&&n.po===3&&n.h===12&&n.c===14,code);
 ok('aparelho antigo (20 campos) aceita o código novo pela regra (até 24)',/^([a-z]{1,14})((?:\.\d{1,2}){7,24})$/.test(code));
 ok('todas as poses, cortes, molduras e acessórios desenham sem erro',[0,1,2,3].every(po=>c.SV(Object.assign({},n,{po}),48).includes('<svg'))&&[...Array(14).keys()].every(h=>c.SV(Object.assign({},n,{h}),48).includes('</svg>'))&&[...Array(8).keys()].every(f=>c.SV(Object.assign({},n,{f,a:f}),48).includes('</svg>')));}
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const [nome,vp,rm] of [['celular',{width:390,height:844},false],['desktop',{width:1280,height:800},true]]){
  const N=(route?'/comecar/ ':'/ ')+nome+(rm?' (reduce-motion)':'');
  const {ctx,p,errs}=await abre(b,route,pre,vp,rm);
  // abre o criador de avatar pela aba Progresso
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="prog"]').click());await p.waitForTimeout(500);
  const ed=p.locator('#avPanel button.go');await ed.scrollIntoViewIfNeeded();await ed.click();await p.waitForTimeout(600);
  ok(N+': criador de avatar abre',await p.locator('.avmk').isVisible());
  const cnt=async lab=>p.evaluate(l=>{const r=[...document.querySelectorAll('.avmk .avrow')].find(x=>x.querySelector('.avrl').textContent.trim()===l);return r?r.querySelectorAll(':scope > .avchips > button.avchip').length:-1;},lab);
  await p.click('.avtab[data-t="cabelo"]');await p.waitForTimeout(200);
  ok(N+': 14 cortes de cabelo (4 novos)',await cnt('Corte')===14,String(await cnt('Corte')));
  ok(N+': 16 cores de cabelo (4 novas)',await cnt('Cor do cabelo e da barba')===16);
  await p.click('.avtab[data-t="roupa"]');await p.waitForTimeout(200);
  ok(N+': 16 cores de aura e roupa (4 novas)',await cnt('Cor da aura e da roupa')===16);
  const novas=await p.$$eval('.avmk .avchip',x=>x.filter(b=>/🆕/.test(b.textContent)).map(b=>b.textContent.replace(/\s+/g,' ').trim()));
  ok(N+': 3 roupas novas visíveis sem abrir a lista',novas.length===3&&novas.some(t=>/Techwear/.test(t))&&novas.some(t=>/Quimono/.test(t))&&novas.some(t=>/bomber/.test(t)),novas.join('|'));
  await p.click('.avtab[data-t="extra"]');await p.waitForTimeout(200);
  ok(N+': aba Extras tem Pose com 4 opções',await cnt('Pose')===4);
  ok(N+': 8 molduras e 8 acessórios',await cnt('Moldura')===8&&await cnt('Acessório do Sistema')===8);
  const ordem=await p.evaluate(()=>{const r=[...document.querySelectorAll('.avmk .avrow')].find(x=>x.querySelector('.avrl').textContent.trim()==='Moldura');return [...r.querySelectorAll('button.avchip')].map(b=>+b.dataset.i);});
  ok(N+': molduras em ordem de nível (Engrenagem nv 8 entre Octógono e Radar)',JSON.stringify(ordem)==='[0,1,2,5,3,4,6,7]',JSON.stringify(ordem));
  // escolhe pose "Cabeça inclinada", roupa Quimono e corte Tranças; salva
  await p.evaluate(()=>{const r=[...document.querySelectorAll('.avmk .avrow')].find(x=>x.querySelector('.avrl').textContent.trim()==='Pose');r.querySelector('button.avchip[data-i="1"]').click();});
  await p.waitForTimeout(200);const tilt=await p.evaluate(()=>!!document.querySelector('.avmkpv svg g[transform^="rotate(-7"]'));ok(N+': prévia mostra a cabeça inclinada',tilt);
  await p.click('.avtab[data-t="roupa"]');await p.evaluate(()=>{[...document.querySelectorAll('.avmk .avchip')].find(b=>/Quimono/.test(b.textContent)).click();});
  await p.click('.avtab[data-t="cabelo"]');await p.evaluate(()=>{const r=[...document.querySelectorAll('.avmk .avrow')].find(x=>x.querySelector('.avrl').textContent.trim()==='Corte');r.querySelector('button.avchip[data-i="10"]').click();});
  const t44=await p.$$eval(".avmk .avtab, .avmk .avmkf button",x=>x.filter(b=>b.getClientRects().length&&b.getBoundingClientRect().height<44).map(b=>b.textContent.trim()+":"+Math.round(b.getBoundingClientRect().height)));if(t44.length)console.log("INFO 44px (já era assim na main):",t44.join(", "));
  await p.click('.avmk .avmkf button.go');await p.waitForTimeout(500);
  const av=await p.evaluate(pre=>JSON.parse(localStorage.getItem(pre+'-prog')).avatar,pre);
  ok(N+': salva pose, roupa nova e corte novo',av.po===1&&av.h===10&&av.o===65,JSON.stringify(av));
  const P=await p.evaluate(pre=>JSON.parse(localStorage.getItem(pre+'-prog')),pre);
  ok(N+': nenhum campo antigo do progresso some',P.velho==='fica'&&P.log['2026-11-29']&&P.rpg.cls.id==='mago');
  ok(N+': campos antigos do avatar ficam como estavam',['s','hc','c','y','r','bd','bw','bt','mo','es'].every(k=>av[k]===AV0[k]));
  ok(N+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  ok(N+': sem erro de console',!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
