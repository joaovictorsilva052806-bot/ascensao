// Amigos › "Entrar numa Guilda": o campo do código/link do convite usa o visual do app (tools/colar.css).
// Antes de 03/12 ele caía no cinza padrão do navegador (fundo rgb(59,59,59), borda "inset", fonte Arial)
// e o exemplo "Código ou link" ficava a ~1,9:1 sobre esse cinza (WCAG pede 4,5:1).
// Confere nas 2 rotas, em 390x844 e 320x640, tema escuro e claro: fundo do HUD, borda fina, fonte do app,
// exemplo com contraste AA, 44px de toque, botão Entrar na mesma linha e sem rolagem lateral; colar segue funcionando.
// Rode com: python3 -m http.server 8000 & node qa/convite-campo.test.js
const {chromium}=require('playwright');const U=(process.env.QA_URL||'http://localhost:8000')+'/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Lari Souza',startDate:'2026-11-20',profile:{age:'adult'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{'2026-11-25':[{q:'q1',kind:'full',xp:40,stat:'mente',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},
  rpg:{cls:{id:'mago',style:'fant',name:'Mago'}},gd:{off:1},simple:{off:1}};
const lum=c=>{const m=c.match(/[\d.]+/g).map(Number);const [r,g,b]=m.slice(0,3).map(x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)});return {L:.2126*r+.7152*g+.0722*b,a:m.length>3?m[3]:1,rgb:m.slice(0,3)};};
const mix=(top,bot)=>top.rgb.map((v,i)=>v*top.a+bot[i]*(1-top.a));
const L=rgb=>{const [r,g,b]=rgb.map(x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b;};
const ratio=(a,b)=>{const x=Math.max(a,b),y=Math.min(a,b);return (x+.05)/(y+.05);};
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const vp of [{width:390,height:844},{width:320,height:640}])for(const scheme of ['dark','light']){
  const tag=(route||'/')+' '+vp.width+' '+scheme;
  const ctx=await b.newContext({viewport:vp,colorScheme:scheme,timezoneId:'America/Sao_Paulo'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:'nome,xp,nivel\n'}));
  await ctx.route('https://script.google.com/**',r=>r.fulfill({status:200,body:'[]'}));
  await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');
    localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');localStorage.setItem('asc-u-tele',JSON.stringify({asked:1}));localStorage.setItem('asc-d1-qa','1');},[CFG,PROG,pre]);
  await p.goto(U+route);await p.waitForTimeout(1500);
  let quiet=0;for(let i=0;i<24&&quiet<4;i++){const m=p.locator('.sysmodal:visible:not(#tlModal) button.go');if(await m.count()){quiet=0;await m.first().dispatchEvent('click');}else quiet++;await p.waitForTimeout(250);}
  await p.evaluate(()=>{const t=document.querySelector('#tabbar [data-go="amigos"]');if(t)t.click();});await p.waitForTimeout(400);
  await p.evaluate(()=>{const d=document.querySelector('.clpaste');if(d){d.open=true;d.scrollIntoView({block:'center'});}});await p.waitForTimeout(300);
  const i=await p.$('#clIn');if(!i){ok(tag+': campo #clIn aparece',false,'não achou');await ctx.close();continue;}
  const s=await p.$eval('#clIn',e=>{const c=getComputedStyle(e),r=e.getBoundingClientRect();
    // fundo efetivo: primeiro ancestral com cor opaca (o campo tem fundo translúcido por cima)
    let a=e.parentElement,bg='rgb(0,0,0)';while(a){const k=getComputedStyle(a).backgroundColor;const m=k.match(/[\d.]+/g);if(m&&(m.length<4||+m[3]>.9)){bg=k;break;}a=a.parentElement;}
    const go=e.parentElement.querySelector('button.go').getBoundingClientRect();
    return {bg:c.backgroundColor,under:bg,bs:c.borderTopStyle,bw:parseFloat(c.borderTopWidth),ff:c.fontFamily,body:getComputedStyle(document.body).fontFamily,fs:parseFloat(c.fontSize),
      ph:getComputedStyle(e,'::placeholder').color,fg:c.color,h:r.height,goTop:go.top,top:r.top,goRight:go.right,vw:innerWidth,sw:document.documentElement.scrollWidth};});
  ok(tag+': fundo não é o cinza padrão do navegador',!/^rgba?\(59, 59, 59/.test(s.bg),s.bg);
  ok(tag+': borda fina, sem "inset"',s.bs==='solid'&&s.bw<=1.5,s.bs+' '+s.bw);
  ok(tag+': mesma fonte do app',s.ff===s.body,s.ff+' ≠ '+s.body);
  ok(tag+': fonte ≥ 16px (iPhone não dá zoom)',s.fs>=16,s.fs);
  const base=lum(s.under).rgb,fill=mix(lum(s.bg),base);
  const cph=ratio(L(mix(lum(s.ph),fill)),L(fill)),cfg=ratio(L(mix(lum(s.fg),fill)),L(fill));
  ok(tag+': exemplo "Código ou link" com contraste ≥ 4,5:1',cph>=4.5,cph.toFixed(2)+':1 ('+s.ph+' sobre '+s.bg+')');
  ok(tag+': texto digitado com contraste ≥ 4,5:1',cfg>=4.5,cfg.toFixed(2)+':1');
  ok(tag+': 44px de toque',s.h>=44,s.h);
  ok(tag+': "Entrar" na mesma linha e dentro da tela',Math.abs(s.goTop-s.top)<6&&s.goRight<=s.vw,JSON.stringify([s.goTop,s.top,s.goRight,s.vw]));
  ok(tag+': sem rolagem lateral',s.sw<=s.vw,s.sw+'>'+s.vw);
  // o campo continua sendo o campo: digita e mostra o texto
  await i.fill('7KQM-4XHT');ok(tag+': aceita o código digitado',(await i.inputValue())==='7KQM-4XHT');
  ok(tag+': sem erro de console',!errs.length,errs.join(' | '));
  if(route==='comecar/'&&vp.width===390&&scheme==='dark')await p.screenshot({path:__dirname+'/shots-convite-campo.png'});
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
