// Molde de Renda "Mercador de Achados" (tools/mercador.*), spec da EVA na #22 (7319069525).
// Confere: só 18+ (até 13, 14-17, sem idade no /comecar/ e autorização de responsável não veem); selo de publicidade visível;
// quiz das regras (erro não paga, as 3 certas = +15 XP uma vez); conta própria (links oficiais, nenhum campo de ID/senha, +XP +30 Ouro);
// escolher 5 da lista do mês (o 6º é recusado, links SEM tag de afiliado); 1º post (+XP); 7 dias de vitrine (1 por dia, +50 Ouro e selo);
// nada de venda/clique conta; só adiciona prog.merc; campos antigos intactos; console limpo; reduce-motion; 390 e 1280; raiz e /comecar/.
// Rode com: python3 -m http.server 8000 & node qa/mercador.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG=age=>({version:3,name:'Teste',startDate:'2026-11-01',profile:age==null?{}:{age},quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true}]});
const P=()=>({log:{'2026-11-20':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-11-20T10:00:00'}]},extra:{},velho:'fica',rpg:{cls:{id:'mago',style:'fant',name:'Mago'},spent:0},ouroX:{t0:'2026-11-01',d:{},got:{},buy:{},h:[],mig:{d:'2026-11-01',c:0}}});
const LS=(p,pre)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
(async()=>{const b=await chromium.launch();
async function open(route,pre,cfg,prog,o={}){const ctx=await b.newContext({viewport:o.vp||{width:390,height:844},reducedMotion:o.rm||'no-preference'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.clock.install({time:new Date(o.time||'2026-12-01T10:00:00')});await p.goto(U+route+'__seed__');
  await p.evaluate(([c,o,pre,x])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify(Object.assign({asked:1},x)));localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');localStorage.setItem('asc-d1-qa','1');},[cfg,prog,pre,o.tele||{}]);
  await p.goto(U+route);await p.waitForTimeout(1300);await lenda(p);return {ctx,p,errs};}
async function lenda(p){await p.evaluate(()=>{document.querySelectorAll('.sysmodal').forEach(m=>m.remove());const b=document.querySelector('#tabbar [data-go="lenda"]');if(b)b.click();});await p.waitForTimeout(300);
  await p.evaluate(()=>{const s=document.getElementById('mcPanel');if(s&&s.classList.contains('fold')&&!s.classList.contains('open'))s.firstElementChild.click();});await p.waitForTimeout(200);}
const vis=p=>p.evaluate(()=>{const e=document.getElementById('mcPanel');return !!e&&!e.hidden&&e.getClientRects().length>0;});
const step=p=>p.evaluate(()=>{const e=document.querySelector('#mcPanel .mcstep');return e?+e.dataset.mc:-1;});
const tap=async(p,sel)=>{await p.locator(sel).first().dispatchEvent('click');await p.waitForTimeout(250);};
const xpOf=(st,k)=>Object.values(st.log).flat().filter(e=>e.q==='mc:'+k);
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']]){const tag=route?'/comecar/':'/';
  // quem NÃO vê
  for(const [age,why,tele] of [['kid','até 13'],['teen','14-17'],[null,'sem idade'],['young','18+ com autorização de responsável',{parent:1}]]){
    if(age===null&&!route)continue; // no app do criador, sem idade = 18+
    const {ctx,p}=await open(route,pre,CFG(age),P(),{tele});ok(tag+' '+why+': Mercador não aparece',!(await vis(p))&&!(await p.locator('#mcPanel:not([hidden])').count()));await ctx.close();}
  // 18+
  for(const o of [{vp:{width:390,height:844}},{vp:{width:1280,height:900},rm:'reduce'}]){const w=o.vp.width+(o.rm?' reduce':'');
    let {ctx,p,errs}=await open(route,pre,CFG('young'),P(),o);
    ok(tag+' '+w+' 18+: Mercador aparece na aba Lendárias',await vis(p)&&(await p.getAttribute('#mcPanel','data-tab'))==='lenda');
    const txt=await p.textContent('#mcPanel');
    ok(tag+' '+w+' selo de publicidade visível sem clique',/publicidade/i.test(txt)&&await p.locator('#mcPanel .mcseal').isVisible());
    ok(tag+' '+w+' nenhum campo para ID de afiliado ou senha',(await p.locator('#mcPanel input,#mcPanel textarea').count())===0);
    ok(tag+' '+w+' sem ranking de vendas nem indicação em cadeia',!/ranking|indique (um )?amigo|convide/i.test(txt));
    ok(tag+' '+w+' começa na etapa 1 (quiz)',(await step(p))===0);
    // quiz: resposta errada não paga e explica
    await tap(p,'#mcPanel .mcopt[data-q="0"][data-v="1"]');
    ok(tag+' '+w+' erro no quiz mostra o porquê',(await p.textContent('#mcPanel')).includes('A loja proíbe'));
    ok(tag+' '+w+' foco fica na opção tocada',await p.evaluate(()=>document.activeElement&&document.activeElement.matches('.mcopt[data-q="0"][data-v="1"]')));
    await tap(p,'#mcPanel .mcnext');let st=await LS(p,pre);
    ok(tag+' '+w+' com erro, seguir não paga nada',!(st.merc&&st.merc.q)&&xpOf(st,'q').length===0&&(await p.getAttribute('#mcPanel .mcnext','aria-disabled'))==='true');
    await tap(p,'#mcPanel .mcopt[data-q="0"][data-v="0"]');await tap(p,'#mcPanel .mcopt[data-q="1"][data-v="0"]');await tap(p,'#mcPanel .mcopt[data-q="2"][data-v="1"]');
    await tap(p,'#mcPanel .mcnext');st=await LS(p,pre);
    ok(tag+' '+w+' 3 certas: +15 XP (stat vendas) e etapa 2',st.merc.q==='2026-12-01'&&xpOf(st,'q').length===1&&xpOf(st,'q')[0].xp===15&&xpOf(st,'q')[0].stat==='vendas'&&(await step(p))===1,JSON.stringify(st.merc));
    // conta própria
    const hrefs=await p.$$eval('#mcPanel .mcstep a',as=>as.map(a=>[a.href,a.target,a.rel]));
    ok(tag+' '+w+' etapa 2: links oficiais das 3 lojas, aba nova, sem tag',hrefs.length===3&&hrefs.every(([h,t,r])=>/^https:\/\/(associados\.amazon\.com\.br|affiliate\.shopee\.com\.br|www\.mercadolivre\.com\.br)\//.test(h)&&!/tag=/.test(h)&&t==='_blank'&&/noopener/.test(r)),JSON.stringify(hrefs));
    await tap(p,'#mcPanel .mcnext');st=await LS(p,pre);
    ok(tag+' '+w+' conta aberta: +15 XP e +30 Ouro',st.merc.c==='2026-12-01'&&xpOf(st,'c').length===1&&st.ouro===30&&(await step(p))===2,JSON.stringify({m:st.merc,o:st.ouro}));
    // lista do mês
    const L=await p.$$eval('#mcPanel .mcpick',bs=>bs.map(b=>b.dataset.a));
    const vl=await p.$$eval('#mcPanel .mcver',as=>as.map(a=>a.href));
    ok(tag+' '+w+' lista do mês: 10 da Caravana, link do produto sem tag',L.length===10&&vl.every(h=>/^https:\/\/www\.amazon\.com\.br\/dp\/[A-Z0-9]{10}$/.test(h)),JSON.stringify(vl.slice(0,2)));
    await tap(p,'#mcPanel .mcnext');st=await LS(p,pre);ok(tag+' '+w+' com menos de 5, não segue',!st.merc.ed&&(await step(p))===2);
    for(const a of L.slice(0,6))await tap(p,'#mcPanel .mcpick[data-a="'+a+'"]');st=await LS(p,pre);
    ok(tag+' '+w+' o 6º é recusado (5 no máximo)',st.merc.e.length===5&&!st.merc.e.includes(L[5]),JSON.stringify(st.merc.e));
    await tap(p,'#mcPanel .mcpick[data-a="'+L[0]+'"]');await tap(p,'#mcPanel .mcpick[data-a="'+L[6]+'"]');st=await LS(p,pre);
    ok(tag+' '+w+' desmarcar troca o item',st.merc.e.length===5&&!st.merc.e.includes(L[0])&&st.merc.e.includes(L[6]));
    await tap(p,'#mcPanel .mcnext');st=await LS(p,pre);
    ok(tag+' '+w+' 5 escolhidos: +10 XP e etapa 4',st.merc.ed==='2026-12-01'&&xpOf(st,'e').length===1&&(await step(p))===3);
    // 1º post
    ok(tag+' '+w+' modelo do post tem #publi e "link de afiliado"',/#publi · link de afiliado/.test(await p.textContent('#mcPanel .mcpost')));
    await tap(p,'#mcPanel .mcnext');st=await LS(p,pre);
    ok(tag+' '+w+' publicou: +20 XP e etapa 5',st.merc.p==='2026-12-01'&&xpOf(st,'p').length===1&&(await step(p))===4);
    // 7 dias de vitrine
    await tap(p,'#mcPanel .mcnext');await tap(p,'#mcPanel .mcnext');st=await LS(p,pre);
    ok(tag+' '+w+' vitrine: 1 dia por dia (2º toque no mesmo dia não conta)',Object.keys(st.merc.v).length===1);
    for(let d=0;d<6;d++){await p.clock.fastForward('24:00:00');await p.reload();await p.waitForTimeout(1200);await lenda(p);await tap(p,'#mcPanel .mcnext');}
    await p.waitForTimeout(1200);st=await LS(p,pre);
    ok(tag+' '+w+' 7 dias: selo, +50 Ouro uma vez',st.merc.s==='2026-12-07'&&Object.keys(st.merc.v).length===7&&st.ouroX.got['mc:s']==='2026-12-07'&&st.ouro===80,JSON.stringify({s:st.merc.s,o:st.ouro,v:Object.keys(st.merc.v).length}));
    ok(tag+' '+w+' painel mostra o selo',(await p.textContent('#mcPanel')).includes('Selo Mercador'));
    const xpTot=Object.values(st.log).flat().filter(e=>/^mc:/.test(e.q)).reduce((s,e)=>s+e.xp,0);
    ok(tag+' '+w+' XP do molde = 60, cada etapa 1 vez',xpTot===60&&['q','c','e','p'].every(k=>xpOf(st,k).length===1),String(xpTot));
    ok(tag+' '+w+' só adicionou prog.merc; campos antigos intactos',st.velho==='fica'&&st.rpg.cls.id==='mago'&&st.log['2026-11-20'].length===1&&Object.keys(st.merc).sort().join()==='c,e,ed,p,q,s,v');
    const scroll=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok(tag+' '+w+' sem rolagem lateral',scroll<=1,String(scroll));
    const small=await p.$$eval('#mcPanel button,#mcPanel a,#mcPanel summary',es=>es.filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return [e.textContent.trim().slice(0,20),Math.round(r.height)];}).filter(x=>x[1]<44));
    ok(tag+' '+w+' alvos de toque ≥ 44 px',small.length===0,JSON.stringify(small));
    ok(tag+' '+w+' console limpo',errs.length===0,errs.join(' | '));await ctx.close();}
}
await b.close();console.log(R.join('\n'));const f=R.filter(r=>r.startsWith('FAIL'));console.log('\n'+(R.length-f.length)+'/'+R.length+' passaram');process.exit(f.length?1:0);})();
