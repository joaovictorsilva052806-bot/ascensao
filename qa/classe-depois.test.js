// "Escolher depois" na galeria de classes vale por 3 dias (revisão horária 02/12 8h23).
// Antes: quem não escolhia classe via a galeria em TODA abertura do app; no dia 2 o "Monte seu avatar" vinha logo atrás
// (5 janelas seguidas) e, nos dias em que nada mais chamava render, o check-in sumia até o próximo toque.
// Agora: a galeria automática descansa 3 dias, a pílula "Escolher classe" abre na hora, o avatar não abre na mesma
// abertura da galeria e o check-in aparece sozinho depois que a galeria fecha. Nada do progresso muda.
// Rode com: python3 -m http.server 8000 & node qa/classe-depois.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const NO=/^(Agora não|Depois|Fechar|Continuar|Entendi|OK|Pular|Escolher depois|✕)$/;
// fecha janelas por ~ms e devolve o que apareceu (id ou título); o check-in é aceito para medir que apareceu
async function watch(p,ms){const seen=[];for(let t=0;t<ms;t+=300){await p.clock.runFor(300);
  const r=await p.evaluate(NO=>{NO=new RegExp(NO);const out=[];
    for(const m of document.querySelectorAll('.sysmodal,#levelup,[aria-modal="true"]')){if(m.hidden||!m.getClientRects().length)continue;
      const tx=(m.innerText||'').replace(/\s+/g,' ');out.push(m.id==='clsModal'?'GALERIA':/MONTE SEU AVATAR/.test(tx)?'AVATAR':/CHECK-IN DIÁRIO/.test(tx)?'CHECKIN':(m.id||tx.slice(0,40)));
      const bs=[...m.querySelectorAll('button')].filter(b=>b.getClientRects().length);
      const b=m.id==='tlModal'?m.querySelector('button.ghost'):(bs.find(b=>NO.test(b.textContent.trim()))||bs[bs.length-1]);if(b)b.click();}
    return out;},NO.source);
  for(const k of r)if(!seen.includes(k))seen.push(k);}return seen;}
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const rm of [false,true]){
  const N=(route?'/comecar/':'/')+(rm?' rm':'');
  const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:rm?'reduce':'no-preference'});
  // celular de verdade: os convites automáticos (galeria, avatar) não abrem para automação
  await ctx.addInitScript(()=>Object.defineProperty(navigator,'webdriver',{get:()=>false}));
  await ctx.route(/fonts/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.clock.install({time:new Date('2026-12-01T19:00:00-03:00')});
  // jogador que começou ontem, fez 1 tarefa e ainda não tem classe nem avatar
  await p.goto(U+route+'__seed__');
  await p.evaluate(pre=>{const cfg={version:3,name:'Teste',startDate:'2026-12-01',profile:{name:'Bia',age:'18 a 29',wake:'07:00',sleep:'23:00'},
      quests:[{id:'q_a',title:'Beber água',xp:10,stat:'corpo',main:true},{id:'q_b',title:'Ler 5 páginas',xp:15,stat:'mente',main:true}]};
    const prog={log:{'2026-12-01':[{q:'q_a',kind:'full',xp:10,stat:'corpo',bonus:0,t:'2026-12-01T10:00:00'},{q:'checkin:2026-12-01',kind:'checkin',xp:10,stat:'foco',bonus:0,t:'2026-12-01T09:00:00'}]},
      rpg:{},simple:{off:'2026-12-01'},age:'18',velho:'fica'};
    localStorage.setItem(pre+'-cfg',JSON.stringify(cfg));localStorage.setItem(pre+'-prog',JSON.stringify(prog));localStorage.setItem(pre+'-season','2');
    localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));for(const k of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide'])localStorage.setItem(k,'1');},pre);
  const abre=async(d)=>{await p.clock.setSystemTime(new Date(d+'-03:00'));await p.goto(U+route);return watch(p,5000);};
  // dia 2: galeria abre, "Escolher depois"; o avatar não vem atrás; o check-in aparece sem toque
  let w=await abre('2026-12-02T08:10:00');
  ok(N+' dia 2: galeria de classes abre sozinha (1ª vez)',w[0]==='GALERIA',w.join(' > '));
  ok(N+' dia 2: "Monte seu avatar" não abre na mesma abertura da galeria',!w.includes('AVATAR'),w.join(' > '));
  ok(N+' dia 2: check-in aparece sozinho depois de "Escolher depois"',w.includes('CHECKIN'),w.join(' > '));
  ok(N+' "Escolher depois" guarda só a data, fora do progresso',await p.evaluate(pre=>localStorage.getItem(pre+'-clsdepois'),pre)==='2026-12-02');
  // reabrir no mesmo dia e no dia 3: a galeria descansa; o avatar tem a vez dele
  w=await abre('2026-12-02T13:00:00');ok(N+' dia 2, reabrir: sem galeria',!w.includes('GALERIA'),w.join(' > '));
  ok(N+' dia 2, reabrir: o convite do avatar tem a vez dele, sozinho',w.includes('AVATAR'),w.join(' > '));
  w=await abre('2026-12-03T08:10:00');ok(N+' dia 3: sem galeria (descansa 3 dias)',!w.includes('GALERIA'),w.join(' > '));
  ok(N+' dia 3: check-in aparece',w.includes('CHECKIN'),w.join(' > '));
  // a pílula continua abrindo a galeria na hora
  const pil=await p.evaluate(()=>{const c=document.getElementById('clsPill');if(!c)return 'sem pílula';c.click();const m=document.getElementById('clsModal');return !!m&&m.getClientRects().length>0;});
  ok(N+' dia 3: pílula "Escolher classe" abre a galeria na hora',pil===true,String(pil));
  await p.evaluate(()=>{const l=[...document.querySelectorAll('#clsModal button.link')].find(x=>/depois|Fechar/.test(x.textContent));if(l)l.click();});await p.clock.runFor(300);
  w=await abre('2026-12-04T08:10:00');ok(N+' dia 4: ainda sem galeria',!w.includes('GALERIA'),w.join(' > '));
  // depois de 3 dias a galeria volta a oferecer, uma vez
  w=await abre('2026-12-08T08:10:00');ok(N+' 3 dias depois do último "Escolher depois": galeria volta',w[0]==='GALERIA',w.join(' > '));
  ok(N+' e o check-in vem logo depois dela',w.includes('CHECKIN'),w.join(' > '));
  const st=await p.evaluate(pre=>JSON.parse(localStorage.getItem(pre+'-prog')),pre);
  ok(N+' progresso antigo intacto (só somou check-ins)',st.velho==='fica'&&st.log['2026-12-01'].length===2&&!st.rpg.cls&&['2026-12-02','2026-12-03','2026-12-08'].every(k=>(st.log[k]||[]).some(e=>/^checkin:/.test(e.q))),JSON.stringify(st.log).slice(0,300));
  ok(N+' sem erro de console',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log((R.length-f.length)+'/'+R.length+' passaram');process.exit(f.length?1:0);})();
