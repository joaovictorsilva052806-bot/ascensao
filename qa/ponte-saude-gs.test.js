// Ponte · Saúde (server/ponte-saude.gs): o atalho do iPhone manda passos, sono e treino; a ponte guarda 7 dias, sem planilha.
// ANTES: não existia. Testa chave obrigatória, sono em minutos vira horas, envio parcial não apaga o que já veio e limite de 7 dias.
// Node puro: node qa/ponte-saude-gs.test.js
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const P=require('./ponte-mock')(['ponte-saude.gs']);P.props.ASC_CHAVE='chave-teste-123456';const K='chave-teste-123456';
ok('sem chave: recusa',P.post({acao:'saude',passos:100}).erro==='chave');
ok('chave errada: recusa',P.post({k:'x',acao:'saude',passos:100}).ok===false);
ok('sem ASC_CHAVE configurada: recusa',require('./ponte-mock')(['ponte-saude.gs']).post({k:'',acao:'saude'}).ok===false);
ok('ação desconhecida: recusa',P.post({k:K,acao:'nada'}).erro==='acao');
ok('grava o dia de hoje',P.post({k:K,acao:'saude',passos:'8123',sono:'7,5',treino:40}).dia==='2026-12-07');
let s=P.post({k:K,acao:'saudeLer'}).saude['2026-12-07'];
ok('números certos (vírgula decimal)',s.passos===8123&&s.sono===7.5&&s.treino===40,JSON.stringify(s));
P.post({k:K,acao:'saude',passos:9000});s=P.post({k:K,acao:'saudeLer'}).saude['2026-12-07'];
ok('envio parcial não apaga sono e treino',s.passos===9000&&s.sono===7.5&&s.treino===40,JSON.stringify(s));
P.post({k:K,acao:'saude',dia:'2026-12-06',sono:450});
ok('sono em minutos vira horas',P.post({k:K,acao:'saudeLer'}).saude['2026-12-06'].sono===7.5);
for(let d=1;d<=9;d++)P.post({k:K,acao:'saude',dia:'2026-11-0'+d,passos:d});
const dias=Object.keys(P.post({k:K,acao:'saudeLer'}).saude);
ok('guarda só os últimos 7 dias',dias.length===7&&dias.includes('2026-12-07'),dias.join(','));
ok('valor absurdo é cortado',(P.post({k:K,acao:'saude',passos:-5,treino:'abc'}),P.post({k:K,acao:'saudeLer'}).saude['2026-12-07'].passos===9000));
P.post({k:K,acao:'saude',dia:'2026-12-05',sono:27000});ok('sono em segundos vira horas',P.post({k:K,acao:'saudeLer'}).saude['2026-12-05'].sono===7.5);
P.post({k:K,acao:'saude',dia:'2026-12-04',sono:200});ok('sono acima de 16 h é cortado',P.post({k:K,acao:'saudeLer'}).saude['2026-12-04'].sono<=16);
ok('dia no futuro: recusa',P.post({k:K,acao:'saude',dia:'2027-01-01',passos:5}).ok===false&&!P.post({k:K,acao:'saudeLer'}).saude['2027-01-01']);
ok('ação herdada (constructor) não responde',P.post({k:K,acao:'constructor'}).erro==='acao');
ok('GET não mostra dado nenhum',!JSON.stringify(P.get()).includes('9000')&&P.get().acoes.includes('saude'));
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);
