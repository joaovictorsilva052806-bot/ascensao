// Backup > "Abrir arquivo" (tools/base.html + tools/noite.css): quem usa teclado ou leitor de tela precisa chegar ao botão.
// ANTES: o <input type=file id=bkOpen> tinha o atributo hidden (display:none) dentro de um <label> que não recebe foco.
// Tab pulava de "Salvar em arquivo" direto para "Restaurar backup": não havia como abrir o arquivo sem mouse/toque,
// e o leitor de tela não anunciava o controle. AGORA: o campo fica invisível mas focável, o rótulo ganha anel de foco,
// Enter/Espaço abrem o seletor de arquivos e o arquivo escolhido restaura o progresso. Raiz e /comecar/.
// Rode com: python3 -m http.server 8000 & node qa/abrir-arquivo-teclado.test.js
const {chromium}=require('playwright');const fs=require('fs');const os=require('os');const P=require('path');
const B=(process.env.QA_URL||'http://localhost:8000/').replace(/\/?$/,'/');
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{'2026-12-01':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-12-01T10:00:00Z'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{}};
const BK={log:{'2026-12-01':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-12-01T10:00:00Z'}],'2026-12-02':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-12-02T10:00:00Z'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{}};
(async()=>{const b=await chromium.launch();const errs=[];
  const file=P.join(fs.mkdtempSync(P.join(os.tmpdir(),'bk-')),'ascension-progresso.json');
  fs.writeFileSync(file,JSON.stringify({ascensao:2,cfg:CFG,prog:BK}));
  for(const [nome,url,pre] of [['raiz',B,'ascensao'],['/comecar/',B+'comecar/','asc-u']]){
    const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();
    p.on('pageerror',e=>errs.push(nome+': '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(nome+': '+m.text())});
    p.on('dialog',d=>d.accept());
    await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));await ctx.route('https://docs.google.com/**',r=>r.abort());
    const seed={[pre+'-cfg']:JSON.stringify(CFG),[pre+'-prog']:JSON.stringify(PROG),[pre+'-season']:'2',[pre+'-tele']:'{"asked":1}','asc-d1-qa':'1','asc-gate-qa':'1'};
    await ctx.addInitScript(ls=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');for(const k in ls)localStorage.setItem(k,ls[k]);},seed);
    await p.goto(url);await p.waitForTimeout(2500);
    for(let i=0;i<6;i++){const x=await p.$('.sysmodal:not([hidden]) button.ghost,.sysmodal:not([hidden]) button');if(!x)break;await x.click({force:true}).catch(()=>{});await p.waitForTimeout(300);}
    await p.evaluate(()=>{const s=document.querySelector('.s3off');if(s&&s.offsetParent)s.click();});
    await p.click('[data-go="mais"]').catch(()=>{});await p.waitForTimeout(400);
    await p.evaluate(()=>{const f=document.getElementById('bkFile'),sec=f.closest('section');const h=sec&&sec.querySelector('.fhd');if(sec&&sec.classList.contains('fold')&&!sec.classList.contains('open')&&h)h.click();f.closest('details').open=true;});
    await p.waitForTimeout(300);
    await p.focus('#bkFile');await p.keyboard.press('Tab');
    const foco=await p.evaluate(()=>document.activeElement&&document.activeElement.id);
    ok(nome+': Tab depois de "Salvar em arquivo" chega em "Abrir arquivo"',foco==='bkOpen',foco);
    const nm=await p.evaluate(()=>{const i=document.getElementById('bkOpen');return (i.labels&&i.labels[0]&&i.labels[0].textContent||'').trim();});
    ok(nome+': leitor de tela lê "Abrir arquivo"',/^Abrir arquivo/.test(nm),nm);
    const vis=await p.evaluate(()=>{const i=document.getElementById('bkOpen'),l=i.closest('label'),r=i.getBoundingClientRect(),lr=l.getBoundingClientRect(),cs=getComputedStyle(l);
      return {iw:r.width,ih:r.height,op:+getComputedStyle(i).opacity,lh:lr.height,ring:cs.outlineStyle!=='none'&&parseFloat(cs.outlineWidth)>=2};});
    ok(nome+": campo continua invisível (sem caixa extra na tela)",vis.iw<=1&&vis.ih<=1,JSON.stringify(vis));
    ok(nome+': rótulo mostra anel de foco com o teclado',vis.ring,JSON.stringify(vis));
    ok(nome+': rótulo segue com 44 px',vis.lh>=44,vis.lh);
    // o Playwright só intercepta o seletor depois de ligar a escuta: liga antes e espera um instante antes do Enter
    const fcP=p.waitForEvent('filechooser',{timeout:4000}).catch(()=>null);await p.waitForTimeout(300);await p.keyboard.press('Enter');const chooser=await fcP;
    ok(nome+': Enter abre o seletor de arquivos',!!chooser);
    if(chooser){await chooser.setFiles(file);await p.waitForTimeout(700);}
    const pr=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'{}'),pre+'-prog');
    ok(nome+': arquivo escolhido pelo teclado restaura o progresso',!!(pr.log&&pr.log['2026-12-02']),Object.keys(pr.log||{}).join(','));
    await ctx.close();}
  ok('sem erro no console',errs.length===0,errs.join(' | '));
  console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' PASS');await b.close();process.exit(f?1:0);})();
