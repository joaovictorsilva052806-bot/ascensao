// Metas de Saúde (Mais > Saúde do iPhone) digitadas do jeito brasileiro (13/12, revisão horária).
// Antes: os campos eram type=number. "10.000" passos virava meta de 10 passos (XP de passos todo dia sem andar)
// e "7,5" h de sono virava 75 h (missão de sono impossível). Campo vazio ou inválido salvava 0 e o toast dizia "salvas".
// Agora: aceita "10.000"/"10 000"/"7,5"/"7.5", recusa fora da faixa sem mudar nada, e meta absurda já salva volta ao padrão na leitura.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/saude-metas-br.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+JSON.stringify(x):''));
const B=process.env.QA_URL||'http://localhost:8000';
const CFG={version:3,name:'JV',startDate:'2026-12-01',profile:{age:'adult',name:'JV'},quests:[{id:'q1',title:'Ler 10 páginas',xp:15,stat:'mente',main:true}]};
const PROG={log:{'2026-12-01':[{q:'q1',kind:'full',xp:15,stat:'mente',bonus:0,t:'x'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago'},cg:1},simple:{off:'2026-12-01'},rank:{on:false,asked:true},friends:{l:[],seen:{}},avAsk:1};
async function abre(b,metas){const ctx=await b.newContext({viewport:{width:390,height:844},locale:'pt-BR',timezoneId:'America/Sao_Paulo'});
  await ctx.route(u=>!u.href.startsWith(B),r=>r.abort());const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|vibrate/.test(m.text()))errs.push(m.text());});
  await p.goto(B+'/privacidade/');
  await p.evaluate(([c,o,m])=>{localStorage.clear();const s=(k,v)=>localStorage.setItem('ascensao-'+k,typeof v==='string'?v:JSON.stringify(v));
    s('cfg',c);s('prog',o);s('season','2');s('perm','1');s('intro','1');s('tele',{asked:1});if(m)s('saude-metas',m);},[CFG,PROG,metas]);
  await p.goto(B+'/');await p.waitForTimeout(1500);
  await p.evaluate(()=>{const e=[...document.querySelectorAll('.tabbar button,nav button,[data-tab]')].find(e=>e.textContent.trim()==='Mais');e&&e.click();});await p.waitForTimeout(300);
  for(let k=0;k<5;k++){await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal,.levelup')].filter(x=>!x.hidden&&x.getClientRects().length&&x.id!=='tlModal').pop();if(m){const b=m.querySelector('[data-esc]')||m.querySelector('button.ghost')||[...m.querySelectorAll('button')].pop();b&&b.click();}});await p.waitForTimeout(150);}
  await p.evaluate(()=>{const s=document.getElementById('syncUrl').closest('section');const h=s.querySelector('.fhd');if(h&&!document.getElementById('sdBox').getClientRects().length)h.click();});await p.waitForTimeout(300);
  await p.evaluate(()=>{document.getElementById('sdBox').open=true;});await p.waitForTimeout(200);
  return {ctx,p,errs};}
async function digita(p,a,s,t){for(const [id,v] of [['#sdPassos',a],['#sdSono',s],['#sdTreino',t]]){await p.locator(id).click();await p.locator(id).press('Control+a');await p.locator(id).press('Delete');await p.locator(id).pressSequentially(v);}
  await p.locator('#sdSave').click();await p.waitForTimeout(250);
  return {m:await p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-saude-metas')||'null')),toast:await p.evaluate(()=>{const t=document.getElementById('toast');return t?t.textContent:'';})};}
(async()=>{const b=await chromium.launch();const errsAll=[];
  try{
    {const {ctx,p,errs}=await abre(b);
      ok('campos visíveis',await p.locator('#sdPassos').isVisible());
      let r=await digita(p,'10.000','7,5','45');
      ok('"10.000" passos vira 10000 (antes: 10)',r.m&&r.m.passos===10000,r.m);
      ok('"7,5" h de sono vira 7.5 (antes: 75)',r.m&&r.m.sono===7.5,r.m);
      ok('treino 45',r.m&&r.m.treino===45,r.m);
      ok('campo mostra o valor brasileiro de volta',await p.locator('#sdPassos').inputValue()==='10.000'&&await p.locator('#sdSono').inputValue()==='7,5',[await p.locator('#sdPassos').inputValue(),await p.locator('#sdSono').inputValue()]);
      ok('toast confirma os números salvos',/10\.000 passos/.test(r.toast)&&/7,5 h/.test(r.toast),r.toast);
      r=await digita(p,'12 000','8.5','30');ok('"12 000" e "8.5" aceitos',r.m&&r.m.passos===12000&&r.m.sono===8.5&&r.m.treino===30,r.m);
      r=await digita(p,'50','8','30');
      ok('passos 50 recusado: nada muda (antes salvava)',r.m&&r.m.passos===12000&&r.m.sono===8.5,r.m);
      ok('recusa avisa a faixa',/Passos/.test(r.toast)&&/Nada mudou/.test(r.toast),r.toast);
      ok('campo recusado marcado aria-invalid e com foco',await p.evaluate(()=>{const e=document.getElementById('sdPassos');return e.getAttribute('aria-invalid')==='true'&&document.activeElement===e;}));
      r=await digita(p,'9000','','30');ok('sono vazio recusado (antes: salvava 0 com "salvas")',r.m&&r.m.sono===8.5&&!/salvas/i.test(r.toast),[r.m,r.toast]);
      r=await digita(p,'9000','7','abc');ok('treino "abc" recusado',r.m&&r.m.treino===30,r.m);
      r=await digita(p,'9000','7','40');ok('corrigido: salva e tira aria-invalid',r.m&&r.m.passos===9000&&r.m.treino===40&&await p.evaluate(()=>!document.querySelector('#sdBox [aria-invalid]')),r.m);
      ok('teclado numérico no celular (inputmode)',await p.evaluate(()=>['sdPassos','sdTreino'].every(i=>document.getElementById(i).inputMode==='numeric')&&document.getElementById('sdSono').inputMode==='decimal'));
      errsAll.push(...errs);await ctx.close();}
    // meta absurda salva pelo erro antigo ({passos:10, sono:75}) volta ao padrão na tela; o gravado não é apagado
    {const {ctx,p,errs}=await abre(b,{passos:10,sono:75,treino:45});
      ok('meta antiga de 10 passos mostra o padrão 8.000',await p.locator('#sdPassos').inputValue()==='8.000',await p.locator('#sdPassos').inputValue());
      ok('meta antiga de 75 h mostra o padrão 7',await p.locator('#sdSono').inputValue()==='7',await p.locator('#sdSono').inputValue());
      ok('meta válida (45 min) fica',await p.locator('#sdTreino').inputValue()==='45');
      ok('nada apagado do aparelho antes de salvar',await p.evaluate(()=>localStorage.getItem('ascensao-saude-metas'))==='{"passos":10,"sono":75,"treino":45}');
      errsAll.push(...errs);await ctx.close();}
  }catch(e){ok('execução sem exceção',false,e.message);}
  ok('sem erro de JS/console',errsAll.length===0,errsAll.slice(0,3));
  await b.close();const f=R.filter(r=>r.startsWith('FAIL'));console.log(R.join('\n'));console.log(`\n${R.length-f.length}/${R.length} PASS`);process.exit(f.length?1:0);})();
