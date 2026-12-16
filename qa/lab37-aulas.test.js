// LAB 37: aulas agendadas de 20 a 30 min (ideia do Dudu na conversa de 10/12/2026: "aulinhas de 20 a 30min agendadas").
// Antes: o botão "Marcar aula" só abria uma mensagem para o professor perguntando os horários.
// Agora: o professor abre horários no painel; o aluno logado vê só os horários livres e marca um. Uma aula futura por aluno,
// marcar até 1 h antes, desmarcar até 2 h antes. Aluno nunca vê o nome de colega. Rode com: node qa/lab37-aulas.test.js
const fs=require('fs');eval(fs.readFileSync(__dirname+'/../lab37/nucleo.js','utf8'));
const N=globalThis.LAB37_NUCLEO,db={};let agora=Date.UTC(2026,11,16,15,0);const H=36e5;
const store={rows:x=>db[x]||(db[x]=[]),put:(x,k,o)=>{const r=store.rows(x),i=r.findIndex(y=>String(y[k])===String(o[k]));i<0?r.push(o):r[i]=o},del:(x,k,v)=>{db[x]=store.rows(x).filter(y=>String(y[k])!==String(v))}};
const crypto=require('crypto');
const env={now:()=>agora,hoje:()=>'2026-12-16',rand:(n,abc)=>{abc=abc||'ABCDEFGHJKMNPQRSTUVWXYZ23456789abcdefghijk';let s='';for(let i=0;i<n;i++)s+=abc[crypto.randomInt(abc.length)];return s},
  hash:s=>'h'+crypto.createHash('sha256').update('SAL|'+s).digest('base64url'),mail:()=>{},admins:['dono@exemplo.com'],teste:true,rodadas:20};
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+JSON.stringify(x):''));
const n=N(store,env);
const p=n.exec('equipe.pedir',{email:'dono@exemplo.com'}),prof=n.exec('equipe.entrar',{email:'dono@exemplo.com',codigo:p.teste}).token;
const aluno=nome=>{const c=n.exec('equipe.aluno.criar',{token:prof,nome:nome,autorizado:true});return n.exec('aluno.entrar',{codigo:c.codigo}).token};
const ana=aluno('Ana'),bia=aluno('Bia');
ok('só quem está logado no painel abre horário',n.exec('equipe.aula.criar',{t:agora+48*H,dur:30}).erro==='sessao');
ok('aluno não abre horário',n.exec('equipe.aula.criar',{token:ana,t:agora+48*H,dur:30}).erro==='sessao');
ok('duração só de 20 ou 30 min',n.exec('equipe.aula.criar',{token:prof,t:agora+48*H,dur:45}).erro==='dur');
ok('horário no passado é recusado',n.exec('equipe.aula.criar',{token:prof,t:agora-H,dur:30}).erro==='data');
ok('horário a mais de 60 dias é recusado',n.exec('equipe.aula.criar',{token:prof,t:agora+61*24*H,dur:30}).erro==='data');
const a1=n.exec('equipe.aula.criar',{token:prof,t:agora+48*H,dur:30}),a2=n.exec('equipe.aula.criar',{token:prof,t:agora+49*H,dur:20}),perto=n.exec('equipe.aula.criar',{token:prof,t:agora+30*60e3,dur:20});
ok('professor abre horários de 30 e de 20 min',a1.ok&&a2.ok&&perto.ok&&a1.aula.dur===30,[a1,a2]);
ok('o mesmo professor não abre dois horários que se cruzam',n.exec('equipe.aula.criar',{token:prof,t:agora+48*H+10*60e3,dur:20}).erro==='choque');
let l=n.exec('aluno.aulas',{token:ana});
ok('aluno vê os horários livres em ordem, sem o que começa em menos de 1 h',l.ok&&l.minha===null&&l.livres.map(x=>x.id).join()===[a1.aula.id,a2.aula.id].join(),l);
ok('sem login o aluno não vê horários',n.exec('aluno.aulas',{}).erro==='sessao');
ok('não dá para marcar o que começa em menos de 1 h',n.exec('aluno.aula.marcar',{token:ana,id:perto.aula.id}).erro==='ocupada');
let m=n.exec('aluno.aula.marcar',{token:ana,id:a1.aula.id});
ok('Ana marca a aula de 30 min',m.ok&&m.minha.id===a1.aula.id,m);
ok('cada aluno tem uma aula futura por vez',n.exec('aluno.aula.marcar',{token:ana,id:a2.aula.id}).erro==='ja');
ok('horário já marcado não aceita outro aluno',n.exec('aluno.aula.marcar',{token:bia,id:a1.aula.id}).erro==='ocupada');
l=n.exec('aluno.aulas',{token:bia});
ok('Bia não vê o horário da Ana nem o nome dela',l.livres.every(x=>x.id!==a1.aula.id)&&!JSON.stringify(l).includes('Ana'),l);
ok('Ana vê a própria aula',n.exec('aluno.aulas',{token:ana}).minha.id===a1.aula.id);
const pa=n.exec('equipe.aulas',{token:prof});
ok('o painel mostra quem marcou cada horário',pa.ok&&pa.aulas.find(x=>x.id===a1.aula.id).aluno==='Ana'&&pa.aulas.find(x=>x.id===a2.aula.id).aluno==='',pa);
ok('Bia não desmarca a aula da Ana',n.exec('aluno.aula.desmarcar',{token:bia,id:a1.aula.id}).erro==='aula');
agora+=47*H; // falta 1 h para a aula
ok('a menos de 2 h da aula não dá mais para desmarcar',n.exec('aluno.aula.desmarcar',{token:ana,id:a1.aula.id}).erro==='tarde');
agora-=47*H;
ok('com antecedência a Ana desmarca e o horário volta a ficar livre',n.exec('aluno.aula.desmarcar',{token:ana,id:a1.aula.id}).ok&&n.exec('aluno.aulas',{token:bia}).livres.some(x=>x.id===a1.aula.id));
ok('o professor apaga um horário',n.exec('equipe.aula.apagar',{token:prof,id:a2.aula.id}).ok&&!n.exec('equipe.aulas',{token:prof}).aulas.some(x=>x.id===a2.aula.id));
ok('a planilha de aulas guarda só id, horário, duração, professor e quem marcou',store.rows('aulas').every(x=>Object.keys(x).sort().join()==='aluno,dur,id,marcado,nome,prof,t'));
R.forEach(x=>console.log(x));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' PASS');process.exit(f?1:0);
