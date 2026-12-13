// Meta de leitura: campo "Outro número de páginas" + "Somar".
// Antes: Enter no campo não fazia nada (não era form) e número fora de 1-500 ou vazio sumia calado
// (nenhum aviso, foco perdido). Agora: Enter soma; inválido avisa, marca aria-invalid e devolve o foco;
// depois de somar o foco volta ao campo para a próxima anotação.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/leitura-somar-enter.test.js
const {chromium}=require('playwright');
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste Silva',startDate:'2026-11-20',profile:{age:'young'},quests:[
 {id:'q1',title:'Treino de 20 min',xp:20,stat:'corpo',main:true},{id:'q2',title:'Estudar 25 min',xp:20,stat:'mente',main:true},
 {id:'s_fech',title:'Antes de dormir: marcar o que fiz hoje',xp:15,stat:'foco',main:true}]};
const T='2026-11-25';
const base=()=>({log:{'2026-11-24':[{q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},
  rpg:{cls:{id:'guerreiro',style:'fant',name:'Guerreiro',stat:'corpo'},seen:{foco:1,vendas:1,mente:1,corpo:1}},velho:'fica',
  read:{goal:30,d:{},book:{t:'O Hobbit',tot:300,pg:10},books:[]}});
async function drain(p){for(let i=0;i<12;i++){const m=p.locator('.sysmodal:visible:not(#clsModal) button.go, .levelup:visible button.go');if(!(await m.count()))return;await m.first().dispatchEvent('click');await p.waitForTimeout(200);}}
const abre=async(p,id)=>{await p.evaluate(id=>{const s=document.getElementById(id);if(s&&s.classList.contains('fold')&&!s.classList.contains('open')){s.scrollIntoView({block:'start'});s.querySelector(':scope>.fhd').click();}},id);await p.waitForTimeout(300);};
(async()=>{const b=await chromium.launch();
for(const ROOT of [false,true]){
  const U='http://localhost:8000/'+(ROOT?'':'comecar/'),K=ROOT?'ascensao-':'asc-u-',tag=ROOT?'raiz':'comecar';
  const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:'nome,xp,nivel\n'}));
  await ctx.route('https://script.google.com/**',r=>r.fulfill({status:200,contentType:'application/json',body:'{"ok":true,"posts":[]}'}));
  await p.clock.install({time:new Date(T+'T10:00:00')});
  await p.goto(U+'__seed__');
  await p.evaluate(([c,o,k])=>{localStorage.setItem(k+'cfg',JSON.stringify(c));localStorage.setItem(k+'prog',JSON.stringify(o));localStorage.setItem(k+'season','2');localStorage.setItem(k+'perm','1');localStorage.setItem(k+'intro','1');localStorage.setItem(k+'tele','{"asked":1}');},[CFG,base(),K]);
  await p.goto(U);await p.waitForTimeout(1800);await drain(p);
  const st=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k+'prog')),K);
  const inp=()=>p.locator('#lrPanel .lradd input');
  const foco=()=>p.evaluate(()=>!!document.activeElement&&document.activeElement.matches('#lrPanel .lradd input'));
  const toastTxt=()=>p.evaluate(()=>[...document.querySelectorAll('.toast,#toastSr')].map(e=>e.textContent).join(' '));
  await p.locator('#tabbar [data-go="prog"]').dispatchEvent('click');await p.waitForTimeout(500);await drain(p);
  await abre(p,'lrPanel');
  // 1) Enter soma
  await inp().fill('7');await inp().press('Enter');await p.waitForTimeout(400);await drain(p);
  let s=await st();
  ok(tag+': Enter no campo soma as páginas',s.read.d[T]===7,JSON.stringify(s.read.d));
  ok(tag+': livro anda junto',s.read.book.pg===17,JSON.stringify(s.read.book));
  ok(tag+': foco volta ao campo depois de somar',await foco());
  // 2) fora da faixa avisa
  await inp().fill('900');await p.locator('#lrPanel .lradd button',{hasText:'Somar'}).click();await p.waitForTimeout(300);
  s=await st();
  ok(tag+': 900 não soma',s.read.d[T]===7,JSON.stringify(s.read.d));
  ok(tag+': 900 avisa a faixa',/1 a 500/.test(await toastTxt()),await toastTxt());
  ok(tag+': campo marcado aria-invalid e com foco',(await inp().getAttribute('aria-invalid'))==='true'&&await foco());
  await inp().fill('3');
  ok(tag+': digitar limpa o aria-invalid',(await inp().getAttribute('aria-invalid'))===null);
  // 3) vazio + Enter avisa
  await inp().fill('');await inp().press('Enter');await p.waitForTimeout(300);
  ok(tag+': vazio + Enter pede o número',/Digite quantas páginas/.test(await toastTxt())&&await foco(),await toastTxt());
  s=await st();
  ok(tag+': nada salvo errado, dado antigo intacto',s.read.d[T]===7&&s.velho==='fica'&&s.log['2026-11-24'].length===1&&s.read.goal===30);
  ok(tag+': console sem erros',!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} PASS`);process.exit(f?1:0);})();
