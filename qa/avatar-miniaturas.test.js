// Miniaturas do criador de avatar (tools/avthumb.js): cada opção desenha "você com ela" trocando um campo por um instante.
// Este teste garante que olhar NÃO muda nada: passear por todas as abas e opções e cancelar deixa o save e o topo de Hoje
// idênticos; toda opção tem miniatura; o nome lido pelo leitor de tela continua o texto (miniatura e selo aria-hidden);
// toque de 44 px, sem rolagem lateral e console limpo. Raiz e /comecar/, celular 390x844.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/avatar-miniaturas.test.js
const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true}]};
const AV={s:2,h:4,hc:1,c:3,a:0,f:0,y:1,r:1,bt:1,es:2,bw:1,mo:1,bd:0,o:2,hw:0,it:0,gl:0,er:0,ok:1,velhoAv:'fica'};
const PROG=()=>({log:{'2026-11-25':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-11-25T10:00:00'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},
  ach:{a_first:'2026-11-01'},rpg:{cls:{id:'mago',style:'fant',name:'Mago'},cg:1},simple:{off:'2026-11-01'},velho:'fica',avatar:JSON.parse(JSON.stringify(AV))});
process.on('unhandledRejection',e=>{console.log(R.join('\n'));console.log('ERRO',String(e.message).split('\n')[0]);process.exit(1);});
(async()=>{const b=await chromium.launch();
async function calm(p){let quiet=0;for(let i=0;i<30&&quiet<4;i++){await p.evaluate(()=>{const t=document.getElementById('tlModal');if(t){const g=t.querySelector('button.ghost');g?g.click():t.remove();}});
  const m=p.locator('.sysmodal:not(.avmk):not(#tlModal) button.go');if(await m.count()){quiet=0;await m.first().dispatchEvent('click');await p.waitForTimeout(150);continue;}
  if(await p.locator('#levelup').isVisible().catch(()=>false)){quiet=0;await p.locator('#luClose').dispatchEvent('click');continue;}quiet++;await p.waitForTimeout(250);}}
const tab=(p,t)=>p.evaluate(t=>{const x=document.querySelector('#tabbar [data-go="'+t+'"]');if(x)x.click();},t);
const svgN=h=>String(h).replace(/id="[^"]*"/g,'id').replace(/url\(#[^)]*\)/g,'url').replace(/href="#[^"]*"/g,'href');
const strip=o=>{const c=JSON.parse(JSON.stringify(o||{}));delete c.ok;return JSON.stringify(Object.keys(c).sort().map(k=>[k,c[k]]));};
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']]){const tag=route?'/comecar/':'/';
  const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
  await p.clock.install({time:new Date('2026-11-26T10:00:00')});
  await p.goto(U+'__seed__');await p.evaluate(([c,o,pre])=>{localStorage.clear();localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');localStorage.setItem(pre+'-tele',JSON.stringify({asked:'2026-11-01'}));},[CFG,PROG(),pre]);
  await p.goto(U+route);await p.waitForTimeout(1200);await calm(p);
  const LS=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),pre+'-prog');
  const hero0=await p.evaluate(()=>{const h=document.getElementById('heroAv');return h?h.innerHTML:'';});
  const av0=(await LS()).avatar;ok(tag+' semente com avatar (app só acrescenta campos)',Object.keys(AV).every(k=>av0&&av0[k]===AV[k]),JSON.stringify(av0));
  // abre o criador e passa por TODAS as abas, abrindo todo "ver mais"
  await tab(p,'prog');await p.waitForTimeout(300);await p.locator('#avPanel button.go').click();await p.waitForTimeout(300);
  const tabs=await p.locator('.avmk .avtab').count();ok(tag+' criador abre com abas',tabs>=3,String(tabs));
  let semTh=[],total=0,nomes=[],baixos=[];
  for(let i=0;i<tabs;i++){await p.locator('.avmk .avtab').nth(i).click();await p.waitForTimeout(150);
    // abre cada "ver mais" pelo toque no resumo, como a pessoa faz (é o toque que manda desenhar as miniaturas)
    for(let k=0;k<12;k++){const s=p.locator('.avmk .avpane:not([hidden]) details:not([open]) > summary');if(!await s.count())break;await s.first().click();await p.waitForTimeout(60);}
    await p.waitForTimeout(250);
    const r=await p.evaluate(()=>{const out={sem:[],tot:0,nome:[],baixo:[]};
      for(const b of document.querySelectorAll('.avmk .avpane:not([hidden]) .avrow[data-avk] button.avchip[data-i]')){if(!b.getClientRects().length)continue;out.tot++;
        const k=b.closest('.avrow').dataset.avk+':'+b.dataset.i;const th=b.querySelector('.avth');
        if(!th||!th.querySelector('svg'))out.sem.push(k);
        // nome acessível: texto visível sem a miniatura e sem o selo de raridade (ambos aria-hidden)
        const hid=[...b.querySelectorAll('[aria-hidden=true]')];if(th&&th.getAttribute('aria-hidden')!=='true')out.nome.push(k+' miniatura sem aria-hidden');
        const sel=b.querySelector('.avrar');if(sel&&sel.getAttribute('aria-hidden')!=='true')out.nome.push(k+' selo sem aria-hidden');
        const c=b.cloneNode(true);for(const h of c.querySelectorAll('[aria-hidden=true]'))h.remove();
        if(!((b.getAttribute('aria-label')||'').trim()||c.textContent.trim()||(b.title||'').trim()))out.nome.push(k+' sem nome');
        const rc=b.getBoundingClientRect();if(rc.height<44||rc.width<44)out.baixo.push(k+' '+Math.round(rc.width)+'x'+Math.round(rc.height));}
      return out;});
    semTh.push(...r.sem);total+=r.tot;nomes.push(...r.nome);baixos.push(...r.baixo);}
  ok(tag+' há opções com miniatura',total>=30,String(total));
  ok(tag+' toda opção visível tem miniatura',semTh.length===0,semTh.slice(0,8).join(' '));
  ok(tag+' nome acessível é o texto (miniatura e selo escondidos do leitor)',nomes.length===0,nomes.slice(0,6).join(' | '));
  ok(tag+' opções com 44 px de toque',baixos.length===0,baixos.slice(0,6).join(' | '));
  ok(tag+' sem rolagem lateral no criador',await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
  // só olhar não muda nada: nem o save nem a prévia
  let st=await LS();ok(tag+' passear pelas opções não grava nada',strip(st.avatar)===strip(av0),JSON.stringify(st.avatar));
  // cancelar: save idêntico, campo antigo intacto
  await p.locator('.avmk button.link').click();await p.waitForTimeout(400);
  st=await LS();ok(tag+' cancelar deixa o avatar idêntico',strip(st.avatar)===strip(av0)&&st.avatar.velhoAv==='fica'&&st.velho==='fica',JSON.stringify(st.avatar));
  ok(tag+' criador fechou',await p.locator('.avmk').count()===0);
  await tab(p,'hoje');await p.waitForTimeout(300);
  const hero1=await p.evaluate(()=>{const h=document.getElementById('heroAv');return h?h.innerHTML:'';});
  ok(tag+' topo de Hoje igual ao de antes (fora os ids sorteados do SVG)',!!hero0&&svgN(hero1)===svgN(hero0));
  // escolher 1 opção muda só aquele campo
  await tab(p,'prog');await p.waitForTimeout(300);await p.locator('#avPanel button.go').click();await p.waitForTimeout(300);
  await p.locator('.avmk .avtab[data-t="cabelo"]').click();await p.waitForTimeout(200);
  const row=p.locator('.avmk .avpane[data-t="cabelo"] .avrow[data-avk="h"]');ok(tag+' linha do corte com miniaturas',await row.count()===1);
  await row.locator('button.avchip[data-i="6"]').click();await p.waitForTimeout(250);
  await p.locator('.avmk button.go').click();await p.waitForTimeout(400);
  st=await LS();const esp=Object.assign({},av0,{h:6});
  ok(tag+' salvar muda só o corte',strip(st.avatar)===strip(esp),JSON.stringify(st.avatar));
  ok(tag+' console sem erro',errs.length===0,errs.slice(0,3).join(' | '));
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} passaram`);process.exit(f?1:0);})();
