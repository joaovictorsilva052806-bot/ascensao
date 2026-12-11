// Ponte · Tarefas (server/ponte-tarefas.gs): tarefa marcada no app vira "feito" na aba Tarefas da planilha Ascension Tarefas.
// ANTES: a planilha só mandava tarefas para o app; nada voltava. Testa: acha pela data (texto ou data) + nome, cria F/G, desfaz.
// Node puro: node qa/ponte-tarefas-gs.test.js
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const G=[['data','tarefa','prioridade','tempo estimado','primeiro passo','',''],['2026-12-06','Fechar proposta',1,'40 min','x','',''],[new Date(2026,11,7),'Fechar proposta',1,'40 min','Abrir','',''],['07/12/2026','Responder lead',2,'15 min','y','','']];
const sh={getRange:(r,c,nr,nc)=>({getValue:()=>G[r-1][c-1],getValues:()=>G.slice(r-1,r-1+nr).map(l=>l.slice(c-1,c-1+nc)),setValues:v=>v.forEach((l,i)=>l.forEach((x,j)=>{G[r-1+i][c-1+j]=x;}))}),getLastRow:()=>G.length};
let aberto='',fusos=0;const SpreadsheetApp={openById:id=>{aberto=id;return {getSpreadsheetTimeZone:()=>{fusos++;return 'America/Sao_Paulo';},getSheetByName:n=>n==='Tarefas'?sh:null};}};
const P=require('./ponte-mock')(['ponte-tarefas.gs'],{SpreadsheetApp});P.props.ASC_CHAVE='chave-teste-123456';const K='chave-teste-123456';
ok('sem TAREFAS_ID: erro claro',/TAREFAS_ID/.test(P.post({k:K,acao:'feito',data:'2026-12-07',tarefa:'Fechar proposta'}).erro||''));
P.props.TAREFAS_ID='ID-DE-TESTE';
let r=P.post({k:K,acao:'feito',data:'2026-12-07',tarefa:'Fechar proposta',feito:true});
ok('acha a linha do dia certo (célula de data)',r.ok&&r.linha===3&&aberto==='ID-DE-TESTE',JSON.stringify(r));
ok('usa o fuso da planilha para ler a data',fusos>0);
ok('marca feito e hora',G[2][5]==='feito'&&/^2026-\d\d-\d\d \d\d:\d\d$/.test(G[2][6])&&G[1][5]==='');
ok('cria o cabeçalho F e G',G[0][5]==='feito'&&G[0][6]==='feito em');
ok('data em texto BR também',P.post({k:K,acao:'feito',data:'2026-12-07',tarefa:'Responder lead'}).linha===4&&G[3][5]==='feito');
P.post({k:K,acao:'feito',data:'2026-12-07',tarefa:'Fechar proposta',feito:false});
ok('desmarcar limpa',G[2][5]===''&&G[2][6]==='');
ok('tarefa que não existe: não mexe',P.post({k:K,acao:'feito',data:'2026-12-07',tarefa:'Outra'}).linha===0);
ok('dados ruins: recusa',P.post({k:K,acao:'feito',data:'ontem',tarefa:'x'}).ok===false);
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);
