// "Começar do zero" (Mais) no /comecar/: o texto mandava copiar o backup antes, mas o botão de backup ficava em outra seção.
// Agora: (1) "Copiar backup antes" fica ao lado do Apagar e copia o backup completo (cola em Recuperar); (2) o 1º toque em
// Apagar arma por 5 s e o botão VOLTA ao texto normal sozinho (antes ficava "Tem certeza?" para sempre, desarmado);
// (3) antes de apagar, 1 cópia de segurança fica em asc-wipe-bk (fora do prefixo asc-u-), com o progresso intacto.
// 390x844 e 320x568. Rode com: python3 -m http.server 8000 & node qa/comecar-do-zero.test.js
const {chromium}=require('playwright');const U=(process.env.QA_URL||'http://localhost:8000')+'/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
async function fecha(p){for(let i=0;i<10;i++){const m=await p.$('.sysmodal:not([hidden]) button >> nth=0');if(m){await m.evaluate(e=>e.click());await p.waitForTimeout(400);continue;}
  const l=await p.$('#levelup:not([hidden]) #luClose');if(l){await l.evaluate(e=>e.click());await p.waitForTimeout(400);continue;}break;}}
async function feito(p){const n0=await p.locator('.quest.done').count();for(let i=0;i<6;i++){const f=p.locator('.quest:not(.done) button.go:has-text("Feito")').first();
  if(!(await f.count()))return false;await f.evaluate(e=>e.click());await p.waitForTimeout(700);await fecha(p);if(await p.locator('.quest.done').count()>n0)return true;}return false;}
const dias=p=>p.evaluate(()=>{try{const g=JSON.parse(localStorage.getItem('asc-u-prog')||'{}');return Object.values(g.log||{}).reduce((a,v)=>a+(Array.isArray(v)?v.length:0),0);}catch(e){return -1;}});
(async()=>{const b=await chromium.launch();
for(const [w,h] of [[390,844],[320,568]]){const tag=w+'x'+h;
  const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await ctx.grantPermissions(['clipboard-read','clipboard-write'],{origin:U.replace(/\/$/,'')}).catch(()=>{});
  await ctx.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
  await ctx.route('https://script.google.com/**',r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
  await ctx.addInitScript(()=>{try{if(!sessionStorage.getItem('qa-z')){sessionStorage.setItem('qa-z','1');localStorage.setItem('asc-u-tele','{"asked":1}');localStorage.setItem('asc-d1-qa','1');}}catch(e){}});
  const p=await ctx.newPage();await p.clock.install({time:new Date('2026-12-04T10:00:00-03:00')});const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|vibrate/.test(m.text()))errs.push(m.text())});
  await p.goto(U+'comecar/');await p.waitForTimeout(600);
  if(await p.locator('#q_perm').isVisible().catch(()=>false))await p.click('#q_perm');
  await p.fill('#q_name','Lari');await p.click('#q_n0');await p.locator('#q_age button[data-v="young"]').click();await p.locator('#q_occ button[data-v="estudante"]').click();
  await p.click('#q_done');await p.waitForTimeout(3000);await fecha(p);await p.waitForTimeout(1500);
  ok(tag+': 1 Feito registrado',await feito(p));const d0=await dias(p);
  await fecha(p);await p.locator('#tabbar [data-go="mais"]').evaluate(e=>e.click());await p.waitForTimeout(500);await fecha(p);
  await p.evaluate(()=>{const sec=document.getElementById('wipe').closest('.panel');if(sec.classList.contains('fold')&&!sec.classList.contains('open')){const h=sec.querySelector(':scope>.fhd .fhdt')||sec.querySelector(':scope>.fhd');h.click();}});await p.waitForTimeout(300);
  await p.locator('summary:has-text("Começar do zero")').evaluate(e=>{e.parentElement.open=true;e.scrollIntoView();});await p.waitForTimeout(300);
  const bk=p.locator('#wipeBk');
  ok(tag+': "Copiar backup antes" ao lado do Apagar',await bk.isVisible().catch(()=>false));
  const bb=await bk.boundingBox().catch(()=>null);ok(tag+': botão do backup com alvo ≥ 44 px',bb&&bb.height>=43.5,JSON.stringify(bb));
  const dentro=await p.evaluate(()=>{const d=document.getElementById('wipe').closest('details');return d.scrollWidth<=d.clientWidth+1;});ok(tag+': cabe sem rolagem lateral',dentro);
  if(await bk.count())await bk.evaluate(e=>e.click());await p.waitForTimeout(600);
  const cl=await p.evaluate(()=>navigator.clipboard.readText().catch(()=>''));let j=null;try{j=JSON.parse(cl);}catch(e){}
  ok(tag+': copiou o backup completo (perfil + progresso)',!!(j&&j.ascensao&&j.prog&&j.cfg&&Object.keys(j.prog.log||{}).length),cl.slice(0,80));
  const wp=p.locator('#wipe');const t0=await wp.textContent();
  await wp.evaluate(e=>e.click());ok(tag+': 1º toque arma (pede confirmação)',/Tem certeza/.test(await wp.textContent()));
  await p.clock.runFor(5200);await p.waitForTimeout(100);
  ok(tag+': depois de 5 s o botão volta sozinho ao texto normal',(await wp.textContent())===t0,await wp.textContent());
  ok(tag+': nada apagado sem o 2º toque',await dias(p)===d0&&d0>0);
  await wp.evaluate(e=>e.click());await p.waitForTimeout(200);
  await Promise.all([p.waitForNavigation({timeout:8000}).catch(()=>{}),wp.evaluate(e=>e.click())]);await p.waitForTimeout(1200);
  const st=await p.evaluate(()=>{const k=Object.keys(localStorage);let s=null;try{s=JSON.parse(localStorage.getItem('asc-wipe-bk'));}catch(e){}
    let n=-1;try{const g=JSON.parse(s.keys['asc-u-prog']);n=Object.values(g.log||{}).reduce((a,v)=>a+(Array.isArray(v)?v.length:0),0);}catch(e){}
    let atual=0;try{const g=JSON.parse(localStorage.getItem('asc-u-prog')||'{}');atual=Object.values(g.log||{}).reduce((a,v)=>a+(Array.isArray(v)?v.length:0),0);}catch(e){}
    return {atual,n,tem:!!s,nome:!!(s&&s.keys&&s.keys['asc-u-cfg'])};});
  ok(tag+': 2 toques apagam o progresso do aparelho',st.atual===0,'feitos='+st.atual);
  ok(tag+': cópia de segurança guardada antes de apagar (asc-wipe-bk)',st.tem&&st.n===d0,JSON.stringify(st));
  ok(tag+': cópia inclui o perfil e as tarefas',st.nome);
  ok(tag+': sem erro de console',!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log((R.length-f.length)+'/'+R.length);process.exit(f.length?1:0);})();
