// Ponte · Pix e caixinha (server/ponte-pix.gs): atalho registra Pix recebido e saldo da caixinha; o app busca e confirma.
// ANTES: não existia (Pix só entrava digitado no app). Testa valores BR, fila, confirmação apaga e nada em planilha.
// Node puro: node qa/ponte-pix-gs.test.js
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const P=require('./ponte-mock')(['ponte-pix.gs']);P.props.ASC_CHAVE='chave-teste-123456';const K='chave-teste-123456';
ok('pix "1.234,56" vira 1234.56',P.post({k:K,acao:'pix',valor:'1.234,56'}).ok&&P.post({k:K,acao:'pixLer'}).pix[0].v===1234.56);
P.post({k:K,acao:'pix',valor:'R$ 1.500'});ok('"R$ 1.500" vira 1500 (milhar sem centavos)',P.post({k:K,acao:'pixLer'}).pix[1].v===1500);
P.post({k:K,acao:'pixOk',ids:[P.post({k:K,acao:'pixLer'}).pix[1].id]});
P.post({k:K,acao:'pix',valor:'R$ 50'});P.post({k:K,acao:'pix',valor:80.5});
let L=P.post({k:K,acao:'pixLer'});ok('fila com 3 Pix e dia',L.pix.length===3&&L.pix.every(x=>x.id&&x.dia==='2026-12-07'),JSON.stringify(L.pix));
ok('valor zero ou texto: recusa',P.post({k:K,acao:'pix',valor:'0'}).ok===false&&P.post({k:K,acao:'pix',valor:'abc'}).ok===false);
P.post({k:K,acao:'caixinha',valor:'2.500,00'});ok('caixinha guardada',P.post({k:K,acao:'pixLer'}).caixinha.v===2500);
P.post({k:K,acao:'pixOk',ids:[L.pix[0].id,L.pix[1].id]});L=P.post({k:K,acao:'pixLer'});
ok('confirmados saem da fila',L.pix.length===1&&L.pix[0].v===80.5);
ok('sem chave: recusa',P.post({acao:'pixLer'}).ok===false);
ok('guardado em Propriedades do script, não em planilha',!!P.props.pix&&!P.ctx.SpreadsheetApp);
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);
