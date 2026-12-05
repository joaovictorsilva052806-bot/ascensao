// Ficha do segredo com teclado e leitor de tela (05/12): "Usar este título" / "Tirar título" redesenha a lista de Segredos;
// o foco volta para o mesmo segredo em vez de cair no topo da página. Esc e Fechar seguem devolvendo o foco. Raiz e /comecar/, reduce-motion.
// Rode com: python3 -m http.server 8000 & node qa/segredos-ficha-foco.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true}]};
const PROG={log:{"2026-12-01":[{q:"q1",kind:"full",xp:10,stat:"mente",bonus:0,t:"x"}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},simple:{off:'2026-11-01'},gd:{off:1},
  sec:{s_larica:"2026-11-20",s_cutuca:"2026-12-01"},secT:{s_cutuca:"2026-12-01T21:07:00"},rpg:{cls:{id:"mago",style:"fant",name:"Mago"}},velho:'fica'};
const foco=p=>p.evaluate(()=>{const a=document.activeElement;return {tag:a.tagName,cls:a.className||'',txt:(a.textContent||'').trim().slice(0,40),lista:!!a.closest('#secList')};});
(async()=>{const b=await chromium.launch();
for(const [nome,pre,url,rm] of [['raiz','ascensao','',0],['comecar','asc-u','comecar/',0],['comecar reduce-motion','asc-u','comecar/',1]]){
  const ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:rm?'reduce':'no-preference'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts\.g|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));
  await p.clock.install({time:new Date('2026-12-05T10:00:00-03:00')});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre==='ascensao'?'ascensao-season':'asc-u-season','2');
    localStorage.setItem('asc-u-tele',JSON.stringify({asked:1}));for(const k of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide'])localStorage.setItem(k,'9');},[CFG,PROG,pre]);
  await p.goto(U+url);await p.clock.runFor(3000);
  for(let i=0;i<10;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal:not([hidden]) button, #levelup:not([hidden]) #luClose')].find(x=>x.getClientRects().length);if(m){m.click();return 1;}return 0;});if(!n)break;await p.clock.runFor(400);}
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="prog"]').click());await p.clock.runFor(400);
  await p.evaluate(()=>{const f=document.getElementById('secPanel');if(f&&f.classList.contains('fold')&&!f.classList.contains('open')){const h=f.querySelector('[aria-expanded]')||f.querySelector('.fhd');h&&h.click();}});await p.clock.runFor(300);
  const cut=()=>p.locator('#secList .secb.on',{hasText:'Cutucar'});
  if(!(await cut().count())){ok(nome+': segredo desbloqueado aparece',false);await ctx.close();continue;}
  await cut().focus();await p.keyboard.press('Enter');await p.clock.runFor(300);
  ok(nome+': Enter abre a ficha com foco dentro',await p.locator('#secSheet').isVisible()&&await p.evaluate(()=>document.getElementById('secSheet').contains(document.activeElement)));
  await p.keyboard.press('Escape');await p.clock.runFor(300);let f=await foco(p);
  ok(nome+': Esc fecha e o foco volta ao segredo',!(await p.locator('#secSheet').isVisible())&&f.lista&&/Cutucar/.test(f.txt),JSON.stringify(f));
  await cut().focus();await p.keyboard.press('Enter');await p.clock.runFor(300);await p.locator('#ssEq').focus();await p.keyboard.press('Enter');await p.clock.runFor(300);f=await foco(p);
  ok(nome+': Usar este título: foco no mesmo segredo, agora EM USO',f.lista&&/Cutucar/.test(f.txt)&&/\beq\b/.test(f.cls)&&/EM USO/.test(f.txt+await cut().textContent()),JSON.stringify(f));
  ok(nome+': título salvo',await p.evaluate(pre=>JSON.parse(localStorage.getItem(pre+'-prog')).secTitle==='s_cutuca',pre));
  await p.keyboard.press('Enter');await p.clock.runFor(300);await p.locator('#ssEq').focus();ok(nome+': ficha oferece Tirar título',/Tirar título/.test(await p.locator('#ssEq').textContent()));
  await p.keyboard.press('Space');await p.clock.runFor(300);f=await foco(p);
  ok(nome+': Tirar título: foco segue no segredo',f.lista&&/Cutucar/.test(f.txt)&&!/\beq\b/.test(f.cls),JSON.stringify(f));
  ok(nome+': título removido no save',await p.evaluate(pre=>!JSON.parse(localStorage.getItem(pre+'-prog')).secTitle,pre));
  // toque (sem foco na ficha): não puxa foco para a lista
  await p.locator('#secList .secb.on',{hasText:'Cutucar'}).click();await p.clock.runFor(300);
  await p.evaluate(()=>{document.activeElement.blur();document.getElementById('ssEq').dispatchEvent(new MouseEvent('click',{bubbles:true}));});await p.clock.runFor(300);
  ok(nome+': toque sem foco na ficha não rola nem puxa o foco',await p.evaluate(()=>document.activeElement===document.body||!document.activeElement.closest('#secList')));
  ok(nome+': save intacto',await p.evaluate(pre=>{const s=JSON.parse(localStorage.getItem(pre+'-prog'));return s.velho==='fica'&&s.sec.s_larica==='2026-11-20'&&s.sec.s_cutuca==='2026-12-01';},pre));
  ok(nome+': console sem erros',errs.length===0,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const n=R.filter(x=>x.startsWith('FAIL')).length;console.log(n?n+' FALHAS':'TUDO OK ('+R.length+')');process.exit(n?1:0);})();
