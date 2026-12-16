// LAB 37: senha própria da equipe no painel do professor (16/12/2026, pedido do JV: "login pro Dudu, com senha também").
// Antes: professor e admin só entravam com e-mail + código de 6 dígitos mandado por e-mail, toda vez.
// Agora: no 1º acesso a pessoa entra pelo código e cria a PRÓPRIA senha; depois entra com e-mail + senha. O código segue valendo
// para o 1º acesso e para "esqueci a senha". O servidor guarda só hash com sal (nunca a senha) e o freio de tentativas da senha
// conta separado do freio do código: errar a senha não tranca quem entra pelo código.
const fs=require('fs');eval(fs.readFileSync(__dirname+'/../lab37/nucleo.js','utf8'));
const N=globalThis.LAB37_NUCLEO,db={};let t=0,agora=1e12;
const store={rows:x=>db[x]||(db[x]=[]),put:(x,k,o)=>{const r=store.rows(x),i=r.findIndex(y=>String(y[k])===String(o[k]));i<0?r.push(o):r[i]=o},del:(x,k,v)=>{db[x]=store.rows(x).filter(y=>String(y[k])!==String(v))}};
const crypto=require('crypto');
const env={now:()=>agora,hoje:()=>'2026-12-16',rand:(n,abc)=>{abc=abc||'ABCDEFGHJKMNPQRSTUVWXYZ23456789abcdefghijk';let s='';const b=crypto.randomBytes(n);for(let i=0;i<n;i++)s+=abc[b[i]%abc.length];return s},
  hash:s=>'h'+crypto.createHash('sha256').update('SAL|'+s).digest('base64url'),mail:()=>{},admins:['dono@exemplo.com'],teste:true,rodadas:50};
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+JSON.stringify(x):''));
const n=N(store,env),SENHA='Ingles-da-turma-37';
const porCodigo=e=>{const p=n.exec('equipe.pedir',{email:e});return n.exec('equipe.entrar',{email:e,codigo:p.teste})};
// dono cadastra o Dudu como professor
const dono=porCodigo('dono@exemplo.com');
ok('quem entra só pelo código continua entrando, e o painel diz que ainda não tem senha',dono.ok&&dono.eu.temSenha===false);
n.exec('admin.equipe',{token:dono.token,email:'dudu@exemplo.com',nome:'Dudu',papel:'professor'});
let r=n.exec('equipe.entrarSenha',{email:'dudu@exemplo.com',senha:SENHA});
ok('sem senha criada, entrar com senha não abre (mesmo erro de senha errada)',r.ok===false&&r.erro==='senha',r);
r=n.exec('equipe.entrarSenha',{email:'ninguem@exemplo.com',senha:SENHA});
ok('e-mail de fora recebe o mesmo erro (não revela quem é da equipe)',r.ok===false&&r.erro==='senha',r);
ok('criar senha exige estar logado',n.exec('equipe.senha',{senha:SENHA}).erro==='sessao');
const dudu=porCodigo('dudu@exemplo.com');
ok('1º acesso do Dudu pelo código do e-mail',dudu.ok&&dudu.eu.papel==='professor'&&dudu.eu.temSenha===false);
ok('senha curta é recusada',n.exec('equipe.senha',{token:dudu.token,senha:'abc123'}).erro==='curta');
ok('senha com o próprio e-mail é recusada',n.exec('equipe.senha',{token:dudu.token,senha:'dudu12345'}).erro==='fraca');
ok('senha de um caractere repetido é recusada',n.exec('equipe.senha',{token:dudu.token,senha:'aaaaaaaaaa'}).erro==='fraca');
r=n.exec('equipe.senha',{token:dudu.token,senha:SENHA});
ok('o próprio Dudu cria a senha dele',r.ok===true&&r.eu.temSenha===true,r);
const guardado=JSON.stringify(db);
ok('a planilha não guarda a senha em lugar nenhum, só hash com sal',!guardado.includes(SENHA)&&!guardado.includes('Ingles')&&store.rows('senhas').length===1&&!!store.rows('senhas')[0].sal);
r=n.exec('equipe.entrarSenha',{email:'Dudu@Exemplo.com ',senha:SENHA});
ok('Dudu entra com e-mail + senha (maiúscula e espaço no e-mail não atrapalham)',r.ok===true&&!!r.token&&r.eu.temSenha===true,r);
ok('o painel abre com a sessão da senha',n.exec('equipe.painel',{token:r.token}).ok===true);
for(let i=0;i<5;i++)n.exec('equipe.entrarSenha',{email:'dudu@exemplo.com',senha:'chute-'+i+'-errado'});
r=n.exec('equipe.entrarSenha',{email:'dudu@exemplo.com',senha:SENHA});
ok('5 senhas erradas travam a senha por 15 min, até com a senha certa',r.erro==='travado',r);
const pelaPorta=porCodigo('dudu@exemplo.com');
ok('com a senha travada, o código do e-mail continua entrando (freios separados)',pelaPorta.ok===true);
r=n.exec('equipe.senha',{token:pelaPorta.token,senha:'Outra-senha-nova-9'});
ok('"esqueci a senha": entra pelo código e cria outra; a trava da senha some',r.ok===true&&n.exec('equipe.entrarSenha',{email:'dudu@exemplo.com',senha:'Outra-senha-nova-9'}).ok===true);
ok('a senha antiga deixa de valer',n.exec('equipe.entrarSenha',{email:'dudu@exemplo.com',senha:SENHA}).ok===false);
ok('uma senha só por pessoa (a nova substitui a antiga)',store.rows('senhas').length===1);
n.exec('admin.equipe',{token:dono.token,email:'dudu@exemplo.com',nome:'Dudu',papel:'professor',ativo:false});
ok('professor desativado não entra nem com a senha certa',n.exec('equipe.entrarSenha',{email:'dudu@exemplo.com',senha:'Outra-senha-nova-9'}).ok===false);
agora+=16*60e3;
ok('o dono continua entrando pelo código como sempre',porCodigo('dono@exemplo.com').ok===true);
const casca=fs.readFileSync(__dirname+'/../lab37/server/Code.gs','utf8');
ok('servidor tem a aba senhas (e-mail, sal, hash, data)',/senhas:\["email","sal","sh","em"\]/.test(casca));
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} PASS`);process.exit(f?1:0);
