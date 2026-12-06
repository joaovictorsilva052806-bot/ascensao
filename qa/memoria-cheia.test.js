// Memória do aparelho cheia: antes, o save() engolia o erro do localStorage e o progresso do dia sumia ao fechar o app,
// sem nenhum aviso. Agora: (1) libera só cache que se baixa de novo (lista do ranking, rkcache:) e salva; (2) se ainda não
// couber, mostra na hora um aviso fixo (role=alert) com "Copiar backup"; (3) quando sobra espaço, o próximo save grava tudo
// (nada do que foi feito com a memória cheia se perde) e o aviso some. Nenhuma chave do jogador é apagada.
// No /comecar/ e na raiz, 390x844 e 320x568. Rode com: python3 -m http.server 8000 & node qa/memoria-cheia.test.js
const {chromium}=require('playwright');const U=(process.env.QA_URL||'http://localhost:8000')+'/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
// enche o localStorage até sobrar menos de ~14 caracteres (blocos cada vez menores)
const encher=p=>p.evaluate(()=>{let i=0;for(const sz of [1<<20,1<<16,1<<12,1<<8,16,1]){const ch='x'.repeat(sz);for(;;){try{localStorage.setItem('zz-enche-'+(i++),ch);}catch(e){break;}}}return i;});
const esvaziar=p=>p.evaluate(()=>{for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k&&k.startsWith('zz-enche-'))localStorage.removeItem(k);}});
const dias=(p,key)=>p.evaluate(k=>{try{const g=JSON.parse(localStorage.getItem(k)||'{}');return Object.values(g.log||{}).reduce((a,v)=>a+(Array.isArray(v)?v.length:0),0);}catch(e){return -1;}},key);
const aviso=p=>p.evaluate(()=>{const b=document.getElementById('saveFull');if(!b||b.hidden||!b.getClientRects().length)return null;const r=b.getBoundingClientRect(),k=b.querySelector('button');
  const kr=k&&k.getBoundingClientRect();const at=document.elementFromPoint(kr.left+kr.width/2,kr.top+kr.height/2);
  return {role:b.getAttribute('role'),txt:b.textContent,dentro:r.top>=0&&r.bottom<=innerHeight&&r.right<=document.documentElement.clientWidth+.5,alvo:kr?Math.min(kr.width,kr.height):0,topo:!!(at&&k.contains(at))};});
async function abre(b,path,w,h){const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await ctx.grantPermissions(['clipboard-read','clipboard-write'],{origin:U.replace(/\/$/,'')}).catch(()=>{});
  await ctx.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
  await ctx.route('https://script.google.com/**',r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
  await ctx.addInitScript(()=>{try{localStorage.setItem('asc-u-tele','{"asked":1}');localStorage.setItem('ascensao-tele','{"asked":1}');localStorage.setItem('asc-d1-qa','1');}catch(e){}});
  const p=await ctx.newPage();await p.clock.install({time:new Date('2026-12-04T10:00:00-03:00')});const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|vibrate/.test(m.text()))errs.push(m.text())});
  await p.goto(U+path);await p.waitForTimeout(600);
  if(await p.locator('#q_perm').isVisible().catch(()=>false))await p.click('#q_perm');
  await p.fill('#q_name','Lari');await p.click('#q_n0');await p.locator('#q_age button[data-v="young"]').click();await p.locator('#q_occ button[data-v="estudante"]').click();
  await p.click('#q_done');await p.waitForTimeout(3000);await fecha(p);await p.waitForTimeout(1500);return {ctx,p,errs};}
async function fecha(p){for(let i=0;i<10;i++){const m=await p.$('.sysmodal:not([hidden]) button >> nth=0');if(m){await m.evaluate(e=>e.click());await p.waitForTimeout(400);continue;}
  const l=await p.$('#levelup:not([hidden]) #luClose');if(l){await l.evaluate(e=>e.click());await p.waitForTimeout(400);continue;}break;}}
