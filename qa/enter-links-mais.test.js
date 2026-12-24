// Enter nos campos de link da aba Mais, fora de <form>: endereço da planilha (#syncUrl, raiz e /comecar/),
// link CSV das Tarefas do Duet (#dtUrl) e Ponte Google (#ptUrl → #ptKey, raiz).
// ANTES: colar o link e apertar Enter (o "Ir" do teclado do celular) não fazia nada; o link ficava sem salvar.
// Agora Enter faz o mesmo que o botão Salvar ao lado; no endereço da Ponte, Enter passa para a chave.
// Rode com: python3 -m http.server 8000 & node qa/enter-links-mais.test.js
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
const PU='https://script.google.com/macros/s/AKfycbTESTE1234567890abcdef/exec',CH='chave-de-teste-1234567';
const ls=(p,k)=>p.evaluate(k=>localStorage.getItem(k),k);
const toastTxt=p=>p.evaluate(()=>(document.getElementById('toast')||{}).textContent||'');
(async()=>{const b=await chromium.launch();
for(const [nome,url,pre] of [['raiz',U,'ascensao'],['/comecar/',U+'comecar/','asc-u']]){
  const {p,errs}=await abrir(b,url,pre);
  await p.context().route('https://docs.google.com/spreadsheets/**',r=>r.fulfill({status:200,contentType:'text/csv',body:'data,tarefa,prioridade,tempo,passo\n'}));
  ok(nome+': campo da planilha aparece',await mostra(p,'syncUrl'));
  await digita(p,'syncUrl','abc');
  ok(nome+': Enter com endereço errado avisa',/não parece o endereço/.test(await p.evaluate(()=>document.getElementById('sync').textContent)));
  ok(nome+': endereço errado não é salvo',!(await ls(p,pre+'-sync')));
  await digita(p,'syncUrl',PU);
  ok(nome+': Enter salva o endereço da planilha',(await ls(p,pre+'-sync'))===PU,String(await ls(p,pre+'-sync')));
  if(await p.evaluate(()=>!!document.getElementById('dtUrl'))){
    await digita(p,'dtUrl','https://docs.google.com/spreadsheets/d/e/TESTE/pub?output=csv');
    // chave por app desde o #553: raiz ascensao-duet-url, /comecar/ asc-u-duet-url
    ok(nome+': Enter salva o link das Tarefas do Duet',/TESTE/.test(String(await ls(p,pre+'-duet-url'))),String(await ls(p,pre+'-duet-url')));
  }
  if(pre==='ascensao'){
    await p.evaluate(()=>{const d=document.getElementById('ptBox');if(d)d.open=true;});
    await digita(p,'ptUrl',PU);
    ok('raiz: Enter no endereço da Ponte passa para a chave',await p.evaluate(()=>document.activeElement&&document.activeElement.id==='ptKey'));
    await p.keyboard.type(CH);await p.keyboard.press('Enter');await p.waitForTimeout(500);
    const pt=JSON.parse(await ls(p,'ascensao-ponte')||'null');
    ok('raiz: Enter na chave salva a Ponte',!!pt&&pt.u===PU&&pt.k===CH,JSON.stringify(pt));
    await p.evaluate(()=>{const k=document.getElementById('ptKey');k.value='curta';k.focus();});await p.keyboard.press('Enter');await p.waitForTimeout(300);
    ok('raiz: chave curta avisa e não troca a salva',/chave inteira/.test(await toastTxt(p))&&JSON.parse(await ls(p,'ascensao-ponte')).k===CH);
  }
  ok(nome+': progresso antigo intacto',JSON.parse(await ls(p,pre+'-prog')).log['2026-12-01'].length===1);
  ok(nome+': sem erro no console',errs.length===0,errs.join('|'));
  await p.context().close();}
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);await b.close();process.exit(f?1:0);})();
