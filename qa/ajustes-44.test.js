// Ajustes e backup (raiz): Tarefas do Duet, Ponte Google, Saúde do iPhone e Spotify no Foco chegaram com alvos pequenos.
// ANTES: campos de link com 43 px, metas de Saúde (passos/sono/treino) com 24 px e a caixa "Abrir sozinho" do Spotify com 13 px
// (linha de 16 px). DEPOIS: todo campo e caixa de marcar dessas 4 áreas tem 44 px ou mais de altura e de largura tocável.
// Rode com: python3 -m http.server 8000 & node qa/ajustes-44.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{'2026-12-01':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-12-01T10:00:00Z'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{}};
(async()=>{const b=await chromium.launch();
for(const vw of [390,320]){
  const ctx=await b.newContext({viewport:{width:vw,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await ctx.addInitScript(([c,g])=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');
    localStorage.setItem('ascensao-cfg',c);localStorage.setItem('ascensao-prog',g);localStorage.setItem('ascensao-season','2');},[JSON.stringify(CFG),JSON.stringify(PROG)]);
  await p.goto(U);await p.waitForTimeout(3000);
  // abre como um usuário: aba Mais, toca no título "Ajustes e backup" e abre as 4 áreas
  await p.evaluate(()=>{document.querySelectorAll('.sysmodal').forEach(m=>m.remove());document.querySelector('[data-go="mais"]').click();});await p.waitForTimeout(400);
  await p.evaluate(()=>{const s=document.getElementById('spBox').closest('section');if(s.classList.contains('fold'))s.querySelector('h2').click();});await p.waitForTimeout(300);
  for(const id of ['spBox','ptBox','sdBox']){await p.evaluate(id=>{const d=document.getElementById(id);d.open=true;},id);}
  await p.evaluate(()=>{const d=document.getElementById('dtUrl').closest('details');if(d)d.open=true;});await p.waitForTimeout(300);
  const med=await p.evaluate(()=>['dtUrl','ptUrl','ptKey','spUrl','sdPassos','sdSono','sdTreino','spAuto'].map(id=>{const e=document.getElementById(id);if(!e)return [id,0,0];
    let q=e.getBoundingClientRect(),w=q.width,h=q.height;const l=e.closest('label');if(l&&e.type==='checkbox'){const r=l.getBoundingClientRect();w=Math.max(w,r.width);h=Math.max(h,r.height);}
    return [id,Math.round(w*10)/10,Math.round(h*10)/10];}));
  for(const [id,w,h] of med)ok(vw+'px · '+id+' com 44 px tocáveis',w>=44&&h>=44,w+'x'+h);
  if(vw===390)await p.evaluate(()=>document.getElementById('spBox').scrollIntoView({block:'center'}))&&await p.screenshot({path:'qa/shots-ajustes-44.png'});
  // a caixa continua funcionando: tocar no texto desmarca e salvar grava auto:false
  await p.evaluate(()=>document.getElementById('spUrl').value='https://open.spotify.com/playlist/37i9dQZF1DX8NTLI2TtZa6');
  await p.locator('#spBox label.sm').click();await p.locator('#spSave').click();
  const sp=await p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-spotify')||'null'));
  ok(vw+'px · tocar no texto da caixa desmarca e salva',sp&&sp.auto===false,JSON.stringify(sp));
  ok(vw+'px · sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  ok(vw+'px · progresso antigo intacto',await p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-prog')).log['2026-12-01'].length===1));
  ok(vw+'px · sem erro no console',errs.length===0,errs.join('|'));
  await ctx.close();}
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' PASS');await b.close();process.exit(f?1:0);})();
