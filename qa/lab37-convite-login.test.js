// Convite do Dudu (lab37/convite-dudu/) depois dos logins ligados (16/12/2026).
// Antes: o botão principal "Começar a missão 1" levava o professor ao app do aluno, que agora pede um código que ele não tem.
// Agora: o botão principal abre o painel do professor (../prof/) e o convite explica a entrada sem senha (e-mail + código de 6 números).
const fs=require('fs');const h=fs.readFileSync(__dirname+'/../lab37/convite-dudu/index.html','utf8');
const R=[];const ok=(n,c)=>R.push((c?'PASS ':'FAIL ')+n);
const botoes=[...h.matchAll(/<a class="btn( sec)?" href="([^"]+)">([^<]+)<\/a>/g)];
ok('botão principal do convite abre o painel do professor',botoes.length>0&&botoes[0][2]==='../prof/'&&!botoes[0][1]);
ok('convite explica a entrada: código de 6 números no 1º acesso e depois a senha que o próprio professor cria',/código de 6 números/.test(h)&&/crie a sua senha/.test(h)&&/Só você escolhe/.test(h));
ok('o app do aluno continua a um toque, como botão secundário',botoes.some(b=>b[1]&&b[2]==='../'));
ok('convite não fala mais em "missão 1" como porta de entrada do professor',!/missão 1/.test(h));
ok('nenhum e-mail escrito no convite (repositório público)',!/[\w.+-]+@[\w-]+\.[\w.]+/.test(h));
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} PASS`);process.exit(f?1:0);
