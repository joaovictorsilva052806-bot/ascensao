// Deploy minificado falhava logo depois do upload: em 08/12 17h58 e 18h58 o deploy-pages perguntou pelo artefato
// menos de 1 s depois de subir (~50 MB) e a API ainda não listava: 'No artifacts named "github-pages-1"'. O site ficava
// sem minificar (só o deploy da branch) até alguém rodar o workflow de novo à mão.
// Antes: deploy-pages logo depois do upload, sem espera e sem 2ª tentativa. Agora: espera o artefato aparecer na API
// (mesmo nome, mesmo run) e, se o deploy falhar, espera 30 s e tenta 1x de novo. Só workflow: app, dados e cache iguais.
// Rode com: node qa/pages-min-artefato.test.js
const fs=require('fs');const path=require('path');
const y=fs.readFileSync(path.join(__dirname,'..','.github/workflows/pages-min.yml'),'utf8');
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
// passos do job, na ordem (cada um começa em "      - ")
const steps=y.split('\n      - ').slice(1).map(s=>'- '+s);
const iUp=steps.findIndex(s=>/uses: actions\/upload-pages-artifact@/.test(s));
const deps=steps.map((s,i)=>[s,i]).filter(([s])=>/uses: actions\/deploy-pages@/.test(s));
const iWait=steps.findIndex(s=>/actions\/runs\/\$\{\{ github\.run_id \}\}\/artifacts/.test(s));
const nUp=((steps[iUp]||'').match(/\n\s+name:\s*(.+)/)||[])[1];
ok('upload do artefato existe',iUp>=0);
ok('passo que espera o artefato aparecer na API deste run',iWait>=0);
ok('a espera vem depois do upload e antes do 1º deploy',iWait>iUp&&deps.length&&iWait<deps[0][1],`upload ${iUp}, espera ${iWait}, deploy ${deps.length?deps[0][1]:'-'}`);
const w=steps[iWait]||'';
ok('a espera procura o artefato pelo mesmo nome do upload',!!nUp&&(w.includes(nUp)),nUp);
ok('a espera tem teto (laço com sleep, não infinito)',/for i in \$\(seq 1 \d+\)/.test(w)&&/sleep \d+/.test(w));
ok('dois deploy-pages (1ª tentativa e 2ª)',deps.length===2,'achei '+deps.length);
const [d1,d2]=[(deps[0]||[''])[0],(deps[1]||[''])[0]];
ok('1º deploy não derruba o job sozinho (continue-on-error)',/continue-on-error:\s*true/.test(d1)&&/id:\s*deployment\b/.test(d1));
ok('2º deploy só roda se o 1º falhou',/if:\s*steps\.deployment\.outcome == 'failure'/.test(d2));
ok('2º deploy SEM continue-on-error (se falhar de novo, o job fica vermelho)',!!d2&&!/continue-on-error/.test(d2));
ok('os dois deploys leem o artefato pelo nome do upload',[d1,d2].every(d=>((d.match(/artifact_name:\s*(.+)/)||[])[1]||'')===nUp));
ok('pausa antes da 2ª tentativa',steps.some(s=>/if:\s*steps\.deployment\.outcome == 'failure'/.test(s)&&/sleep \d+/.test(s)));
ok('endereço do ambiente vem de qualquer uma das tentativas',/steps\.deployment\.outputs\.page_url \|\| steps\.deployment2\.outputs\.page_url/.test(y));
ok('token pode ler artefatos (actions: read)',/actions:\s*read/.test(y));
ok('segue desligado sem PAGES_MIN',/vars\.PAGES_MIN == '1'/.test(y));
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} passaram`);process.exit(f?1:0);
