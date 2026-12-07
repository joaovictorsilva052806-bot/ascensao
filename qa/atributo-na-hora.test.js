// Atributo na hora (02/12): o check-in (e todo XP fora das quests) sobe atributo, mas o aviso "[ SISTEMA ] ATRIBUTO" só saía
// na PRÓXIMA abertura do app, como 1ª janela do dia seguinte, antes do check-in e longe da ação que o causou.
// Agora o aviso sai logo depois do check-in que fez o atributo subir; no dia seguinte a 1ª janela volta a ser o check-in.
// Desde 02/12 13h23 o ATRIBUTO pode vir junto na janela da HABILIDADE (.sysx, qa/avisos-juntos): conta igual.
// 06/12 (portão do dia, tools/portao.js): o check-in entra sozinho e antes da 1ª ação só abre a Missão; avisos automáticos
//    (como o ATRIBUTO que o check-in fez subir) saem logo depois da 1ª tarefa do dia. O teste toca 1 tarefa por dia e confere
//    que o aviso sai no MESMO dia, depois da ação, e não repete.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/atributo-na-hora.test.js
const {chromium}=require('playwright');const U=(process.env.QA_URL||'http://localhost:8000/')+'comecar/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const VIS='.sysmodal,#levelup,[aria-modal="true"],#clsModal,#smSheet';
async function calm(p){for(let i=0;i<20;i++){await p.clock.runFor(300);
  const n=await p.evaluate(()=>{let k=0;for(const m of document.querySelectorAll('.sysmodal,#levelup,[aria-modal="true"]')){if(m.hidden||!m.getClientRects().length)continue;
    const bs=[...m.querySelectorAll('button')].filter(b=>b.getClientRects().length);const b=bs.find(b=>/^(Agora não|Depois|Fechar|Continuar|Entendi|OK|Pular|Mais tarde|×|✕)$/.test(b.textContent.trim()))||bs[bs.length-1];if(b){b.click();k++;}}return k;});
  if(!n&&i>3)break;}}
