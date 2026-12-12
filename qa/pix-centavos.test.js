// Placar de dinheiro com centavos: brl() arredondava para o real inteiro.
// ANTES: Pix de R$ 350,50 aparecia como "R$ 351" no placar, no aviso "Entrou R$ 351!" e na caixinha ("R$ 1.201" para 1.200,75);
// e a soma 0,10 + 0,20 podia virar lixo de ponto flutuante. Agora: centavos aparecem quando existem, valor inteiro segue sem ",00".
// Rode com: python3 -m http.server 8000 & node qa/pix-centavos.test.js
const {chromium}=require('playwright');require('./hoje-aberto');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const TK='2026-12-07';
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},money:{goal:1000,label:'Meta'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{'2026-12-01':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-12-01T10:00:00Z'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},
  money:[{v:350.5,date:'2026-12-01'},{v:0.1,date:'2026-12-02'},{v:0.2,date:'2026-12-03'}],caixinha:{v:1200.75,d:'2026-12-06'},rest:{},ach:{}};
async function abrir(b,url,pre){const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});p.on('dialog',d=>d.accept());
  await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  const seed={};seed[pre+'cfg']=JSON.stringify(CFG);seed[pre+'prog']=JSON.stringify(PROG);seed[pre+'season']='2';seed[pre+'tele']=JSON.stringify({asked:1});
  await ctx.addInitScript(ls=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');for(const k in ls)localStorage.setItem(k,ls[k]);},seed);
  await p.clock.install({time:new Date(TK+'T10:00:00')});await p.goto(url);await p.waitForTimeout(3500);
  await p.evaluate(()=>{document.querySelectorAll('.sysmodal').forEach(m=>m.remove());});return {p,errs};}
const txt=(p,id)=>p.evaluate(id=>{const e=document.getElementById(id);return e?e.textContent:'';},id);
const fim=async b=>{console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' PASS');await b.close();process.exit(f?1:0);};
(async()=>{const b=await chromium.launch();
for(const [nome,url,pre] of [['raiz',U,'ascensao-'],['/comecar/',U+'comecar/','asc-u-']]){
  const {p,errs}=await abrir(b,url,pre);
  const t0=await txt(p,'moneyText');
  ok(nome+': placar mostra os centavos (350,50 + 0,10 + 0,20 = R$ 350,80)',/^R\$\s?350,80 de R\$\s?1\.000(\D|$)/.test(t0),t0);
  ok(nome+': meta inteira sem ",00"',!/1\.000,00/.test(t0),t0);
  if(nome==='raiz'){const c=await txt(p,'moneyPanel');ok(nome+': caixinha com centavos (R$ 1.200,75)',/caixinha: R\$\s?1\.200,75/.test(c),c.replace(/\s+/g,' ').slice(0,160));}
  // registra 49,20 pelo campo: aviso e placar com centavos; total redondo volta a ficar sem ",00"
  const toasts=[];await p.exposeFunction('__t',s=>toasts.push(s));
  await p.evaluate(()=>{new MutationObserver(()=>{document.querySelectorAll('.toast,#toastSr').forEach(e=>e.textContent&&window.__t(e.textContent));}).observe(document.body,{subtree:true,childList:true,characterData:true});
    const i=document.getElementById('moneyIn');i.value='49,20';document.getElementById('moneyAdd').click();});
  await p.waitForTimeout(1200);
  const P=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'prog');
  ok(nome+': valor gravado com centavos',P.money.length===4&&P.money[3].v===49.2,JSON.stringify(P.money));
  ok(nome+': aviso diz "Entrou R$ 49,20"',toasts.some(s=>/Entrou R\$\s?49,20!/.test(s)),toasts.join(' | ').slice(0,200));
  const t1=await txt(p,'moneyText');
  ok(nome+': total redondo sem ",00" e sem lixo de ponto flutuante (R$ 400)',/^R\$\s?400 de /.test(t1),t1);
  ok(nome+': sem erro no console',errs.length===0,errs.join('|'));
  await p.context().close();}
await fim(b);})();
