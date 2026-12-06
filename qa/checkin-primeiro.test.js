// Check-in antes da Missão (02/12): no 2º dia, a folha "[ SISTEMA ] MISSÃO" abria sozinha ANTES da janela do check-in,
// e o check-in (a vitória de 1 toque do dia, +10 XP) só aparecia depois de 2 ou 3 janelas. Agora a Missão espera o check-in.
// 06/12 (portão do dia, tools/portao.js): o check-in nem precisa de janela: entra sozinho, com o mesmo XP, antes de a Missão abrir.
//    A Missão é a única janela antes da 1ª ação. O que este teste protege continua: o check-in nunca fica atrás da Missão.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/checkin-primeiro.test.js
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
  // dia 1: cria o jogo (o check-in do dia 1 entra sozinho)
  await p.goto(U);await p.clock.runFor(500);await p.click('#q_perm');await p.fill('#q_name','Bia');await p.click('#q_n0');await p.clock.runFor(300);
  await p.click('#q_age button:nth-child(3)');await p.clock.runFor(300);
  if(await p.locator('#q_occ button').count())await p.click('#q_occ button:nth-child(1)');await p.clock.runFor(300);
  for(let i=0;i<6&&!(await p.locator('#q_done:visible').count());i++){const s=p.locator('button:visible',{hasText:/Pular|Continuar|Sim/});if(await s.count())await s.first().click();await p.clock.runFor(300);}
  await p.click('#q_done');
  for(let i=0;i<30;i++){await p.clock.runFor(500);if(await p.evaluate(()=>{const P=JSON.parse(localStorage.getItem('asc-u-prog')||'{}');return !!(P.log&&(P.log['2026-11-28']||[]).length);}))break;}
  await calm(p);
  await p.goto(U.replace(/comecar\/$/,'privacidade/')); // sai do app: nada fica gravando por cima
  const xp1=await p.evaluate(()=>{const P=JSON.parse(localStorage.getItem('asc-u-prog'));return Object.values(P.log).flat().reduce((a,e)=>a+(e.xp||0)+(e.bonus||0),0);});
  // dia 2: anota a ordem das janelas que abrem sozinhas; fecha cada uma pela saída segura, mas o check-in é aceito
  await p.clock.setSystemTime(new Date('2026-11-29T10:00:00'));await p.goto(U);
  const seq=[];let ciOk=false,ciAtM=null;
  for(let i=0;i<60;i++){await p.clock.runFor(500);
    const v=await p.evaluate(VIS=>[...document.querySelectorAll(VIS)].filter(m=>!m.hidden&&m.getClientRects().length).map(m=>/CHECK-IN DIÁRIO/.test(m.textContent)?'checkin':m.id==='smSheet'?'missao':m.id==='clsModal'?'galeria':(m.id||m.className.split(' ').pop())),VIS);
    for(const k of v)if(!seq.includes(k))seq.push(k);
    if(v.includes('missao')&&ciAtM===null)ciAtM=await p.evaluate(()=>{const P=JSON.parse(localStorage.getItem('asc-u-prog'));return (P.log['2026-11-29']||[]).filter(e=>String(e.q).startsWith('checkin:')).length;});
    if(i%3==2){ciOk=ciOk||v.includes('checkin');await p.evaluate(VIS=>{const ms=[...document.querySelectorAll(VIS)].filter(m=>!m.hidden&&m.getClientRects().length);const m=ms[ms.length-1];if(!m)return;
      const bs=[...m.querySelectorAll('button')].filter(b=>b.getClientRects().length);
      const b=/CHECK-IN DIÁRIO/.test(m.textContent)?bs.find(b=>/Pegar|check-in/i.test(b.textContent)):bs.find(b=>/Agora não|Depois|Fechar|Continuar|Entendi|OK|Mais tarde|Escolher depois|Parar aqui|^×$|^✕$/.test(b.textContent.trim()));(b||bs[bs.length-1]).click();},VIS);}
    if(seq.includes('missao')&&i>20)break;}
  const ic=seq.indexOf('checkin'),im=seq.indexOf('missao');
  ok(tag+': dia 2 sem janela de check-in (entra sozinho)',ic<0,seq.join(' → '));
  ok(tag+': check-in já gravado quando a Missão abre',im>=0&&ciAtM===1,seq.join(' → ')+' · check-in na hora da Missão: '+ciAtM);
  ok(tag+': a Missão é a única janela antes da 1ª ação',seq.filter(k=>k!=='missao').length===0,seq.join(' → '));
  const st=await p.evaluate(()=>{const P=JSON.parse(localStorage.getItem('asc-u-prog'));return {ci:(P.log['2026-11-29']||[]).filter(e=>String(e.q).startsWith('checkin:')).length,d1:(P.log['2026-11-28']||[]).length,
    xp:Object.values(P.log).flat().reduce((a,e)=>a+(e.xp||0)+(e.bonus||0),0)};});
  ok(tag+': check-in do dia 2 gravado uma vez só',st.ci===1,JSON.stringify(st));
  ok(tag+': dia 1 continua salvo e o XP só sobe',st.d1>=1&&st.xp>xp1,JSON.stringify(st)+' antes '+xp1);
  ok(tag+': sem erro de JS',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
