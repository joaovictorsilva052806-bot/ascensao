// Saúde do iPhone (tools/saude.js + tools/ponte.js): o atalho manda passos, sono e treino para a ponte; o app vira isso em XP.
// ANTES: não existia (nenhuma leitura de saúde). Metade da meta vale meia missão; números brutos nunca ficam no aparelho.
// Rode com: python3 -m http.server 8000 & node qa/saude.test.js
const {chromium}=require('playwright');require('./hoje-aberto');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const TK='2026-12-07',ONTEM='2026-12-06',PU='https://script.google.com/macros/s/AKfycbTESTE1234567890abcdef/exec',CH='chave-de-teste-1234567';
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},money:{goal:1000,label:'Meta'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{'2026-12-01':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-12-01T10:00:00Z'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{}};
async function abrir(b,seed,ponte){const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});p.on('dialog',d=>d.accept());
  await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await ctx.route('https://script.google.com/**',async r=>{let b={};try{b=JSON.parse(r.request().postData()||'{}');}catch(e){}
    const d=b.k===CH?(ponte(b)||{ok:false,erro:'acao'}):{ok:false,erro:'chave'};return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(d)});});
  await ctx.addInitScript(ls=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');for(const k in ls)localStorage.setItem(k,ls[k]);},seed);
  await p.clock.install({time:new Date(TK+'T10:00:00')});await p.goto(U);await p.waitForTimeout(3500);
  await p.evaluate(()=>{document.querySelectorAll('.sysmodal').forEach(m=>m.remove());});return {p,errs};}
const SEED=(extra)=>Object.assign({'ascensao-cfg':JSON.stringify(CFG),'ascensao-prog':JSON.stringify(PROG),'ascensao-season':'2','ascensao-ponte':JSON.stringify({u:PU,k:CH})},extra||{});
const prog=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-prog')));
const fim=async b=>{console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);await b.close();process.exit(f?1:0);};
(async()=>{const b=await chromium.launch();let lidas=0;
const {p,errs}=await abrir(b,SEED(),q=>{if(q.acao==='saudeLer'){lidas++;return {ok:true,saude:{[TK]:{passos:9100,sono:3,treino:20},[ONTEM]:{passos:2000,sono:7.5},'2026-11-01':{passos:99999}}};}});
let P=await prog(p);const L=P.log[TK]||[];
ok('ponte foi lida ao abrir',lidas>=1);
ok('passos acima da meta: missão inteira +20',L.some(e=>e.q==='saude:passos'&&e.kind==='full'&&e.xp===20),JSON.stringify(L));
ok('treino 20 de 30 min: meia missão +15',L.some(e=>e.q==='saude:treino'&&e.kind==='min'&&e.xp===15));
ok('sono abaixo da metade não conta',!L.some(e=>e.q==='saude:sono'));
ok('dado de ontem entra em ontem',(P.log[ONTEM]||[]).some(e=>e.q==='saude:sono'&&e.kind==='full'));
ok('dia antigo é ignorado',!P.log['2026-11-01']);
ok('números de saúde não ficam no aparelho',await p.evaluate(()=>!/9100|99999/.test(JSON.stringify(localStorage))));
await p.evaluate(()=>{sessionStorage.removeItem('pt-last');document.getElementById('ptSave').click();});await p.waitForTimeout(800);
P=await prog(p);ok('buscar de novo não duplica',(P.log[TK]||[]).filter(e=>e.q==='saude:passos').length===1);
ok('progresso antigo intacto',P.log['2026-12-01'].length===1);
ok('metas aparecem em Mais',await p.evaluate(()=>document.getElementById('sdPassos').value==='8.000'));
ok('sem erro no console',errs.length===0,errs.join('|'));
await fim(b);})();
