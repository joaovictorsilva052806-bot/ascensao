// LAB 37 (/lab37/): acessibilidade da trilha/teste de nível (#511) e do Perfil.
// Antes: o "?" da ajuda tinha 32 px de toque; o link "fazer teste" do Perfil tinha 20 px de altura; o campo "Horário"
// do lembrete não tinha rótulo ligado (leitor de tela lia só "campo de hora"); a página não tinha região principal;
// no teste de nível, a cada resposta a tela trocava e o foco caía no <body> (teclado recomeçava do topo, leitor ficava mudo).
// Agora: "?" e "fazer teste" com 44 px, <label for="hr">, #app com role=main e o foco vai para a pergunta nova e para o resultado.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/lab37-acesso-nivel.test.js
const {chromium}=require('playwright');const BASE=process.env.QA_URL||'http://localhost:8000';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+x:''));
(async()=>{const b=await chromium.launch();
for(const vp of [{width:390,height:844},{width:320,height:568}]){const tag=vp.width+'px';
  const ctx=await b.newContext({viewport:vp,serviceWorkers:'block'});
  await ctx.route(/^https:\/\//,r=>r.fulfill({status:200,body:''}));
  await ctx.addInitScript(()=>{localStorage.setItem('lab37_onboard_v1','1');const t=new Date().toISOString().slice(0,10);
    if(!localStorage.getItem('ge-v1'))localStorage.setItem('ge-v1',JSON.stringify({nome:'Ana',nivel:2,obj:'Trabalho',inicio:t,xp:40,feitos:[t],acertos:2,escudos:0,deck:{}}));
    speechSynthesis.speak=()=>{};});
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await p.goto(BASE+'/lab37/');await p.waitForSelector('#qb');
  const box=s=>p.evaluate(s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return {w:Math.round(r.width),h:Math.round(r.height)}},s);
  const q=await box('#qb');ok(`${tag}: "?" da ajuda com 44 px`,q&&q.w>=44&&q.h>=44,JSON.stringify(q));
  ok(`${tag}: região principal (role=main) envolve o app`,await p.evaluate(()=>{const m=document.querySelector('main,[role=main]');return !!m&&m.contains(document.querySelector('.top'))}));
  ok(`${tag}: topo sem rolagem lateral`,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.click('nav button[data-t=perfil]');await p.waitForSelector('#hr');
  const nv=await box('#nv2');ok(`${tag}: "fazer teste" do Perfil com 44 px de altura`,nv&&nv.h>=44,JSON.stringify(nv));
  ok(`${tag}: campo "Horário" tem rótulo ligado`,await p.evaluate(()=>{const i=document.getElementById('hr');return !!(i.labels&&i.labels.length&&/Horário/.test(i.labels[0].textContent))}));
  // teste de nível só pelo teclado
  await p.focus('#nv2');await p.keyboard.press('Enter');await p.waitForSelector('.opt');
  const foco=[];
  for(let i=0;i<10;i++){await p.focus('.opt');await p.keyboard.press('Enter');await p.waitForTimeout(60);
    foco.push(await p.evaluate(()=>{const a=document.activeElement;return a&&a!==document.body&&document.getElementById('app').contains(a)?a.tagName+':'+a.textContent.slice(0,30):'BODY'}));}
  const perg=foco.slice(0,9);
  ok(`${tag}: depois de cada resposta o foco vai para a pergunta nova (9/9)`,perg.every(x=>x.startsWith('H2')),perg.filter(x=>!x.startsWith('H2')).length+' no body: '+perg[0]);
  // desde o #579 vêm 3 frases de fala antes do resultado: o foco acompanha cada uma; aqui pula as 3 (sem microfone no teste)
  const quem=()=>p.evaluate(()=>{const a=document.activeElement;return a.tagName+':'+a.textContent.slice(0,30)});
  const fala=[foco[9]];for(let i=0;i<3&&await p.$('#px');i++){await p.focus('#px');await p.keyboard.press('Enter');await p.waitForTimeout(60);fala.push(await quem());}
  ok(`${tag}: foco vai para cada frase de fala (3/3)`,fala.length===4&&fala.slice(0,3).every(x=>x.startsWith('H2:')),fala.join(' | '));foco[9]=fala[fala.length-1];
  ok(`${tag}: no fim o foco vai para o resultado do nível`,/^H1:Seu nível estimado/.test(foco[9]),foco[9]);
  ok(`${tag}: nível salvo no progresso (campo cefr)`,await p.evaluate(()=>!!JSON.parse(localStorage.getItem('ge-v1')).cefr));
  ok(`${tag}: progresso antigo intacto (nome e XP)`,await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('ge-v1'));return s.nome==='Ana'&&s.xp===40}));
  ok(`${tag}: sem erro de console`,!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} PASS`);process.exit(f?1:0);})();
