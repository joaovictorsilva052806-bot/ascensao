// Avisos de evolução com o CHEFÃO no meio (08/12): o avisos-juntos oscilava 1 em 3 na main. Quando o 1º Feito do dia 2 também
// derrubava o chefão da semana, a fila ficava HABILIDADE + CHEFÃO e o ATRIBUTO (Força nível 2) só olhava a ÚLTIMA janela da fila,
// virava a 3ª janela do toque e o Portão (máx. 2 por toque) segurava na memória: não aparecia e, como o nível já estava gravado
// como visto, sumia de vez ao fechar o app. Antes: ATRIBUTO nunca aparece (6/8 com Math.random fixo em 0,01, que derruba o chefão).
// Agora: o ATRIBUTO entra na janela da HABILIDADE (1 janela com a lista) e o CHEFÃO segue com a dele.
const {chromium}=require('playwright');const U='http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const NO=/^(Agora não|Depois|Fechar|Continuar|Entendi|OK|Ok|Pular|Mais tarde|×|✕|Escolher depois|Aceitar)$/;
// fecha as janelas como gente: espera 1 s com cada uma aberta (avisos que chegam nesse meio-tempo entram na fila)
async function watch(p,seen,ms){for(let t=0;t<ms;t+=500){await p.clock.runFor(500);
  const r=await p.evaluate(NO=>{NO=new RegExp(NO);const out=[];
    for(const m of document.querySelectorAll('.sysmodal,#levelup,[aria-modal="true"]')){if(m.hidden||!m.getClientRects().length)continue;
      m._age=(m._age||0)+1;const tag=((m.querySelector('.card>.tag,h2,h3')||m).textContent||'').trim().replace(/\s+/g,' ');
      if(m._age<2){if(m._age===1)out.push({id:m.id,tag,x:[...m.querySelectorAll('.sysx')].map(e=>e.textContent),desc:(m.getAttribute('aria-describedby')||'').trim().split(/\s+/).filter(Boolean).length,
        bot:(()=>{const b=m.querySelector('button.go');return b?Math.round(b.getBoundingClientRect().bottom):-1})(),vh:innerHeight});continue;}
      const bs=[...m.querySelectorAll('button')].filter(b=>b.getClientRects().length);const b=bs.find(b=>NO.test(b.textContent.trim()))||bs[bs.length-1];if(b)b.click();}
    return out;},NO.source);
  seen.push(...r);}}
(async()=>{const b=await chromium.launch();let state;let fam=[],chef=0;const errs=[];
for(let d=1;d<=2;d++){
  const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,storageState:state});
  await ctx.addInitScript(()=>{Object.defineProperty(navigator,'webdriver',{get:()=>false});Math.random=()=>0.01;});
  await ctx.route(/fonts|docs\.google|script\.google/,r=>r.abort());
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.clock.install({time:new Date('2026-11-'+(20+d)+'T09:10:00')});
  await p.goto(U+'comecar/');await p.clock.runFor(500);const seen=[];
  if(d===1){await p.click('#q_perm');await p.fill('#q_name','Bia');await p.click('#q_n0');await p.clock.runFor(300);
    await p.click('#q_age button:nth-child(3)');await p.clock.runFor(300);
    if(await p.locator('#q_occ button').count())await p.click('#q_occ button:nth-child(3)');await p.clock.runFor(300);
    for(let i=0;i<6&&!(await p.locator('#q_done:visible').count());i++){const s=p.locator('button:visible',{hasText:/Pular|Continuar|Sim/});if(await s.count())await s.first().click();await p.clock.runFor(300);}
    await p.click('#q_done');await p.clock.runFor(800);const tl=p.locator('#tlModal button.ghost');if(await tl.count())await tl.first().click();}
  await watch(p,seen,9000);
  const id=await p.evaluate(()=>{const q=document.querySelector('.quest:not(.done):not(.qtlock)');return q&&q.dataset.q;});
  const before=seen.length;if(id)await p.locator(`.quest[data-q="${id}"] .btns .go`).first().dispatchEvent('click');
  await watch(p,seen,15000);
  if(d===2)chef=seen.slice(before).filter(s=>/CHEFÃO DERROTADO/.test(s.tag)).length;if(d===2)fam=seen.slice(before).filter(s=>/ATRIBUTO|HABILIDADE/.test(s.tag));
  state=await ctx.storageState();await ctx.close();}
ok('cenário: o 1º Feito do dia 2 também derruba o chefão (janela própria)',chef===1,String(chef));
const tot=fam.reduce((n,f)=>n+1+f.x.length,0);
ok('dia 2: a 1ª missão sobe habilidade e atributo ('+tot+' avisos)',tot>=2,JSON.stringify(fam));
ok('dia 2: os avisos de evolução chegam em 1 janela só ('+fam.length+')',fam.length===1,fam.map(f=>f.tag).join(' / '));
const f=fam[0]||{x:[],desc:0,bot:-1,vh:0};
ok('a janela lista o 2º aviso (ATRIBUTO ou HABILIDADE) com nome',f.x.length>=1&&f.x.every(t=>/ATRIBUTO|HABILIDADE/.test(t)&&t.length>20),JSON.stringify(f.x));
ok('leitor de tela ouve todos os avisos (aria-describedby com '+f.desc+' textos)',f.desc===1+f.x.length);
ok('botão Aceitar dentro da tela de 390x844',f.bot>0&&f.bot<=f.vh,f.bot+'/'+f.vh);
// fila: aviso com ação própria (CHEFÃO, MARCO) nunca é engolido; Esc fecha a janela junta e a fila anda
const p=await (await b.newContext({viewport:{width:390,height:844},storageState:state})).newPage();
await p.goto(U+'comecar/');await p.waitForTimeout(1500);
const st=await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('asc-u-prog')||'{}');return {at:Object.keys((s.attr&&s.attr.seen)||(s.at&&s.at.seen)||{}).length,rpg:!!(s.rpg&&s.rpg.seen)};});
ok('progresso guardou o que foi anunciado (não volta ao reabrir)',st.rpg,JSON.stringify(st));
const again=await p.evaluate(()=>[...document.querySelectorAll('.sysmodal')].filter(m=>m.getClientRects().length&&/ATRIBUTO|HABILIDADE/.test(m.textContent)).length);
ok('reabrir no mesmo dia não repete o aviso',again===0,String(again));
ok('sem erro de JS',!errs.length,errs.join(' | '));
await b.close();console.log(R.join('\n'));const n=R.filter(x=>x.startsWith('FAIL')).length;console.log(`${R.length-n}/${R.length}`);process.exit(n?1:0);})().catch(e=>{console.error(e);process.exit(1);});
