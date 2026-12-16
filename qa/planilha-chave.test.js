// App manda a chave da planilha (sk) quando ela existe (16/12/2026, achado alto da revisão; servidor em qa/code-gs-chave.test.js).
// Antes: o app nunca mandava chave e tratava qualquer resposta 200 como "salvo", até {ok:false}. No código antigo A2, A3, B1 e B2 falham.
// 16/12 (tarde): o app cria a própria chave (C1) e mostra o botão Ligar outro aparelho (C2).
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/planilha-chave.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const EXEC='https://script.google.com/macros/s/AKfycbTESTE_1234567890abcdefghij/exec',K='chave-longa-1234567890';
const CFG={version:3,name:'JV',startDate:'2026-11-01',quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{'2026-12-01':[{q:'q1',kind:'full',xp:40,stat:'mente',bonus:0,t:'a'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'}},updatedAt:'2026-12-03T09:00:00.000Z'};
async function abrir(b,{chave,exigir}){const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[],gets=[],posts=[];
  p.on('pageerror',e=>errs.push(e.message));
  await ctx.route('https://script.google.com/**',r=>{const q=r.request();const sk=q.method()==='POST'?(JSON.parse(q.postData()||'{}').sk||''):(new URL(q.url()).searchParams.get('sk')||'');
    (q.method()==='POST'?posts:gets).push(sk);const bloq=exigir&&sk!==K;
    if(q.method()==='POST')return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(bloq?{ok:false,err:'chave'}:{ok:true})});
    return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(bloq?{ok:false,err:'chave'}:{config:CFG,progress:Object.assign({},PROG,{updatedAt:'2026-12-01T09:00:00.000Z'})})});});
  await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,e,k])=>{localStorage.setItem('ascensao-cfg',JSON.stringify(c));localStorage.setItem('ascensao-prog',JSON.stringify(o));localStorage.setItem('ascensao-sync',e);localStorage.setItem('ascensao-season','2');if(k)localStorage.setItem('ascensao-sync-k',k);},[CFG,PROG,EXEC,chave]);
  await p.goto(U);await p.waitForTimeout(3500);return {ctx,p,errs,gets,posts};}
(async()=>{const b=await chromium.launch();
  {const {ctx,p,errs,gets,posts}=await abrir(b,{chave:K,exigir:true});
    ok('A1: com chave guardada, sincroniza normalmente',/Sincronizado|Salvo na planilha/.test(await p.textContent('#sync')),await p.textContent('#sync'));
    ok('A2: o GET leva a chave',gets.length&&gets.every(x=>x===K),JSON.stringify(gets));
    ok('A3: o envio leva a chave',posts.length&&posts.every(x=>x===K),JSON.stringify(posts));
    ok('A4: sem erro no console',!errs.length,errs.join(' | '));await ctx.close();}
  {const {ctx,p,errs}=await abrir(b,{chave:'',exigir:true});
    ok('B1: planilha ligada a outro aparelho: o app avisa em vez de dizer "Sincronizado"',/outro aparelho seu/.test(await p.textContent('#sync')),await p.textContent('#sync'));
    ok('B2: e não marca a planilha como em dia',await p.evaluate(()=>!localStorage.getItem('ascensao-sync-ok')));
    ok('B3: progresso do aparelho intacto',await p.evaluate(()=>!!JSON.parse(localStorage.getItem('ascensao-prog')).log['2026-12-01']));
    // colar o endereço com ?sk= guarda a chave
    await p.evaluate(([e,k])=>{const i=document.getElementById('syncUrl');i.value=e+'?sk='+k;},[EXEC,K]);
    await p.evaluate(()=>document.getElementById('syncSave').click());
    await p.waitForTimeout(500);
    ok('B4: colar o endereço com ?sk= guarda a chave no aparelho',await p.evaluate(k=>localStorage.getItem('ascensao-sync-k')===k,K));
    ok('B5: sem erro no console',!errs.length,errs.join(' | '));await ctx.close();}
  {const {ctx,p,gets,posts}=await abrir(b,{chave:'',exigir:false});
    const k=await p.evaluate(()=>localStorage.getItem('ascensao-sync-k')||'');
    ok('C1: sem chave no aparelho, o app cria uma aleatória e sincroniza',/Sincronizado|Salvo na planilha/.test(await p.textContent('#sync'))&&/^[0-9a-f]{48}$/.test(k)&&gets.length&&gets.every(x=>x===k),await p.textContent('#sync')+' · '+k.length);
    ok('C2: botão Ligar outro aparelho aparece com a planilha ligada',await p.evaluate(()=>!document.getElementById('syncLink').hidden));await ctx.close();}
  await b.close();const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(R.join('\n'));console.log((R.length-f)+'/'+R.length+' PASS');process.exit(f?1:0);
})().catch(e=>{console.error('FAIL',e);process.exit(1);});
