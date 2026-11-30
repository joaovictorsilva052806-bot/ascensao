// Teste dos Segredos (Playwright). Rode com: python3 -m http.server 8000 & node qa/segredos.test.js
const {chromium}=require('playwright');const SP=require('os').tmpdir()+'/';const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>{R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));};
const CFG={version:3,name:'Teste',startDate:'2026-11-01',quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true},{id:'q2',title:'Treinar',xp:20,stat:'corpo',main:true,minTitle:'10 min'},{id:'q3',title:'Água',xp:5,stat:'corpo'}]};
const base=()=>({log:{"2026-11-20":[{q:"q1",kind:"full",xp:10,stat:"foco",bonus:0,t:"x"}],"2026-11-25":[{q:"checkin:ok",kind:"full",xp:0,bonus:0,t:"x"}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[{v:5}],rest:{},ach:{a_first:"2026-11-20"},rpg:{cls:{id:"mago",style:"fant",name:"Mago"}},foo:"campo-antigo"});
const LS=(p,k='ascensao-prog')=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'{}'),k);
const sec=async(p,k)=>((await LS(p,k)).sec)||{};
async function seed(p,o,pre='ascensao'){const back=p.url();await p.goto(new URL('/privacidade/',back).href); /* semeia fora do app: o save() da página viva não regrava por cima */await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));},[CFG,o,pre]);await p.goto(back);await p.waitForTimeout(1000);await clear(p);}
// grava o save numa página sem o app (lista de qa/) e só então abre o app: o app não salva por cima (temporada já marcada)
async function seedFirst(p,o,pre='ascensao'){await p.goto(U+'qa/');await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre==='ascensao'?'ascensao-season':'asc-u-season','2');localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));},[CFG,o,pre]);await p.goto(U);await p.waitForTimeout(1000);await clear(p);}
async function clear(p){for(let i=0;i<8;i++){const m=p.locator('.sysmodal:not(.seczen) button.go');if(await m.count()){await m.first().dispatchEvent('click');await p.waitForTimeout(80);continue;}if(await p.locator('#levelup').isVisible()){await p.locator('#luClose').dispatchEvent('click');continue;}break;}}
const abre=async(p,sel)=>{await p.evaluate(sel=>{const s=document.querySelector(sel);const f=s&&s.closest('.panel.fold');if(f&&!f.classList.contains('open')){const h=f.querySelector('.fhd');h&&h.click();}},sel);await p.waitForTimeout(80);};
const modal=async p=>{const h=p.locator('.sysmodal:not(.seczen) h3').last();return (await h.count())?await h.textContent():'';};
const tap=async(p,id)=>{await p.locator('#quests .quest[data-q="'+id+'"] button.go').dispatchEvent('click');await p.waitForTimeout(80);};
(async()=>{const b=await chromium.launch();
async function page(opts={},time){const ctx=await b.newContext({viewport:{width:390,height:844},...opts});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});if(time)await p.clock.install({time});return {ctx,p,errs};}
let {ctx,p,errs}=await page({},new Date('2026-11-25T14:00:00'));
await p.goto(U);await seed(p,base());
ok('root: painel Segredos existe',await p.locator('#secPanel').count()===1);
ok('root: 0 / 26',(await p.textContent('#secCount')).trim()==='0 / 26',await p.textContent('#secCount'));
await p.click('#tabbar [data-go="mais"]');await abre(p,'#secCode');await p.fill('#secCode','  LÁRICA ');await p.press('#secCode','Enter');await p.waitForTimeout(400);
ok('código "LÁRICA" (maiúscula/acento) revela',(await modal(p)).includes('Larica'),await p.textContent('#secOut'));
await p.screenshot({path:SP+'reveal.png'});
await p.click('.sysmodal button.go');await p.click('#tabbar [data-go="hoje"]');
ok('título em uso no topo',(await p.textContent('#secTitle')).includes('Caçador de Lanches'));
await p.screenshot({path:SP+'titulo.png'});
await p.reload();await p.waitForTimeout(900);await clear(p);
let st=await LS(p);
ok('persistiu prog.sec e secTitle',st.sec&&st.sec.s_larica&&st.secTitle==='s_larica');
ok('campos antigos intactos',st.foo==='campo-antigo'&&st.money[0].v===5&&st.ach.a_first&&st.log["2026-11-20"][0].q==='q1'&&st.rpg.cls.id==='mago');
await p.click('#tabbar [data-go="mais"]');await abre(p,'#secCode');await p.fill('#secCode','larica');await p.press('#secCode','Enter');
ok('código repetido não dá XP de novo',(await p.textContent('#secOut')).includes('já usado'));
await p.fill('#secCode','banana');await p.press('#secCode','Enter');ok('código desconhecido responde',(await p.textContent('#secOut')).includes('desconhecido'));
await p.fill('#secCode','420');await p.press('#secCode','Enter');ok('código 420 dá pista',(await p.textContent('#secOut')).includes('hora marcada'));
await p.click('#tabbar [data-go="hoje"]');for(let i=0;i<10;i++)await p.click('#rank',{delay:10,force:true});await p.waitForTimeout(300);
ok('cutucar rank 10x',(await modal(p)).includes('Cutucar'));await clear(p);
console.log('TOP',await p.evaluate(()=>{const r=document.getElementById('clock').getBoundingClientRect();const e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e&&(e.id||e.className)+' '+r.x+','+r.y;}));for(let i=0;i<7;i++)await p.click('#clock',{force:true});await p.waitForTimeout(200);ok('tocar relógio 7x',!!(await sec(p)).s_tempo,await modal(p)+JSON.stringify(await sec(p)));await clear(p);
{await p.locator('#rank').scrollIntoViewIfNeeded();await p.waitForTimeout(100);const bb=await p.locator('#rank').boundingBox();await p.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2);}await p.mouse.down();await p.clock.runFor(1100);await p.mouse.up();
ok('segurar rank abre Modo Zen',await p.isVisible('#secZen'));await p.clock.runFor(2000);await p.screenshot({path:SP+'zen.png'});
await p.clock.runFor(30000);await p.waitForTimeout(200);ok('zen completo libera segredo',(await modal(p)).includes('Modo Zen')&&await p.locator('#secZen').isHidden());await clear(p);
for(let i=0;i<6;i++){await tap(p,'q1');}await p.waitForTimeout(200);
ok('indeciso (marcar/desmarcar 6x)',!!(await sec(p)).s_indeciso);await clear(p);
st=await LS(p);const se=Object.values(st.log).flat().filter(e=>String(e.q).startsWith('ach:s_'));
ok('XP dos segredos entra como ach:',se.length===Object.keys(st.sec).length,se.length);ok('spam da mesma quest não vira speedrun',!st.sec.s_speed);
await p.click('#tabbar [data-go="prog"]');await p.screenshot({path:SP+'painel.png',fullPage:false});await p.locator('#secPanel').screenshot({path:SP+'painel.png'});
ok('root: console sem erros',errs.length===0,errs.join(' | '));await ctx.close();
// 16:20 + fênix (volta após 5 dias)
({ctx,p,errs}=await page({},new Date('2026-11-25T16:20:05')));await p.goto(U);await seed(p,base());
ok('16:20 libera Hora do Zen',!!(await sec(p)).s_420);
await tap(p,'q1');await p.waitForTimeout(300);ok('fênix: volta após 5 dias fora',!!(await sec(p)).s_fenix);
ok('relógio: console sem erros',errs.length===0,errs.join(' | '));await ctx.close();
// madrugada; aurora; virar o dia
({ctx,p,errs}=await page({},new Date('2026-11-25T03:10:00')));await p.goto(U);const b2=base();b2.log["2026-11-24"]=[{q:"q1",kind:"full",xp:10,bonus:0,t:"x"}];await seed(p,b2);
await tap(p,'q1');ok('coruja às 3h',!!(await sec(p)).s_coruja);ok('sem fênix se jogou ontem',!(await sec(p)).s_fenix);await clear(p);
await p.clock.setSystemTime(new Date('2026-11-26T05:40:00'));await p.clock.runFor(21000);await p.waitForTimeout(300);await clear(p);
await tap(p,'q2');ok('aurora às 5h40 do dia seguinte',!!(await sec(p)).s_aurora);await clear(p);
ok('madrugada: console sem erros',errs.length===0,errs.join(' | '));await ctx.close();
// speedrun
({ctx,p,errs}=await page({},new Date('2026-11-25T10:00:00')));await p.goto(U);await seed(p,b2);
await tap(p,'q1');await tap(p,'q2');await tap(p,'q3');await p.waitForTimeout(200);ok('speedrun: 3 quests em <1 min',!!(await sec(p)).s_speed);await ctx.close();
// datas
({ctx,p,errs}=await page({},new Date('2027-04-20T10:00:00')));await p.goto(U);await seed(p,b2);ok('20/04 libera Feriado do Zen',!!(await sec(p)).s_2004);await ctx.close();
({ctx,p,errs}=await page({},new Date('2026-11-13T10:00:00')));await p.goto(U);await seed(p,b2);ok('sexta 13 libera',!!(await sec(p)).s_sexta13);await ctx.close();
({ctx,p,errs}=await page({},new Date('2026-11-25T23:11:10')));await p.goto(U);await seed(p,b2);ok('23:11 libera 11:11',!!(await sec(p)).s_1111);await ctx.close();
({ctx,p,errs}=await page({},new Date('2026-11-26T00:02:00')));await p.goto(U);await seed(p,b2);ok('meia-noite libera Ficha Limpa',!!(await sec(p)).s_meia);await ctx.close();
// piscadelas de cultura pop (8 novos)
({ctx,p,errs}=await page({},new Date('2026-11-25T09:45:05')));await seedFirst(p,b2);ok('9h45 libera Plataforma Escondida',!!(await sec(p)).s_plat);ok('9h45: XP como ach:s_plat',Object.values(await LS(p).then(s=>s.log)).flat().some(e=>e.q==='ach:s_plat'));await ctx.close();
({ctx,p,errs}=await page({},new Date('2026-11-25T15:14:02')));await seedFirst(p,b2);ok('15:14 libera Hora do Pi',!!(await sec(p)).s_pi);await ctx.close();
({ctx,p,errs}=await page({},new Date('2027-05-04T10:00:00')));await seedFirst(p,b2);ok('04/05 libera Galáxia Distante',!!(await sec(p)).s_maio4);await ctx.close();
({ctx,p,errs}=await page({},new Date('2026-11-25T10:00:00')));
{const o=base();o.log={};for(let i=1;i<=11;i++)o.log['2026-11-'+String(i).padStart(2,'0')]=[{q:'q1',kind:'full',xp:10,bonus:0,t:'x'}];o.log['2026-11-24']=[{q:'q1',kind:'full',xp:10,bonus:0,t:'x'}];await seedFirst(p,o);}
ok('11 dias jogados liberam A Carta Chegou',!!(await sec(p)).s_carta);ok('carta: título raro certo',(await p.textContent('#secList')).includes('Sobrevivente do 11º Dia'));await ctx.close();
({ctx,p,errs}=await page({},new Date('2026-11-25T10:00:00')));
{const o=base();o.log['2026-11-24']=Array.from({length:40},()=>({q:'q1',kind:'min',xp:5,bonus:0,t:'x'}));await seedFirst(p,o);}
ok('41 quests: ainda não',!(await sec(p)).s_42);
await p.click('#tabbar [data-go="mais"]');await abre(p,'#secCode');await p.fill('#secCode','42');await p.press('#secCode','Enter');ok('código 42 mostra quanto falta',(await p.textContent('#secOut')).includes('Faltam 1'),await p.textContent('#secOut'));
await p.fill('#secCode','9000');await p.press('#secCode','Enter');ok('código 9000 mostra o medidor',(await p.textContent('#secOut')).includes('Medidor:'));
await p.fill('#secCode','Coelho Branco');await p.press('#secCode','Enter');await p.waitForTimeout(300);ok('código "Coelho Branco" revela Toca do Coelho',(await modal(p)).includes('Toca do Coelho'));await clear(p);
await p.click('#tabbar [data-go="hoje"]');await tap(p,'q1');await p.waitForTimeout(300);ok('42ª quest libera A Resposta',!!(await sec(p)).s_42);await clear(p);
ok('pop: console sem erros',errs.length===0,errs.join(' | '));await ctx.close();
({ctx,p,errs}=await page({viewport:{width:1280,height:800}},new Date('2026-11-25T10:00:00')));
{const o=base();o.log['2026-11-19']=[{q:'q1',kind:'full',xp:9500,bonus:0,t:'x'}];o.log['2026-11-24']=[{q:'q1',kind:'full',xp:10,bonus:0,t:'x'}];await seedFirst(p,o);}
ok('mais de 9000 XP libera Medidor Estourou',!!(await sec(p)).s_9000);await clear(p);
for(const k of ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'])await p.keyboard.press(k);await p.waitForTimeout(300);
ok('desktop: sequência clássica no teclado libera',!!(await sec(p)).s_classico);await clear(p);
await p.click('#tabbar [data-go="prog"]');await abre(p,'#secList');await p.locator('#secPanel').screenshot({path:SP+'pop-desktop.png'});
ok('teclado: console sem erros',errs.length===0,errs.join(' | '));await ctx.close();
// save antigo com os 17 de antes: nada some
({ctx,p,errs}=await page({},new Date('2026-11-25T10:00:00')));
{const o=base();o.log['2026-11-24']=[{q:'q1',kind:'full',xp:10,bonus:0,t:'x'}];o.sec={s_larica:'2026-11-01',s_zen:'2026-11-02'};o.secTitle='s_zen';await seedFirst(p,o);}
st=await LS(p);ok('migração: segredos e título antigos intactos',st.sec.s_larica==='2026-11-01'&&st.sec.s_zen==='2026-11-02'&&st.secTitle==='s_zen'&&st.foo==='campo-antigo');
ok('migração: contador 2 / 26',(await p.textContent('#secCount')).trim()==='2 / 26',await p.textContent('#secCount'));
await p.click('#tabbar [data-go="prog"]');await abre(p,'#secList');await p.locator('#secPanel').screenshot({path:SP+'pop-celular.png'});
ok('migração: console sem erros',errs.length===0,errs.join(' | '));await ctx.close();
// reduce-motion
({ctx,p,errs}=await page({reducedMotion:'reduce'}));await p.goto(U);await seed(p,b2);
await p.click('#tabbar [data-go="mais"]');await abre(p,'#secCode');await p.fill('#secCode','deboa');await p.press('#secCode','Enter');await p.waitForTimeout(200);
ok('reduce-motion: revelação sem animação',await p.evaluate(()=>getComputedStyle(document.querySelector('.sysmodal .card')).animationName==='none'));await clear(p);
await p.fill('#secCode','modozen');await p.press('#secCode','Enter');await p.waitForTimeout(1300);
ok('reduce-motion: zen sem movimento',await p.evaluate(()=>{const s=getComputedStyle(document.getElementById('zenDot'));return s.transform==='none'&&(s.transitionDuration==='0s');}));
await p.click('#zenExit');ok('zen: botão Sair fecha',await p.locator('#secZen').isHidden());
ok('reduce: console sem erros',errs.length===0,errs.join(' | '));await ctx.close();
// /comecar/: bloqueado no onboarding; funciona com perfil
({ctx,p,errs}=await page());await p.goto(U+'comecar/');await p.waitForTimeout(900);
for(let i=0;i<8;i++)await p.click('#clock',{force:true});ok('comecar: nada dispara durante o onboarding',!(await sec(p,'asc-u-prog')).s_tempo);
await seed(p,b2,'asc-u');await p.click('#tabbar [data-go="mais"]');await abre(p,'#secCode');await p.fill('#secCode','naodesisto');await p.press('#secCode','Enter');await p.waitForTimeout(300);
ok('comecar: código funciona com perfil',(await modal(p)).includes('Inquebrável')&&!!(await sec(p,'asc-u-prog')).s_naodesisto);
ok('comecar: console sem erros',errs.length===0,errs.join(' | '));await ctx.close();
// desktop + convite
({ctx,p,errs}=await page({viewport:{width:1280,height:800}}));await p.goto(U);await seed(p,b2);await p.click('#tabbar [data-go="prog"]');await p.screenshot({path:SP+'desktop.png'});
await p.goto(U+'convite/');await p.waitForTimeout(500);await p.goto(U+'comecar/');await p.waitForTimeout(500);ok('desktop: /, /comecar/, /convite/ sem erros',errs.length===0,errs.join(' | '));await ctx.close();
// offline
({ctx,p,errs}=await page());await p.goto(U);await p.waitForTimeout(500);
// o app só registra o SW em https; no localhost registra à mão o mesmo sw.js
await p.evaluate(async()=>{await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;});await p.waitForTimeout(800);await p.reload();await p.waitForTimeout(800);await ctx.setOffline(true);await p.reload();await p.waitForTimeout(800);
ok('offline: abre do cache com Segredos',await p.locator('#secPanel').count()===1);await ctx.close();
await b.close();console.log(R.join('\n'));console.log(R.filter(r=>r.startsWith('PASS')).length+'/'+R.length);if(R.some(r=>r.startsWith('FAIL')))process.exitCode=1;})();
