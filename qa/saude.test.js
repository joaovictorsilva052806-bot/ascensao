// Painel Corpo, fase 1 (tools/saude.*, spec do ARES na #22 comentário 7485457891; "pode publicar" do JV em 7486447677).
// Problema: o app não tinha onde registrar peso, cintura, sono e refeições, e dado de saúde não pode ir para o prog (que sobe para a planilha).
// Casos da spec: A aceite (a) desmarcado bloqueia · B nada no prog nem no POST · C média semanal com 3 registros · D Apagar tudo (2 toques)
// zera só a chave do painel · E linha ASC1 antiga e nova (s=, k=) · F XP não muda com o valor do peso · G export gera JSON válido.
// Mais: sono Deitei/Acordei + janela (+5), refeições 4 de 4 (+10, 1x), proteína só com gramas digitados, selo do dia, menor de 14 não vê,
// rodapé "não substitui médico", 320 px sem rolagem lateral, /comecar/ com a chave asc-u-saude.
// Antes (#440, sem tools/saude.*): FAIL em todos os casos do painel (não existe #sdPanel).
// Rode com: python3 -m http.server 8000 & node qa/saude.test.js
const {chromium,devices}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const SYNC='https://script.google.com/macros/s/TESTE_sem_chave_real_0000000/exec';
const CFGa={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{'2026-12-01':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-12-01T10:00:00Z'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'}},velho:'fica'};
(async()=>{const b=await chromium.launch();let posts=[];
async function open(ls,o={}){const ctx=await b.newContext(Object.assign({viewport:{width:390,height:844},acceptDownloads:true},o.dev||{},o.ctx||{}));const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await ctx.route('https://docs.google.com/**',r=>{posts.push(r.request().postData()||'');return r.fulfill({status:200,contentType:'text/csv',body:'nome,xp,nivel\n'});});
  await ctx.route('https://script.google.com/**',r=>{if(r.request().method()==='POST'){posts.push(r.request().postData()||'');return r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'});}
    return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({config:o.cfg||CFGa})});});
  await ctx.addInitScript(ls=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');for(const k in ls)localStorage.setItem(k,ls[k]);},ls);
  await p.clock.install({time:new Date(o.t||'2026-12-07T10:00:00')});await p.goto((o.u||U));await p.waitForTimeout(1500);await clean(p);return {ctx,p,errs};}
const clean=async p=>{for(let i=0;i<6;i++){const g=p.locator('.sysmodal button.ghost, .sysmodal .go');if(await g.count()&&await g.first().isVisible())await g.first().dispatchEvent('click');await p.waitForTimeout(120);}
  await p.evaluate(()=>{document.querySelectorAll('.sysmodal').forEach(m=>m.remove());const l=document.getElementById('levelup');if(l)l.hidden=true;});};
const K='ascensao-saude';
const prog=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-prog')));
const sdv=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),k||K);
const cnt=(st,k)=>{let n=0;for(const d in st.log)for(const e of st.log[d])if(e.q===k)n++;return n;};
const xpOf=(st,k)=>{for(const d in st.log)for(const e of st.log[d])if(e.q===k)return e.xp;return 0;};
const btn=(p,t)=>p.locator('#sdPanel button',{hasText:t}).first().dispatchEvent('click').then(()=>p.waitForTimeout(250));
const txt=p=>p.textContent('#sdPanel');
const ls=(x)=>Object.assign({'ascensao-cfg':JSON.stringify(CFGa),'ascensao-prog':JSON.stringify(PROG),'ascensao-sync':SYNC,'ascensao-season':'2','ascensao-tele':'{"asked":1}'},x||{});
const salvar=async(p,id,v)=>{await p.fill('#'+id,v);await p.locator('#'+id).evaluate(i=>i.form.requestSubmit());await p.waitForTimeout(250);};
// ---- A: aceite ----
let {ctx,p,errs}=await open(ls());
ok('painel aparece em Hoje, depois do Corpo de hoje',await p.locator('#sdPanel').isVisible()&&await p.evaluate(()=>!!(document.getElementById('cpPanel').compareDocumentPosition(document.getElementById('sdPanel'))&Node.DOCUMENT_POSITION_FOLLOWING)));
let t=await txt(p);ok('aceite: "Seus dados de corpo ficam só neste aparelho." + rodapé',t.includes('Seus dados de corpo ficam só neste aparelho.')&&t.includes('Registro pessoal. Não substitui médico ou nutricionista.'),t);
ok('A: duas caixas desmarcadas',await p.locator('#sdA').isChecked()===false&&await p.locator('#sdBx').isChecked()===false);
ok('A: Continuar desabilitado sem (a)',await p.locator('#sdGo').isDisabled());
await p.locator('#sdBx').check();ok('A: só (b) não libera',await p.locator('#sdGo').isDisabled());
ok('A: sem aceite não há campos de peso/sono',!(await p.locator('#sdPeso').count())&&!(await p.locator('.sddeitei').count()));
await p.locator('#sdBx').uncheck();await p.locator('#sdA').check();await p.locator('#sdGo').click();await p.waitForTimeout(300);
let s=await sdv(p);ok('aceite gravado {versao:1, data, a:true, b:false}',s&&s.ok&&s.ok.versao===1&&s.ok.data==='2026-12-07'&&s.ok.a===true&&s.ok.b===false,JSON.stringify(s&&s.ok));
ok('painel abre com sono, refeições, peso e cintura',await p.locator('#sdPeso').isVisible()&&await p.locator('#sdCint').isVisible()&&await p.locator('.sddeitei').isVisible());
ok('selo "Dia de pesar" numa segunda sem peso',(await txt(p)).includes('Dia de pesar'));
await btn(p,'Recolher');ok('Recolher deixa 1 linha de resumo',!(await p.locator('#sdPeso').count())&&(await txt(p)).includes('0 de 4 refeições')&&(await sdv(p)).fechado===true);
await btn(p,'Abrir');ok('Abrir volta o painel',await p.locator('#sdPeso').isVisible());
// ---- F + peso ----
await salvar(p,'sdPeso','80,4');let st=await prog(p);
ok('peso 80,4 gravado na chave do painel',(await sdv(p)).peso['2026-12-07']===80.4);
ok('F: medida:<dia> +5 XP',cnt(st,'medida:2026-12-07')===1&&xpOf(st,'medida:2026-12-07')===5);
await salvar(p,'sdPeso','75');st=await prog(p);
ok('F: trocar o número não dá nem tira XP (1 só, +5)',cnt(st,'medida:2026-12-07')===1&&xpOf(st,'medida:2026-12-07')===5&&(await sdv(p)).peso['2026-12-07']===75);
await salvar(p,'sdCint','90');st=await prog(p);ok('cintura no mesmo dia não dá XP de novo (medida 1x/dia)',cnt(st,'medida:2026-12-07')===1&&(await sdv(p)).cint['2026-12-07']===90);
ok('selo some depois de pesar',!(await txt(p)).includes('Dia de pesar'));
await salvar(p,'sdPeso','900');ok('peso fora de 20-350 recusado sem gravar',(await sdv(p)).peso['2026-12-07']===75&&(await txt(p)).includes('entre 20 e 350'));
// ---- refeições ----
for(const n of ['Café','Almoço','Lanche'])await btn(p,n);
t=await txt(p);ok('3 de 4 refeições sem gramas = só a contagem',t.includes('3 de 4 refeições')&&!t.includes('proteína'),t);
ok('sem XP com 3 de 4',cnt(await prog(p),'refeicoes:2026-12-07')===0);
await btn(p,'Noite');ok('4 de 4 → refeicoes:<dia> +10',cnt(await prog(p),'refeicoes:2026-12-07')===1);
await btn(p,'Noite');await btn(p,'Noite');ok('desmarcar e marcar não duplica',cnt(await prog(p),'refeicoes:2026-12-07')===1);
ok('botões de refeição com aria-pressed',await p.locator('.sdref button[aria-pressed="true"]').count()===4);
// proteína
await btn(p,'Ajustes do painel');t=await txt(p);ok('ajustes: texto do nutricionista',t.includes('Use o plano do seu nutricionista ou o seu cardápio.'));
for(const [id,v] of [['sdP0','20'],['sdP1','40'],['sdP2','10'],['sdP3','30'],['sdPm','120']]){await p.fill('#'+id,v);await p.locator('#'+id).dispatchEvent('change');}
await btn(p,'Almoço');t=await txt(p);ok('proteína soma só o marcado (100 de 120 g, sem o almoço → 60)',t.includes('proteína 60 de 120 g'),t);
await btn(p,'Almoço');
// ---- sono ----
await p.clock.setFixedTime(new Date('2026-12-07T23:05:00'));await btn(p,'Deitei');
s=await sdv(p);ok('🌙 Deitei grava a hora',s.deitou>0);
await p.clock.setFixedTime(new Date('2026-12-08T06:50:00'));await p.evaluate(()=>{document.dispatchEvent(new Event('visibilitychange'));});await p.reload();await p.waitForTimeout(1200);await clean(p);
await btn(p,'Acordei');s=await sdv(p);st=await prog(p);
ok('☀️ Acordei calcula 7h45',s.sono['2026-12-08']&&s.sono['2026-12-08'].min===465,JSON.stringify(s.sono));
ok('sono:<dia> +10 e sono+:<dia> +5 (dentro da janela 23h-7h)',cnt(st,'sono:2026-12-08')===1&&cnt(st,'sono+:2026-12-08')===1);
ok('7 pontinhos de sono na semana',await p.locator('.sddias li').count()===7);
// manual fora da janela (outro dia)
await p.clock.setFixedTime(new Date('2026-12-09T09:30:00'));await p.reload();await p.waitForTimeout(1200);await clean(p);
await btn(p,'Ajustar');await p.fill('#sdSd','01:40');await p.fill('#sdSa','09:20');await p.locator('#sdSa').evaluate(i=>i.form.requestSubmit());await p.waitForTimeout(300);
s=await sdv(p);st=await prog(p);ok('ajuste manual 1h40 → 9h20 = 7h40',s.sono['2026-12-09']&&s.sono['2026-12-09'].min===460,JSON.stringify(s.sono['2026-12-09']));
ok('fora da janela: +10 sem o +5',cnt(st,'sono:2026-12-09')===1&&cnt(st,'sono+:2026-12-09')===0);
// ---- C: média semanal com 3 registros ----
s=await sdv(p);s.peso={'2026-11-30':81,'2026-12-01':80,'2026-12-03':79.4,'2026-12-07':78,'2026-12-08':77,'2026-12-09':76.6};await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[K,s]);
await p.reload();await p.waitForTimeout(1200);await clean(p);t=await txt(p);
ok('C: média da semana 77,2 kg (78 · 77 · 76,6)',t.includes('77,2 kg'),t.slice(0,400));
ok('C: seta ↓ 2,9 contra a média anterior (80,1)',t.includes('↓ 2,9'),t);
ok('mini linha das 4 últimas médias',await p.locator('#sdPanel svg.sdlin').first().getAttribute('aria-label').then(a=>/80,1, 77,2/.test(a)));
// ---- B: nada no prog nem no POST ----
st=await prog(p);const J=JSON.stringify(st);
const Jx=J.replace(/"sono:|"sono\+:|"medida:|"refeicoes:/g,'');
ok('B: prog sem peso/sono/refeições/cintura',!/"peso"|"cint"|"sono"|"deitou"|76\.6|465|"prot"/.test(Jx),J.slice(0,200));
ok('B: save antigo intacto',st.velho==='fica'&&st.log['2026-12-01'].length===1);
await p.evaluate(()=>{try{if(typeof flushSync==='function')flushSync();}catch(e){}});await p.waitForTimeout(800);
ok('B: nenhum POST leva 76.6, deitou ou a chave do painel',!posts.some(x=>/76\.6|deitou|saude|"peso"/.test(x)),posts.length+' posts');
// ---- G: export ----
await btn(p,'Ajustes do painel');
const [dl]=await Promise.all([p.waitForEvent('download',{timeout:5000}).catch(()=>null),p.locator('#sdPanel button',{hasText:'Exportar meus dados'}).dispatchEvent('click')]);
let g=null;if(dl){const fs=require('fs');const f=await dl.path();try{g=JSON.parse(fs.readFileSync(f,'utf8'));}catch(e){}}
ok('G: export gera JSON válido com tudo',g&&g.dados&&g.dados.peso['2026-12-09']===76.6&&g.dados.sono['2026-12-08'].min===465&&g.dados.ok.versao===1,dl?dl.suggestedFilename():'sem download');
// revogar (b) / ligar (b)
await p.locator('#sdBaj').check();await p.waitForTimeout(150);ok('ligar (b) nos ajustes grava b:true',(await sdv(p)).ok.b===true);
// ---- D: apagar tudo ----
const antes=await p.evaluate(()=>localStorage.getItem('ascensao-prog'));
await p.locator('#sdApaga').dispatchEvent('click');await p.waitForTimeout(200);
ok('D: 1º toque só pede confirmação',(await sdv(p))!==null&&(await p.textContent('#sdApaga')).includes('Toque de novo'));
await p.locator('#sdApaga').dispatchEvent('click');await p.waitForTimeout(300);
ok('D: 2º toque apaga a chave do painel',(await p.evaluate(k=>localStorage.getItem(k),K))===null||!(await sdv(p)).ok);
ok('D: resto do app intacto (prog e Corpo de hoje)',(await p.evaluate(()=>localStorage.getItem('ascensao-prog')))===antes&&(await p.evaluate(()=>localStorage.getItem('ascensao-cfg')))!==null);
ok('D: volta para o aceite',await p.locator('#sdA').isVisible());
ok('console sem erro (adulto)',!errs.length,errs.join('|'));await ctx.close();
// ---- confirmação expira ----
const SEED={v:1,ok:{versao:1,data:'2026-12-01',a:true,b:true},peso:{},cint:{},sono:{},ref:{},prot:['','','',''],jan:{d:'23:00',a:'07:00'}};
({ctx,p,errs}=await open(ls({[K]:JSON.stringify(SEED)})));
await btn(p,'Ajustes do painel');await p.locator('#sdApaga').dispatchEvent('click');await p.clock.runFor(5600);await p.waitForTimeout(200);
ok('D: sem o 2º toque em 5 s, nada é apagado',(await sdv(p)).ok.a===true&&(await p.textContent('#sdApaga')).includes('Apagar tudo'));
ok('aceite de versão velha pede de novo',await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('ascensao-saude'));s.ok.versao=0;localStorage.setItem('ascensao-saude',JSON.stringify(s));return true;})&&(await p.reload(),await p.waitForTimeout(1200),await clean(p),await p.locator('#sdA').isVisible()));
await ctx.close();
// ---- E: Atalho antigo e novo (iPhone) ----
const imp=async(p,t)=>{if(!(await p.locator('#cpCola').count())){await p.evaluate(()=>navigator.clipboard.writeText('lixo')).catch(()=>{});await p.locator('#cpSaude').dispatchEvent('click');await p.waitForTimeout(300);}
  await p.fill('#cpCola',t);await p.locator('#cpCola').evaluate(i=>i.form.requestSubmit());await p.waitForTimeout(300);};
