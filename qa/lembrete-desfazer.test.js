// A oferta do aviso diário (tools/lemb.js) não abre por cima do "Desfazer" (tools/noite.js).
// Achado na revisão horária de 28/11 20h23: no dia 1, depois da 1ª tarefa, a oferta "⏰ Quer que o Sistema te chame todo dia?"
// abria ~2 s depois de a janela do Sistema fechar, ainda dentro dos 5 s do "Desfazer". O toque de quem ia no "Desfazer"
// caía no fundo da oferta, que conta como "Agora não": recusava o aviso sem querer e o Desfazer ficava atrás da janela.
// Agora a oferta espera o Desfazer acabar (ou ser usado) e só então abre. Nada novo é salvo.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/lembrete-desfazer.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const dk=o=>{const d=new Date();d.setDate(d.getDate()+o);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const CFG={version:3,name:'Teste',startDate:dk(-10),profile:{age:'adult'},quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true},{id:'q2',title:'Beber água',xp:5,stat:'corpo',main:true}]};
const BASE=()=>({log:{},extra:{},ach:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'},cg:1,seen:{foco:1,vendas:1,mente:1,corpo:1}},simple:{off:'2026-11-01'},shield:{n:1},velho:'fica'});
process.on('unhandledRejection',e=>{console.log(R.join('\n'));console.log('ERRO',String(e.message).split('\n')[0]);process.exit(1);});
// fecha as janelas do Sistema pelo botão (nunca a oferta do aviso)
async function drain(p){for(let i=0;i<12;i++){const m=p.locator('.sysmodal:visible:not(#lembOffer)').first();if(!(await m.count()))break;
    const g=m.locator('button.go');await (await g.count()?g.first():m.locator('button').first()).dispatchEvent('click');await p.waitForTimeout(250);}
  await p.evaluate(()=>{const l=document.getElementById('levelup');if(l&&!l.hidden){const c=document.getElementById('luClose');if(c)c.click();}});}
async function abre(b,route,pre,rm){
  const ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:rm?'reduce':'no-preference',isMobile:true,hasTouch:true,timezoneId:'America/Sao_Paulo'});
  const p=await ctx.newPage();p.errs=[];
  p.on('pageerror',e=>p.errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))p.errs.push(m.text())});
  await p.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/,r=>r.abort());
  await p.clock.install({time:new Date(dk(0)+'T10:00:00')});
  await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,pre])=>{localStorage.clear();localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');
    for(const [k,v] of [['perm','1'],['intro','1'],['news','99'],['tele','{"asked":1}']])localStorage.setItem(pre+'-'+k,v);},[CFG,BASE(),pre]);
  await p.goto(U+route);await p.waitForTimeout(1200);await drain(p);
  await p.evaluate(()=>{for(const m of document.querySelectorAll('#tlModal'))m.remove();});
  await p.waitForTimeout(2200);await drain(p);
  return [ctx,p];}
const estado=p=>p.evaluate(()=>{const m=document.getElementById('lembOffer');const t=document.getElementById('toast');const u=t&&!t.hidden?t.querySelector('.ntundo'):null;
  let livre=false;if(u&&u.getClientRects().length){const r=u.getBoundingClientRect();livre=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===u;}
  return {oferta:!!m&&!!m.getClientRects().length,desfazer:!!u&&!!u.getClientRects().length,livre};});
const st=(p,pre)=>p.evaluate(pre=>({l:JSON.parse(localStorage.getItem(pre+'-lemb')||'{}'),pr:JSON.parse(localStorage.getItem(pre+'-prog')||'{}')}),pre);
// conclui a tarefa e fecha as janelas do Sistema que ela abre; devolve a linha do tempo (a cada 100 ms) até 12 s
async function faz(p,id){await p.locator('.quest[data-q="'+id+'"] button.go').first().dispatchEvent('click');await p.waitForTimeout(900);await drain(p);await p.waitForTimeout(400);await drain(p);
  const linha=[];for(let i=0;i<120;i++){linha.push(await estado(p));await p.waitForTimeout(100);}return linha;}
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const rm of [false,true]){const tag=(route||'/')+(rm?' reduce-motion':' 390px')+': ';
  // 1) Dia 1, 1ª tarefa: Desfazer e oferta nunca juntos; o Desfazer fica tocável; a oferta abre depois dele
  {const [ctx,p]=await abre(b,route,pre,rm);
    const l=await faz(p,'q1');
    const viuD=l.findIndex(x=>x.desfazer),juntos=l.filter(x=>x.oferta&&x.desfazer).length,abriu=l.findIndex(x=>x.oferta),acabou=l.findIndex((x,i)=>i>viuD&&!x.desfazer);
    ok(tag+'o Desfazer aparece depois da 1ª tarefa',viuD>=0);
    ok(tag+'a oferta do aviso nunca abre por cima do Desfazer',juntos===0,juntos+' amostras juntas, oferta em '+abriu*100+' ms, Desfazer até '+acabou*100+' ms');
    ok(tag+'enquanto dura, o Desfazer fica livre para tocar',l.filter(x=>x.desfazer).every(x=>x.livre),JSON.stringify(l.filter(x=>x.desfazer&&!x.livre).slice(0,2)));
    ok(tag+'a oferta ainda abre sozinha, depois do Desfazer',acabou>0&&abriu>=acabou,'oferta em '+abriu*100+' ms, Desfazer até '+acabou*100+' ms');
    const s=await st(p,pre);ok(tag+'não recusou o aviso sem querer',s.l.r!=='nao',JSON.stringify(s.l));
    await p.locator('#lembNo').click();await p.waitForTimeout(300);
    ok(tag+'"Agora não" ainda fecha a oferta',!(await estado(p)).oferta);
    const s2=await st(p,pre);ok(tag+'progresso intacto (tarefa feita, campo antigo, sem campo novo)',s2.pr.velho==='fica'&&s2.pr.rpg.cls.id==='mago'&&!('lemb' in s2.pr)&&(s2.pr.log[dk(0)]||[]).some(e=>e.q==='q1'),JSON.stringify(s2.pr).slice(0,160));
    ok(tag+'console sem erro',!p.errs.length,p.errs.join(' | '));await ctx.close();}
  // 2) Usou o Desfazer: a tarefa sai e a oferta do dia 1 não abre (ainda não há tarefa feita hoje)
  {const [ctx,p]=await abre(b,route,pre,rm);
    await p.locator('.quest[data-q="q1"] button.go').first().dispatchEvent('click');await p.waitForTimeout(900);await drain(p);await p.waitForTimeout(400);await drain(p);
    const u=p.locator('#toast:not([hidden]) .ntundo');const vis=await u.isVisible().catch(()=>false);
    if(vis)await u.click();await p.waitForTimeout(6000);
    const e=await estado(p);const s=await st(p,pre);
    ok(tag+'Desfazer tocado desmarca a tarefa',vis&&!(s.pr.log[dk(0)]||[]).some(x=>x.q==='q1'),'visível='+vis);
    ok(tag+'depois de desfazer, a oferta não abre sozinha',!e.oferta);
    ok(tag+'campo antigo intacto depois de desfazer',s.pr.velho==='fica');
    ok(tag+'console sem erro (desfazer)',!p.errs.length,p.errs.join(' | '));await ctx.close();}
}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL'));console.log((R.length-f.length)+'/'+R.length+' passaram');process.exit(f.length?1:0);})();
