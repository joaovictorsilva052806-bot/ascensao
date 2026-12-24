// Mais > Ponte Google, Saúde do iPhone e Spotify no Foco (publicados 11/12): alvos de toque com 44 px (regra 6 do CLAUDE.md).
// ANTES: a caixa "Abrir sozinho quando o foco começar" do Spotify tinha 13x13 px e a linha dela 16 px; os campos de metas
// da Saúde tinham 24 px de altura e os de endereço/chave/link 43 px. DEPOIS: tudo com 44 px ou mais, e a linha inteira marca.
// Rode com: python3 -m http.server 8000 & node qa/mais-ponte-alvos.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},money:{goal:1000,label:'Meta'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{'2026-12-01':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-12-01T10:00:00Z'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{}};
(async()=>{const b=await chromium.launch();let falhou=0;
for(const vw of [390,320]){const ctx=await b.newContext({viewport:{width:vw,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await ctx.addInitScript(ls=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');for(const k in ls)localStorage.setItem(k,ls[k]);},
    {'ascensao-cfg':JSON.stringify(CFG),'ascensao-prog':JSON.stringify(PROG),'ascensao-season':'2','asc-d1-qa':'1','asc-gate-qa':'1','ascensao-tele':'{"asked":1}'});
  await p.goto(U);await p.waitForTimeout(3500);
  // fecha janelas do Sistema pelo botão (nunca removendo do DOM)
  for(let i=0;i<6;i++){const b2=await p.$('.sysmodal:not([hidden]) button');if(!b2)break;await b2.click({force:true}).catch(()=>{});await p.waitForTimeout(300);}
  await p.click('[data-go="mais"]');await p.waitForTimeout(400);
  await p.evaluate(()=>{const sec=document.getElementById('syncUrl').closest('section');if(!sec.classList.contains('open'))sec.querySelector('.fhd').click();
    ['ptBox','sdBox','spBox'].forEach(id=>{const d=document.getElementById(id);if(d)d.open=true;});});
  await p.waitForTimeout(600);
  const m=await p.evaluate(()=>{const o={};for(const id of ['ptUrl','ptKey','sdPassos','sdSono','sdTreino','spUrl','spSave','spTest','spOff','sdSave']){const e=document.getElementById(id);o[id]=e?Math.round(e.getBoundingClientRect().height*10)/10:-1;}
    const l=document.getElementById('spAuto').closest('label').getBoundingClientRect();o.linhaAuto=Math.round(l.height*10)/10;o.larguraAuto=Math.round(l.width);return o;});
  for(const k of ['ptUrl','ptKey','sdPassos','sdSono','sdTreino','spUrl','spSave','spTest','spOff','sdSave'])ok(vw+'px · '+k+' com 44 px',m[k]>=44,m[k]+'px');
  ok(vw+'px · linha "Abrir sozinho" com 44 px',m.linhaAuto>=44,m.linhaAuto+'px');
  // tocar no texto da linha (longe da caixinha) desmarca e marca de novo
  const lab=await p.$('#spBox>label');await lab.evaluate(e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(300);const bb=await lab.boundingBox();
  await p.mouse.click(bb.x+bb.width-20,bb.y+bb.height/2);const c1=await p.$eval('#spAuto',e=>e.checked);
  await p.mouse.click(bb.x+bb.width-20,bb.y+bb.height/2);const c2=await p.$eval('#spAuto',e=>e.checked);
  ok(vw+'px · toque no texto alterna a caixa',c1===false&&c2===true,c1+'/'+c2);
  const lado=await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);ok(vw+'px · sem rolagem lateral',lado);
  ok(vw+'px · progresso antigo intacto',await p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-prog')).log['2026-12-01'].length===1));
  ok(vw+'px · sem erro no console',errs.length===0,errs.join('|'));
  if(vw===390)await p.screenshot({path:require('os').tmpdir()+'/mais-ponte-alvos.png'}).catch(()=>{});
  await ctx.close();}
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' PASS');await b.close();process.exit(f?1:0);})();