const SB=Object.assign({},SEED,{ok:{versao:1,data:'2026-12-01',a:true,b:false}});
({ctx,p,errs}=await open(ls({[K]:JSON.stringify(SB)}),{dev:devices['iPhone 13'],ctx:{permissions:['clipboard-read','clipboard-write']}}));
await imp(p,'ASC1|2026-12-07|p=5000|a=900');let c=await p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-prog-corpo')));
ok('E: linha antiga continua valendo',c&&c.dias['2026-12-07'].passos===5000);
await imp(p,'ASC1|2026-12-07|p=6000|a=1000|h=08:10|s=450|k=812');c=await p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-prog-corpo')));s=await sdv(p);
ok('E: linha nova aceita (passos 6000)',c&&c.dias['2026-12-07'].passos===6000,JSON.stringify(c&&c.dias));
ok('E: sem aceite (b), sono e peso do Saúde não entram',!s.sono['2026-12-07']&&!s.peso['2026-12-07']);
await ctx.close();
({ctx,p,errs}=await open(ls({[K]:JSON.stringify(SEED)}),{dev:devices['iPhone 13'],ctx:{permissions:['clipboard-read','clipboard-write']}}));
await imp(p,'ASC1|2026-12-07|p=6000|a=1000|h=08:10|s=450|k=812');s=await sdv(p);st=await prog(p);
ok('E: com (b), s=450 vira sono de 7h30 e k=812 vira 81,2 kg',s.sono['2026-12-07']&&s.sono['2026-12-07'].min===450&&s.peso['2026-12-07']===81.2,JSON.stringify([s.sono,s.peso]));
ok('E: XP do sono e da medida 1x',cnt(st,'sono:2026-12-07')===1&&cnt(st,'medida:2026-12-07')===1);
await salvar(p,'sdPeso','80');await imp(p,'ASC1|2026-12-07|p=6100|a=1000|s=300|k=700');s=await sdv(p);
ok('E: Saúde não sobrescreve registro do app (peso 80, sono 7h30)',s.peso['2026-12-07']===80&&s.sono['2026-12-07'].min===450);
await imp(p,'ASC1|2026-12-07|p=6100|a=1000|k=1|s=5');ok('E: lixo fora do formato não grava',(await sdv(p)).peso['2026-12-07']===80);
ok('console sem erro (iPhone)',!errs.length,errs.join('|'));await ctx.close();
// ---- menor de 14 não vê; 320 px; /comecar/ ----
const CFGk=Object.assign({},CFGa,{profile:{age:'kid'}});({ctx,p,errs}=await open(ls({'ascensao-cfg':JSON.stringify(CFGk)}),{cfg:CFGk}));
ok('menor de 14: painel escondido',await p.locator('#sdPanel').isHidden());await ctx.close();
({ctx,p,errs}=await open(ls({[K]:JSON.stringify(SEED)}),{ctx:{viewport:{width:320,height:700}}}));await btn(p,'Ajustes do painel');
ok('320 px sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=322),await p.evaluate(()=>document.documentElement.scrollWidth));
ok('alvos do painel com 44 px ou mais',await p.evaluate(()=>[...document.querySelectorAll('#sdPanel button,#sdPanel input:not([type=checkbox]),#sdPanel label.sdchk')].filter(e=>e.getClientRects().length).every(e=>e.getBoundingClientRect().height>=43.5)),
  await p.evaluate(()=>[...document.querySelectorAll('#sdPanel button,#sdPanel input')].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().height<43.5).map(e=>e.id||e.textContent).join(',')));
await ctx.close();
const lsU={'asc-u-cfg':JSON.stringify(CFGa),'asc-u-prog':JSON.stringify(PROG),'asc-u-season':'2','asc-u-tele':'{"asked":1}'};
({ctx,p,errs}=await open(lsU,{u:U+'comecar/'}));
ok('/comecar/: painel aparece',await p.locator('#sdPanel').isVisible());await p.locator('#sdA').check();await p.locator('#sdGo').click();await p.waitForTimeout(300);await salvar(p,'sdPeso','70');
ok('/comecar/: grava em asc-u-saude',(await sdv(p,'asc-u-saude')).peso['2026-12-07']===70&&!(await p.evaluate(()=>localStorage.getItem('asc-u-prog'))).includes('"peso"'));
ok('console sem erro (/comecar/)',!errs.length,errs.join('|'));await ctx.close();
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log((R.length-f.length)+'/'+R.length+' PASS');process.exit(f.length?1:0);})().catch(e=>{console.error(e);process.exit(1);});
