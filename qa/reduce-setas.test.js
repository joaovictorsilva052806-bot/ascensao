// Reduzir movimento: setinhas de abrir/fechar (summary::before/::after) não giram.
// Problema (08/12): com "reduzir movimento" ligado, abrir "Extras de hoje" (+ vira ×, 0,25 s), "Ver detalhes da Torre"
// (▾ gira 180°, 0,25 s, da 1.3/#471) e "Como cada atributo luta" (▸ gira 90°, 0,2 s) ainda animava o giro (CSSTransition
// de transform). Antes: 3 transições por rota. Agora: a seta troca de posição na hora.
// Varredura: em cada aba, toca todo <summary> e [aria-expanded] visível e lê document.getAnimations() rodando.
// Rode com: python3 -m http.server 8000 & node qa/reduce-setas.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'18 a 29'},quests:[{id:'q1',title:'Treino de 20 min',xp:20,stat:'corpo',main:true},{id:'q2',title:'Ler 10 páginas',xp:10,stat:'mente'}]};
const P={log:{'2026-11-24':[{q:'q1',kind:'full',xp:20,stat:'corpo',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-01'},
  rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'},seen:{foco:1,vendas:1,mente:1,corpo:1},cg:1},simple:{off:'2026-11-01'},arena:{fl:12,best:11},avatar:{ok:1},avAsk:1};
const VIS='summary, [aria-expanded]';
(async()=>{const b=await chromium.launch();
for(const [route,pre,tag] of [['comecar/','asc-u','/comecar/'],['','ascensao','raiz']]){
  const ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));
  await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,k])=>{localStorage.setItem(k+'-cfg',JSON.stringify(c));localStorage.setItem(k+'-prog',JSON.stringify(o));localStorage.setItem(k+'-season','2');localStorage.setItem(k+'-tele','{"asked":1}');
    for(const x of ['asc-u-intro','asc-u-news','asc-u-perm','asc-u-tip','asc-u-guide','ascensao-news'])localStorage.setItem(x,'9');},[CFG,P,pre]);
  await p.goto(U+route);await p.waitForTimeout(2500);
  for(let i=0;i<8;i++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal:not([hidden]):not(#clsModal) button.ghost, .sysmodal:not([hidden]):not(#clsModal):not(#tlModal) button, #levelup:not([hidden]) #luClose')].find(x=>x.getClientRects().length);if(m){m.click();return 1;}return 0;});if(!n)break;await p.waitForTimeout(400);}
  const tabs=await p.evaluate(()=>[...document.querySelectorAll('#tabbar [data-go]')].map(x=>x.dataset.go));
  const giro=new Set(),alvos=new Set();let toques=0;
  for(const t of tabs){await p.evaluate(t=>document.querySelector('#tabbar [data-go="'+t+'"]').click(),t);await p.waitForTimeout(300);
    const n=await p.evaluate(s=>[...document.querySelectorAll(s)].filter(x=>x.getClientRects().length&&!x.closest('#tabbar')).length,VIS);
    for(let i=0;i<n;i++){
      const r=await p.evaluate(([i,s])=>{const el=[...document.querySelectorAll(s)].filter(x=>x.getClientRects().length&&!x.closest('#tabbar'))[i];
        if(!el||el.closest('.sysmodal'))return null;const nome=el.textContent.trim().replace(/\s+/g,' ').slice(0,32);el.click();
        const gira=document.getAnimations().filter(a=>a.playState==='running'&&a.effect&&a.effect.pseudoElement&&a.effect.getKeyframes().some(k=>'transform' in k))
          .map(a=>'"'+a.effect.target.textContent.trim().replace(/\s+/g,' ').slice(0,32)+'"'+a.effect.pseudoElement);
        return {nome,sum:el.tagName==='SUMMARY',gira};},[i,VIS]);
      if(r){toques++;if(r.sum)alvos.add(r.nome);r.gira.forEach(g=>giro.add(t+': '+g));}
      await p.waitForTimeout(60);
      await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal:not([hidden]) [data-esc], .sysmodal:not([hidden]) button.ghost')].find(x=>x.getClientRects().length);if(m)m.click();});}
  }
  const tem=x=>[...alvos].some(a=>a.startsWith(x));
  ok(tag+': varredura tocou as setas de "Extras de hoje", "Ver detalhes da Torre" e "Como cada atributo luta"',tem('Extras de hoje')&&tem('Ver detalhes da Torre')&&tem('Como cada atributo luta'),[...alvos].join(' | '));
  ok(tag+': varredura tocou 20+ controles de abrir/fechar',toques>=20,'tocou '+toques);
  ok(tag+': nenhuma seta gira com reduzir movimento',giro.size===0,[...giro].join(' | '));
  ok(tag+': console sem erro',errs.length===0,errs.slice(0,3).join(' | '));
  await ctx.close();
}
await b.close();R.forEach(x=>console.log(x));const f=R.filter(x=>x.startsWith('FAIL')).length;
console.log(`\n${R.length-f}/${R.length} PASS`);process.exit(f?1:0);})();
