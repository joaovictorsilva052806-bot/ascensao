// Aba Criador (raiz): os links "Ver como jogador ↗", "Convite ↗", "Planilha do seu jogo ↗", "Quem entrou por dia ↗" e os da planilha
// (.btnlink, tools/rpg.css) mediam 41 px de altura, abaixo do toque mínimo de 44 px. ANTES de 12/12 13h23: min-height:40px.
// Rode com: python3 -m http.server 8000 & node qa/criador-links-44.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},money:{goal:1000,label:'Meta'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{'2026-12-01':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-12-01T10:00:00Z'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},rpg:{cls:{style:'a',id:'x',name:'X',stat:'mente'}}};
const SEED={'ascensao-cfg':JSON.stringify(CFG),'ascensao-prog':JSON.stringify(PROG),'ascensao-season':'2','ascensao-tele':JSON.stringify({asked:1})};
(async()=>{const b=await chromium.launch();const errs=[];
for(const w of [390,320]){
const ctx=await b.newContext({viewport:{width:w,height:844}});const p=await ctx.newPage();
p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
await ctx.route('https://script.google.com/**',r=>r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'}));
await ctx.addInitScript(ls=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');for(const k in ls)localStorage.setItem(k,ls[k]);},SEED);
await p.clock.install({time:new Date('2026-12-07T10:00:00')});await p.goto(U);await p.waitForTimeout(3500);
for(let i=0;i<6;i++){const c=await p.$('.sysmodal button.ghost, .sysmodal [data-esc]');if(!c)break;await c.evaluate(x=>x.click());await p.waitForTimeout(400);}
const tem=await p.evaluate(()=>{const t=document.querySelector('[data-go="criador"]');if(t)t.click();return !!t;});await p.waitForTimeout(800);
ok(w+': aba Criador existe',tem);
// abre as sanfonas do Criador uma a uma e mede cada link visível
const med=await p.evaluate(async()=>{const out={};const hs=[...document.querySelectorAll('.fhd,.panel.fold h2')].filter(h=>h.getClientRects().length);
  const mede=()=>document.querySelectorAll('a.btnlink').forEach(a=>{const r=a.getBoundingClientRect();if(r.height)out[a.textContent.trim()]=Math.round(r.height*10)/10;});
  mede();for(const h of hs){h.click();await new Promise(r=>setTimeout(r,250));mede();}return out;});
const nomes=Object.keys(med);
ok(w+': links do Criador medidos',nomes.length>=3,JSON.stringify(med));
const baixos=nomes.filter(n=>med[n]<44);
ok(w+': todo link .btnlink com 44 px ou mais',!baixos.length,baixos.map(n=>n+'='+med[n]).join(', '));
ok(w+': progresso intacto',JSON.parse(await p.evaluate(()=>localStorage.getItem('ascensao-prog'))).log['2026-12-01'].length===1);
await ctx.close();}
ok('sem erro no console',!errs.length,errs.join('|'));
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' PASS');await b.close();process.exit(f?1:0);})();