// toca "Feito" até o app registrar (janela atrasada pode engolir o 1º toque); conta pela lista de feitos na tela
async function feito(p){const n0=await p.locator('.quest.done').count();for(let i=0;i<6;i++){const f=p.locator('.quest:not(.done) button.go:has-text("Feito")').first();
  if(!(await f.count()))return false;await f.evaluate(e=>e.click());await p.waitForTimeout(700);await fecha(p);if(await p.locator('.quest.done').count()>n0)return true;}return false;}
(async()=>{const b=await chromium.launch();
for(const [rot,path,key] of [['comecar','comecar/','asc-u-prog'],['raiz','','ascensao-prog']])for(const [w,h] of [[390,844],[320,568]]){const tag=rot+' '+w+'x'+h;
  // 1) memória cheia de verdade: aviso na hora, backup a 1 toque, e nada se perde quando sobra espaço
  {const {ctx,p,errs}=await abre(b,path,w,h);const d0=await dias(p,key);
    ok(tag+': sem aviso com memória livre',!(await aviso(p)));
    const n=await encher(p);const fez=await feito(p);await p.waitForTimeout(300);
    ok(tag+': Feito registrado com a memória cheia (cenário real)',fez&&n>10,'feito='+fez+' blocos='+n);
    ok(tag+': o save falhou mesmo (log no aparelho não mudou)',await dias(p,key)===d0);
    const a=await aviso(p);
    ok(tag+': aviso de memória cheia aparece na hora',!!a,'sem #saveFull visível');
    if(a){ok(tag+': aviso é role=alert (leitor de tela fala)',a.role==='alert');
      ok(tag+': aviso diz que não salvou',/cheia/i.test(a.txt)&&/não foi salvo/i.test(a.txt),a.txt);
      ok(tag+': aviso inteiro na tela',a.dentro);ok(tag+': botão Copiar backup com 44 px e por cima de tudo',a.alvo>=44&&a.topo,'alvo='+a.alvo+' topo='+a.topo);
      await p.click('#saveFull button');await p.waitForTimeout(400);
      const t=await p.evaluate(()=>(document.getElementById('toast').textContent||'')+'|'+(document.getElementById('bkText')||{}).value);
      ok(tag+': Copiar backup funciona (toast ou texto selecionado)',/Backup copiado|Selecionei o backup/.test(t)||/"ascensao":2/.test(t),t.slice(0,80));}
    await esvaziar(p);const fez2=await feito(p);await p.waitForTimeout(300);const d2=await dias(p,key);
    ok(tag+': com espaço de volta, o próximo save grava os 2 Feitos',fez2&&d2>=d0+2,'feito2='+fez2+' log '+d0+'→'+d2);
    ok(tag+': aviso some depois que salvou',!(await aviso(p)));
    ok(tag+': console limpo',!errs.length,errs.join(' | '));await ctx.close();}
  // 2) só o cache do ranking ocupa o espaço que falta: libera ele, salva calado e não toca em mais nada
  {const {ctx,p,errs}=await abre(b,path,w,h);const d0=await dias(p,key);
    await p.evaluate(()=>localStorage.setItem('rkcache:/x/',JSON.stringify(Array.from({length:3000},(_,i)=>({n:'Jog'+i,xp:i,lv:1})))));
    await encher(p);const antes=await p.evaluate(()=>Object.keys(localStorage).filter(k=>!k.startsWith('rkcache:')).sort());
    const fez=await feito(p);await p.waitForTimeout(300);
    const depois=await p.evaluate(()=>Object.keys(localStorage).sort());
    ok(tag+' cache: Feito registrado',fez);
    ok(tag+' cache: progresso salvo liberando o cache do ranking',await dias(p,key)>d0);
    ok(tag+' cache: sem aviso (resolveu sozinho)',!(await aviso(p)));
    ok(tag+' cache: cache do ranking liberado',!depois.some(k=>k.startsWith('rkcache:')));
    const sumiu=antes.filter(k=>!depois.includes(k));ok(tag+' cache: nenhuma outra chave apagada',!sumiu.length,sumiu.slice(0,5).join(','));
    ok(tag+' cache: console limpo',!errs.length,errs.join(' | '));await ctx.close();}}
await b.close();console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('PASS')).length+'/'+R.length);process.exit(R.some(x=>x.startsWith('FAIL'))?1:0);})();
