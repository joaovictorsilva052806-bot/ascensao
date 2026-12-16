// Planilha por mês e chave automática (16/12/2026), testado em Node com Google falso (qa/fake-sheets.js).
// Antes: todo o progresso ia na célula A2, que guarda no máximo 50.000 letras. Com uso diário estourava em uns 5 meses
// e o salvamento parava. Agora o histórico vai na aba "log", uma linha por mês, em pedaços de até 40.000 letras.
// No Code.gs antigo M1 falha (1 ano de uso não cabe). Rode com: node qa/planilha-por-mes.test.js
const fs=require('fs'),vm=require('vm');const {fakeSS}=require('./fake-sheets');
const SRC=fs.readFileSync(process.env.CODE_GS||__dirname+'/../Code.gs','utf8');const APP=fs.readFileSync(__dirname+'/../tools/base.html','utf8');
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
function gs(init,props){props=props||{};const f=fakeSS(init);
  const ctx={SpreadsheetApp:{openById:()=>f.ss},ContentService:{createTextOutput:t=>({setMimeType:()=>({body:t})}),MimeType:{JSON:'json'}},
    LockService:{getScriptLock:()=>({waitLock:()=>{},releaseLock:()=>{}})},
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]||null,setProperty:(k,v)=>{props[k]=v;}})},JSON};
  vm.createContext(ctx);vm.runInContext(SRC,ctx);
  const post=b=>{try{return JSON.parse(ctx.doPost({postData:{contents:JSON.stringify(b)}}).body);}catch(e){return {erro:String(e.message||e)};}};
  return {f,props,get:q=>JSON.parse(ctx.doGet({parameter:q||{}}).body),post};}
// 1 ano de uso pesado: 365 dias, 15 tarefas por dia com nome longo
function ano(){const log={};const d0=Date.UTC(2026,0,1);for(let i=0;i<365;i++){const d=new Date(d0+i*864e5).toISOString().slice(0,10);
  log[d]=Array.from({length:15},(_,j)=>({q:'quest-'+j+'-estudar-a-materia-do-dia-com-calma',t:'2026-01-01T10:'+String(j).padStart(2,'0')+':00Z',xp:30,bonus:5,kind:j%3?'full':'min'}));}
  return {log,totalXP:123456,level:42,rpg:{classe:'mago'},money:999,caixinha:5,updatedAt:'2026-12-31T23:00:00Z'};}
{const g=gs({dados:[['{"quests":[]}']]});const P=ano();const w=g.post({progress:JSON.parse(JSON.stringify(P))});
  ok('M1: 1 ano de uso salva sem estourar a célula',w.ok===true,JSON.stringify(w).slice(0,160));
  const r=g.get();ok('M2: o que volta é igual ao que foi',r.progress&&JSON.stringify(r.progress.log)===JSON.stringify(P.log)&&r.progress.totalXP===123456&&r.progress.rpg&&r.progress.rpg.classe==='mago');
  ok('M3: valores em reais não vão para a planilha',!g.f.cells('dados').concat(g.f.cells('log')).some(v=>/"money"|"caixinha"/.test(v)));
  const lg=g.f.abas.log.g.rows.filter(Boolean);ok('M4: uma linha por mês na aba log',lg.length===12,String(lg.length));
  ok('M5: todo pedaço começa com ~ (planilha nunca lê como fórmula ou número)',g.f.cells('log').concat(g.f.abas.dados.g.rows[1]||[]).filter(v=>v!=null&&v!=='').every(v=>String(v).charAt(0)==='~'));
  ok('M6: nenhuma célula passa de 40.001 letras',g.f.cells('log').concat(g.f.cells('dados')).every(v=>String(v).length<=40001));
  ok('M7: placar com uma linha por dia',(g.f.abas.placar.g.rows.filter(Boolean).length)===366);
  const P2={log:{'2026-12-30':[{q:'a',xp:1}]}};g.post({progress:P2});const r2=g.get();
  ok('M8: salvar menos meses não deixa mês velho para trás',JSON.stringify(r2.progress.log)===JSON.stringify(P2.log),JSON.stringify(r2.progress&&Object.keys(r2.progress.log)).slice(0,120));}
{const OLD={log:{'2026-11-01':[{q:'velha',xp:10}]},totalXP:10};const g=gs({dados:[['{"quests":[]}'],[JSON.stringify(OLD)]]});
  const r=g.get();ok('V1: planilha no formato antigo (tudo em A2) continua sendo lida',r.progress&&r.progress.log['2026-11-01'][0].q==='velha'&&!!r.config);
  g.post({progress:{log:{'2026-11-01':[{q:'velha',xp:10}],'2026-12-01':[{q:'nova',xp:20}]},totalXP:30}});const r2=g.get();
  ok('V2: depois do primeiro salvamento passa para o formato novo sem perder nada',r2.progress.log['2026-11-01']&&r2.progress.log['2026-12-01']&&!/velha/.test((g.f.abas.dados.g.rows[1]||[]).join('')));}
{const K='a1'.repeat(24);const g=gs({});
  ok('K1: sem chave e sem propriedade, funciona como antes',g.post({progress:{log:{'2026-12-02':[]}}}).ok===true&&!g.props.ASC_SYNC_CHAVE);
  ok('K2: chave curta não vira a chave do servidor',g.post({progress:{log:{}},sk:'curta-123'}).ok===true&&!g.props.ASC_SYNC_CHAVE);
  ok('K3: o primeiro salvamento com chave guarda a chave',g.post({progress:{log:{'2026-12-02':[]}},sk:K}).ok===true&&g.props.ASC_SYNC_CHAVE===K);
  ok('K4: depois disso, outra chave não grava',g.post({progress:{log:{'2026-12-03':[]}},sk:'b2'.repeat(24)}).err==='chave');
  ok('K5: depois disso, GET sem chave não devolve nada',g.get().err==='chave'&&!!g.get({sk:K}).progress);}
ok('A1: o app cria a própria chave aleatória',/function syncNovaK\(\)[^\n]*crypto\.getRandomValues/.test(APP));
ok('A2: o app manda a chave no GET e no POST',/"t="\+Date\.now\(\)\+\(syncNovaK\(\)\?"&sk="\+encodeURIComponent\(SYNCK\)/.test(APP)&&/function syncOpt\(o\)\{if\(syncNovaK\(\)\)/.test(APP));
ok('A3: botão Ligar outro aparelho monta o link com a chave',/id="syncLink"/.test(APP)&&/"#s="\+m\[1\]\+\(SYNCK\?"&sk="\+SYNCK:""\)/.test(APP));
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} PASS`);process.exit(f?1:0);
