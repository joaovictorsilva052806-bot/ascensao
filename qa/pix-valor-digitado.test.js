// Placar de dinheiro (Hoje > Pix): valor digitado à mão.
// PROBLEMA: o ponto sempre virava separador de milhar. "350.50" (teclado decimal do iPhone em inglês) entrava como
// R$ 35.050 no placar (e na meta do onboarding, "1500.50" virava R$ 150.050). "R$ 350" dava erro. Enter no campo não registrava.
// ANTES: 350.50 → 35050; "R$ 350" → "Digite o valor"; Enter → nada. AGORA: 350,5 / 350 / Enter registra.
// Rode com: python3 -m http.server 8000 & node qa/pix-valor-digitado.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const TK='2026-12-07';
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},money:{goal:1000,label:'Meta'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{'2026-12-01':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-12-01T10:00:00Z'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},rpg:{cls:{style:'a',id:'guerreiro',name:'Guerreiro',stat:'corpo'}}};
async function abrir(b,url,pre){const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});p.on('dialog',d=>d.accept());
  await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  const seed={};seed[pre+'cfg']=JSON.stringify(CFG);seed[pre+'prog']=JSON.stringify(PROG);seed[pre+'season']='2';seed[pre+'tele']=JSON.stringify({asked:1});
  await ctx.addInitScript(ls=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');for(const k in ls)localStorage.setItem(k,ls[k]);},seed);
  await p.clock.install({time:new Date(TK+'T10:00:00')});await p.goto(url);await p.waitForTimeout(3000);
  await p.evaluate(()=>{document.querySelectorAll('.sysmodal').forEach(m=>m.remove());});return {p,errs};}
const ultimo=(p,pre)=>p.evaluate(k=>{const m=(JSON.parse(localStorage.getItem(k))||{}).money||[];return m.length?m[m.length-1].v:null;},pre+'prog');
const qtd=(p,pre)=>p.evaluate(k=>((JSON.parse(localStorage.getItem(k))||{}).money||[]).length,pre+'prog');
async function digita(p,v,enter){await p.evaluate(v=>{const i=document.getElementById('moneyIn');i.value=v;i.focus();},v);
  if(enter)await p.keyboard.press('Enter');else await p.evaluate(()=>document.getElementById('moneyAdd').click());await p.waitForTimeout(400);
  await p.evaluate(()=>{const l=document.getElementById('luClose');if(l&&l.offsetParent)l.click();});}
(async()=>{const b=await chromium.launch();const errs=[];
for(const [nome,url,pre] of [['raiz',U,'ascensao-'],['/comecar/',U+'comecar/','asc-u-']]){
  const {p,errs:e}=await abrir(b,url,pre);errs.push(...e);
  await p.evaluate(()=>{const h=document.querySelector('#moneyPanel .fhdb');if(h&&h.getAttribute('aria-expanded')==='false')h.click();});await p.waitForTimeout(300);
  ok(nome+': placar de dinheiro aparece',await p.evaluate(()=>{const x=document.getElementById('moneyPanel');return !!x&&!x.hidden;}));
  const casos=[['350.50',350.5],['1.250,00',1250],['350,50',350.5],['R$ 350',350],['1.500',1500],['1,250.75',1250.75],['2.000.000',2000000]];
  for(const [txt,esp] of casos){const n0=await qtd(p,pre);await digita(p,txt,false);const v=await ultimo(p,pre);const n1=await qtd(p,pre);
    ok(nome+': "'+txt+'" entra como '+esp,n1===n0+1&&v===esp,'entrou '+v+' (registros '+n0+'→'+n1+')');}
  const n0=await qtd(p,pre);await digita(p,'80',true);
  ok(nome+': campo visível depois de abrir a seção',await p.evaluate(()=>document.getElementById('moneyIn').getClientRects().length>0));
  ok(nome+': Enter no campo registra',(await qtd(p,pre))===n0+1&&(await ultimo(p,pre))===80);
  ok(nome+': campo limpa depois de registrar',(await p.evaluate(()=>document.getElementById('moneyIn').value))==='');
  const n2=await qtd(p,pre);await digita(p,'abc',false);
  ok(nome+': texto sem número não registra',(await qtd(p,pre))===n2);
}
ok('sem erro no console',errs.length===0,errs.join('|'));
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' PASS');await b.close();process.exit(f?1:0);})();
