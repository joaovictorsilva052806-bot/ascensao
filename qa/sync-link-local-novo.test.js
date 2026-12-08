// Ligar a planilha num aparelho que restaurou backup e jogou dias sem link: o local (mais novo) sobe, não é trocado pela planilha velha (08/12).
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/sync-link-local-novo.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>{R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));};
const SID='AKfycbTESTE_1234567890abcdefghij';const EXEC='https://script.google.com/macros/s/'+SID+'/exec';
const E=(q)=>[{q,kind:'full',xp:10,stat:'mente',bonus:0,t:'x'}];
const CFG={version:3,name:'JV',startDate:'2026-11-01',quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const RPG={cls:{id:'mago',style:'fant',name:'Mago'}};
const base={};for(let d=21;d<=30;d++)base['2026-11-'+d]=E('q1');
const SHEET={log:base,extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{},rpg:RPG,updatedAt:'2026-12-05T11:50:00.000Z'};
async function caso(b,loc,nome,espera){
  const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));
  const S={prog:JSON.parse(JSON.stringify(SHEET))};let posts=0;
  await ctx.route('https://script.google.com/**',async r=>{const q=r.request();
    if(q.method()==='POST'){posts++;S.prog=JSON.parse(q.postData()).progress;return r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'});}
    return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({config:CFG,progress:S.prog})});});
  await p.goto(U+'privacidade/');
  await p.evaluate(([c,o])=>{localStorage.setItem('ascensao-cfg',JSON.stringify(c));localStorage.setItem('ascensao-prog',JSON.stringify(o));localStorage.setItem('ascensao-season','2');},[CFG,loc]);
  await p.goto(U);await p.waitForTimeout(800);
  await p.evaluate(e=>{document.getElementById('syncUrl').value=e;document.getElementById('syncSave').click();},EXEC);await p.waitForTimeout(3500);
  const st=await p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-prog')||'{}'));
  if(espera==='local'){
    ok(nome+': aparelho manteve o dia jogado sem link',st.log&&st.log['2026-12-06']&&st.log['2026-12-06'].length);
    ok(nome+': subiu o local para a planilha',posts>0&&S.prog.log['2026-12-06'],'posts='+posts);
    ok(nome+': planilha velha guardada como cópia',await p.evaluate(()=>!!localStorage.getItem('ascensao-prog-planilha')));
  }else{
    ok(nome+': aparelho novo recebeu a planilha',st.log&&st.log['2026-11-30']&&st.log['2026-11-30'].length);
  }
  ok(nome+': sem erro de página',errs.length===0,errs.join(' | '));await ctx.close();}
(async()=>{const b=await chromium.launch();
  const loc=JSON.parse(JSON.stringify(SHEET));loc.log['2026-12-06']=E('q1');loc.log['2026-12-07']=E('q1');loc.updatedAt='2026-12-07T13:35:00.000Z';
  await caso(b,loc,'A (restaurou e jogou)','local');
  const novo={log:{},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{}};
  await caso(b,novo,'B (instalação nova)','planilha');
  await b.close();console.log(R.join('\n'));process.exit(R.some(x=>x.startsWith('FAIL'))?1:0);})();
