// LAB 37: registro de quem autorizou cada aluno (16/12/2026).
// Antes: o servidor guardava só "autorizado=1", sem dizer quem da equipe confirmou a idade/autorização do responsável nem quando.
// Agora: cada aluno criado guarda autorizadoPor (e-mail de quem criou) e autorizadoEm (data). Sem dado nenhum do responsável.
const fs=require('fs');global.globalThis.LAB37_NUCLEO=undefined;eval(fs.readFileSync(__dirname+'/../lab37/nucleo.js','utf8'));
const N=globalThis.LAB37_NUCLEO,db={};let t=0;
const store={rows:x=>db[x]||(db[x]=[]),put:(x,k,o)=>{const r=store.rows(x),i=r.findIndex(y=>String(y[k])===String(o[k]));i<0?r.push(o):r[i]=o},del:(x,k,v)=>{db[x]=store.rows(x).filter(y=>String(y[k])!==String(v))}};
const env={now:()=>1e12,hoje:()=>'2026-12-16',rand:(n,abc)=>{abc=abc||'abcdefghij';let s='';for(let i=0;i<n;i++)s+=abc[(t++*7)%abc.length];return s},hash:s=>'h'+s,mail:()=>{},admins:['dono@exemplo.com'],teste:true};
const R=[];const ok=(n,c)=>R.push((c?'PASS ':'FAIL ')+n);
const n=N(store,env);
const ped=n.exec('equipe.pedir',{email:'dono@exemplo.com'});const ent=n.exec('equipe.entrar',{email:'dono@exemplo.com',codigo:ped.teste});
ok('dono entra no painel',ent.ok===true);
const sem=n.exec('equipe.aluno.criar',{token:ent.token,nome:'Ana'});
ok('sem a confirmação de autorização, aluno não é criado',sem.ok===false&&sem.erro==='autorizacao');
const c=n.exec('equipe.aluno.criar',{token:ent.token,nome:'Ana',autorizado:true});
const a=store.rows('alunos')[0];
ok('aluno criado guarda quem autorizou e quando',c.ok===true&&a.autorizadoPor==='dono@exemplo.com'&&a.autorizadoEm==='2026-12-16');
ok('nenhum dado do responsável é pedido nem guardado',!Object.keys(a).some(k=>/respons|cpf|tel|nasc/i.test(k)));
ok('planilha do servidor tem as colunas novas',/"autorizadoPor","autorizadoEm"/.test(fs.readFileSync(__dirname+'/../lab37/server/Code.gs','utf8')));
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} PASS`);process.exit(f?1:0);
