// Enter nos campos soltos (fora de <form>): apelido do ranking (#rkNick, raiz e /comecar/) e link do Spotify (#spUrl, raiz).
// ANTES: digitar e apertar Enter (o "Ir"/"Concluir" do teclado do celular) não fazia nada; o texto ficava sem salvar e
// sumia ao trocar de aba. Agora Enter faz o mesmo que o botão Salvar/Ligar ao lado.
// Rode com: python3 -m http.server 8000 & node qa/enter-apelido-spotify.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{'2026-12-01':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-12-01T10:00:00Z'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},simple:{off:1}};
async function abrir(b,url,pre){const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await ctx.route('https://script.google.com/**',r=>r.fulfill({status:200,contentType:'text/plain',body:''}));
  const seed={[pre+'-cfg']:JSON.stringify(CFG),[pre+'-prog']:JSON.stringify(PROG),[pre+'-season']:'2',[pre+'-tele']:JSON.stringify({asked:1})};
  await ctx.addInitScript(ls=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');for(const k in ls)localStorage.setItem(k,ls[k]);},seed);
  await p.goto(url);await p.waitForTimeout(3000);
  await p.evaluate(()=>{document.querySelectorAll('.sysmodal').forEach(m=>m.remove());});return {p,errs};}
const mostra=(p,id)=>p.evaluate(id=>{const e=document.getElementById(id);const sec=e.closest('[data-tab]');const t=sec&&document.querySelector('#tabbar [data-go="'+sec.dataset.tab+'"]');if(t)t.click();
  const f=e.closest('.panel.fold');if(f&&!f.classList.contains('open')){const h=f.querySelector('.fhd');if(h)h.click();}for(let d=e.closest('details');d;d=d.parentElement.closest('details'))d.open=true;
  e.scrollIntoView({block:'center'});return e.getClientRects().length>0;},id);
const digita=async(p,id,txt)=>{await mostra(p,id);await p.waitForTimeout(300);await p.evaluate(id=>{const e=document.getElementById(id);e.value='';e.focus();},id);await p.keyboard.type(txt);await p.keyboard.press('Enter');await p.waitForTimeout(400);};
const prog=(p,pre)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
(async()=>{const b=await chromium.launch();
for(const [nome,url,pre] of [['raiz',U,'ascensao'],['/comecar/',U+'comecar/','asc-u']]){
  const {p,errs}=await abrir(b,url,pre);
  ok(nome+': campo do apelido aparece',await mostra(p,'rkNick'));
  await digita(p,'rkNick','Lobo42');
  const pg=await prog(p,pre);
  ok(nome+': Enter salva o apelido',!!(pg.rank&&pg.rank.nick==='Lobo42'),JSON.stringify(pg.rank||null));
  ok(nome+': aviso confirma o apelido',await p.evaluate(()=>/Apelido salvo/.test((document.getElementById('toast')||{}).textContent||'')));
  ok(nome+': progresso antigo intacto',pg.log['2026-12-01'].length===1);
  if(pre==='ascensao'){
    await p.evaluate(()=>{window.toastLog=[];});
    await digita(p,'spUrl','https://open.spotify.com/playlist/37i9dQZF1DX8NTLI2TtZa6?si=x');
    const sp=await p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-spotify')||'null'));
    ok('raiz: Enter liga o Spotify com o link limpo',!!sp&&sp.u==='https://open.spotify.com/playlist/37i9dQZF1DX8NTLI2TtZa6',JSON.stringify(sp));
    await digita(p,'spUrl','https://evil.example/x');
    ok('raiz: Enter com link errado avisa e não troca',await p.evaluate(()=>/Cole o link do Spotify/.test((document.getElementById('toast')||{}).textContent||''))&&(await p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-spotify')).u)).includes('37i9dQZF1DX8NTLI2TtZa6'));
  }
  ok(nome+': sem erro no console',errs.length===0,errs.join('|'));
  await p.context().close();}
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);await b.close();process.exit(f?1:0);})();