(async()=>{const b=await chromium.launch();
for(const [tag,vp,rm] of [['390x844',{width:390,height:844},false],['390x844 reduce-motion',{width:390,height:844},true],['SE 375x667',{width:375,height:667},false]]){
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:rm?'reduce':'no-preference'});
  await ctx.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});try{localStorage.setItem('asc-u-tele','{"asked":1}');localStorage.setItem('asc-d1-qa','1');}catch(e){}});
  await ctx.route(/fonts/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.clock.install({time:new Date('2026-11-28T10:00:00')});
  await p.goto(U);await p.clock.runFor(500);await p.click('#q_perm');await p.fill('#q_name','Bia');await p.click('#q_n0');await p.clock.runFor(300);
  await p.click('#q_age button:nth-child(3)');await p.clock.runFor(300);
  if(await p.locator('#q_occ button').count())await p.click('#q_occ button:nth-child(1)');await p.clock.runFor(300);
  for(let i=0;i<6&&!(await p.locator('#q_done:visible').count());i++){const s=p.locator('button:visible',{hasText:/Pular|Continuar|Sim/});if(await s.count())await s.first().click();await p.clock.runFor(300);}
  await p.click('#q_done');
  for(let i=0;i<30;i++){await p.clock.runFor(500);if(await p.evaluate(()=>{const P=JSON.parse(localStorage.getItem('asc-u-prog')||'{}');return !!(P.log&&(P.log['2026-11-28']||[]).length);}))break;}
  await calm(p);
  // dias 2, 3 e 4: anota a ordem das janelas; o check-in é aceito, o resto fecha pela saída segura (a galeria de classes fica de fora da conta)
  const seqs={};
  for(const dia of ['2026-11-29','2026-11-30','2026-12-01']){
    await p.goto(U.replace(/comecar\/$/,'privacidade/'));await p.clock.setSystemTime(new Date(dia+'T10:00:00'));await p.goto(U);
    const seq=[];let fez=-1;
    for(let i=0;i<60;i++){await p.clock.runFor(500);
      const v=await p.evaluate(VIS=>[...document.querySelectorAll(VIS)].filter(m=>!m.hidden&&m.getClientRects().length).map(m=>/CHECK-IN DIÁRIO/.test(m.textContent)?'checkin':(/\[ SISTEMA \] ATRIBUTO/.test(m.textContent)||[...m.querySelectorAll('.sysx>.tag')].some(t=>t.textContent==='ATRIBUTO'))?'atributo:'+((/(\S+) nível \d+/.exec(m.textContent)||[])[0]||''):m.id==='smSheet'?'missao':m.id==='clsModal'?'galeria':(m.id||m.className.split(' ').pop())),VIS);
      for(const k of v)if(!seq.includes(k))seq.push(k);
      if(i%3==2)await p.evaluate(VIS=>{const ms=[...document.querySelectorAll(VIS)].filter(m=>!m.hidden&&m.getClientRects().length);const m=ms[ms.length-1];if(!m)return;
        const bs=[...m.querySelectorAll('button')].filter(b=>b.getClientRects().length);
        const b=/CHECK-IN DIÁRIO/.test(m.textContent)?bs.find(b=>/Pegar|check-in/i.test(b.textContent)):bs.find(b=>/Agora não|Depois|Fechar|Continuar|Entendi|OK|Mais tarde|Escolher depois|Parar aqui|^×$|^✕$/.test(b.textContent.trim()));(b||bs[bs.length-1]).click();},VIS);
      if(seq.includes('missao')&&fez<0&&i%3==0&&!(await p.evaluate(VIS=>[...document.querySelectorAll(VIS)].some(m=>!m.hidden&&m.getClientRects().length),VIS))){
        if(await p.evaluate(()=>{const b=document.querySelector('.quest:not(.done) button.go');if(!b)return false;b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));b.click();return true;})){fez=i;seq.push('acao');}}
      if(fez>=0&&i>fez+24)break;}
    seqs[dia]=seq.filter(k=>k!=='galeria');}
  const at=await p.evaluate(()=>JSON.parse(localStorage.getItem('asc-u-prog')).attr||{});
  const s3=seqs['2026-11-30'],s4=seqs['2026-12-01'],all=Object.values(seqs).flat();
  ok(tag+': o check-in sobe um atributo (cenário válido)',at.seen&&Object.values(at.seen).some(n=>n>=2),JSON.stringify(at));
  ok(tag+': o aviso de atributo sai no mesmo dia do check-in que o causou (depois da 1ª ação)',s3.some(k=>/^atributo/.test(k))||seqs['2026-11-29'].some(k=>/^atributo/.test(k)),JSON.stringify(seqs));
  ok(tag+': o aviso vem DEPOIS da 1ª ação, nunca antes da Missão',Object.values(seqs).every(s=>{const i=s.findIndex(k=>/^atributo/.test(k));return i<0||s.indexOf('acao')<i;}),JSON.stringify(seqs));
  ok(tag+': no dia seguinte a 1ª janela é a Missão (check-in entra sozinho)',s4[0]==='missao'&&!s4.includes('checkin'),s4.join(' → '));
  {const A=all.filter(k=>/^atributo/.test(k));ok(tag+': o mesmo aviso não repete (cada atributo/nível 1 vez)',A.length>=1&&new Set(A).size===A.length,JSON.stringify(seqs));}
  const st=await p.evaluate(()=>{const P=JSON.parse(localStorage.getItem('asc-u-prog'));return Object.keys(P.log).filter(k=>(P.log[k]||[]).some(e=>String(e.q).startsWith('checkin:'))).length;});
  ok(tag+': os 4 check-ins continuam salvos',st===4,String(st));
  ok(tag+': sem erro de JS',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
