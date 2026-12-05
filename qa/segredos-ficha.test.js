// Ficha do segredo (05/12, pedido do JV): tocar num segredo desbloqueado mostra como foi desvendado, quando, a pista e o título.
// Rode com: python3 -m http.server 8000 & node qa/segredos-ficha.test.js
const {chromium,devices}=require('playwright');const SP=process.env.SHOTS||require('os').tmpdir()+'/';const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>{R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));};
const CFG={version:3,name:'Teste',startDate:'2026-11-01',quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true},{id:'q2',title:'Treinar',xp:20,stat:'corpo',main:true}]};
const PROG={log:{"2026-12-01":[{q:"q1",kind:"full",xp:10,stat:"mente",bonus:0,t:"x"}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},
  sec:{s_larica:"2026-11-20",s_cutuca:"2026-12-01"},secT:{s_cutuca:"2026-12-01T21:07:00"},rpg:{cls:{id:"mago",style:"fant",name:"Mago"}}};
async function clear(p){for(let i=0;i<8;i++){const m=p.locator('.sysmodal:not(.seczen):not(.secsheet) button.go');if(await m.count()&&await m.first().isVisible()){await m.first().dispatchEvent('click');await p.waitForTimeout(80);continue;}
  if(await p.locator('#levelup').isVisible().catch(()=>false)){await p.locator('#luClose').click().catch(()=>{});continue;}break;}}
(async()=>{const b=await chromium.launch();
for(const [nome,opt,pre,url] of [['iPhone SE raiz',devices['iPhone SE'],'ascensao',U],['iPhone 13 comecar',devices['iPhone 13'],'asc-u','comecar/'],['Pixel 7 raiz',devices['Pixel 7'],'ascensao',U]]){
  const ctx=await b.newContext({...opt});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.clock.install({time:new Date('2026-12-05T10:00:00')});
  await p.goto(U+'qa/');await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre==='ascensao'?'ascensao-season':'asc-u-season','2');localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));
    if(pre==='asc-u'){localStorage.setItem('asc-u-intro','1');}},[CFG,PROG,pre]);
  await p.goto(url.startsWith('http')?url:U+url);await p.waitForTimeout(1200);await clear(p);
  if(!(await p.locator('#secPanel').count())){ok(nome+': painel Segredos existe',false);await ctx.close();continue;}
  await p.click('#tabbar [data-go="prog"]');await p.waitForTimeout(300);
  await p.evaluate(()=>{const f=document.getElementById('secPanel');if(f&&f.classList.contains('fold')&&!f.classList.contains('open')){const h=f.querySelector('.fhd');h&&h.click();}});await p.waitForTimeout(200);
  ok(nome+': desbloqueados primeiro',await p.locator('#secList .secb').first().evaluate(e=>e.classList.contains('on'))&&await p.locator('#secList .secb').nth(1).evaluate(e=>e.classList.contains('on')));const lock=p.locator('#secList .secb:not(.on)').first();ok(nome+': trancado segue só com a pista',await lock.isDisabled()&&/\?\?\?/.test(await lock.textContent()));
  const cut=p.locator('#secList .secb.on',{hasText:'Cutucar'});ok(nome+': badge convida a ver',(await cut.textContent()).includes('Como desvendou ›'));
  await cut.scrollIntoViewIfNeeded();await cut.click();await p.waitForTimeout(400);
  const sh=p.locator('#secSheet');ok(nome+': ficha abre',await sh.isVisible());
  const t=await sh.innerText();
  ok(nome+': diz o que fez',/10 vezes no seu rank/.test(t),t.slice(0,200));
  ok(nome+': data e hora',t.includes('01/12/2026 às 21h07'),t);
  ok(nome+': pista original',t.includes('cócegas'));ok(nome+': título e XP',t.includes('Cutucador Oficial')&&t.includes('+10 XP'));
  const card=await sh.locator('.card').boundingBox();const vw=await p.evaluate(()=>innerWidth);
  ok(nome+': cabe na largura',card.x>=0&&card.x+card.width<=vw+0.5,JSON.stringify(card)+' vw '+vw);
  ok(nome+': sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.waitForTimeout(700);await p.screenshot({path:SP+'ficha-'+nome.replace(/ /g,'-')+'.png'});
  await p.click('#ssEq');await p.waitForTimeout(300);
  ok(nome+': usar título fecha e equipa',await sh.isHidden()&&await p.evaluate(pre=>JSON.parse(localStorage.getItem(pre+'-prog')).secTitle,pre)==='s_cutuca');
  const lar=p.locator('#secList .secb.on',{hasText:'Larica'});await lar.click();await p.waitForTimeout(300);
  const t2=await sh.innerText();ok(nome+': segredo antigo mostra só a data',t2.includes('20/11/2026')&&!/20\/11\/2026 às/.test(t2));
  ok(nome+': código explicado',t2.includes('«larica»'));
  await p.keyboard.press('Escape');await p.waitForTimeout(200);ok(nome+': Esc fecha',await sh.isHidden());
  ok(nome+': console sem erros',errs.length===0,errs.join(' | '));await ctx.close();}
// novo desbloqueio grava a hora
{const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();await p.clock.install({time:new Date('2026-12-05T10:00:00')});
  await p.goto(U+'qa/');await p.evaluate(([c,o])=>{localStorage.setItem('ascensao-season','2');localStorage.setItem('ascensao-cfg',JSON.stringify(c));localStorage.setItem('ascensao-prog',JSON.stringify(o));},[CFG,{...PROG,sec:{},secT:{}}]);
  await p.goto(U);await p.waitForTimeout(1200);await clear(p);
  await p.click('#tabbar [data-go="mais"]');await p.evaluate(()=>{const s=document.getElementById('secCode');const f=s&&s.closest('.panel.fold');if(f&&!f.classList.contains('open'))f.querySelector('.fhd').click();});
  await p.fill('#secCode','deboa');await p.press('#secCode','Enter');await p.waitForTimeout(300);
  const st=await p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-prog')));ok('novo desbloqueio grava hora (secT)',!!(st.secT&&st.secT.s_deboa),JSON.stringify(st.secT));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(f?f+' FALHAS':'TUDO OK ('+R.length+')');process.exit(f?1:0);})();
