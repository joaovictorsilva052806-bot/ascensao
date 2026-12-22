// Linhas da 1.8 (tools/v18-linhas.css): títulos e metas das seções viravam "Ajustes e…", "Quadro de…", "um dia de cada v…"
// a 320 px (e a 390 com fonte larga, ex.: DejaVu no Android/Linux). Antes: 12 títulos cortados por aba/app a 320 e 14 com fonte larga.
// Agora: quebram em até 2 linhas, nada sai da linha, e a 390 com a fonte do app tudo segue numa linha só.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/linhas-titulo-inteiro.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true},{id:'q2',title:'Treino',xp:10,stat:'forca'}]};
const P={log:{'2026-12-12':[{q:'q1',xp:10}]},extra:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'},spent:0},simple:{off:1}};
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const [w,dj] of [[320,0],[320,1],[390,1],[390,0]]){
  const tag=(route?'/comecar/':'/')+' '+w+(dj?' fonte larga':'');
  const ctx=await b.newContext({viewport:{width:w,height:800},serviceWorkers:'block'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate|Content Security Policy/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts\.(googleapis|gstatic)|docs\.google|script\.google/,r=>r.abort());
  await p.clock.install({time:new Date('2026-12-13T10:00:00')});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');localStorage.setItem('asc-d1-qa','1');localStorage.setItem('asc-gate-qa','1');},[CFG,P,pre]);
  await p.goto(U+route);await p.waitForTimeout(1500);
  if(dj)await p.addStyleTag({content:'html body *{font-family:"DejaVu Sans"!important}'});
  for(let i=0;i<8;i++){const x=await p.evaluate(()=>{const m=document.querySelector('.sysmodal:not([hidden])');if(!m)return 0;const g=m.querySelector('button.ghost')||m.querySelector('button.go');if(g)g.click();return 1;});if(!x)break;await p.waitForTimeout(150);}
  const tabs=await p.evaluate(()=>[...document.querySelectorAll('#tabbar [data-go]')].filter(b=>b.getClientRects().length).map(b=>b.dataset.go));
  const cut=[],fora=[],tres=[],duas=[];let n=0;
  for(const t of tabs){await p.evaluate(t=>document.querySelector('#tabbar [data-go="'+t+'"]').click(),t);await p.waitForTimeout(400);
    const r=await p.evaluate(()=>{const o={cut:[],fora:[],tres:[],duas:[],n:0};
      const lines=e=>{const rg=document.createRange();rg.selectNodeContents(e);const q=[...rg.getClientRects()].filter(r=>r.width>1&&r.height>1).sort((a,b)=>a.top-b.top);let n=0,bot=-1e9;q.forEach(r=>{if(r.top>bot-3){n++;bot=r.bottom;}else bot=Math.max(bot,r.bottom);});return n;};
      document.querySelectorAll('.panel.fold>.fhd,.panel.gd>.qhead').forEach(h=>{if(!h.getClientRects().length)return;const pr=h.closest('.panel').getBoundingClientRect();
        const els=[...h.querySelectorAll('.fhdb'),...[...h.children].filter(c=>c.tagName!=='H2'&&c.tagName!=='BUTTON'&&c.textContent.trim())];
        els.forEach(e=>{if(!e.getClientRects().length||!e.textContent.trim())return;o.n++;const nm=(h.closest('.panel').id||'?')+' «'+e.textContent.trim().slice(0,40)+'»';const cs=getComputedStyle(e);
          if(cs.textOverflow==='ellipsis'&&e.scrollWidth>e.clientWidth+1)o.cut.push(nm);
          const rg=document.createRange();rg.selectNodeContents(e);const bb=rg.getBoundingClientRect();if(bb.left<pr.left-1||bb.right>pr.right+1)o.fora.push(nm+' '+Math.round(bb.left)+'-'+Math.round(bb.right));
          const l=lines(e);if(l>2)o.tres.push(nm+' '+l);if(l>1)o.duas.push(nm);});});return o;});
    n+=r.n;cut.push(...r.cut.map(x=>t+' '+x));fora.push(...r.fora.map(x=>t+' '+x));tres.push(...r.tres.map(x=>t+' '+x));duas.push(...r.duas.map(x=>t+' '+x));}
  ok(tag+': títulos e metas medidos ('+n+')',n>=15,String(n));
  ok(tag+': nenhum título/meta cortado com "…"',cut.length===0,cut.join(' | '));
  ok(tag+': nada sai do painel',fora.length===0,fora.join(' | '));
  ok(tag+': no máximo 2 linhas',tres.length===0,tres.join(' | '));
  if(w===390&&!dj)ok(tag+': com a fonte do app tudo segue numa linha só (visual da 1.8 igual)',duas.length===0,duas.join(' | '));
  ok(tag+': console sem erro',errs.length===0,errs.join(' | '));
  
  await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log((R.length-f.length)+'/'+R.length+' PASS');process.exit(f.length?1:0);})();
