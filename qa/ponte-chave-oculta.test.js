// Ponte Google (tools/ponte.js): a chave da ponte é uma senha (quem tem endereço + chave lê e grava Saúde, Agenda, planilha e Pix do JV).
// ANTES: #ptKey era um campo de texto comum; ao abrir Mais > Ponte a chave salva aparecia inteira (print da tela ou alguém do lado levava).
// AGORA: campo de senha, sem corretor/maiúscula automática, botão "Mostrar chave" (44 px, aria-pressed) para conferir, e volta a esconder ao salvar e ao fechar.
// Rode com: python3 -m http.server 8000 & node qa/ponte-chave-oculta.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const PU='https://script.google.com/macros/s/AKfycbTESTE1234567890abcdef/exec',CH='chave-de-teste-1234567';
const CFG={version:3,name:'Teste',startDate:'2026-11-01',profile:{age:'adult'},quests:[{id:'q1',title:'Ler',xp:10,stat:'mente',main:true}]};
const PROG={log:{'2026-12-01':[{q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:'2026-12-01T10:00:00Z'}]},extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{}};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await ctx.route('https://script.google.com/**',r=>r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'}));
  const seed={'ascensao-cfg':JSON.stringify(CFG),'ascensao-prog':JSON.stringify(PROG),'ascensao-season':'2','ascensao-ponte':JSON.stringify({u:PU,k:CH}),'asc-d1-qa':'1','asc-gate-qa':'1','ascensao-tele':'{"asked":1}'};
  await ctx.addInitScript(ls=>{if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');for(const k in ls)localStorage.setItem(k,ls[k]);},seed);
  await p.goto(U);await p.waitForTimeout(3000);
  // fecha janelas do Sistema pelo botão (nunca removendo do DOM)
  for(let i=0;i<6;i++){const b2=await p.$('.sysmodal:not([hidden]) button.ghost,.sysmodal:not([hidden]) button');if(!b2)break;await b2.click({force:true}).catch(()=>{});await p.waitForTimeout(300);}
  // aba Mais, seção da planilha (sanfona) e a Ponte aberta
  await p.click('[data-go="mais"]');await p.waitForTimeout(400);
  await p.evaluate(()=>{const sec=document.getElementById('syncUrl').closest('section');if(!sec.classList.contains('open'))sec.querySelector('.fhd').click();document.getElementById('ptBox').open=true;});
  await p.waitForTimeout(300);
  const k=await p.evaluate(()=>{const i=document.getElementById('ptKey');return {type:i.type,val:i.value,sp:i.getAttribute('spellcheck'),cap:i.getAttribute('autocapitalize')};});
  ok('chave salva continua carregada no campo',k.val===CH,k.val);
  ok('chave aparece escondida (campo de senha)',k.type==='password',k.type);
  ok('sem corretor nem maiúscula automática',k.sp==='false'&&k.cap==='off',JSON.stringify(k));
  const v=await p.evaluate(()=>{const x=document.getElementById('ptVer');if(!x)return null;const r=x.getBoundingClientRect();return {h:r.height,w:r.width,pr:x.getAttribute('aria-pressed'),ctl:x.getAttribute('aria-controls'),t:x.textContent};});
  ok('existe botão "Mostrar chave"',!!v&&/Mostrar chave/.test(v.t),JSON.stringify(v));
  ok('botão com 44 px ou mais de altura',!!v&&v.h>=44,v&&v.h);
  ok('botão diz o estado (aria-pressed=false) e aponta o campo',!!v&&v.pr==='false'&&v.ctl==='ptKey');
  if(v){await p.click('#ptVer');
    const s=await p.evaluate(()=>({t:document.getElementById('ptKey').type,pr:document.getElementById('ptVer').getAttribute('aria-pressed'),tx:document.getElementById('ptVer').textContent}));
    ok('tocar mostra a chave',s.t==='text'&&s.pr==='true'&&/Esconder/.test(s.tx),JSON.stringify(s));
    await p.click('#ptSave');await p.waitForTimeout(500);
    ok('salvar volta a esconder',await p.evaluate(()=>document.getElementById('ptKey').type==='password'));
    await p.click('#ptVer');await p.evaluate(()=>{document.getElementById('ptBox').open=false;});await p.waitForTimeout(200);
    ok('fechar a Ponte volta a esconder',await p.evaluate(()=>document.getElementById('ptKey').type==='password'&&document.getElementById('ptVer').getAttribute('aria-pressed')==='false'));}
  const pt=await p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-ponte')));
  ok('endereço e chave salvos iguais (nada mudou no formato)',pt&&pt.u===PU&&pt.k===CH,JSON.stringify(pt));
  ok('progresso antigo intacto',await p.evaluate(()=>JSON.parse(localStorage.getItem('ascensao-prog')).log['2026-12-01'].length===1));
  ok('sem erro no console',errs.length===0,errs.join('|'));
  console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' PASS');await b.close();process.exit(f?1:0);})();
