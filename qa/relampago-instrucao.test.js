// Desafio relâmpago de contagem: a instrução "Toque no círculo a cada repetição." aparece UMA vez na tela.
// Antes, a linha do Concluir apagado repetia a mesma frase logo abaixo ("Toque no círculo a cada repetição: o Concluir
// acende em 5 de 5."), leitura dobrada no desafio que destrava as Lendárias. Agora a linha diz só "O Concluir acende em 5 de 5."
// e o leitor de tela, ao tocar antes da hora, ainda ouve a frase completa. Nada salvo muda; XP e regras iguais.
// Rode com: python3 -m http.server 8000 & node qa/relampago-instrucao.test.js
const {chromium}=require('playwright');require('./hoje-aberto');const B=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-20',profile:{age:'adult'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{},extra:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'}},velho:'fica'};
async function drain(p){for(let k=0;k<2;k++){for(let i=0;i<10;i++){const m=p.locator('.sysmodal:not([hidden]) button.go');if(!(await m.count()))break;await m.first().dispatchEvent('click');await p.waitForTimeout(150);}await p.waitForTimeout(500);}}
const zapXP=(p,pre)=>p.evaluate(pre=>{const o=JSON.parse(localStorage.getItem(pre+'-prog')||'{}');let n=0;for(const d in o.log||{})for(const e of o.log[d]||[])if(/^zap:/.test(e.q))n+=e.xp;return n;},pre);
const look=p=>p.evaluate(()=>{const s=document.getElementById('zapSheet');const vis=[...s.querySelectorAll('.zapcard *')].filter(e=>e.children.length===0&&e.getClientRects().length).map(e=>e.textContent.trim());
  const h=document.getElementById('zapHint');return {txt:s.innerText,vis,hint:h&&h.getClientRects().length?h.textContent:null,live:(s.querySelector('[aria-live]')||{}).textContent||'',
  desc:(document.querySelector('#zapSheet .msend button.go')||{getAttribute:()=>null}).getAttribute('aria-describedby'),w:document.documentElement.scrollWidth-innerWidth};});
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']])for(const [vp,rm] of [[{width:390,height:844},false],[{width:390,height:844},true],[{width:1280,height:800},false]]){
  const tag=' ['+(route?'/comecar/':'/')+' '+vp.width+(rm?' reduce':'')+']';
  const ctx=await b.newContext({viewport:vp,reducedMotion:rm?'reduce':'no-preference'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,body:''}));
  // 29/11/2026: o sorteio do dia traz "Ler 5 páginas" (contagem)
  await p.clock.install({time:new Date('2026-11-29T12:30:00')});await p.goto(B+route+'__seed__');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-perm','1');localStorage.setItem(pre+'-intro','1');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));},[CFG,PROG,pre]);
  await p.goto(B+route);await p.waitForTimeout(1500);await drain(p);
  const xp0=await zapXP(p,pre);
  await p.locator('#zapPanel .zapc[data-id="ler"]').click();await p.waitForTimeout(250);let L=await look(p);
  const n=(L.txt.match(/a cada repetição/g)||[]).length;
  ok('contagem: "Toque no círculo a cada repetição" aparece uma vez só'+tag,n===1,'vezes='+n+' · '+L.vis.join(' / '));
  ok('contagem: a linha do Concluir diz só quando acende ("5 de 5")'+tag,L.hint==='O Concluir acende em 5 de 5.'&&L.desc==='zapHint',String(L.hint));
  ok('contagem: nenhuma frase repetida na janela'+tag,L.vis.filter((t,i,a)=>t.length>12&&a.indexOf(t)!==i).length===0,L.vis.join(' / '));
  await p.locator('#zapSheet .msend button.go').click({force:true});await p.waitForTimeout(250);L=await look(p);
  ok('contagem: tocar antes da hora fala a instrução completa ao leitor de tela'+tag,/Toque no círculo: o Concluir acende em 5 de 5/.test(L.live),L.live);
  ok('contagem: depois do toque a linha à vista continua curta'+tag,L.hint==='O Concluir acende em 5 de 5.',String(L.hint));
  for(let i=0;i<5;i++)await p.locator('#zapSheet .zaptap').click();await p.waitForTimeout(150);L=await look(p);
  ok('contagem: 5 de 5 acende o Concluir e a linha some'+tag,L.hint===null);
  await p.locator('#zapSheet .msend button.go').click();await p.waitForTimeout(300);await drain(p);
  ok('contagem: +10 XP de sempre'+tag,(await zapXP(p,pre))===xp0+10);
  // tempo: a linha segue apontando o ▶ Começar (não há instrução repetida ali)
  await p.locator('#zapPanel .zapc[data-id="alon"]').click();await p.waitForTimeout(250);L=await look(p);
  ok('tempo: linha intacta ("Toque em ▶ Começar")'+tag,/^Toque em ▶ Começar: o Concluir acende no fim do tempo\.$/.test(L.hint||''),String(L.hint));
  ok('sem rolagem lateral'+tag,L.w<=0,String(L.w));
  const st=await p.evaluate(pre=>JSON.parse(localStorage.getItem(pre+'-prog')),pre);
  ok('dado antigo intacto'+tag,st.velho==='fica'&&!!st.zap);
  ok('console limpo'+tag,errs.length===0,errs.join(' | '));
  await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log(`\n${R.length-f.length}/${R.length} passaram`);process.exit(f.length?1:0);})();
