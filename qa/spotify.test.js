// Spotify no Foco (tools/spotify.js): o link da playlist fica no aparelho e abre ao começar o foco e pelo botão da sala de foco.
// ANTES: não existia. Só aceita open.spotify.com (limpa /intl-pt/ e ?si=); sem conta de desenvolvedor, sem chave.
// Rode com: python3 -m http.server 8000 & node qa/spotify.test.js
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
(async()=>{const b=await chromium.launch();
const {p,errs}=await abrir(b,SEED(),()=>null);
await p.evaluate(()=>{window.__abriu=[];window.open=u=>{window.__abriu.push(u);return {};};});
const salva=v=>p.evaluate(v=>{document.getElementById('spUrl').value=v;document.getElementById('spSave').click();},v);
const cfgSp=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-spotify')||'null'));
await salva('https://evil.example/playlist/37i9dQZF1DX8NTLI2TtZa6');ok('link de outro site é recusado',(await cfgSp())===null);
await salva('https://open.spotify.com/intl-pt/playlist/37i9dQZF1DX8NTLI2TtZa6?si=abc123');
ok('link limpo guardado no aparelho',((await cfgSp())||{}).u==='https://open.spotify.com/playlist/37i9dQZF1DX8NTLI2TtZa6');
await p.evaluate(()=>{const t=document.querySelector('[data-go="foco"]');if(t)t.click();document.getElementById('focusStart').click();});await p.waitForTimeout(800);
ok('abre o Spotify ao começar o foco',await p.evaluate(()=>window.__abriu.length===1&&window.__abriu[0].includes('open.spotify.com/playlist/')));
const temBtn=await p.evaluate(()=>{const b=document.getElementById('froomSpot');return !!b&&!b.hidden;});
ok('botão Spotify na sala de foco',temBtn);
if(temBtn){await p.evaluate(()=>document.getElementById('froomSpot').click());ok('botão abre a playlist',await p.evaluate(()=>window.__abriu.length===2));}
await p.evaluate(()=>{document.getElementById('froomOut').click();document.getElementById('spOff').click();});ok('desligar apaga o link',(await cfgSp())===null);
ok('progresso antigo intacto',(await prog(p)).log['2026-12-01'].length===1);
ok('sem erro no console',errs.length===0,errs.join('|'));
await fim(b);})();
