// ⚡ Desempenho máximo (06/12/2026): a abertura refazia a lista do histórico inteiro ~200 vezes (entries(): 1 cópia por registro a
// cada chamada; conquistas, segredos, atributos, chefe e XP da semana chamam de novo). Com 1 ano de uso eram ~600 mil cópias por
// abertura. Agora: entries() reaproveita a lista dentro da mesma tarefa enquanto o histórico estiver idêntico; weekStart e a regra
// de atributo por título guardam a resposta; cada contador de conquista roda 1x por varredura; segredo já achado não refaz contas.
// Também: as 6 fontes do app entram no cache do SW (offline com a letra certa desde a 1ª abertura) e os ícones ficaram ~47% menores
// sem mudar nenhum pixel.
// Este teste confere: (1) o número de cópias na abertura caiu (conta determinística, não cronômetro); (2) o XP continua certo e
// muda NA HORA ao marcar e desmarcar (a memória não serve lista velha); (3) o XP depois de recarregar é o mesmo da tela; (4) dados
// antigos intactos; (5) offline abre com as fontes no cache; (6) ícones com o tamanho certo; (7) console limpo, com e sem reduce-motion.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/desempenho.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://127.0.0.1:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!=null&&!c?' · '+x:''));
const DAYS=365,PER=8;
const CFG={version:3,name:'Teste',startDate:'2025-01-01',profile:{age:'18 a 29'},quests:Array.from({length:PER},(_,i)=>({id:'q'+i,title:['Treino de 20 min','Ler 10 páginas','Beber água','Estudar inglês','Meditar','Arrumar o quarto','Ligar para a mãe','Planejar o dia'][i],xp:10+i,stat:['corpo','mente','foco','vendas'][i%4],main:i<3}))};
function seedProg(){const log={};const end=Date.parse('2026-12-03T12:00:00');for(let i=DAYS;i>=1;i--){const d=new Date(end-i*864e5).toISOString().slice(0,10);
  log[d]=Array.from({length:PER},(_,j)=>({q:'q'+j,kind:j%3?'full':'min',xp:10+j,stat:['corpo','mente','foco','vendas'][j%4],bonus:j===0?2:0,t:'x'}));}
  return {log,ach:{a_first:'2025-01-01'},rpg:{cls:{id:'guerreiro',style:'fant',name:'Guerreiro',stat:'corpo'},seen:{foco:1,vendas:1,mente:1,corpo:1}},simple:{off:'2025-01-01'},velho:'fica'};}
const fecha=async p=>{for(let i=0;i<14;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal:not([hidden]),.levelup:not([hidden])')].find(x=>x.getClientRects().length&&x.id!=='tlModal');
  if(!m)return 0;const b=m.querySelector('#luClose,button.ghost,[data-esc],button.go,button');if(b)b.click();return 1;});if(!n)return;await p.waitForTimeout(450);}};
