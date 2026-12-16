// Convite de amizade só com o SIM de quem recebe (16/12/2026, achado alto da revisão).
// Antes: quem JÁ estava no ranking e abria um link ?amigo=X&c=... virava amigo de X sozinho, sem tocar em nada
// (cdInvCard chamava cdInvDo direto, e o ranking e a leitura da planilha também). Um estranho mandava o link e
// passava a ver card, liga, sequência e mural de quem abriu, inclusive de 14 a 17 anos.
// Agora: o cartão "X te chamou" pede "Aceitar amizade de X" ou "Agora não"; sem o toque, nenhuma linha F sai.
// Colar o convite em "Entrar numa Guilda" continua valendo como sim (a pessoa colou de propósito).
// Rode com: python3 -m http.server 8000 & node qa/convite-sim.test.js
const {chromium}=require('playwright');
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG=age=>({version:3,name:'Teste Silva',startDate:'2026-11-20',profile:{age},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]});
const PROG=(nick,par)=>({log:{'2026-11-25':[{q:'q1',kind:'full',xp:40,stat:'mente',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},
  rpg:{cls:{id:'mago',style:'fant',name:'Mago'},cg:1},simple:{off:'2026-11-01'},rank:Object.assign({on:true,asked:true,uid:'abc12345',nick},par?{par}:{}),
  friends:{l:['Bia'],pend:{},seen:{},velhoF:1},turma:{inv:'legado01',view:'turma'},velho:'fica'});
process.on('unhandledRejection',e=>{console.log(R.join('\n'));console.log('ERRO',String(e.message).split('\n')[0]);process.exit(1);});
(async()=>{const b=await chromium.launch();
async function open(route,pre,age,par){const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true});const p=await ctx.newPage();const errs=[],posts=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route('https://docs.google.com/**',r=>{if(r.request().method()==='POST'){posts.push(decodeURIComponent(r.request().postData()||''));return r.fulfill({status:200,body:''});}return r.fulfill({status:200,contentType:'text/csv',body:'nome,xp,nivel\nAna,120,3\n'});});
  await ctx.route(/^https?:\/\/(?!localhost|docs\.google\.com)/,r=>r.abort());
  await p.clock.install({time:new Date('2026-11-26T10:00:00')});await p.goto('http://localhost:8000/'+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.clear();localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');localStorage.setItem(pre+'-tele',JSON.stringify({asked:'2026-11-01'}));},[CFG(age),PROG(age==='teen'?'Raio':'Teste',age==='teen'?'2026-11-20':0),pre]);
  await p.goto('http://localhost:8000/'+route+'?amigo=Ana&c=ab12cd');await p.waitForTimeout(1600);
  for(let i=0;i<20;i++){const t=await p.evaluate(()=>{const t=document.getElementById('tlModal');if(t){const g=t.querySelector('button.ghost');g?g.click():t.remove();return 1;}const m=document.querySelector('.sysmodal:not(#tlModal) button.go');if(m){m.click();return 1;}return 0;});if(!t)break;await p.waitForTimeout(200);}
  return {ctx,p,errs,posts};}
const LS=(p,pre)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
const tab=(p,t)=>p.evaluate(t=>{const x=document.querySelector('#tabbar [data-go="'+t+'"]');if(x)x.click();},t);
const F=posts=>posts.filter(x=>/=F\|/.test(x));
for(const [route,pre] of [['','ascensao'],['comecar/','asc-u']])for(const age of ['adult','teen']){const tag=(route?'/comecar/':'/')+' '+age;
  // 1. abrir o link não basta
  let {ctx,p,errs,posts}=await open(route,pre,age);await tab(p,'amigos');await p.waitForTimeout(1500);
  let st=await LS(p,pre);
  ok(tag+': abrir o link NÃO vira amizade sozinho',!st.friends.l.includes('Ana'),JSON.stringify(st.friends.l));
  ok(tag+': nenhuma linha F sai sem o sim',F(posts).length===0,JSON.stringify(F(posts)));
  const card=p.locator('#cdInv');
  ok(tag+': cartão pede o sim ("Aceitar amizade de Ana")',await card.isVisible()&&/Aceitar amizade de Ana/.test(await card.textContent()));
  const hb=await card.locator('button').evaluateAll(bs=>bs.map(b=>b.getBoundingClientRect().height));
  ok(tag+': botões do cartão com 44 px',hb.length===2&&hb.every(h=>h>=44),JSON.stringify(hb));
  // 2. "Aceitar" vira amizade e manda o pedido
  await card.locator('button.go').click();await p.waitForTimeout(800);st=await LS(p,pre);
  ok(tag+': com o sim, Ana vira amiga',st.friends.l.includes('Ana'),JSON.stringify(st.friends.l));
  ok(tag+': com o sim, sai 1 linha F assinada',F(posts).length===1&&/F\|\w+\|Ana\|cv[0-9a-f]{12}/.test(F(posts)[0]),JSON.stringify(F(posts)));
  ok(tag+': cartão some depois do sim',!(await p.locator('#cdInv').count()));
  ok(tag+': progresso antigo intacto',st.velho==='fica'&&st.friends.l.includes('Bia'));
  ok(tag+': console limpo',errs.length===0,errs.join(' | '));await ctx.close();
  // 3. "Agora não" esquece o convite e nada sai, nem depois de recarregar
  ({ctx,p,errs,posts}=await open(route,pre,age));await tab(p,'amigos');await p.waitForTimeout(500);
  await p.locator('#cdInv button.ghost').click();await p.waitForTimeout(300);
  ok(tag+': "Agora não" tira o cartão',!(await p.locator('#cdInv').count()));
  ok(tag+': "Agora não" apaga o convite guardado',await p.evaluate(()=>['asc-amigo','asc-amigo-c','asc-amigo-ok'].every(k=>localStorage.getItem(k)===null)));
  await p.reload();await p.waitForTimeout(2000);await tab(p,'amigos');await p.waitForTimeout(1200);st=await LS(p,pre);
  ok(tag+': depois de "Agora não", nem recarregando vira amizade',!st.friends.l.includes('Ana')&&F(posts).length===0,JSON.stringify(F(posts)));
  ok(tag+': console limpo (agora não)',errs.length===0,errs.join(' | '));await ctx.close();
}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} PASS`);process.exit(f?1:0);})();
