// Spotify no Foco (aba Mais, raiz): a caixinha "Abrir sozinho quando o foco começar" tinha 13x13 px e a linha
// inteira só 16 px de altura. Antes (main 12/12): alvo de toque 16 px, abaixo dos 44 px da regra 6 do CLAUDE.md.
// Agora: a linha do rótulo tem 44 px ou mais, a caixinha 22 px, e tocar no texto liga/desliga.
const {chromium}=require('playwright');
const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},money:{goal:1000,label:'Meta'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{}};
(async()=>{const b=await chromium.launch();
for(const [w,h] of [[390,844],[320,640]]){
  const ctx=await b.newContext({viewport:{width:w,height:h}});const errs=[];
  await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await ctx.addInitScript(ls=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');for(const k in ls)localStorage.setItem(k,ls[k]);},
    {'ascensao-cfg':JSON.stringify(CFG),'ascensao-prog':JSON.stringify(PROG),'ascensao-season':'2','asc-d1-qa':'1','asc-gate-qa':'1','ascensao-tele':JSON.stringify({asked:1})});
  const p=await ctx.newPage();
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.goto(U);await p.waitForTimeout(3000);
  await p.evaluate(()=>{const t=document.querySelector('[data-go="mais"]');if(t)t.click();});await p.waitForTimeout(500);
  await p.evaluate(()=>{const s=document.getElementById('spBox').closest('section');if(!s.classList.contains('open'))s.querySelector('h2').click();document.getElementById('spBox').open=true;});
  await p.waitForTimeout(400);
  const m=await p.evaluate(()=>{const c=document.getElementById('spAuto'),l=c.closest('label');const a=c.getBoundingClientRect(),r=l.getBoundingClientRect();return {cw:a.width,ch:a.height,lh:r.height,lw:r.width};});
  ok(w+': linha do rótulo com 44 px ou mais',m.lh>=44,JSON.stringify(m));
  ok(w+': caixinha com 22 px ou mais',m.cw>=22&&m.ch>=22,JSON.stringify(m));
  ok(w+': rótulo não estoura a largura',m.lw<=w,JSON.stringify(m));
  const lb=p.locator('#spBox label:has(#spAuto)');const antes=await p.isChecked('#spAuto');
  await lb.click({position:{x:Math.min(200,m.lw-10),y:Math.max(3,m.lh-4)}});
  ok(w+': tocar na beira de baixo do texto troca a caixinha',(await p.isChecked('#spAuto'))!==antes);
  ok(w+': sem erro de console',!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log(`${R.length-f.length}/${R.length} PASS`);process.exit(f.length?1:0);})();
