// ⚔️ Torre 2.0 (tools/torre2.js): Guardião anuncia o próximo movimento (leitura), fase 2 com alerta do Sistema e falas,
// Engrenagem única (peça forjada da luta, com nome/inscrição/selo), peças "da memória" para quem já tinha marcos,
// farol secreto (7 toques), bônus só na Torre e prêmio dos Andares do Infinito (a cada 50).
// Rode com: python3 -m http.server 8000 & node qa/torre-luta.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste Silva',startDate:'2026-11-01',profile:{age:'18 a 29'},quests:[{id:'q1',title:'Treino de 20 min',xp:20,stat:'corpo',main:true}]};
const base=(x,xp)=>Object.assign({log:{'2026-11-24':[{q:'q1',kind:'full',xp:xp||20,stat:'corpo',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},rpg:{cls:{id:'guerreiro',style:'fant',name:'Guerreiro',stat:'corpo'},seen:{foco:1,vendas:1,mente:1,corpo:1}},simple:{off:'2026-11-01'},rank:{nick:'Lyra'}},x||{});
async function abre(b,prog,route,pre){const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));
  await p.clock.install({time:new Date('2026-11-26T15:00:00-03:00')});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,k])=>{localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');localStorage.setItem(k+'-tele','{"asked":1}');
    for(const x of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide','ascensao-news'])localStorage.setItem(x,'9');},[CFG,prog,pre]);
  await p.goto(U+route);await p.clock.runFor(3500);
  const drain=async()=>{for(let i=0;i<10;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal:not([hidden]):not(#clsModal) button, #levelup:not([hidden]) #luClose')].find(x=>x.getClientRects().length);if(m){m.click();return 1;}return 0;});if(!n)break;await p.clock.runFor(300);}};
  await drain();await p.evaluate(()=>document.querySelector('#tabbar [data-go="prog"]').click());await p.clock.runFor(2500);await drain();
  await p.evaluate(()=>{const s=document.getElementById('arPanel');if(s&&s.classList.contains('fold')&&!s.classList.contains('open'))s.querySelector('.fhd').click();});await p.clock.runFor(400);return {ctx,p,errs,drain};}
const st=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k+'-prog')),k);
const mkTo=n=>{const m={};for(let k=5;k<=n;k+=5)m[k]='2026-11-'+String(Math.min(25,Math.ceil(k/5))).padStart(2,'0');return m;};
(async()=>{const b=await chromium.launch();
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']]){
  // andar 10: Guardião com dica (até o 20)
  let {ctx,p,errs}=await abre(b,base({arena:{fl:10,best:9,w:9,l:0,day:{}}},700),route,pre);
  ok(tag+': no nível (rec. 4, você 4): sem pressão do Véu',await p.evaluate(()=>{const l=twQA2.lvl(10);return l.rec===4&&l.me===4&&l.gap===0&&/Nível recomendado 4/.test(document.querySelector('#arPanel .twlvl').textContent)&&document.querySelector('#arPanel .twlvl').classList.contains('ok');}),await p.evaluate(()=>JSON.stringify(twQA2.lvl(10))));
  await p.evaluate(()=>document.getElementById('arGo').click());await p.clock.runFor(3000);
  ok(tag+': Guardião anuncia o próximo movimento',await p.evaluate(()=>!!document.querySelector('#arModal #twInt')&&/PRÓXIMO:/.test(document.getElementById('twInt').textContent)));
  await p.evaluate(()=>twQA2.set('heavy'));
  ok(tag+': até o andar 20 o Sistema dá a dica',/Postura segura o golpe/.test(await p.textContent('#twInt')));
  const hp0=await p.evaluate(()=>arQA.battle().hp);
  await p.evaluate(()=>document.querySelector('#arActs [data-k="d"]').click());await p.clock.runFor(2600);
  ok(tag+': Postura contra Golpe pesado: sem dano e contra-ataque em dobro',/Você leu o GOLPE PESADO/.test(await p.textContent('#arRoll'))&&(await p.evaluate(()=>arQA.battle().hp))===hp0,await p.textContent('#arRoll'));
  ok(tag+': leitura certa contada (1/1)',await p.evaluate(()=>{const t=twQA2.tw();return t.r===1&&t.o===1;}));
  // maldição + Cura com vida cheia: Cura fica liberada e purifica
  await p.evaluate(()=>twQA2.set('curse'));
  ok(tag+': Cura liberada contra a maldição mesmo com vida cheia',await p.evaluate(()=>!document.querySelector('#arActs [data-k="c"]').disabled));
  await p.evaluate(()=>document.querySelector('#arActs [data-k="c"]').click());await p.clock.runFor(2600);
  ok(tag+': Cura purifica: a maldição não pega',await p.evaluate(()=>twQA2.tw().curse===0)&&/purificad|não pegou/i.test(await p.textContent('#arModal')),await p.textContent('#arRoll'));
  // escudo + Arcano com d20 alto: dano extra
  await p.evaluate(()=>{twQA2.hp(arQA.foe(10).hp);twQA2.set('shield');window.__r=Math.random;Math.random=()=>0.8;});
  await p.evaluate(()=>document.querySelector('#arActs [data-k="a"]').click());await p.clock.runFor(300);
  ok(tag+': Arcano atravessa o escudo (+50%)',/atravessou o escudo/.test(await p.textContent('#arRoll')),await p.textContent('#arRoll'));
  await p.clock.runFor(2600);await p.evaluate(()=>{Math.random=window.__r;});
  // fase 2
  ok(tag+': Guardião ainda de pé antes da fase 2',await p.evaluate(()=>!!document.querySelector('#arActs [data-k="g"]')));
  const f2=await p.evaluate(()=>{const h=arQA.foe(10).hp;twQA2.hp(Math.floor(h/2)+1);twQA2.set('heavy');return h;});
  await p.evaluate(()=>{Math.random=()=>0.8;document.querySelector('#arActs [data-k="g"]').click();});await p.clock.runFor(300);
  ok(tag+': abaixo de 50% vem a FASE 2 com alerta do Sistema e fala nova',await p.evaluate(()=>document.getElementById('arModal').classList.contains('twp2')&&!!document.querySelector('#arModal .twalert')&&/FASE 2/.test(document.querySelector('#arModal .twalert').textContent)&&/Notificação nova/.test(document.querySelector('#arModal .arsay').textContent)),String(f2));
  await p.clock.runFor(3000);await p.evaluate(()=>{Math.random=window.__r;});
  // vitória: última fala, placar de leituras e peça forjada
  await p.evaluate(()=>twQA.win());await p.clock.runFor(1500);
  const res=await p.textContent('#arModal .arres');
  ok(tag+': Guardião diz a última fala',/a tela apagou/.test(res),res);
  ok(tag+': placar de leituras no resultado',/Leituras certas: \d de \d/.test(res),res);
  ok(tag+': peça forjada com o nome do jogador',/PEÇA FORJADA · ÚNICA/.test(res)&&/de Lyra/.test(res),res);
  let s=await st(p,pre);const g=(s.arena.gear||[]).find(x=>x.fl===10);
  ok(tag+': peça salva (arma do andar 10, com turnos e leituras, equipada)',!!g&&g.s==='w'&&g.t>0&&g.o>=3&&s.arena.eq.w==='g10',JSON.stringify(s.arena.gear));
  await p.evaluate(()=>{const b=document.querySelector('#arModal .arres button:last-child');if(b)b.click();});await p.clock.runFor(500);
  ok(tag+': Engrenagem mostra a peça única (Nº 1 de 1 e selo)',/Nº 1 de 1 · #[0-9A-F]{4}-[0-9A-F]{4}/.test(await p.textContent('#arPanel .twgear')));
  const h=await p.evaluate(()=>{const a=twQA2.hero();return a.L.forca;});
  await p.evaluate(()=>[...document.querySelectorAll('#arPanel .twgc button')].find(x=>/tirar/.test(x.textContent)).click());await p.clock.runFor(300);
  const h2=await p.evaluate(()=>twQA2.hero().L.forca);
  ok(tag+': bônus da arma só quando equipada',h-h2>=2,h+' vs '+h2);
  // andar normal: sem leitura
  await p.evaluate(()=>{const a=document.getElementById('arGo');if(a&&!a.disabled)a.click();});await p.clock.runFor(800);
  ok(tag+': andar comum não tem leitura de movimento',await p.evaluate(()=>!document.getElementById('arModal')||!document.getElementById('twInt')));
  await p.evaluate(()=>{const m=document.getElementById('arModal');const f=m&&m.querySelector('.arflee');if(f)f.click();});await p.clock.runFor(400);await p.evaluate(()=>{const m=document.getElementById('arModal');const b=m&&m.querySelector('.arres button:last-child');if(b)b.click();});await p.clock.runFor(400);
  // farol secreto
  for(let i=0;i<7;i++){await p.evaluate(()=>twQA2.beacon());await p.clock.runFor(100);}
  ok(tag+': 7 toques no farol revelam o Fragmento do Véu',(await p.evaluate(()=>twQA2.gear().some(g=>g.id==='g_veu'))));
  ok(tag+': console limpo (luta)',!errs.length,errs.join(' | '));await ctx.close();
  // abaixo do nível: aviso no painel, inimigo mais forte e alerta na luta
  ({ctx,p,errs}=await abre(b,base({arena:{fl:20,best:19,w:19,l:0,day:{}}},700),route,pre));
  const lv=await p.evaluate(()=>twQA2.lvl(20));
  ok(tag+': andar 20 pede nível 7; nível 4 = 3 de pressão',lv.rec===7&&lv.me===4&&lv.gap===3,JSON.stringify(lv));
  ok(tag+': painel avisa que está muito abaixo do nível',await p.evaluate(()=>{const e=document.querySelector('#arPanel .twlvl');return e.classList.contains('under')&&/Muito abaixo/.test(e.textContent)&&/você: nível 4/.test(e.textContent);}));
  const f20=await p.evaluate(()=>arQA.foe(20));
  ok(tag+': o Véu deixa o Guardião mais forte (48→91 de vida, defesa 16→19)',f20.gap===3&&f20.hp===91&&f20.ac===19,JSON.stringify(f20));
  await p.evaluate(()=>document.getElementById('arGo').click());await p.clock.runFor(2500);
  ok(tag+': a luta abre com o alerta ABAIXO DO NÍVEL',/ABAIXO DO NÍVEL 7/.test(await p.textContent('#arModal .twpress')));
  ok(tag+': console limpo (nível)',!errs.length,errs.join(' | '));await ctx.close();
  // quem já tinha marcos ganha peças da memória; Infinito
  ({ctx,p,errs}=await abre(b,base({arena:{fl:150,best:149,w:150,l:2,day:{},mk:mkTo(140),top:'2026-11-20'}},110000),route,pre));await p.clock.runFor(1500);
  const gs=await p.evaluate(()=>twQA2.gear());
  ok(tag+': 10 peças forjadas da memória (1 estrela) para os Guardiões 10 a 100',gs.filter(g=>g.fl>=10&&g.fl<=100).length===10&&gs.every(g=>g.st===1),JSON.stringify(gs));
  ok(tag+': Tesouro do Infinito: andar 150, « Além do Véu · 150 »',/TESOURO DO ANDAR 150/.test(await p.textContent('#arPanel'))&&/Além do Véu · 150/.test(await p.textContent('#arPanel')));
  await p.evaluate(()=>document.getElementById('arGo').click());await p.clock.runFor(3000);
  await p.evaluate(()=>twQA.win());await p.clock.runFor(1500);s=await st(p,pre);
  ok(tag+': vencer o 150 dá o título do Infinito e uma peça',s.chest.titles.some(t=>t.id==='tw_inf_150')&&s.arena.gear.some(g=>g.fl===150),JSON.stringify(s.chest.titles.map(t=>t.id)));
  await p.evaluate(()=>{const b=document.querySelector('#arModal .arres button:last-child');if(b)b.click();});await p.clock.runFor(500);
  await p.setViewportSize({width:320,height:700});await p.clock.runFor(300);await p.waitForTimeout(1500);
  ok(tag+': 320 px sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),await p.evaluate(()=>document.documentElement.scrollWidth));
  ok(tag+': console limpo (Infinito)',!errs.length,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1)});
