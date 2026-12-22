// Arquivos .ics da agenda (iPhone/PC) válidos pela RFC 5545.
// Problema (revisão horária 13/12): o icsEsc do tools/base.html (usado no "Adicionar todos à agenda" do Mais e no 📅 da tarefa,
// tools/apps.js) não escapava a barra "\": um título como "C:\notas" virava "\n" (quebra de linha) ou escape inválido na agenda.
// E nenhum dos 3 arquivos (Mais, 📅 da tarefa, Aviso diário do tools/lemb.js) dobrava linha com mais de 75 bytes, regra 3.1 da RFC:
// DESCRIPTION com o link do app passa de 75 bytes sempre; leitor rígido pode recusar ou cortar.
// Antes: barra crua e linhas de 90-150 bytes. Depois: "\\" escapada e toda linha física ≤ 75 bytes, sem partir acento/emoji,
// e o texto desdobrado (RFC: CRLF + espaço some) volta igual ao original.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/ics-valido.test.js
const {chromium}=require('playwright');const fs=require('fs');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const TIT='Revisar C:\\notas; cap. 3, parte 2 — leitura guiada com resumo e mapa mental ✍️ até o fim';
const QS=[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true},{id:'t_cal',title:TIT,ifThen:'Às 19h30, abro o caderno',xp:15,stat:'mente'},
  {id:'s_rev',title:'Revisão rápida \\ caderno',minTitle:'5 min',xp:10,stat:'mente'},{id:'s_sono',title:'Desligar telas',xp:10,stat:'corpo'}];
const CFG={version:3,name:'Teste',startDate:'2026-11-20',profile:{name:'Ana',age:'18 a 29',wake:'07:00',sleep:'23:00'},quests:QS};
const PROG={log:{},rpg:{cls:{id:'mago',style:'fant',name:'Mago',stat:'mente'},cg:1},simple:{off:'2026-11-01'},velho:'fica'};
const IOS='Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1';
process.on('unhandledRejection',e=>{console.log(R.join('\n'));console.log('ERRO',String(e.message).split('\n')[0]);process.exit(1);});
function confere(tag,buf){const raw=buf.toString('utf8');const fis=buf.toString('latin1').split('\r\n');
  const longas=fis.filter(l=>l.length>75);ok(tag+'toda linha física ≤ 75 bytes',!longas.length,longas.length+' linhas, maior '+Math.max(0,...longas.map(l=>l.length)));
  // cada linha física sozinha é UTF-8 válido (dobra não parte acento nem emoji)
  const quebrada=buf.toString('binary').split('\r\n').filter(l=>Buffer.from(l,'binary').toString('utf8').includes('\uFFFD'));
  ok(tag+'dobra não parte letra acentuada nem emoji',!quebrada.length,quebrada[0]);
  ok(tag+'só CRLF (nenhum \\n solto)',!/[^\r]\n/.test(raw));
  const un=raw.replace(/\r\n[ \t]/g,'');return un;}
(async()=>{const b=await chromium.launch();
for(const [route,pre] of [['comecar/','asc-u'],['','ascensao']]){
  const ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',userAgent:IOS,isMobile:true,hasTouch:true,acceptDownloads:true,timezoneId:'America/Sao_Paulo'});
  const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await p.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/,r=>r.abort());
  await p.goto(U+'privacidade/');
  await p.evaluate(([c,o,pre])=>{localStorage.clear();localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');
    for(const [k,v] of [['perm','1'],['intro','1'],['news','99'],['tele','{"asked":1}'],['systip','1']])localStorage.setItem(pre+'-'+k,v);},[CFG,PROG,pre]);
  await p.goto(U+route);await p.waitForTimeout(1500);
  await p.evaluate(()=>{for(const m of document.querySelectorAll('.sysmodal'))m.hidden=true;});
  const tag=(route||'/')+': ';
  const baixa=async(fn)=>{const dl=p.waitForEvent('download',{timeout:5000}).catch(()=>null);await p.evaluate(fn);const d=await dl;return d?fs.readFileSync(await d.path()):null;};
  // 1) 📅 da tarefa (tools/apps.js)
  await p.evaluate(()=>{document.querySelectorAll('#quests details').forEach(d=>d.open=true);const c=document.querySelector('#quests .quest[data-q="t_cal"]');if(c)c.classList.add('open');});
  const tem=await p.evaluate(()=>!!document.querySelector('#quests .quest[data-q="t_cal"] .qapp .apc'));
  ok(tag+'📅 na tarefa com horário',tem);
  if(tem){const buf=await baixa(()=>document.querySelector('#quests .quest[data-q="t_cal"] .qapp .apc').click());
    ok(tag+'📅 baixa .ics',!!buf);if(buf){const un=confere(tag+'📅 ',buf);
      const esp='SUMMARY:Ascension: '+TIT.split('\\').join('\\\\').split(';').join('\\;').split(',').join('\\,');const sm=(un.match(/SUMMARY:[^\r]*/)||[''])[0];ok(tag+'📅 título com \\ ; , escapados',sm===esp,JSON.stringify(sm));
      ok(tag+'📅 desdobrado mantém DTSTART e alarme',/\r\nDTSTART:\d{8}T193000\r\n/.test(un)&&/BEGIN:VALARM[\s\S]*TRIGGER:PT0M/.test(un));}}
  // 2) Mais > "Adicionar todos à agenda" (tools/base.html buildICS)
  const temCal=await p.evaluate(()=>!!document.getElementById('calIcs'));
  ok(tag+'botão "Adicionar todos à agenda" existe',temCal);
  if(temCal){const buf=await baixa(()=>document.getElementById('calIcs').click());ok(tag+'Mais baixa .ics',!!buf);
    if(buf){const un=confere(tag+'Mais ',buf);
      ok(tag+'Mais: barra do título escapada',/Revisão rápida \\\\ caderno/.test(un),(un.match(/DESCRIPTION:Revis[^\r]*/)||[''])[0]);
      ok(tag+'Mais: link do app inteiro na descrição',un.includes('\\n'+U)&&/DESCRIPTION:[^\r]*\\nhttp/.test(un));}}
  // 3) Aviso diário (tools/lemb.js)
  await p.evaluate(()=>{const t=document.getElementById('sysTipYes');if(t)t.click();else if(document.getElementById('lembBtn'))document.getElementById('lembBtn').click();});
  await p.waitForTimeout(400);
  if(!(await p.locator('#lembOffer').isVisible().catch(()=>false)))await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>/aviso diário/i.test(x.textContent));if(b)b.click();});
  await p.waitForTimeout(300);const temL=await p.locator('#lembAdd').isVisible().catch(()=>false);
  ok(tag+'oferta do aviso diário abre',temL);
  if(temL){const buf=await baixa(()=>document.getElementById('lembAdd').click());ok(tag+'aviso diário baixa .ics',!!buf);
    if(buf){const un=confere(tag+'aviso ',buf);ok(tag+'aviso: título e link inteiros',/SUMMARY:⚔️ Ascension: sua missão de hoje\r\n/.test(un)&&/DESCRIPTION:[^\r]*\\nhttp/.test(un)&&un.includes(U));}}
  const pr=await p.evaluate(pre=>JSON.parse(localStorage.getItem(pre+'-prog')||'{}'),pre);
  ok(tag+'campo antigo intacto',pr.velho==='fica',JSON.stringify(pr).slice(0,100));
  ok(tag+'console sem erro',!errs.length,errs.join(' | '));
  await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} PASS`);process.exit(f?1:0);})();
