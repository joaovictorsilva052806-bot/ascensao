// Backup automático (tools/autobk.js): 1 cópia por dia sem o jogador fazer nada (3 últimas), voltar para uma cópia,
// salvar e abrir arquivo .json, e cópia antes de a planilha substituir o progresso (app do criador).
// Rode com: python3 -m http.server 8000 & node qa/backup-auto.test.js
const {chromium}=require('playwright');const fs=require('fs');const B=process.env.QA_URL||'http://localhost:8000';const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
async function onboard(p){for(let i=0;i<16;i++){if(await p.$('.quest:visible'))break;
  for(const [s,v] of [['#q_name','Teste'],['#q_goal','Estudar 20 min']]){const e=await p.$(s+':visible');if(e&&!(await e.inputValue()))await e.fill(v);}
  let btn=null;for(const t of ['18 a 29','Faculdade']){btn=await p.$(`button:visible:has-text("${t}")`);if(btn)break;}
  if(!btn)for(const x of await p.$$('button:visible')){const id=(await x.getAttribute('id'))||'';if(['q_bk','q_full'].includes(id))continue;if(id.startsWith('q_')){btn=x;break;}}
  if(btn)await btn.click();await p.waitForTimeout(900);}
  for(let i=0;i<8;i++){await p.waitForTimeout(600);const m=await p.$('#clsModal button.go:visible')||await p.$('#clsModal .clsbtn:visible');if(m){await m.click();continue;}
    const bs=await p.$$('.sysmodal button.go:visible');if(!bs.length)break;await bs[bs.length-1].click();}}
const fecha=async p=>{for(let i=0;i<8;i++){const bs=await p.$$('.sysmodal button.go:visible, #luClose:visible');if(!bs.length)break;await bs[bs.length-1].dispatchEvent('click');await p.waitForTimeout(400);}};
const get=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),k);
async function abreBackup(p){await p.evaluate(()=>document.querySelector('[data-go="mais"]').click());await p.waitForTimeout(500);
  await p.evaluate(()=>{const d=document.getElementById('bkCopy').closest('details');d.open=true;const s=d.closest('section');for(const x of s.querySelectorAll('details'))if(x.contains(d))x.open=true;
    const h=s.querySelector('h2');if(h&&!d.getClientRects().length)h.click();});
  await p.waitForTimeout(300);const h=await p.$('#abkBox');if(h)await h.scrollIntoViewIfNeeded();await p.waitForTimeout(300);}
