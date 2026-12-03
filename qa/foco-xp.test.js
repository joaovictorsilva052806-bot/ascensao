// Foco (02/12): o cabeçalho prometia "+15 XP por bloco", mas o bloco de 10 ou 15 min dá +6 XP (só 25 e 50 min dão +15),
// e nenhum botão dizia quanto vale. Agora cada botão de começar mostra o XP que o bloco dá de verdade, e o teste
// confere o rótulo contra o XP gravado no fim do bloco (10 e 25 min), em 390x844, reduce-motion e desktop.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/foco-xp.test.js
const {chromium}=require('playwright');const U=(process.env.QA_URL||'http://localhost:8000/')+'comecar/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const TK='2026-12-02';
const CFG={version:1,startDate:'2026-11-01',profile:{name:'Teste',age:'18 a 29'},quests:[{id:'x1',title:'Beber água',xp:10,stat:'corpo'}]};
const PROG={log:{},extra:{},energy:{[TK]:'media'},rest:{}};
const xpOf=t=>{const m=/\+(\d+) XP/.exec(t||'');return m?+m[1]:null;};
const focoLog=p=>p.evaluate(k=>(JSON.parse(localStorage.getItem('asc-u-prog')||'{}').log||{})[k]||[],TK).then(l=>l.filter(e=>String(e.q).startsWith('foco:')));
(async()=>{const b=await chromium.launch();
for(const [tag,vp,rm] of [['390x844',{width:390,height:844},false],['390x844 reduce-motion',{width:390,height:844},true],['desktop 1280',{width:1280,height:800},false]]){
  const ctx=await b.newContext({viewport:vp,deviceScaleFactor:1,isMobile:vp.width<500,hasTouch:vp.width<500,reducedMotion:rm?'reduce':'no-preference',timezoneId:'America/Sao_Paulo'});
  await ctx.route(/fonts/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
  await ctx.addInitScript(([c,o])=>{if(sessionStorage.getItem('qa-set'))return;sessionStorage.setItem('qa-set','1');for(const k of Object.keys(localStorage))localStorage.removeItem(k);
    localStorage.setItem('asc-u-cfg',JSON.stringify(c));localStorage.setItem('asc-u-prog',JSON.stringify(o));
    for(const k of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide'])localStorage.setItem(k,'1');localStorage.setItem('asc-u-season','2');localStorage.setItem('asc-u-tele',JSON.stringify({asked:1}));},[CFG,PROG]);
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text()))errs.push(m.text());});
  await p.clock.install({time:new Date(TK+'T10:00:00-03:00')});
  await p.goto(U);await p.clock.runFor(3000);
  const tab=async()=>{for(let i=0;i<20;i++){await p.clock.runFor(300);
      const n=await p.evaluate(()=>{let k=0;for(const m of document.querySelectorAll('.sysmodal,#levelup,[aria-modal="true"],#clsModal,#smSheet')){if(m.hidden||!m.getClientRects().length)continue;
        const bs=[...m.querySelectorAll('button')].filter(b=>b.getClientRects().length);const b=bs.find(b=>/^(Agora não|Depois|Fechar|Continuar|Entendi|OK|Pular|Mais tarde|Escolher depois|×|✕)$/.test(b.textContent.trim()))||bs[bs.length-1];if(b){b.click();k++;}}return k;});
      if(!n&&i>3)break;}
    await p.evaluate(()=>document.querySelector('nav button[data-go="foco"]').click());await p.clock.runFor(300);};
  await tab();await p.clock.runFor(300);
  const lab=await p.evaluate(()=>{const t=id=>(document.getElementById(id)||{}).textContent||'';const d=[...document.querySelectorAll('#fzBox .fzdur button')].map(b=>b.textContent);
    return {hd:(document.querySelector('#focusPanel .qhead .xp')||{}).textContent||'',s25:t('focusStart'),s10:t('focusShort'),d15:d.find(x=>/^15 min/.test(x))||'',d50:d.find(x=>/^50 min/.test(x))||''};});
  ok(tag+': cabeçalho não promete +15 XP para todo bloco',!/^\+15 XP por bloco$/.test(lab.hd.trim())&&/6/.test(lab.hd)&&/15/.test(lab.hd),lab.hd);
  ok(tag+': cada botão de começar mostra o XP',[lab.s25,lab.s10,lab.d15,lab.d50].every(x=>xpOf(x)!=null),JSON.stringify(lab));
  ok(tag+': 15 min mostra +6 XP e 50 min +15 XP',xpOf(lab.d15)===6&&xpOf(lab.d50)===15,JSON.stringify(lab));
  // botões continuam com 44px de toque e sem cortar texto
  const sz=await p.evaluate(()=>['focusStart','focusShort'].map(id=>document.getElementById(id)).concat([...document.querySelectorAll('#fzBox .fzdur button')]).map(b=>{const r=b.getBoundingClientRect();return {h:Math.round(r.height),ov:b.scrollWidth>b.clientWidth+1};}));
  ok(tag+': botões com 44px e sem texto cortado',sz.every(s=>s.h>=44&&!s.ov),JSON.stringify(sz));
  if(vp.width<500)ok(tag+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  // 10 min: o XP gravado é o do rótulo
  await p.click('#focusShort');await p.clock.runFor(10*60*1000+2000);await p.waitForTimeout(200);
  let l=await focoLog(p);ok(tag+': bloco de 10 min grava o XP do botão',l.length===1&&l[0].xp===xpOf(lab.s10),JSON.stringify(l)+' rótulo '+lab.s10);
  await tab();await p.clock.runFor(300);
  await p.click('#focusStart');await p.clock.runFor(25*60*1000+2000);await p.waitForTimeout(200);
  l=await focoLog(p);ok(tag+': bloco de 25 min grava o XP do botão',l.length===2&&l[1].xp===xpOf(lab.s25),JSON.stringify(l)+' rótulo '+lab.s25);
  ok(tag+': sem erro de JS',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
