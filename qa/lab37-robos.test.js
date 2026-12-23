// Robôs grátis do GitHub para o LAB 37 (16/12/2026): CodeQL, Dependabot e o vigia semanal.
// Antes: nenhum robô olhava a segurança do código nem o LAB 37 publicado depois que ele entrava no ar.
// Agora: estes arquivos existem e respeitam as regras do repositório público: nenhum segredo além do GITHUB_TOKEN,
// permissões mínimas, e o vigia só LÊ o servidor (a única ação que ele chama é a pública "config").
const fs=require('fs'),D=__dirname+'/../';const ler=f=>fs.readFileSync(D+f,'utf8');
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const wf={codeql:ler('.github/workflows/codeql.yml'),vigia:ler('.github/workflows/lab37-vigia.yml')},dep=ler('.github/dependabot.yml'),js=ler('qa/vigia/lab37-vigia.js');
for(const [n,t] of Object.entries(wf)){
  ok(n+': nenhum segredo além do GITHUB_TOKEN padrão',!/secrets\./.test(t));
  ok(n+': declara permissões (mínimas)',/^permissions:\n(  [a-z-]+: (read|write)\n)+/m.test(t));
  ok(n+': nunca pede permissão de escrever no código',!/contents:\s*write/.test(t));
  ok(n+': tem horário semanal e botão manual',/schedule:/.test(t)&&/workflow_dispatch:/.test(t));
  ok(n+': sem tabulação (YAML só aceita espaço)',!/\t/.test(t));
}
ok('codeql: analisa JavaScript',/languages: javascript-typescript/.test(wf.codeql));
ok('vigia: só abre issue quando há achado, sem repetir',/assinatura:\$A/.test(wf.vigia)&&/outcome == 'failure'/.test(wf.vigia));
ok('vigia: roda todos os testes do LAB 37 (qa/lab37-*.test.js)',/ls qa\/lab37-\*\.test\.js/.test(wf.vigia)&&fs.readdirSync(D+'qa').filter(f=>/^lab37-.*\.test\.js$/.test(f)).length>=3);
// 23/12/2026: a rodada de 21/12 registrou FAIL e terminou verde, porque "comando | tee" devolve o código do tee.
{const passos=t=>t.split(/\n(?=      - )/).filter(x=>/\| tee /.test(x));const ps=passos(wf.vigia);
ok('vigia: passo com "| tee" usa shell: bash (pipefail), senão a falha some',ps.length>0&&ps.every(x=>/^        shell: bash\b/m.test(x)),ps.length+' passo(s)');}
ok('vigia: axe entra por evaluate (a CSP do painel barra addScriptTag)',!/addScriptTag\(/.test(js)&&/p\.evaluate\(axe\)/.test(js));
const acoes=[...js.matchAll(/acao:'([^']+)'/g)].map(m=>m[1]);
ok('vigia: a única ação no servidor é a pública "config" (só leitura)',acoes.length===1&&acoes[0]==='config',acoes.join(','));
ok('vigia: não guarda e-mail nem dado de aluno no código',!/[\w.+-]+@[a-z][\w-]*\.[a-z]{2,}/i.test(js+wf.vigia));
ok('dependabot: atualiza as ações dos workflows, no máximo 3 PRs',/package-ecosystem: "github-actions"/.test(dep)&&/open-pull-requests-limit: 3/.test(dep));
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} PASS`);process.exit(f?1:0);