(async()=>{const b=await chromium.launch();
for(const [nome,vp] of [['celular',{width:390,height:844}],['desktop',{width:1280,height:800}]]){
  const c=await b.newContext({viewport:vp,timezoneId:'America/Sao_Paulo',acceptDownloads:true});
  await c.addInitScript(()=>{if(!localStorage.getItem('asc-u-tele'))localStorage.setItem('asc-u-tele','{"asked":1}');localStorage.setItem('asc-d1-qa','1');});
  await c.clock.install({time:new Date('2026-12-01T12:00:00-03:00')});
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/ERR_TUNNEL|ERR_PROXY|Failed to load resource|vibrate/.test(m.text()))errs.push(m.text());});
  p.on('dialog',d=>d.accept());
  await p.goto(B+'/comecar/');await p.waitForTimeout(800);await onboard(p);await p.waitForTimeout(2000);await fecha(p);
  const fe=await p.$('#quests .quest:not(.qtlock) .btns button.go');if(fe){await fe.dispatchEvent('click');await p.waitForTimeout(900);}await fecha(p);
  await p.waitForTimeout(1500);
  let A=await get(p,'asc-u-autobk');
  ok(nome+': 1ª cópia sai sozinha no dia em que concluiu uma tarefa',!!(A&&A.s.length===1&&A.s[0].d==='2026-12-01'&&A.s[0].n>=1),JSON.stringify(A).slice(0,160));
  const P0=await get(p,'asc-u-prog');
  ok(nome+': cópia fica fora do progresso (não vai para a planilha nem para o Copiar backup)',!!P0&&!JSON.stringify(P0).includes('"s":[{"d"'));
  // dia seguinte: abre o app e ganha a 2ª cópia, antes de jogar
  await c.clock.setSystemTime(new Date('2026-12-02T09:00:00-03:00'));await p.reload();await p.waitForTimeout(2500);await fecha(p);
  A=await get(p,'asc-u-autobk');
  ok(nome+': dia seguinte gera a 2ª cópia ao abrir',!!(A&&A.s.length===2&&A.s[0].d==='2026-12-02'),JSON.stringify(A&&A.s.map(x=>x.d)));
  await p.reload();await p.waitForTimeout(1800);A=await get(p,'asc-u-autobk');
  ok(nome+': abrir de novo no mesmo dia não duplica',A.s.length===2);
  for(const d of ['2026-12-03','2026-12-04','2026-12-05']){await c.clock.setSystemTime(new Date(d+'T09:00:00-03:00'));await p.reload();await p.waitForTimeout(1800);await fecha(p);}
  A=await get(p,'asc-u-autobk');ok(nome+': guarda só as 3 últimas',A.s.length===3&&A.s[0].d==='2026-12-05'&&A.s[2].d==='2026-12-03',A.s.map(x=>x.d).join(','));
  // painel em Mais
  await abreBackup(p);
  const st=await p.$eval('#abkBox .abkst',e=>e.textContent).catch(()=>'');
  ok(nome+': Mais mostra o backup automático ligado',/Backup automático ligado: 3 cópias/.test(st),st);
  const nb=await p.$$eval('#abkBox .abkb',x=>x.length);ok(nome+': 3 botões de voltar para uma cópia',nb===3,String(nb));
  const t44=await p.$$eval('#abkBox button',x=>x.every(b=>b.getBoundingClientRect().height>=44));ok(nome+': botões com 44px de toque',t44);
  if(nome==='celular')await p.screenshot({path:process.env.QA_SHOT||'/tmp/abk-celular.png'});
  // marca mais 1 tarefa hoje e volta para a cópia mais velha
  await p.evaluate(()=>{const o=JSON.parse(localStorage.getItem('asc-u-prog'));o.log['2026-12-05']=[{q:"x",kind:"full",xp:5,stat:"foco",bonus:0,t:"x"}];localStorage.setItem('asc-u-prog',JSON.stringify(o));});await p.reload();await p.waitForTimeout(1800);await fecha(p);await abreBackup(p);
  const antes=await get(p,'asc-u-prog');
  const bs=await p.$$('#abkBox .abkb');await bs[2].click();await p.waitForTimeout(800);
  const dep=await get(p,'asc-u-prog');const pre=await get(p,'asc-u-prog-prebackup');
  ok(nome+': voltar para a cópia devolve o progresso daquele dia',JSON.stringify(dep.log)===JSON.stringify(A.s[2].p.log),Object.keys(dep.log).join(','));
  ok(nome+': progresso de agora fica guardado (-prebackup)',!!(pre&&JSON.stringify(pre.log)===JSON.stringify(antes.log)));
  if(nome==='desktop'){await abreBackup(p);
    const [dl]=await Promise.all([p.waitForEvent('download',{timeout:5000}),p.click('#abkSave')]);const file=await dl.path();
    const j=JSON.parse(fs.readFileSync(file,'utf8'));ok('desktop: Salvar arquivo baixa um .json com progresso e tarefas',!!(j.ascensao===2&&j.prog&&j.prog.log&&j.cfg&&j.cfg.quests)&&/^ascension-backup-2026-12-05\.json$/.test(dl.suggestedFilename()),dl.suggestedFilename());
    await p.waitForTimeout(400);A=await get(p,'asc-u-autobk');ok('desktop: lembra o dia do último arquivo',A.f==='2026-12-05');
    await p.evaluate(()=>{const o=JSON.parse(localStorage.getItem('asc-u-prog'));o.log={'2026-12-05':[{q:"y",kind:"full",xp:5,stat:"foco",bonus:0,t:"x"}]};localStorage.setItem('asc-u-prog',JSON.stringify(o));});await p.reload();await p.waitForTimeout(1800);await fecha(p);await abreBackup(p);
    await p.setInputFiles('#abkFile',file);await p.waitForTimeout(1000);
    const r=await get(p,'asc-u-prog');ok('desktop: Abrir arquivo restaura o progresso',JSON.stringify(r.log)===JSON.stringify(j.prog.log));
    await p.setInputFiles('#abkFile',{name:'x.json',mimeType:'application/json',buffer:Buffer.from('{"nada":1}')});await p.waitForTimeout(600);
    const r2=await get(p,'asc-u-prog');ok('desktop: arquivo inválido não mexe no progresso',JSON.stringify(r2.log)===JSON.stringify(j.prog.log));}
  ok(nome+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  ok(nome+': sem erro de console',!errs.length,errs.join(' | '));
  await c.close();}
// app do criador: cópia antes de a planilha substituir o progresso local
{const SID='AKfycbTESTE_1234567890abcdefghij';const EXEC='https://script.google.com/macros/s/'+SID+'/exec';
 const SHEET={config:{version:3,name:'JV',startDate:'2026-11-01',quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]},
  progress:{log:{"2026-11-10":[{q:"q1",kind:"full",xp:10,stat:"mente",bonus:0,t:"x"}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},rpg:{cls:{id:"mago",style:"fant",name:"Mago"}},updatedAt:"2099-01-01T00:00:00.000Z"}}; // mais nova que qualquer save local da abertura
 const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await c.route('https://script.google.com/**',r=>r.request().method()==='POST'?r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'}):r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(SHEET)}));
 await c.addInitScript(([e,cf])=>{if(localStorage.getItem('qa-seed'))return;localStorage.setItem('qa-seed','1');localStorage.setItem('ascensao-season','2');localStorage.setItem('ascensao-sync',e);localStorage.setItem('ascensao-cfg',JSON.stringify(cf));
   localStorage.setItem('ascensao-prog',JSON.stringify({log:{"2026-11-28":[{q:"q1",kind:"full",xp:10,stat:"mente",bonus:0,t:"x"}],"2026-11-29":[{q:"q1",kind:"full",xp:10,stat:"mente",bonus:0,t:"x"}]},extra:{},faith:{},energy:{},mit:{},reviews:{},updatedAt:"2026-11-29T10:00:00.000Z"}));},[EXEC,SHEET.config]);
 await p.goto(B+'/');await p.waitForTimeout(3500);
 const A=await get(p,'ascensao-autobk');const P=await get(p,'ascensao-prog');
 ok('criador: planilha mais nova substituiu o local (como antes)',!!(P&&P.log['2026-11-10']&&!P.log['2026-11-28']));
 ok('criador: o local de antes ficou na cópia "antes da planilha"',!!(A&&A.y&&A.y.p.log['2026-11-28']&&A.y.p.log['2026-11-29']),JSON.stringify(A).slice(0,200));
 ok('criador: sem erro de console',!errs.length,errs.join(' | '));await c.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
