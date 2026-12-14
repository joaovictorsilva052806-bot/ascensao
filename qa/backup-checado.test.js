// Backup checado: com a planilha ligada, se o progresso passa de 3 dias sem chegar na planilha, o app avisa (toast, 1 por dia, sem janela).
// Antes: o app ficava em silêncio. O iPhone pode apagar dados de sites; quem achava que tinha backup podia perder semanas.
// Antes da mudança: A falhava (sem aviso) e C falhava (nada guardava a data da última confirmação).
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/backup-checado.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>{R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));};
const EXEC='https://script.google.com/macros/s/AKfycbTESTE_1234567890abcdefghij/exec';
const CFG={version:3,name:'JV',startDate:'2026-11-01',quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'}},updatedAt:'2026-12-01T09:00:00.000Z'};
const DIA=864e5;
async function abrir(b,{okHa,planilha}){
  const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));
  await ctx.route('https://script.google.com/**',r=>{if(!planilha)return r.abort();
    if(r.request().method()==='POST')return r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'});
    return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({config:CFG,progress:Object.assign({},PROG,{updatedAt:'2026-12-02T09:00:00.000Z'})})});});
  await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,e,t])=>{localStorage.setItem('ascensao-cfg',JSON.stringify(c));localStorage.setItem('ascensao-prog',JSON.stringify(o));localStorage.setItem('ascensao-sync',e);localStorage.setItem('ascensao-sync-first','1');localStorage.setItem('ascensao-season','2');
    if(t!=null)localStorage.setItem('ascensao-sync-ok',String(t));},[CFG,PROG,EXEC,okHa==null?null:Date.now()-okHa*864e5]);
  return {ctx,p,errs};}
async function viuAviso(p,ms=11000){const fim=Date.now()+ms;while(Date.now()<fim){const t=await p.evaluate(()=>{const e=document.getElementById('toast');return e&&!e.hidden?e.textContent:'';});
  if(/não chega na planilha/.test(t))return t;await p.waitForTimeout(200);}return '';}
(async()=>{const b=await chromium.launch();
  {const {ctx,p,errs}=await abrir(b,{okHa:5,planilha:false});await p.goto(U);
    const t=await viuAviso(p);ok('A: 5 dias sem confirmar e sem planilha: avisa',/5 dias/.test(t),t||'sem aviso');
    await p.reload();const t2=await viuAviso(p,9000);ok('A: no mesmo dia não avisa de novo',!t2,t2);
    ok('A: sem erro no console',!errs.length,errs.join(' | '));await ctx.close();}
  {const {ctx,p}=await abrir(b,{okHa:1,planilha:false});await p.goto(U);
    const t=await viuAviso(p,9000);ok('B: 1 dia sem confirmar: não avisa',!t,t);await ctx.close();}
  {const {ctx,p}=await abrir(b,{okHa:null,planilha:true});const t0=Date.now();await p.goto(U);
    const t=await viuAviso(p,9000);ok('C: planilha em dia: não avisa',!t,t);
    const k=await p.evaluate(()=>+localStorage.getItem('ascensao-sync-ok')||0);ok('C: guarda a hora da última confirmação da planilha',k>=t0,String(k));
    await ctx.close();}
  {const {ctx,p}=await abrir(b,{okHa:null,planilha:false});await p.goto(U);
    const t=await viuAviso(p,9000);ok('D: quem já usava antes (sem registro): não avisa no 1º dia',!t,t);
    ok('D: começa a contar a partir de agora',await p.evaluate(()=>!!localStorage.getItem('ascensao-sync-ok')));await ctx.close();}
  await b.close();const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(R.join('\n'));console.log((R.length-f)+'/'+R.length+' PASS');process.exit(f?1:0);
})().catch(e=>{console.error('FAIL',e);process.exit(1);});
