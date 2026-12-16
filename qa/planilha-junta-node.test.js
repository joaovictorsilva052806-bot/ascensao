// Junção da planilha sem navegador (16/12/2026): roda a syncMerge de tools/base.html em Node, com dados de mentira.
// Antes: a função não existia, o ramo "planilha mais nova" do pull trocava o progresso inteiro, e a pergunta do aparelho
// "mais novo" só contava DIAS inteiros: tarefa do outro aparelho num dia que este também tinha sumia calada (falha no código antigo).
// Rode com: node qa/planilha-junta-node.test.js
const fs=require('fs');const s=fs.readFileSync(__dirname+'/../tools/base.html','utf8');
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const m=s.match(/function syncKey[\s\S]*?return n;}/);const st=s.match(/function syncStale[\s\S]*?\.length;}/);ok('syncMerge existe em tools/base.html',!!m);
ok('pull: ramo "planilha mais nova" junta em vez de trocar',/p\.updatedAt>prog\.updatedAt\)\)\)syncMerge\(p\);/.test(s));
if(m){const ls={};let saved=0;const ctx={localStorage:{setItem:(k,v)=>{ls[k]=v;}},sanProg:x=>JSON.parse(JSON.stringify(x)),save:()=>{saved++;},prog:null};
  const run=new Function('ctx',`with(ctx){${m[0]};${st?st[0]:''};ctx.syncMerge=syncMerge;ctx.syncStale=typeof syncStale==='function'?syncStale:null;}`);run(ctx);
  const E=(q,t)=>({q,kind:'full',xp:40,t});
  ctx.prog={log:{'2026-12-03':[E('q1','a')],'2026-12-04':[E('q2','b')]},rpg:{x:1},velho:'fica',updatedAt:'2026-12-04T08:00:00Z'};
  const n=ctx.syncMerge({log:{'2026-12-04':[E('q1','c')]},updatedAt:'2026-12-04T20:00:00Z'});const P=ctx.prog;
  ok('dia só deste aparelho volta',!!(P.log['2026-12-03']||[]).length);
  ok('mesmo dia: as duas tarefas ficam',(P.log['2026-12-04']||[]).map(e=>e.q).sort().join()==='q1,q2');
  ok('conta 2 tarefas que voltaram e sobe (save)',n===2&&saved===1,n+'/'+saved);
  ok('cópia antes da junção',/2026-12-03/.test(ls['ascensao-prog-antes-sync']||''));
  ok('classe do herói não se perde',!!P.rpg);
  const n2=ctx.syncMerge({log:{'2026-12-03':[E('q1','a')],'2026-12-04':[E('q1','c'),E('q2','b')]},updatedAt:'2026-12-05T08:00:00Z'});
  ok('planilha já com tudo: nada volta, nada duplica, não sobe à toa',n2===0&&ctx.prog.log['2026-12-04'].length===2&&saved===1,n2+'/'+saved);
  if(ctx.syncStale){ctx.prog={log:{'2026-12-04':[E('q2','b')]},updatedAt:'2026-12-16T08:00:00Z'};
    ok('aparelho "mais novo": tarefa da planilha num dia que ele também tem conta como faltando',ctx.syncStale({log:{'2026-12-04':[E('q1','c')]},updatedAt:'2026-12-04T20:00:00Z'})===1);
    ok('aparelho "mais novo" com tudo da planilha: não pergunta',ctx.syncStale({log:{'2026-12-04':[E('q2','b')]},updatedAt:'2026-12-04T20:00:00Z'})===0);}
  else ok('syncStale encontrada',false);}
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} PASS`);process.exit(f?1:0);
