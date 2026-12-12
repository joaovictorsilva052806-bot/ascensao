// Placar de dinheiro (Pix até a meta): o prazo conta dias de calendário.
// ANTES: no último dia aparecia "faltam 1 dias"; véspera dizia "faltam 2 dias" e 5 dias antes dizia 6 (Math.ceil até 23h59).
// Agora: "último dia: é hoje", "falta 1 dia", "faltam N dias", "prazo encerrado". Raiz e /comecar/.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/pix-prazo-dias.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const TK='2026-12-10';
const CASOS=[['2026-12-10','10:00','último dia: é hoje'],['2026-12-10','23:30','último dia: é hoje'],['2026-12-11','10:00','falta 1 dia'],
  ['2026-12-11','00:30','falta 1 dia'],['2026-12-15','10:00','faltam 5 dias'],['2026-12-09','10:00','prazo encerrado']];
async function texto(b,base,pre,dl,hora){const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},money:{goal:1000,label:'Meta',deadline:dl},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
  const PROG={log:{'2026-12-01':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-12-01T10:00:00Z'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[{v:200,date:'2026-12-01'}],rest:{},ach:{},simple:{off:1}};
  const seed={};seed[pre+'-cfg']=JSON.stringify(CFG);seed[pre+'-prog']=JSON.stringify(PROG);seed[pre+'-season']='2';seed[pre+'-tele']='{"asked":1}';
  await ctx.addInitScript(ls=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');for(const k in ls)localStorage.setItem(k,ls[k]);},seed);
  await p.clock.install({time:new Date(TK+'T'+hora+':00')});await p.goto(base);await p.waitForTimeout(2500);
  const t=await p.evaluate(()=>{const e=document.getElementById('moneyDays');return e?e.textContent.trim():null;});
  const pg=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'{}'),pre+'-prog');await ctx.close();return {t,errs,pg};}
(async()=>{const b=await chromium.launch();
  for(const [nome,base,pre] of [['raiz',U,'ascensao'],['/comecar/',U+'comecar/','asc-u']]){
    for(const [dl,hora,esp] of CASOS){const {t,errs,pg}=await texto(b,base,pre,dl,hora);
      ok(nome+' prazo '+dl+' às '+hora+' em '+TK+': "'+esp+'"',t===esp,'veio "'+t+'"');
      ok(nome+' '+dl+' '+hora+' sem erro no console',errs.length===0,errs.join('|'));
      ok(nome+' '+dl+' '+hora+' Pix antigo intacto',Array.isArray(pg.money)&&pg.money.length===1&&pg.money[0].v===200);}}
  console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' PASS');await b.close();process.exit(f?1:0);})();
