// "Desfazer" do aviso (tools/noite.js) mostra o nome da tarefa sem cortar no meio da palavra e o leitor de tela ouve o nome inteiro.
// Achado na revisão horária de 29/11 13h23 (usuário novo, 390x844): "✓ Olhar as provas e trabalhos da s  Desfazer" (corte seco em 32
// letras, sem "…") e o botão se chamava só "Desfazer" para o leitor de tela (desfazer o quê?). Agora corta na palavra com "…" e o
// botão se chama "Desfazer: <nome inteiro>". Só texto da tela: nada novo é salvo.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/desfazer-nome.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const dk=o=>{const d=new Date();d.setDate(d.getDate()+o);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const LONGO='Olhar as provas e trabalhos da semana';
const CFG={version:3,name:'Teste',startDate:dk(-10),profile:{age:'adult'},quests:[{id:'q1',title:LONGO,xp:10,stat:'mente',main:true},{id:'q2',title:'Beber água',xp:5,stat:'corpo',main:true}]};
const BASE=()=>({log:{},extra:{},ach:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'},cg:1,seen:{foco:1,vendas:1,mente:1,corpo:1}},simple:{off:'2026-11-01'},shield:{n:1},lemb:undefined,velho:'fica'});
process.on('unhandledRejection',e=>{console.log(R.join('\n'));console.log('ERRO',String(e.message).split('\n')[0]);process.exit(1);});
async function drain(p){for(let i=0;i<12;i++){const m=p.locator('.sysmodal:visible').first();if(!(await m.count()))break;
    const g=m.locator('button.go');await (await g.count()?g.first():m.locator('button').first()).dispatchEvent('click');await p.waitForTimeout(250);}
  await p.evaluate(()=>{const l=document.getElementById('levelup');if(l&&!l.hidden){const c=document.getElementById('luClose');if(c)c.click();}});}
async function abre(b,route,pre,w,rm){
  const ctx=await b.newContext({viewport:{width:w,height:w>500?900:844},reducedMotion:rm?'reduce':'no-preference',isMobile:w<500,hasTouch:w<500,timezoneId:'America/Sao_Paulo'});
  const p=await ctx.newPage();p.errs=[];
  p.on('pageerror',e=>p.errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))p.errs.push(m.text())});
  await p.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/,r=>r.abort());
  await p.clock.install({time:new Date(dk(0)+'T10:00:00')});
  await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,pre])=>{localStorage.clear();localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');
    // aviso diário já respondido: a oferta não entra na frente do Desfazer
    localStorage.setItem(pre+'-lemb',JSON.stringify({r:'nao',a:{1:'x',2:'x'}}));
    for(const [k,v] of [['perm','1'],['intro','1'],['news','99'],['tele','{"asked":1}']])localStorage.setItem(pre+'-'+k,v);},[CFG,BASE(),pre]);
  await p.goto(U+route);await p.waitForTimeout(1200);await drain(p);
  await p.evaluate(()=>{for(const m of document.querySelectorAll('#tlModal'))m.remove();});
  await p.waitForTimeout(1500);await drain(p);
  return [ctx,p];}
const linha=p=>p.evaluate(()=>{const t=document.getElementById('toast');const u=t&&!t.hidden?t.querySelector('.ntundo'):null;if(!u)return null;
  const row=u.closest('.ntrow');const txt=[...row.childNodes].filter(n=>n.nodeType===3||n.classList&&n.classList.contains('ntnm')).map(n=>n.textContent).join('').trim();/* 12/12: nome pode vir num <span class=ntnm> (aviso-largura-fonte) */
  const r=t.getBoundingClientRect(),ru=u.getBoundingClientRect();
  return {txt,label:u.getAttribute('aria-label')||'',nome:u.textContent.trim(),dentro:r.left>=0&&r.right<=innerWidth+0.5,alto:ru.height};});
const conclui=async(p,id)=>{await p.locator('.quest[data-q="'+id+'"] button.go').first().dispatchEvent('click');await p.waitForTimeout(700);await drain(p);await p.waitForTimeout(300);await drain(p);
  for(let i=0;i<20;i++){const l=await linha(p);if(l)return l;await p.waitForTimeout(100);}return null;};
const prog=(p,pre)=>p.evaluate(pre=>JSON.parse(localStorage.getItem(pre+'-prog')||'{}'),pre);
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const [w,rm] of [[390,false],[390,true],[1280,false]]){const tag=(route||'/')+' '+w+(rm?' reduce-motion':'')+': ';
  {const [ctx,p]=await abre(b,route,pre,w,rm);
    const l=await conclui(p,'q1');
    ok(tag+'o Desfazer aparece com o nome da tarefa',!!l,'sem Desfazer');
    if(l){
      ok(tag+'nome longo termina em "…" (sinal de que continua)',/…$/.test(l.txt),JSON.stringify(l.txt));
      const sem=l.txt.replace(/^✓\s*/,'').replace(/…$/,'');
      ok(tag+'corte na palavra, nunca no meio ("da s")',LONGO.startsWith(sem)&&(LONGO[sem.length]===' '||LONGO.length===sem.length),JSON.stringify(sem));
      ok(tag+'nome curto o bastante para 1 linha (≤ 32 letras)',sem.length+1<=32,sem.length+'');
      ok(tag+'leitor de tela ouve "Desfazer: <nome inteiro>"',l.label==='Desfazer: '+LONGO,JSON.stringify(l.label));
      ok(tag+'o botão segue escrito "Desfazer" e com 44 px',l.nome==='Desfazer'&&l.alto>=43.5,l.nome+' '+l.alto);
      ok(tag+'o aviso cabe na tela',l.dentro);
      await p.locator('#toast:not([hidden]) .ntundo').click();await p.waitForTimeout(500);
      const s=await prog(p,pre);ok(tag+'Desfazer ainda desmarca a tarefa',!(s.log[dk(0)]||[]).some(e=>e.q==='q1'));}
    // nome curto: aparece inteiro, sem "…"
    const l2=await conclui(p,'q2');
    ok(tag+'nome curto aparece inteiro, sem "…"',!!l2&&l2.txt==='✓ Beber água'&&l2.label==='Desfazer: Beber água',JSON.stringify(l2));
    const s=await prog(p,pre);
    ok(tag+'progresso intacto (campo antigo, classe, sem campo novo)',s.velho==='fica'&&s.rpg.cls.id==='mago'&&(s.log[dk(0)]||[]).some(e=>e.q==='q2')&&Object.keys(s).every(k=>['log','extra','ach','rpg','simple','shield','velho'].includes(k)||!BASE().hasOwnProperty(k)),Object.keys(s).join(','));
    ok(tag+'console sem erro',!p.errs.length,p.errs.join(' | '));await ctx.close();}}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} passaram`);process.exit(f?1:0);})();
