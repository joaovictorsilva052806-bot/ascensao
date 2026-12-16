// Chave do Apps Script da planilha (Code.gs), testado em Node com Google falso (16/12/2026, achado alto da revisão).
// Antes: doGet e doPost não pediam nada. Quem soubesse o endereço /exec lia todo o progresso e a config (com a chave do
// painel do Criador) e podia sobrescrever o progresso. No código antigo B1, B2 e B4 falham.
// Agora: com a propriedade ASC_SYNC_CHAVE, só quem manda sk certo lê ou grava; sem a propriedade, tudo como antes.
// Rode com: node qa/code-gs-chave.test.js
const fs=require('fs'),vm=require('vm');const SRC=fs.readFileSync(__dirname+'/../Code.gs','utf8');
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
function gs(props){const cells={'dados!A1':JSON.stringify({quests:[{id:'q1'}],painel:{k:'segredo-do-painel'}}),'dados!A2':JSON.stringify({log:{'2026-12-01':[{q:'q1',xp:40}]}})};let writes=0;
  const sheet=n=>({getRange:a=>({getValue:()=>cells[n+'!'+a]||'',setValue:v=>{cells[n+'!'+a]=v;writes++;}}),clear:()=>{},appendRow:()=>{}});
  const ctx={SpreadsheetApp:{openById:()=>({getSheetByName:sheet,insertSheet:sheet})},
    ContentService:{createTextOutput:t=>({setMimeType:()=>({body:t})}),MimeType:{JSON:'json'}},
    LockService:{getScriptLock:()=>({waitLock:()=>{},releaseLock:()=>{}})},
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]||null})},JSON};
  vm.createContext(ctx);vm.runInContext(SRC,ctx);
  return {get:q=>JSON.parse(ctx.doGet({parameter:q||{}}).body),post:b=>JSON.parse(ctx.doPost({postData:{contents:JSON.stringify(b)}}).body),cells,writes:()=>writes};}
const PROG={log:{'2026-12-02':[{q:'q1',xp:40}]},updatedAt:'2026-12-02T10:00:00Z'};
{const g=gs({});const r=g.get();ok('A1: sem a propriedade, GET funciona como antes',!!(r.config&&r.progress),JSON.stringify(r).slice(0,120));
  const w=g.post({progress:PROG});ok('A2: sem a propriedade, POST grava como antes',w.ok===true&&/2026-12-02/.test(g.cells['dados!A2']),JSON.stringify(w));}
{const K='chave-longa-1234567890';const g=gs({ASC_SYNC_CHAVE:K});
  const r=g.get();ok('B1: com chave no script, GET sem sk não devolve nada',!r.config&&!r.progress&&r.err==='chave',JSON.stringify(r).slice(0,160));
  ok('B2: a chave do painel não vaza sem sk',!/segredo-do-painel/.test(JSON.stringify(r)));
  ok('B3: GET com sk certo devolve config e progresso',!!(g.get({sk:K}).progress));
  const w=g.post({progress:PROG});ok('B4: POST sem sk não grava',w.ok===false&&!/2026-12-02/.test(g.cells['dados!A2'])&&g.writes()===0,JSON.stringify(w));
  const w2=g.post({progress:PROG,sk:'errada-1234567890'});ok('B5: POST com sk errado não grava',w2.ok===false&&g.writes()===0);
  const w3=g.post({progress:PROG,sk:K});ok('B6: POST com sk certo grava',w3.ok===true&&/2026-12-02/.test(g.cells['dados!A2']));}
{
  ok('C1: código do app manda sk no GET e no POST quando há chave',/&sk="\+encodeURIComponent\(SYNCK\)/.test(fs.readFileSync(__dirname+'/../tools/base.html','utf8'))&&/\{progress:data,sk:SYNCK\}/.test(fs.readFileSync(__dirname+'/../tools/base.html','utf8')));
  ok('C2: resposta {ok:false} da planilha não conta como "salvo"',/if\(j&&j\.ok===false\)throw 0;syncMarkOk\(\)/.test(fs.readFileSync(__dirname+'/../tools/base.html','utf8')));}
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} PASS`);process.exit(f?1:0);
