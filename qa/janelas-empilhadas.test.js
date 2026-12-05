// Duas janelas do Sistema empilhadas (ex.: aviso por cima do check-in): ao fechar a de cima, o foco vai para a
// janela que ficou aberta (botão principal) em vez de cair no fundo da página (body), onde Enter não faz nada.
// Ao fechar a última, o foco volta para onde estava antes da 1ª janela. Vale fechando por remoção ou por hidden.
// Antes (main 6119e4a) tools/dialogo.js desistia de devolver o foco quando ainda havia outra janela aberta.
// Raiz e /comecar/, 390x844, com e sem reduce-motion, console limpo, campo antigo intacto.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/janelas-empilhadas.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:new Date().toISOString().slice(0,10),profile:{age:'adult'},quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true}]};
const PROG={log:{},extra:{},ach:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'},cg:1},simple:{off:'2026-11-01'},velho:'fica'};
process.on('unhandledRejection',e=>{console.log(R.join('\n'));console.log('ERRO',String(e.message).split('\n')[0]);process.exit(1);});
const foco=p=>p.evaluate(()=>{const a=document.activeElement;return a?(a.id||a.tagName):'';});
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const rm of ['no-preference','reduce'])for(const modo of ['remove','hidden']){
  const ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:rm});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate|Content Security Policy/.test(m.text()))errs.push(m.text())});
  await p.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/,r=>r.abort());
  await p.goto(U+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.clear();localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');localStorage.setItem('asc-d1-qa','1');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));},[CFG,PROG,pre]);
  await p.goto(U+route);await p.waitForTimeout(1500);const tag=(route||'/')+(rm==='reduce'?' reduce':'')+' ['+modo+']: ';
  // limpa janelas reais pelo botão (não remove do DOM: a fila do Sistema travaria)
  for(let k=0;k<8;k++){const c=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal,.levelup')].filter(x=>!x.hidden&&x.getClientRects().length).pop();if(!m)return 0;const g=m.querySelector('button.ghost,button.go,#luClose');g&&g.click();return 1;});if(!c)break;await p.waitForTimeout(400);}
  // botão de fundo com foco, depois janela A e janela B por cima
  await p.evaluate(()=>{const f=document.createElement('button');f.id='qaFundo';f.textContent='fundo';document.body.prepend(f);f.focus();
    const mk=(id,t)=>{const m=document.createElement('div');m.className='sysmodal';m.id=id;m.innerHTML='<div class="card"><h3>'+t+'</h3><button class="ghost" id="'+id+'G">Depois</button><button class="go" id="'+id+'Go">OK</button></div>';return m;};
    window.__mk=mk;document.body.appendChild(mk('qaA','Janela A'));});
  await p.waitForTimeout(300);ok(tag+'janela A recebe o foco',await foco(p)==='qaAGo',await foco(p));
  await p.evaluate(()=>document.body.appendChild(window.__mk('qaB','Janela B')));await p.waitForTimeout(300);
  ok(tag+'janela B (por cima) recebe o foco',await foco(p)==='qaBGo',await foco(p));
  await p.evaluate(m=>{const x=document.getElementById('qaB');m==='remove'?x.remove():(x.hidden=true);},modo);await p.waitForTimeout(300);
  ok(tag+'fechou B: foco vai para a janela A, não para o fundo',await foco(p)==='qaAGo',await foco(p));
  await p.keyboard.press('Tab');ok(tag+'Tab segue dentro da janela A',/^qaA/.test(await foco(p)),await foco(p));
  await p.evaluate(m=>{const x=document.getElementById('qaA');m==='remove'?x.remove():(x.hidden=true);},modo);await p.waitForTimeout(300);
  ok(tag+'fechou A: foco volta para onde estava',await foco(p)==='qaFundo',await foco(p));
  const g=await p.evaluate(pre=>JSON.parse(localStorage.getItem(pre+'-prog')||'{}'),pre);
  ok(tag+'campo antigo intacto',g.velho==='fica');ok(tag+'console limpo',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
