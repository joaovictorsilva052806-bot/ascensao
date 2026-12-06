// Deploy minificado: "Re-run failed jobs" precisa funcionar. Em 05/12 (commit 81c0d30) o deploy colidiu com o da branch
// e cada re-run achava 2 artefatos "github-pages" no mesmo run ("Multiple artifacts ... Artifact count is 2"), falhando sempre.
// O nome do artefato agora leva github.run_attempt, no upload E no deploy. Só workflow: app, dados e cache iguais.
// Rode com: node qa/pages-min-rerun.test.js
const fs=require('fs');const path=require('path');
const y=fs.readFileSync(path.join(__dirname,'..','.github/workflows/pages-min.yml'),'utf8');
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const step=(uses)=>{const i=y.indexOf('uses: '+uses);if(i<0)return '';const j=y.indexOf('\n      - ',i);return y.slice(i,j<0?y.length:j);};
const up=step('actions/upload-pages-artifact@'),dep=step('actions/deploy-pages@');
const nUp=(up.match(/\n\s+name:\s*(.+)/)||[])[1],nDep=(dep.match(/artifact_name:\s*(.+)/)||[])[1];
ok('upload-pages-artifact existe',!!up);
ok('deploy-pages existe',!!dep);
ok('nome do artefato no upload muda por tentativa',!!nUp&&/github\.run_attempt/.test(nUp),nUp||'sem name');
ok('deploy-pages lê o artefato pelo mesmo nome',!!nDep&&nDep===nUp,(nDep||'sem artifact_name')+' x '+nUp);
ok('workflow continua desligado sem PAGES_MIN',/vars\.PAGES_MIN == '1'/.test(y));
ok('concurrency pages sem cancelar deploy em andamento',/group:\s*pages/.test(y)&&/cancel-in-progress:\s*false/.test(y));
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} passaram`);process.exit(f?1:0);
