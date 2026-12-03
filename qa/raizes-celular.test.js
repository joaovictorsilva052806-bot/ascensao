// Raízes no celular (390x844 e 320x640): o cartão da árvore e o formulário cabem na tela.
// Antes: "📷 Foto de hoje: virar Broto" espremido em 71 px (5 linhas), "Compartilhar" vazando por cima de "Minha muda morreu"
// e o formulário 45 px mais largo que a tela (o campo de arquivo empurrava), cortando "Plantei no quintal, num vaso ou numa ação...".
// Rode com: python3 -m http.server 8000 & node qa/raizes-celular.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{},extra:{},ach:{},velho:'fica',rpg:{cls:{id:'mago',style:'fant',name:'Mago'}},ouroX:{t0:'2026-11-01',d:{},got:{'rz:1':1},buy:{},h:[],mig:{d:'2026-11-01',c:0}},
  rz:{seq:2,t:[{id:'t1',nome:'Ipê do quintal',esp:'Ipê-amarelo',d:'2026-11-27',st:0,ck:{0:'2026-11-27'}},{id:'t2',nome:'Mangueira',d:'2026-12-03',st:0,ck:{0:'2026-12-03'}}]}};
(async()=>{const b=await chromium.launch();
for(const [W,H] of [[390,844],[320,640]]){
  const ctx=await b.newContext({viewport:{width:W,height:H}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate|Content Security Policy/.test(m.text()))errs.push(m.text())});
  await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:'nome,xp,nivel\n'}));
  // semente fora do app (mesma origem), depois abre o app
  await p.goto(U+'privacidade/');
  await p.evaluate(([c,pr])=>{localStorage.clear();localStorage.setItem('ascensao-cfg',c);localStorage.setItem('ascensao-prog',pr);localStorage.setItem('ascensao-season','2');localStorage.setItem('ascensao-rz-novo','2026-12-01');},[JSON.stringify(CFG),JSON.stringify(PROG)]);
  await p.clock.install({time:new Date('2026-12-03T10:00:00')});await p.goto(U);await p.waitForTimeout(1500);
  for(let i=0;i<6;i++){const g=p.locator('.sysmodal button.ghost, .sysmodal .go');if(await g.count()&&await g.first().isVisible())await g.first().dispatchEvent('click');await p.waitForTimeout(120);}
  await p.evaluate(()=>{document.querySelectorAll('.sysmodal').forEach(m=>m.remove());const l=document.getElementById('levelup');if(l)l.hidden=true;});
  await p.locator('#tabbar [data-go="prog"]').click();await p.waitForTimeout(300);
  await p.evaluate(()=>{const s=document.getElementById('rzPanel');if(s.classList.contains('fold')&&!s.classList.contains('open'))s.querySelector(':scope>.fhd').click();s.scrollIntoView();});
  await p.waitForTimeout(300);
  const tag=W+'px: ';
  const lado=()=>p.evaluate(()=>document.scrollingElement.scrollWidth-innerWidth);
  // botões do painel: texto não vaza da caixa e nada sai da tela
  const vaza=()=>p.evaluate(()=>[...document.querySelectorAll('#rzPanel button,#rzPanel input,#rzPanel label,#rzPanel .rzform')].filter(e=>e.getClientRects().length).filter(e=>{const r=e.getBoundingClientRect();
    return r.right>innerWidth+1||r.left<-1||(e.tagName==='BUTTON'&&e.scrollWidth>e.clientWidth+1);}).map(e=>(e.id||e.className||e.tagName)+' '+e.textContent.trim().slice(0,24)));
  ok(tag+'cartões sem rolagem lateral',(await lado())<=0,String(await lado()));
  ok(tag+'nenhum botão do cartão vaza ou sai da tela',!(await vaza()).length,(await vaza()).join(' | '));
  const go=await p.locator('#rzPanel .rztree .go').boundingBox();const pn=await p.locator('#rzPanel .rztree').first().boundingBox();
  ok(tag+'"Foto de hoje" ocupa a linha (não espremido)',go&&go.width>=pn.width*0.7&&go.height<=64,go&&(Math.round(go.width)+'x'+Math.round(go.height)));
  // Compartilhar e Minha muda morreu não se sobrepõem
  const sob=await p.evaluate(()=>{const c=document.querySelector('#rzPanel .rztree .rzrow');const bs=[...c.children].map(e=>e.getBoundingClientRect());
    for(let i=0;i<bs.length;i++)for(let j=i+1;j<bs.length;j++){const a=bs[i],d=bs[j];if(a.left<d.right-1&&d.left<a.right-1&&a.top<d.bottom-1&&d.top<a.bottom-1)return i+'x'+j;}return '';});
  ok(tag+'botões do cartão sem sobreposição',!sob,sob);
  const t=await p.textContent('#rzPanel');
  ok(tag+'árvore de hoje diz "plantada hoje" (não "há 0 dias")',t.includes('plantada hoje')&&!t.includes('há 0 dias'),t.slice(0,160));
  ok(tag+'árvore de 6 dias segue "plantada há 6 dias"',t.includes('plantada há 6 dias'));
  // formulário de registro
  await p.locator('#rzPanel button',{hasText:'Plantei outra'}).click();await p.waitForTimeout(300);
  ok(tag+'formulário sem rolagem lateral',(await lado())<=0,String(await lado()));
  ok(tag+'formulário inteiro dentro da tela',!(await vaza()).length,(await vaza()).join(' | '));
  const pk=await p.locator('#rzPanel .rzpick span').first().boundingBox();
  ok(tag+'"📷 Foto da árvore" numa linha só',pk&&pk.height<=30,pk&&String(Math.round(pk.height)));
  // formulário da foto de evolução
  await p.locator('#rzPanel .rzform button.link').click();await p.waitForTimeout(200);
  await p.locator('#rzPanel .rztree .go').click();await p.waitForTimeout(300);
  ok(tag+'foto de evolução sem rolagem lateral e dentro da tela',(await lado())<=0&&!(await vaza()).length,(await vaza()).join(' | '));
  if(W===390)await p.screenshot({path:(process.env.SHOTS||'/tmp/')+'raizes-celular.png'});
  const st=await p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-prog')));
  ok(tag+'dados intactos (rz e campo velho)',st.velho==='fica'&&st.rz.t.length===2&&st.rz.t[0].nome==='Ipê do quintal');
  ok(tag+'console limpo',!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL'));console.log(f.length?('FALHOU '+f.length+'/'+R.length):('TUDO OK ('+R.length+')'));process.exit(f.length?1:0);})();
