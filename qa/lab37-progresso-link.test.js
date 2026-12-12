// LAB 37 (/lab37/): o link "Levar meu progresso" (#p=...) não pode apagar o progresso que já está no celular sem perguntar e sem cópia.
// Antes (#436): se o link tivesse XP maior ou igual, o app trocava o progresso do celular pelo do link EM SILÊNCIO, mesmo sendo de
// outra pessoa (ex.: o link de um amigo aberto no seu celular), e não guardava nenhuma cópia: o progresso antigo sumia para sempre.
// Agora: nome diferente ou XP menor = pergunta antes; mesmo aluno com mais XP troca direto; em toda troca o atual fica guardado
// em ge-v1-pre-link e o Perfil mostra "Voltar ao progresso guardado" (caminho de volta, regra 1 do CLAUDE.md).
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/lab37-progresso-link.test.js
const {chromium}=require('playwright');const BASE=process.env.QA_URL||'http://localhost:8000';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+x:''));
const hoje=new Date().toISOString().slice(0,10);
const aluno=(nome,xp)=>({nome,nivel:1,obj:'Trabalho',inicio:hoje,xp,feitos:[hoje],acertos:2,escudos:0,deck:{'actually':{pt:'na verdade',cx:0,due:hoje}}});
const link=o=>'#p='+Buffer.from(JSON.stringify(o)).toString('base64url');
(async()=>{const b=await chromium.launch();
async function caso(nome,{antes,doLink,aceita}){
  const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  await ctx.route(/^https:\/\//,r=>r.fulfill({status:200,body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  const dialogos=[];p.on('dialog',d=>{dialogos.push(d.message());aceita?d.accept():d.dismiss()});
  await p.goto(BASE+'/lab37/icon.svg');
  // o tour de 3 passos do LAB 37 (lab37_onboard_v1) é outro assunto: marcado como visto para não cobrir o Perfil
  await p.evaluate(()=>localStorage.setItem('lab37_onboard_v1','1'));
  if(antes)await p.evaluate(s=>localStorage.setItem('ge-v1',s),JSON.stringify(antes));
  await p.goto(BASE+'/lab37/?t=perfil'+link(doLink));await p.waitForTimeout(700);
  const ls=await p.evaluate(()=>({s:JSON.parse(localStorage.getItem('ge-v1')||'null'),g:JSON.parse(localStorage.getItem('ge-v1-pre-link')||'null'),h:location.hash}));
  return {ctx,p,errs,dialogos,ls};}
// 1) celular da Ana (100 XP) abre o link da Bia (500 XP) e cancela
let c=await caso('amigo-cancela',{antes:aluno('Ana',100),doLink:aluno('Bia',500),aceita:false});
ok('link de outra pessoa pergunta antes de trocar',c.dialogos.length===1&&/Ana/.test(c.dialogos[0])&&/Bia/.test(c.dialogos[0]),JSON.stringify(c.dialogos));
ok('cancelou: progresso da Ana continua',c.ls.s&&c.ls.s.nome==='Ana'&&c.ls.s.xp===100,JSON.stringify(c.ls.s));
ok('cancelou: nenhuma cópia criada à toa',c.ls.g===null);
ok('link some da barra de endereço',c.ls.h==='',c.ls.h);
ok('sem erro de console (cancela)',!c.errs.length,c.errs.join(' | '));await c.ctx.close();
// 2) aceita: Bia entra, Ana fica guardada e volta pelo Perfil
c=await caso('amigo-aceita',{antes:aluno('Ana',100),doLink:aluno('Bia',500),aceita:true});
ok('aceitou: progresso da Bia carregado',c.ls.s&&c.ls.s.nome==='Bia'&&c.ls.s.xp===500,JSON.stringify(c.ls.s));
ok('aceitou: progresso da Ana guardado antes da troca',c.ls.g&&c.ls.g.nome==='Ana'&&c.ls.g.xp===100,JSON.stringify(c.ls.g));
const bt=c.p.locator('#bkv');
ok('Perfil mostra "Voltar ao progresso guardado" com nome e XP',await bt.count()===1&&/Ana/.test(await bt.textContent())&&/100 XP/.test(await bt.textContent()));
if(await bt.count()){const h=(await bt.boundingBox()).height;ok('botão de voltar tem 44 px ou mais',h>=44,h);
  await bt.click();await c.p.waitForTimeout(300);
  const v=await c.p.evaluate(()=>({s:JSON.parse(localStorage.getItem('ge-v1')),g:JSON.parse(localStorage.getItem('ge-v1-pre-link'))}));
  ok('voltar: Ana de volta',v.s.nome==='Ana'&&v.s.xp===100,JSON.stringify(v.s));
  ok('voltar: Bia fica guardada (dá para desfazer o desfazer)',v.g&&v.g.nome==='Bia'&&v.g.xp===500,JSON.stringify(v.g));
  ok('voltar: botão agora oferece a Bia',/Bia/.test(await c.p.locator('#bkv').textContent()));}
ok('sem erro de console (aceita)',!c.errs.length,c.errs.join(' | '));await c.ctx.close();
// 3) mesmo aluno com mais XP no link (troca de celular normal): sem pergunta, com cópia
c=await caso('mesmo-mais',{antes:aluno('Ana',100),doLink:aluno('Ana',300),aceita:false});
ok('mesmo aluno com mais XP: troca sem perguntar',c.dialogos.length===0&&c.ls.s&&c.ls.s.xp===300,JSON.stringify(c.dialogos));
ok('mesmo aluno: versão antiga guardada',c.ls.g&&c.ls.g.xp===100,JSON.stringify(c.ls.g));await c.ctx.close();
// 4) mesmo aluno com MENOS XP no link: pergunta
c=await caso('mesmo-menos',{antes:aluno('Ana',300),doLink:aluno('Ana',100),aceita:false});
ok('link com menos XP pergunta e, cancelado, mantém',c.dialogos.length===1&&c.ls.s.xp===300,JSON.stringify(c.dialogos));await c.ctx.close();
// 5) celular vazio: carrega direto, sem cópia nem pergunta
c=await caso('vazio',{antes:null,doLink:aluno('Bia',50),aceita:false});
ok('celular vazio: carrega sem perguntar',c.dialogos.length===0&&c.ls.s&&c.ls.s.nome==='Bia',JSON.stringify(c.ls.s));
ok('celular vazio: sem cópia e sem botão de voltar',c.ls.g===null&&await c.p.locator('#bkv').count()===0);
ok('sem erro de console (vazio)',!c.errs.length,c.errs.join(' | '));await c.ctx.close();
await b.close();
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} PASS`);process.exit(f?1:0);})();
