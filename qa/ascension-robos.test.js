// Robôs grátis do GitHub para o Ascension (16/12/2026): vigia semanal do site publicado e fila de PRs.
// Antes: nenhum robô media acessibilidade e nota do Lighthouse do app publicado, e ninguém via de relance que
// nenhum dos 70+ PRs abertos estava pronto para o Merge (o trem #562 estava em conflito com a main).
// Agora: os dois workflows existem e seguem as regras do repo público: nenhum segredo além do GITHUB_TOKEN,
// permissões mínimas, nunca escrevem no código, só abrem/atualizam issue, e o vigia bloqueia planilha e Apps Script.
// (CodeQL e Dependabot vêm do PR #564 e já valem para o repositório inteiro: não duplicar aqui.)
const fs=require('fs'),D=__dirname+'/../';const ler=f=>fs.readFileSync(D+f,'utf8');
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const wf={vigia:ler('.github/workflows/ascension-vigia.yml'),fila:ler('.github/workflows/fila-prs.yml')};
const vjs=ler('qa/vigia/ascension-vigia.js'),fjs=ler('qa/vigia/fila-prs.mjs');
for(const [n,t] of Object.entries(wf)){
  ok(n+': nenhum segredo além do GITHUB_TOKEN padrão',!/secrets\./.test(t));
  ok(n+': declara permissões (mínimas)',/^permissions:\n(  [a-z-]+: (read|write)\n)+/m.test(t));
  ok(n+': nunca pede permissão de escrever no código nem em PR',!/(contents|pull-requests|actions|pages):\s*write/.test(t));
  ok(n+': tem horário e botão manual',/schedule:/.test(t)&&/workflow_dispatch:/.test(t));
  ok(n+': sem tabulação (YAML só aceita espaço)',!/\t/.test(t));
  ok(n+': nenhum "name:" sem aspas com dois-pontos no meio (o YAML quebra)',!/^\s*-? ?name: (?!["'])[^\n]*: /m.test(t),(t.match(/^\s*-? ?name: (?!["'])[^\n]*: .*$/m)||[''])[0]);
  ok(n+': não conflita com workflow existente (nome único)',fs.readdirSync(D+'.github/workflows').filter(f=>ler('.github/workflows/'+f).includes(t.match(/^name: (.+)$/m)[1])).length===1);
}
ok('vigia: só abre issue quando há achado, sem repetir',/assinatura:\$A/.test(wf.vigia)&&/outcome == 'failure'/.test(wf.vigia));
// 23/12/2026: a rodada de 21/12 registrou FAIL e terminou verde, porque "comando | tee" devolve o código do tee.
{const passos=t=>t.split(/\n(?=      - )/).filter(x=>/\| tee /.test(x));const ps=passos(wf.vigia);
ok('vigia: passo com "| tee" usa shell: bash (pipefail), senão a falha some',ps.length>0&&ps.every(x=>/^        shell: bash\b/m.test(x)),ps.length+' passo(s)');}
ok('vigia: bloqueia planilha, Apps Script e Forms (nunca toca dado real)',/hostname==='script\.google\.com'/.test(vjs)&&/hostname==='docs\.google\.com'&&x\.pathname\.startsWith\('\/forms'\)/.test(vjs)&&/ctx\.route\(u=>BLOQ\(/.test(vjs));
ok('vigia: olha raiz e /comecar/ (os 2 apps gerados)',/\['app \(raiz\)','\/'\]/.test(vjs)&&/'\/comecar\/'/.test(vjs));
ok('fila: só faz GET no GitHub',/'-X', 'GET'/.test(fjs)&&!/'(POST|PATCH|PUT|DELETE)'/.test(fjs));
ok('fila: não faz merge, não fecha e não comenta em PR',!/merge'|\/merge|state: ?'closed'|\/comments/.test(fjs));
ok('fila: reescreve uma issue só (PATCH), sem acumular comentário',/-X PATCH/.test(wf.fila)&&!/\/comments/.test(wf.fila));
ok('nenhum e-mail no código dos robôs',!/[\w.+-]+@[a-z][\w-]*\.[a-z]{2,}/i.test(vjs+fjs+wf.vigia+wf.fila));
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} PASS`);process.exit(f?1:0);
