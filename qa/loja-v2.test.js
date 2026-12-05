// Loja do Ouro 2.0 (tools/loja.*, pedido do JV 05/12): temporada que some na data, auras do avatar, efeito ao concluir tarefa e temas.
// Preço fixo à vista, 2 toques para comprar, usar/tirar, item de temporada fora da loja depois do prazo (quem comprou mantém),
// tema muda a cor do app, efeito aparece ao ganhar XP, nada aleatório. Rode com: python3 -m http.server 8000 & node qa/loja-v2.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true},{id:'q2',title:'Beber água',xp:5,stat:'corpo'}]};
const P=(x={})=>Object.assign({log:{'2026-12-03':[{q:'q1',xp:10}]},extra:{},velho:'fica',rpg:{cls:{id:'mago',style:'fant',name:'Mago'},spent:0},ouro:900,ouroX:{t0:'2026-11-01',d:{},got:{},buy:{},h:[{d:'2026-12-03',v:900,w:'teste'}],mig:{d:'2026-11-01',c:0}}},x);
const LS=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
async function shut(p){for(let i=0;i<12;i++){const x=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal')].find(x=>!x.hidden&&x.getClientRects().length&&x.id!=='orModal');if(!m)return null;const b=m.querySelector('button.go')||m.querySelector('button');if(b)b.click();else m.parentNode.removeChild(m);return 1;});if(x==null)break;await p.waitForTimeout(150);}}
(async()=>{const b=await chromium.launch();
async function open(route,pre,prog,day){const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.clock.install({time:new Date((day||'2026-12-05')+'T10:00:00')});await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,pre])=>{localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele',JSON.stringify({asked:1}));localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');},[CFG,prog,pre]);
  await p.goto(U+route);await p.waitForTimeout(1600);await shut(p);await p.waitForTimeout(800);await shut(p);return {ctx,p,errs};}
const shop=async p=>{await p.evaluate(()=>{const b=document.getElementById('ouroPill');b&&b.click();});await p.waitForTimeout(300);};
const item=(p,id)=>p.locator('#orModal .oritem[data-or="'+id+'"]');
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']]){const tag=route?'/comecar/':'/';
  let {ctx,p,errs}=await open(route,pre,P());await shop(p);
  const hs=await p.$$eval('#orModal .orh',h=>h.map(x=>x.textContent));
  ok(tag+' grupos novos: Temporada no topo, Auras, Efeito ao concluir, Temas',/Temporada/.test(hs[0])&&hs.some(h=>/Auras/.test(h))&&hs.some(h=>/Efeito/.test(h))&&hs.some(h=>/Temas/.test(h)),hs.join('|'));
  ok(tag+' temporada mostra o prazo ("só até 31/12")',/só até 31\/12/.test(await item(p,'o_z_coroa').textContent()));
  ok(tag+' todo item novo com preço fixo à vista',(await p.$$eval('#orModal .oritem',bs=>bs.filter(b=>/^o_[zaxm]_/.test(b.dataset.or)).every(b=>/^\d+ 🪙/.test(b.querySelector('.orp').textContent)))));
  // aura: 2 toques compra e já usa
  await item(p,'o_a_pulso').click();await p.waitForTimeout(150);ok(tag+' 1º toque só arma (Confirmar)',/Confirmar/.test(await item(p,'o_a_pulso').textContent()));
  await item(p,'o_a_pulso').click();await p.waitForTimeout(300);let st=await LS(p,pre+'-prog');
  ok(tag+' aura comprada por 200 e em uso',st.ouro===700&&!!st.ouroX.buy.o_a_pulso&&st.loja.a==='o_a_pulso'&&await p.evaluate(()=>document.body.dataset.lja==='pulse'),JSON.stringify({o:st.ouro,l:st.loja}));
  // tema: muda a cor de destaque do app
  await item(p,'o_m_jade').click();await item(p,'o_m_jade').click();await p.waitForTimeout(300);
  ok(tag+' tema Jade muda --glow do app',await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--glow').trim()==='#5ef2b0'));
  await item(p,'o_m_jade').click();await p.waitForTimeout(200);
  ok(tag+' tocar de novo tira o tema (sem pagar de novo)',await p.evaluate(()=>!document.documentElement.style.getPropertyValue('--glow'))&&(await LS(p,pre+'-prog')).ouro===550);
  // efeito: aparece ao ganhar XP
  await item(p,'o_x_raio').click();await item(p,'o_x_raio').click();await p.waitForTimeout(1000);
  await p.evaluate(()=>{const m=document.getElementById('orModal');m&&m.querySelector('#orClose').click();});await p.waitForTimeout(300);
  await p.evaluate(()=>{const b=document.querySelector('#tabbar [data-go="hoje"]');b&&b.click();});await p.waitForTimeout(300);
  const fired=await p.evaluate(async()=>{let n=0;const o=new MutationObserver(ms=>{for(const m of ms)for(const x of m.addedNodes)if(x.classList&&x.classList.contains('ljb'))n++;});o.observe(document.body,{childList:true});
    const q=[...document.querySelectorAll('#quests button')].find(e=>e.getClientRects().length&&e.textContent.trim()==='Feito'&&!e.disabled);if(q)q.click();await new Promise(r=>setTimeout(r,200));o.disconnect();return n;});
  ok(tag+' efeito de conclusão dispara ao ganhar XP (10 raios)',fired>=10,String(fired));
  st=await LS(p,pre+'-prog');ok(tag+' dados antigos intactos',st.velho==='fica'&&st.rpg.cls.id==='mago');
  ok(tag+' console limpo',!errs.length,errs.join(' | '));await ctx.close();
  // depois do prazo: temporada sai da loja; quem comprou mantém
  ({ctx,p,errs}=await open(route,pre,P(),'2027-01-02'));await shop(p);
  ok(tag+' 02/01: item de temporada sumiu da loja',!(await item(p,'o_z_coroa').count())&&!(await p.$$eval('#orModal .orh',h=>h.some(x=>/Temporada/.test(x.textContent)))));await ctx.close();
  const own=P();own.ouroX.buy.o_z_coroa='2026-12-20';({ctx,p}=await open(route,pre,own,'2027-01-02'));await shop(p);
  ok(tag+' 02/01: quem comprou continua vendo e usando a Coroa',(await item(p,'o_z_coroa').count())===1&&/Usar|Em uso/.test(await item(p,'o_z_coroa').textContent()));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-f}/${R.length}`);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1);});
