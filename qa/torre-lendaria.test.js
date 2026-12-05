// 🗼 Torre lendária (tools/torre.js, 02/12): cena da Torre, escada do decênio, Tesouro do próximo Guardião, Relicário (10 relíquias),
// fundos do cartão só da Torre (entram na ficha só para quem venceu), abertura do Guardião na luta e relíquia revelada na vitória.
// Nada novo no save: tudo sai de prog.arena.mk. Rode com: python3 -m http.server 8000 & node qa/torre-lendaria.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'18 a 29'},quests:[{id:'q1',title:'Treino de 20 min',xp:20,stat:'corpo',main:true}]};
const base=x=>Object.assign({log:{'2026-11-24':[{q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},rpg:{cls:{id:'guerreiro',style:'fant',name:'Guerreiro',stat:'corpo'},seen:{foco:1,vendas:1,mente:1,corpo:1}},simple:{off:'2026-11-01'}},x||{});
async function abre(b,prog,route,pre,vp){const ctx=await b.newContext({viewport:vp||{width:390,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));
  await p.clock.install({time:new Date('2026-11-26T15:00:00-03:00')});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,k])=>{localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');localStorage.setItem(k+'-tele','{"asked":1}');
    for(const x of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide','ascensao-news'])localStorage.setItem(x,'9');},[CFG,prog,pre]);
  await p.goto(U+route);await p.clock.runFor(3500);
  const drain=async()=>{for(let i=0;i<10;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal:not([hidden]):not(#clsModal) button, #levelup:not([hidden]) #luClose')].find(x=>x.getClientRects().length);if(m){m.click();return 1;}return 0;});if(!n)break;await p.clock.runFor(300);}};
  await drain();await p.evaluate(()=>{const t=document.querySelector('#tabbar [data-go="foco"]');if(t)t.click();});await p.clock.runFor(1800);await drain();
  await p.evaluate(()=>{const s=document.getElementById('arPanel');if(s&&s.classList.contains('fold')&&!s.classList.contains('open'))s.querySelector('.fhd').click();});await p.clock.runFor(400);return {ctx,p,errs};}
const st=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k+'-prog')),k);
(async()=>{const b=await chromium.launch();
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']]){
  // novo na Torre
  let {ctx,p,errs}=await abre(b,base(),route,pre);
  ok(tag+': cena com andar 1, rank E e Porão das Sombras',await p.evaluate(()=>{const h=document.querySelector('#arPanel .twhero');return !!h&&/RANK E/.test(h.textContent)&&/Porão das Sombras/i.test(h.textContent)&&h.querySelector('.twnum').textContent==='1';}));
  ok(tag+': barra dos 10 Guardiões dentro da cena',await p.locator('#arPanel .twhero .twbar i').count()===10);
  ok(tag+': escada 1 a 10, andar 1 aceso, Guardião no 10',await p.evaluate(()=>{const s=[...document.querySelectorAll('#arPanel .twst')];return s.length===10&&s[0].classList.contains('cur')&&s[9].classList.contains('guard')&&s[4].classList.contains('elite');}));
  ok(tag+': Tesouro do andar 10 com relíquia e título',await p.evaluate(()=>{const t=document.querySelector('#arPanel .twprize');return !!t&&/TESOURO DO ANDAR 10/.test(t.textContent)&&/Engrenagem do Golem/.test(t.textContent)&&/Saiu do Porão/.test(t.textContent)&&/SÓ NA TORRE/.test(t.textContent);}));
  ok(tag+': linha antiga "Próximo marco" continua no Tesouro',/Próximo marco: andar 10, título «\sSaiu do Porão\s»/.test(await p.textContent('#arPanel .twprize')));
  ok(tag+': cabeçalho recolhido já mostra o prêmio (🎁 andar 10)',/andar 1 de 100 · rank E · 🎁 andar 10/.test(await p.textContent('#arPanel .arhd')));
  ok(tag+': Relicário 0/10, todas em silhueta',await p.evaluate(()=>{const v=document.querySelector('#arPanel .twvault');return !!v&&/0\/10/.test(v.querySelector('.twvh').textContent)&&v.querySelectorAll('.twrel').length===10&&!v.querySelector('.twrel.own')&&v.querySelectorAll('.twrl.lock').length===10;}));
  ok(tag+': botão Lutar logo depois do inimigo (antes do Tesouro)',await p.evaluate(()=>{const g=document.getElementById('arGo'),t=document.querySelector('#arPanel .twprize');return !!(g&&t&&(g.compareDocumentPosition(t)&Node.DOCUMENT_POSITION_FOLLOWING));}));
  await p.evaluate(()=>document.querySelectorAll('#arPanel .twrel')[3].click());await p.clock.runFor(200);
  ok(tag+': tocar relíquia bloqueada diz qual Guardião vencer',/Vença o Vaelgor, o Adiador no andar 40/.test(await p.textContent('#arPanel .twvd')));
  ok(tag+': sem fundo da Torre na ficha de quem não venceu',(await p.evaluate(()=>twQA.bgs())).length===0);
  ok(tag+': console limpo (novo)',!errs.length,errs.join(' | '));await ctx.close();
  // recorde 37 (migração) + luta e vitória no Guardião 40
  ({ctx,p,errs}=await abre(b,base({arena:{fl:40,best:39,w:40,l:3,day:{}}}),route,pre));await p.clock.runFor(1500);
  ok(tag+': quem já venceu 10, 20 e 30 ganha as 3 relíquias na hora',JSON.stringify(await p.evaluate(()=>twQA.relics()))==='[10,20,30]');
  ok(tag+': fundo « Névoa do Eco » (andar 20) entra na ficha',JSON.stringify(await p.evaluate(()=>twQA.bgs()))==='["tw_b_eco"]');
  ok(tag+': pose da Torre do andar 30 entra no botão Pose',JSON.stringify(await p.evaluate(()=>twQA.poses()))==='["👁️ Eu vi."]');
  ok(tag+': Relicário 3/10 com 3 acesas',await p.evaluate(()=>/3\/10/.test(document.querySelector('#arPanel .twvh').textContent)&&document.querySelectorAll('#arPanel .twrel.own').length===3));
  await p.evaluate(()=>document.querySelectorAll('#arPanel .twrel')[2].click());await p.clock.runFor(200);
  ok(tag+': relíquia conquistada mostra a lenda',/Olho da Quimera/.test(await p.textContent('#arPanel .twvd'))&&/Escolhe uma e termina/.test(await p.textContent('#arPanel .twvd')));
  await p.evaluate(()=>document.getElementById('arGo').click());await p.clock.runFor(300);
  ok(tag+': luta do Guardião abre com a apresentação',await p.evaluate(()=>{const i=document.querySelector('#arModal .twintro');return !!i&&/GUARDIÃO DO ANDAR 40/.test(i.textContent)&&getComputedStyle(i).pointerEvents==='none';}));
  ok(tag+': prêmio em jogo na tela da luta',/Se vencer: relíquia « Ampulheta de Vaelgor »/.test(await p.textContent('#arModal')));
  await p.clock.runFor(3000);ok(tag+': apresentação some sozinha',await p.locator('#arModal .twintro').count()===0);
  await p.evaluate(()=>twQA.win());await p.clock.runFor(1500);
  ok(tag+': vitória revela a relíquia',/RELÍQUIA OBTIDA · ÉPICO/.test(await p.textContent('#arModal .twreveal'))&&/Ampulheta de Vaelgor/.test(await p.textContent('#arModal .twreveal')));
  let s=await st(p,pre);
  ok(tag+': marco 40 salvo, título e fundo do 40',!!s.arena.mk['40']&&s.chest.titles.some(t=>t.id==='tw_vento')&&JSON.stringify(await p.evaluate(()=>twQA.bgs()))==='["tw_b_eco","tw_b_vento"]');
  ok(tag+': save da Torre só com fl, best, w, l, day, mk (+ Engrenagem: gear, eq)',/^best,day,(eq,)?fl,(gear,)?l,mk,w$/.test(Object.keys(s.arena).sort().join()),Object.keys(s.arena).join());
  ok(tag+': Tesouro do 50 mostra a pose como prêmio',/POSE|Pose/.test(await p.textContent('#arPanel .twprize'))&&/Meio caminho, zero volta/.test(await p.textContent('#arPanel .twprize')));
  await p.evaluate(()=>{document.querySelector('#arModal .arres .ghost, #arModal .arres button:last-child').click();});await p.clock.runFor(400);
  // ficha: o fundo da Torre aparece e dá para usar
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="hoje"]').click());await p.clock.runFor(600);
  await p.evaluate(()=>{const t=document.getElementById('hrTog');if(t&&t.getAttribute('aria-expanded')!=='true')t.click();});await p.clock.runFor(500);
  const chip=await p.evaluate(()=>{const b=[...document.querySelectorAll('.hrbgc')].find(x=>/Vento da Escadaria/.test(x.textContent));if(!b)return 'sem chip';if(b.classList.contains('lock'))return 'travado';b.click();return 'ok';});
  await p.clock.runFor(400);s=await st(p,pre);
  ok(tag+': fundo da Torre na ficha e em uso',chip==='ok'&&s.hero&&s.hero.bg==='tw_b_vento',chip+' '+JSON.stringify(s.hero));
  await p.evaluate(()=>document.querySelector('#tabbar [data-go="foco"]').click());await p.clock.runFor(500);
  const fx=await p.evaluate(()=>{const w=document.getElementById('heroAv');if(!w)return 'sem avatar';const s=document.createElement('span');s.className='hrsay';s.textContent='👁️ Eu vi.';w.append(s);const r=twQA.fx();const ok=r&&!!w.querySelector('.twring')&&s.classList.contains('twpose');s.remove();return ok?'ok':'falhou';});
  ok(tag+': pose da Torre ganha cor do rank e anel de energia',fx==='ok',fx);
  const pz=await p.evaluate(async()=>{const b=[...document.querySelectorAll('#hrBox button')].find(x=>/Pose/.test(x.textContent));if(!b)return 'sem botão';b.click();return 'ok';});await p.clock.runFor(700);
  ok(tag+': botão Pose continua funcionando (balão aparece)',pz==='ok'&&await p.evaluate(()=>!!document.querySelector('#heroAv .hrsay')),pz);
  ok(tag+': moldura da Torre bloqueada na Coleção diz o andar',await p.evaluate(()=>{return [...document.querySelectorAll('#bxCol .bxfr')].some(x=>x.textContent==='🗼 andar 50')&&![...document.querySelectorAll('#bxCol .bxfr')].some(x=>/torre itens/.test(x.textContent));}));
  await p.setViewportSize({width:320,height:700});await p.clock.runFor(300);await p.waitForTimeout(1500);
  const ov=await p.evaluate(()=>{const a=document.getElementById('arPanel'),r=a.getBoundingClientRect();return 'arPanel L'+Math.round(r.left)+' W'+Math.round(r.width)+' anim:'+getComputedStyle(a).animationName+' tf:'+getComputedStyle(a).transform+' sw:'+document.documentElement.scrollWidth;});
  ok(tag+': 320 px sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),ov);
  ok(tag+': console limpo (luta)',!errs.length,errs.join(' | '));await ctx.close();
  // topo
  ({ctx,p,errs}=await abre(b,base({arena:{fl:101,best:100,w:120,l:9,day:{}}}),route,pre));await p.clock.runFor(1500);
  ok(tag+': topo: 10 relíquias e 5 fundos',(await p.evaluate(()=>twQA.relics())).length===10&&(await p.evaluate(()=>twQA.bgs())).length===5);
  ok(tag+': topo: Andares do Infinito e o próximo Tesouro é o do andar 150',await p.evaluate(()=>/Andares do Infinito/i.test(document.querySelector('#arPanel .twhero').textContent)&&/TESOURO DO ANDAR 150/.test(document.getElementById('arPanel').textContent)&&/Topo alcançado/.test(document.getElementById('arPanel').textContent)));
  ok(tag+': Infinito: Guardião do 110 sem coroa de prêmio (não tem tesouro)',await p.evaluate(()=>{const s=[...document.querySelectorAll('#arPanel .twst')];return s.length===10&&s[9].querySelector('i').textContent==='⚔️';}));
  ok(tag+': console limpo (topo)',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1)});