const total=p=>p.evaluate(()=>{const t=(document.getElementById('xptext')||{}).textContent||'';const m=/total\s+(-?\d+)/.exec(t);return m?+m[1]:null;});
(async()=>{const b=await chromium.launch();
for(const [route,pre,tag] of [['','ascensao','raiz'],['comecar/','asc-u','/comecar/']].filter(x=>!process.env.SO||x[2].includes(process.env.SO))){
 for(const rm of [false,true]){const T=tag+(rm?' reduce':'');
  const ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:rm?'reduce':'no-preference',serviceWorkers:rm?'block':'allow'});
  await ctx.route(/fonts\.(googleapis|gstatic)|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate|net::/.test(m.text()))errs.push(m.text());});
  await p.addInitScript(()=>{const oa=Object.assign;window.__as=0;Object.assign=function(t){window.__as++;return oa.apply(this,arguments);};});
  await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,k])=>{localStorage.clear();localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');localStorage.setItem(k+'-tele','{"asked":1}');localStorage.setItem('asc-d1-qa','1');},[CFG,seedProg(),pre]);
  // 1ª abertura (conquistas antigas entram), depois a abertura "de todo dia", que é a medida
  await p.goto(U+route,{waitUntil:'load'});await p.waitForTimeout(2500);await fecha(p);
  await p.reload({waitUntil:'load'});await p.waitForTimeout(2500);
  const as=await p.evaluate(()=>window.__as);const lim=DAYS*PER*20;
  ok(T+': abertura com 1 ano de histórico não recopia o histórico dezenas de vezes',as<lim,as+' cópias (limite '+lim+'; antes ~'+(DAYS*PER*150)+')');
  await fecha(p);
  const x0=await total(p);ok(T+': XP total aparece',x0!=null&&x0>0,x0);
  // marcar: o XP sobe na hora (mesma tarefa do clique); desmarcar volta
  const alvo=await p.evaluate(()=>{const c=[...document.querySelectorAll('#quests .quest:not(.done)')].find(x=>x.getClientRects().length&&x.dataset.q);return c?c.dataset.q:null;});
  ok(T+': há tarefa para marcar',!!alvo,alvo);
  if(alvo){const xpq=CFG.quests.find(q=>q.id===alvo).xp;
    const r1=await p.evaluate(id=>{const c=document.querySelector('#quests .quest[data-q="'+id+'"]');const bt=[...c.querySelectorAll('button')].find(x=>!x.disabled&&/feito|✓|concluir/i.test(x.textContent+(x.getAttribute('aria-label')||'')))||c.querySelector('button');bt.click();
      const t=(document.getElementById('xptext')||{}).textContent||'';const m=/total\s+(-?\d+)/.exec(t);return m?+m[1]:null;},alvo);
    ok(T+': marcar soma o XP na mesma hora (sem lista velha)',r1!=null&&r1>=x0+xpq,x0+' → '+r1+' (tarefa +'+xpq+')');
    await p.waitForTimeout(700);await fecha(p);
    const salvo=await p.evaluate(([k,id])=>{const s=JSON.parse(localStorage.getItem(k+'-prog'));const tk=(d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'))(new Date());return (s.log[tk]||[]).some(e=>e.q===id);},[pre,alvo]);
    ok(T+': marcação gravada no aparelho',salvo);
    const x1=await total(p);const L1=await p.evaluate(k=>JSON.stringify(JSON.parse(localStorage.getItem(k+'-prog')).log),pre);await p.reload({waitUntil:'load'});await p.waitForTimeout(2200);await fecha(p);const x2=await total(p);const L2=JSON.parse(await p.evaluate(k=>JSON.stringify(JSON.parse(localStorage.getItem(k+'-prog')).log),pre));const A=JSON.parse(L1);let novo=0;const quais=[];
    for(const k in L2){const a=A[k]||[];for(const e of L2[k].slice(a.length)){novo+=(e.xp||0)+(e.bonus||0);quais.push(e.q);}}
    // (prêmios que só abrem na abertura, ex.: segredo s_9000, entram no log; descontados aqui)
    ok(T+': XP depois de recarregar = XP da tela + prêmios novos da abertura (conta nova = conta guardada)',x1+novo===x2,x1+' + '+novo+' ('+quais.join(',')+') vs '+x2);
    // desmarcar (Desfazer da própria tarefa): o XP volta na hora
    const r2=await p.evaluate(id=>{const c=document.querySelector('#quests .quest[data-q="'+id+'"]');if(!c)return 'sem card';const bt=[...c.querySelectorAll('button')].find(x=>!x.disabled&&/desfaz|feito|✓|↺/i.test(x.textContent+(x.getAttribute('aria-label')||'')))||c.querySelector('button');bt.click();
      const t=(document.getElementById('xptext')||{}).textContent||'';const m=/total\s+(-?\d+)/.exec(t);return m?+m[1]:null;},alvo);
    if(typeof r2==='number')ok(T+': desmarcar tira o XP na mesma hora',r2<x2,x2+' → '+r2);}
  const s=await p.evaluate(k=>JSON.parse(localStorage.getItem(k+'-prog')),pre);
  ok(T+': dados antigos intactos',s.velho==='fica'&&Object.keys(s.log).length>=DAYS&&s.log['2026-01-01'].length===PER);
  // ícones: mesmo tamanho de sempre
  const ic=await p.evaluate(async base=>{const out={};for(const f of ['icon-192.png','icon-512.png','icon-180.png']){const im=new Image();im.src=base+f;try{await im.decode();out[f]=im.naturalWidth;}catch(e){out[f]=0;}}return out;},U);
  ok(T+': ícones abrem no tamanho certo',ic['icon-192.png']===192&&ic['icon-512.png']===512&&ic['icon-180.png']===180,JSON.stringify(ic));
  // todo arquivo da lista do SW existe (um 404 derruba a instalação inteira e o offline some)
  const lst=await p.evaluate(async()=>{const t=await (await fetch('sw.js',{cache:'no-store'})).text();const m=/FILES=(\[[^\]]*\])/.exec(t);const F=m?JSON.parse(m[1]):[];const bad=[];
    for(const f of F){const r=await fetch(f,{cache:'no-store'});if(!r.ok)bad.push(f+' '+r.status);}return {F,bad};});
  ok(T+': lista do SW tem as 6 fontes e nenhum arquivo falta',lst.bad.length===0&&['inter','hud','chakra-500','chakra-600','chakra-700','jbmono'].every(n=>lst.F.some(f=>f.endsWith(n+'.woff2'))),JSON.stringify(lst));
  if(!rm&&!route){// offline (o SW só registra em http local na raiz; o /comecar/ registra só em https): o SW guarda as 6 fontes e o app abre sem rede
    const sw=await p.evaluate(async()=>{const r=await Promise.race([navigator.serviceWorker.ready,new Promise(z=>setTimeout(z,15000))]);await new Promise(z=>setTimeout(z,1500));const ks=await caches.keys();const out={};
      for(const k of ks){const c=await caches.open(k);out[k]=(await c.keys()).map(q=>new URL(q.url).pathname.split('/').pop());}return out;});
    const app=Object.keys(sw).find(k=>/^ascensao-(u-)?v\d+$/.test(k));const L=app?sw[app]:[];
    const F=['inter.woff2','hud.woff2','chakra-500.woff2','chakra-600.woff2','chakra-700.woff2','jbmono.woff2'];
    ok(T+': SW guarda as 6 fontes do app',F.every(f=>L.includes(f)),app+': '+L.join(','));
    await ctx.setOffline(true);await p.reload({waitUntil:'load'}).catch(()=>{});await p.waitForTimeout(2500);await fecha(p);
    const off=await p.evaluate(()=>({xp:!!document.getElementById('xptext'),f:document.fonts?[...document.fonts].filter(f=>f.status==='loaded').length:-1}));
    ok(T+': offline o app abre e carrega as fontes',off.xp&&off.f>=3,JSON.stringify(off));await ctx.setOffline(false);}
  ok(T+': console limpo',!errs.length,errs.slice(0,3).join(' | '));
  await ctx.close();}}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1)});
