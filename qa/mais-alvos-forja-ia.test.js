// Mais > Forja (meus níveis), IA de 1 toque e Tarefas do Duet: alvos de toque com 44 px (regra 6 do CLAUDE.md).
// ANTES (390 px): resumos dos movimentos da Forja com 36-41 px, horário fixo da Forja 40 px, modos da IA 40 px,
// campo do pedido à IA 43,2 px, "Colar na mão" 18,8 px e o link do Duet 43,2 px. DEPOIS: tudo com 44 px ou mais.
// (Ponte, Saúde e Spotify ficam no qa/mais-ponte-alvos.test.js.)
// Rode com: python3 -m http.server 8000 & node qa/mais-alvos-forja-ia.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},money:{goal:1000,label:'Meta'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{'2026-12-01':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-12-01T10:00:00Z'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{}};
(async()=>{const b=await chromium.launch();
for(const vw of [390,320]){const ctx=await b.newContext({viewport:{width:vw,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await ctx.route('https://docs.google.com/**',r=>r.abort());
  await ctx.addInitScript(ls=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');for(const k in ls)localStorage.setItem(k,ls[k]);},
    {'ascensao-cfg':JSON.stringify(CFG),'ascensao-prog':JSON.stringify(PROG),'ascensao-season':'2','asc-d1-qa':'1','asc-gate-qa':'1','ascensao-tele':'{"asked":1}'});
  await p.goto(U);await p.waitForTimeout(3500);
  for(let i=0;i<6;i++){const b2=await p.$('.sysmodal:not([hidden]) button');if(!b2)break;await b2.click({force:true}).catch(()=>{});await p.waitForTimeout(300);}
  await p.click('[data-go="mais"]');await p.waitForTimeout(400);
  // as seções da aba Mais são sanfona (abrir uma fecha as outras): abre uma por vez pelo título e mede
  const abre=async id=>{await p.evaluate(id=>{const e=document.getElementById(id);const s=e&&e.closest('section.panel.fold');if(s&&!s.classList.contains('open')){const h=s.querySelector('.fhd');if(h)h.click();}
    if(s)s.querySelectorAll('details').forEach(d=>d.open=true);},id);await p.waitForTimeout(600);};
  const H=sel=>p.evaluate(sel=>[...document.querySelectorAll(sel)].map(e=>e.getClientRects().length?Math.round(e.getBoundingClientRect().height*10)/10:-1),sel);
  const m={};
  await abre('fjHoraP');m.fjHoraP=(await H('#fjHoraP'))[0];m.movs=await H('.fjmov>summary');
  await abre('aiWish');m.aiWish=(await H('#aiWish'))[0];m.colar=(await H('.aiman>summary'))[0];m.chips=await H('.aimode .chip');
  await abre('dtUrl');m.dtUrl=(await H('#dtUrl'))[0];
  for(const k of ['fjHoraP','aiWish','dtUrl','colar'])ok(vw+'px · '+k+' com 44 px',m[k]>=44,m[k]+'px');
  ok(vw+'px · resumos dos movimentos da Forja (5+) com 44 px',m.movs.length>=5&&m.movs.every(x=>x>=44),m.movs.join(','));
  ok(vw+'px · modos da IA (4) com 44 px',m.chips.length===4&&m.chips.every(x=>x>=44),m.chips.join(','));
  await abre('aiWish');
  // "Colar na mão" ainda abre e fecha com 1 toque
  await p.$eval('.aiman',d=>d.open=false);const sm=await p.$('.aiman>summary');await sm.scrollIntoViewIfNeeded();const o1=await p.$eval('.aiman',d=>d.open);await sm.click();const o2=await p.$eval('.aiman',d=>d.open);
  ok(vw+'px · "Colar na mão" alterna com 1 toque',o1!==o2,o1+'/'+o2);
  ok(vw+'px · sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  ok(vw+'px · progresso antigo intacto',await p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-prog')).log['2026-12-01'].length===1));
  ok(vw+'px · sem erro no console',errs.length===0,errs.join('|'));
  await ctx.close();}
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' PASS');await b.close();process.exit(f?1:0);})();
