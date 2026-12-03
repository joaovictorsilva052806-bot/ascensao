// Raízes (tools/raizes.*): o jogador planta uma muda de verdade e ela evolui no app com fotos em D7/D30/D90.
// Registro exige apelido, foto e confirmações; +40 XP e +50 Ouro 1x; foto só no aparelho (nunca no prog nem na planilha);
// janela da foto abre 3 dias antes; lembrete em Hoje; "Minha muda morreu" sem perder nada e com Replantar.
// Rode com: python3 -m http.server 8000 & node qa/raizes.test.js
const {chromium,devices}=require('playwright');const path=require('path');const U='http://localhost:8000/';const SP=process.env.SHOTS||'/tmp/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const SYNC='https://script.google.com/macros/s/TESTE_sem_chave_real_0000000/exec';
const CFG={version:3,name:'Teste',startDate:'2026-11-01',quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'}},velho:'fica',
  ouroX:{t0:'2026-11-01',d:{},got:{},buy:{},h:[],mig:{d:'2026-11-01',c:0}}};
(async()=>{const b=await chromium.launch();let posts=[];
async function open(time,ls,o={}){const ctx=await b.newContext(o.dev||{viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:'nome,xp,nivel\n'}));
  await ctx.route('https://script.google.com/**',r=>{if(r.request().method()==='POST'){posts.push(r.request().postData()||'');return r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'});}
    return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({config:CFG})});});
  await ctx.addInitScript(ls=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');for(const k in ls)localStorage.setItem(k,ls[k]);},ls);
  await p.clock.install({time:new Date(time)});await p.goto(U);await p.waitForTimeout(1500);await clean(p);return {ctx,p,errs};}
const clean=async p=>{for(let i=0;i<6;i++){const g=p.locator('.sysmodal button.ghost, .sysmodal .go');if(await g.count()&&await g.first().isVisible())await g.first().dispatchEvent('click');await p.waitForTimeout(120);}
  await p.evaluate(()=>{document.querySelectorAll('.sysmodal').forEach(m=>m.remove());const l=document.getElementById('levelup');if(l)l.hidden=true;});};
const dump=p=>p.evaluate(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k);}return o;});
const prog=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-prog')));
const xpOf=(st,k)=>{for(const d in st.log)for(const e of st.log[d])if(e.q===k)return e.xp;return 0;};
const tab=async(p,t)=>{await p.locator('#tabbar [data-go="'+t+'"]').click();await p.waitForTimeout(300);if(t==='prog')await p.evaluate(()=>{const s=document.getElementById('rzPanel');if(s&&s.classList.contains('fold')&&!s.classList.contains('open'))s.querySelector(':scope>.fhd').click();});await p.waitForTimeout(200);};
const submit=async p=>{await p.locator('#rzPanel .rzgo').dispatchEvent('click');await p.waitForTimeout(300);};
const err=async p=>(await p.locator('#rzPanel .rzerr').count())?await p.textContent('#rzPanel .rzerr'):'';
const ck=(p,id)=>p.locator('#'+id).evaluate(e=>{e.checked=true});
const IMG=path.join(__dirname,'..','icon-512.png');
let ls={'ascensao-cfg':JSON.stringify(CFG),'ascensao-prog':JSON.stringify(PROG),'ascensao-sync':SYNC,'ascensao-season':'2'};
// ---- dia 0: registrar (qui 03/12/2026) ----
let {ctx,p,errs}=await open('2026-12-03T10:00:00',ls);
ok('Hoje anuncia a missão 1 vez',await p.locator('#rzHoje').isVisible()&&(await p.textContent('#rzHoje')).includes('Novo: Raízes'));
await p.screenshot({path:SP+'raizes-0-novo-hoje.png'});
await p.locator('#rzHoje button',{hasText:'Ver a missão'}).click();await p.waitForTimeout(500);
ok('Ver a missão abre Raízes em Progresso',await p.locator('#rzPanel button',{hasText:'Já plantei'}).isVisible());
await tab(p,'prog');
ok('painel Raízes aparece em Progresso',await p.locator('#rzPanel').isVisible());
let t=await p.textContent('#rzPanel');
ok('convite da missão e aviso "quem planta é você"',t.includes('Plante uma muda de verdade')&&t.includes('o Ascension não compra árvores nem compensa carbono')&&t.includes('autorização da prefeitura'));
ok('nunca diz que o app planta',!/Ascension planta|plantamos|árvore por missão/i.test(t));
ok('anúncio some depois de visto',!(await p.locator('#rzHoje:not([hidden])').count()));
await p.locator('#rzPanel button',{hasText:'Já plantei'}).click();await p.waitForTimeout(200);
await submit(p);ok('sem apelido: recusa',(await err(p)).includes('apelido'));
await p.fill('#rzNome','Ipê do quintal');await submit(p);ok('sem foto: recusa',(await err(p)).includes('foto'));
await p.setInputFiles('#rzPanel input[type=file]',IMG);await p.waitForSelector('#rzPanel .rzprev:not([hidden])',{timeout:15000});
await submit(p);ok('sem confirmar rosto/número: recusa',(await err(p)).includes('rosto'));
await ck(p,'rzSafe');await submit(p);ok('sem confirmar o lugar: recusa',(await err(p)).includes('onde'));
await ck(p,'rzLugar');await submit(p);await p.waitForTimeout(1200);await clean(p);
let st=await prog(p),all=await dump(p);
ok('árvore salva em prog.rz (Semente)',st.rz&&st.rz.t.length===1&&st.rz.t[0].st===0&&st.rz.t[0].nome==='Ipê do quintal',JSON.stringify(st.rz));
ok('+40 XP pela Semente (não conta sequência)',xpOf(st,'ach:rz:t1:0')===40);
ok('+50 Ouro 1x (rz:1)',!!st.ouroX.got['rz:1']&&st.ouro>=50,JSON.stringify(st.ouroX.got)+' ouro='+st.ouro);
const fotos=JSON.parse(all['ascensao-rz-foto']||'{}');
ok('miniatura fica no aparelho (ascensao-rz-foto) e é pequena',/^data:image\/jpeg/.test(fotos['t1:0']||'')&&fotos['t1:0'].length<120000,String((fotos['t1:0']||'').length));
ok('foto NÃO está no progresso',!/data:image/.test(all['ascensao-prog']));
ok('foto NÃO foi para a planilha',!posts.some(x=>/data:image|base64/.test(x)),'posts='+posts.length);
t=await p.textContent('#rzPanel');ok('cartão mostra Semente, bosque 1 e próxima foto em 4 dias',t.includes('Semente')&&t.includes('Bosque: 1 plantada')&&t.includes('Próxima foto em 4 dias'),t.slice(0,200));
await p.screenshot({path:SP+'raizes-1-registrada.png',fullPage:false});
ok('console limpo (dia 0)',errs.length===0,errs.join(' | '));ls=await dump(p);await ctx.close();
// ---- dia 3: ainda não ----
({ctx,p,errs}=await open('2026-12-06T10:00:00',ls));
ok('D3: sem lembrete em Hoje',!(await p.locator('#rzHoje:not([hidden])').count()));
st=await prog(p);ok('Ouro não repete',st.ouro===50,String(st.ouro));ls=await dump(p);await ctx.close();
// ---- dia 4: janela do Broto abre (iPhone) ----
({ctx,p,errs}=await open('2026-12-07T10:00:00',ls,{dev:devices['iPhone 13']}));
ok('D4: lembrete em Hoje pede a foto',await p.locator('#rzHoje').isVisible()&&(await p.textContent('#rzHoje')).includes('virar Broto'));
await p.screenshot({path:SP+'raizes-2-hoje-iphone.png'});
await p.locator('#rzHoje button').click();await p.waitForTimeout(400);
ok('botão leva para Progresso com o formulário aberto',await p.locator('#rzPanel form').isVisible());
await submit(p);ok('check-in sem foto: recusa',(await err(p)).includes('foto'));
await p.setInputFiles('#rzPanel input[type=file]',IMG);await p.waitForSelector('#rzPanel .rzprev:not([hidden])',{timeout:15000});await ck(p,'rzSafe');
await submit(p);await p.waitForTimeout(800);await clean(p);
st=await prog(p);ok('virou Broto, +15 XP',st.rz.t[0].st===1&&xpOf(st,'ach:rz:t1:1')===15,JSON.stringify(st.rz.t[0]));
ok('lembrete some depois do check-in',!(await p.locator('#rzHoje:not([hidden])').count()));
t=await p.textContent('#rzPanel');ok('próxima foto (Muda) em 23 dias',t.includes('Próxima foto em 23 dias'),t.slice(0,240));
await p.locator('#rzPanel').scrollIntoViewIfNeeded();await p.screenshot({path:SP+'raizes-3-broto-iphone.png'});
ok('console limpo (iPhone)',errs.length===0,errs.join(' | '));ls=await dump(p);await ctx.close();
// ---- dia 10: muda morreu → Saudade e Replantar (Android) ----
({ctx,p,errs}=await open('2026-12-13T10:00:00',ls,{dev:devices['Pixel 7']}));
await tab(p,'prog');const ouro0=(await prog(p)).ouro;
await p.locator('#rzPanel button',{hasText:'Minha muda morreu'}).click();await p.waitForTimeout(150);
await p.locator('#rzPanel button',{hasText:'Sim, ela morreu'}).click();await p.waitForTimeout(300);
st=await prog(p);ok('vai para a Saudade sem perder XP nem Ouro',!!st.rz.t[0].morta&&xpOf(st,'ach:rz:t1:1')===15&&st.ouro===ouro0);
ok('oferece Replantar',await p.locator('#rzPanel button',{hasText:'Replantar'}).isVisible());
await p.locator('#rzPanel').scrollIntoViewIfNeeded();await p.screenshot({path:SP+'raizes-4-saudade-android.png'});
const wide=await p.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1);ok('sem rolagem lateral no Android',!wide);
ok('console limpo (Android)',errs.length===0,errs.join(' | '));await ctx.close();
// ---- /comecar/ (testadores): chaves asc-u ----
{const c2=await b.newContext({viewport:{width:390,height:844}});const q=await c2.newPage();const e2=[];q.on('pageerror',e=>e2.push(e.message));
  await c2.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await c2.addInitScript(([c,pr])=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');localStorage.setItem('asc-u-cfg',c);localStorage.setItem('asc-u-prog',pr);},[JSON.stringify(CFG),JSON.stringify(PROG)]);
  await q.goto(U+'comecar/');await q.waitForTimeout(1500);await clean(q);await q.locator('#tabbar [data-go="prog"]').click();await q.waitForTimeout(300);
  ok('/comecar/: painel Raízes existe',await q.locator('#rzPanel').count()===1);
  ok('/comecar/: chave da foto é asc-u-rz-foto',(await q.content()).includes('RZ_KEY_IMG="asc-u-rz-foto"'));
  ok('/comecar/: sem erro de página',e2.length===0,e2.join(' | '));await c2.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(f?f+' FALHA(S)':'TUDO OK ('+R.length+')');process.exit(f?1:0);})();
