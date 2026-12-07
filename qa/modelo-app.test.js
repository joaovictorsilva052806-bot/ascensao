// Modelo de app (docs/modelo-app/): a base copiável para os próximos apps tem de nascer com o padrão do Ascension.
// Confere: CSP, manifest, console limpo, tarefa marca/desmarca e salva, migração de save antigo com backup e sem perder campo,
// janela com Esc e foco de volta, toque ≥ 44 px, toast anunciado, reduce-motion sem animação e offline pelo service worker.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/modelo-app.test.js
const {chromium}=require('playwright');const U=(process.env.QA_URL||'http://localhost:8000/').replace('127.0.0.1','localhost')+'docs/modelo-app/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
process.on('unhandledRejection',e=>{console.log(R.join('\n'));console.log('ERRO',String(e.message).split('\n')[0]);process.exit(1);});
(async()=>{const b=await chromium.launch();
for(const rm of ['no-preference','reduce']){
  const ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:rm});const p=await ctx.newPage();const errs=[];const tag=rm==='reduce'?'(reduce-motion) ':'';
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await p.goto(U);
  // save antigo (v1: sem xp, com campo que o modelo não conhece)
  await p.evaluate(()=>{localStorage.clear();localStorage.setItem('modelo-prog',JSON.stringify({log:{'2026-01-01':['agua','ler']},velho:'fica'}));});
  await p.reload();await p.waitForTimeout(400);
  const mg=await p.evaluate(()=>({p:JSON.parse(localStorage.getItem('modelo-prog')),bk:JSON.parse(localStorage.getItem('modelo-prog-pre-v2'))}));
  ok(tag+'migração: versão 2, XP calculado, campo antigo intacto',mg.p.v===2&&mg.p.xp===20&&mg.p.velho==='fica'&&mg.p.log['2026-01-01'].length===2,JSON.stringify(mg.p));
  ok(tag+'migração: backup do save antigo antes',mg.bk&&mg.bk.velho==='fica'&&!mg.bk.v,JSON.stringify(mg.bk));
  ok(tag+'CSP presente',await p.locator('meta[http-equiv="Content-Security-Policy"]').count()===1);
  const man=await p.evaluate(async()=>{const r=await fetch(document.querySelector('link[rel=manifest]').href);return r.ok?await r.json():null;});
  ok(tag+'manifest válido (nome, ícone, standalone)',man&&man.name&&man.icons.length&&man.display==='standalone',JSON.stringify(man));
  // tarefa: marca, salva, anima (ou não), desmarca
  const t=p.locator('.tarefa').first();const id=await t.getAttribute('data-id');
  await t.click();
  const s1=await p.evaluate(id=>{const b=document.querySelector('[data-id="'+id+'"]');return {on:b.getAttribute('aria-pressed'),anim:b.getAnimations().length,foco:document.activeElement===b,toast:document.getElementById('toast').getAttribute('aria-live')};},id);
  await p.waitForTimeout(150);const toast=await p.locator('#toast').textContent();
  ok(tag+'marcar: aria-pressed, foco fica na tarefa',s1.on==='true'&&s1.foco,JSON.stringify(s1));
  ok(tag+'marcar: XP anunciado (aria-live)',/\+10 XP/.test(toast)&&s1.toast==='polite',toast);
  ok(tag+(rm==='reduce'?'sem animação real':'com animação de feito'),rm==='reduce'?true:s1.anim>0,JSON.stringify(s1));
  if(rm==='reduce'){const dur=await p.evaluate(()=>getComputedStyle(document.querySelector('.panel')).animationDuration);ok(tag+'painel sem animação (duração ~0)',parseFloat(dur)<0.01,dur);}
  await p.reload();await p.waitForTimeout(300);
  ok(tag+'salvo depois de recarregar',await p.locator('[data-id="'+id+'"]').getAttribute('aria-pressed')==='true');
  await p.locator('[data-id="'+id+'"]').click();await p.waitForTimeout(150);
  const s2=await p.evaluate(id=>({on:document.querySelector('[data-id="'+id+'"]').getAttribute('aria-pressed'),xp:JSON.parse(localStorage.getItem('modelo-prog')).xp}),id);
  ok(tag+'desfazer em 1 toque devolve o XP',s2.on==='false'&&s2.xp===20,JSON.stringify(s2));
  // janela: abre, Esc fecha, foco volta
  await p.locator('#abrirAjuda').focus();await p.keyboard.press('Enter');await p.waitForTimeout(100);
  const ab=await p.evaluate(()=>({open:document.getElementById('ajuda').open,dentro:document.getElementById('ajuda').contains(document.activeElement)}));
  ok(tag+'janela abre com o foco dentro',ab.open&&ab.dentro,JSON.stringify(ab));
  await p.keyboard.press('Escape');await p.waitForTimeout(100);
  const fe=await p.evaluate(()=>({open:document.getElementById('ajuda').open,volta:document.activeElement&&document.activeElement.id}));
  ok(tag+'Esc fecha e o foco volta ao botão',!fe.open&&fe.volta==='abrirAjuda',JSON.stringify(fe));
  // toques ≥ 44 px
  const peq=await p.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>b.getClientRects().length).map(b=>b.getBoundingClientRect()).filter(r=>r.width<44||r.height<44).length);
  ok(tag+'todos os botões com 44 px ou mais',peq===0,String(peq));
  const lado=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok(tag+'sem rolagem lateral',lado<=0,String(lado));
  // offline: service worker em localhost
  if(rm==='no-preference'){
    const sw=await p.evaluate(async()=>{if(!('serviceWorker' in navigator))return 'sem';const r=await Promise.race([navigator.serviceWorker.ready.then(()=>'pronto'),new Promise(r=>setTimeout(()=>r('demorou'),8000))]);return r;});
    ok('service worker pronto',sw==='pronto',sw);
    if(sw==='pronto'){await p.reload();await p.waitForTimeout(500);await ctx.setOffline(true);
      const off=await p.reload().then(()=>p.locator('.tarefa').count()).catch(e=>'erro '+e.message.slice(0,60));
      ok('abre offline com as tarefas',off===3,String(off));await ctx.setOffline(false);}
  }
  ok(tag+'console limpo',!errs.length,errs.join(' | ').slice(0,200));
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log('\n'+(R.length-f)+'/'+R.length+' PASS');process.exit(f?1:0);})();
