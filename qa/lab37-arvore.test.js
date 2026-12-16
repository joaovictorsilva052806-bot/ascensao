// LAB 37: árvore de habilidades estilo Duolingo (pedido do JV em 16/12, ideia do Dudu de 10/12).
// Antes: a trilha era um caminho único com as missões do missoes.js. Agora: unidades em ordem, cada uma com nível (A1 a C2);
// a unidade 1 são as missões de sempre; as outras o professor cria no painel. Uma unidade abre quando a anterior termina ou
// quando o teste de nível já chega ao nível dela. Rode com: node qa/lab37-arvore.test.js
const fs=require('fs');
eval(fs.readFileSync(__dirname+'/../lab37/arvore.js','utf8'));eval(fs.readFileSync(__dirname+'/../lab37/nucleo.js','utf8'));
const A=globalThis.LAB37_ARVORE,N=globalThis.LAB37_NUCLEO,db={};
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+JSON.stringify(x).slice(0,300):''));
const M=[{dia:1,titulo:'Um',passos:[{tipo:'falar',frases:['Hi']}]},{dia:2,titulo:'Dois',passos:[{tipo:'falar',frases:['Hello']}]}];
const miss=t=>({titulo:t,passos:[{tipo:'palavras',itens:[['go','ir']]},{tipo:'falar',frases:['I go home.']}]});
// ---- lógica da árvore ----
let av=A.montar(M,[{id:'u2',titulo:'No trabalho',nivel:'A2',missoes:[miss('Reunião'),miss('E-mail')]},{id:'u3',titulo:'Viagem',nivel:'B1',missoes:[miss('Aeroporto')]}]);
ok('a unidade 1 são as missões do missoes.js, sem mudar nada',av[0].id==='u1'&&av[0].missoes===M&&av.length===3);
ok('missões das unidades novas ganham número unidade.missão',av[1].missoes[1].dia==='2.2'&&av[2].missoes[0].dia==='3.1');
let e=A.estado(av,{feitos:[]});
ok('aluno novo: só a unidade 1 aberta',e[0].aberta&&!e[1].aberta&&!e[2].aberta);
e=A.estado(av,{feitos:['2026-12-14','2026-12-15']});
ok('terminou a unidade 1 (pelos dias feitos, como antes): abre a 2',e[0].completa&&e[1].aberta&&!e[2].aberta);
e=A.estado(av,{feitos:[],cefr:'A2'});
ok('teste de nível A2 pula direto para a unidade A2, não para a B1',e[1].aberta&&!e[2].aberta);
const S={feitos:['2026-12-14','2026-12-15']};
ok('missão fora de ordem não avança',A.avancar(S,'u2',1,av)===false&&!S.arv);
ok('missão da vez avança a unidade',A.avancar(S,'u2',0,av)===true&&S.arv.u2===1);
ok('rever missão já feita não conta de novo',A.avancar(S,'u2',0,av)===false&&S.arv.u2===1);
A.avancar(S,'u2',1,av);e=A.estado(av,S);
ok('terminou a unidade 2: abre a 3',e[1].completa&&e[2].aberta);
ok('a unidade 1 não usa o contador novo (dado antigo intacto)',A.avancar(S,'u1',0,av)===false&&S.arv.u1===undefined);
const vaz=A.montar(M,[{id:'u2',titulo:'Em breve',nivel:'A1',missoes:[]},{id:'u3',titulo:'Depois',nivel:'A2',missoes:[miss('x')]}]);
e=A.estado(vaz,{feitos:['a','b']});
ok('unidade ainda vazia não tranca as seguintes',e[1].vazia&&e[2].aberta);
ok('progresso torto do aparelho não quebra',A.estado(av,{feitos:'x',arv:{u2:'abc'}})[1].feitas===0&&A.estado(av,null)[0].aberta);
const suja=A.limparUnidade({titulo:'<b>Oi</b>',nivel:'Z9',missoes:[{titulo:'M<script>',passos:[{tipo:'quiz',pergunta:'Q?',opcoes:['a','b'],certa:5},{tipo:'html',x:1},{tipo:'falar',frases:['ok']}]},{titulo:'',passos:[{tipo:'falar',frases:['x']}]}]},'u9');
ok('o que vem de fora é limpo: sem HTML, nível inválido vira A1, quiz torto e tipo desconhecido saem',!/[<>]/.test(suja.titulo)&&/Oi/.test(suja.titulo),suja);
ok('...e missão sem título ou sem passo some',suja.nivel==='A1'&&suja.missoes.length===1&&suja.missoes[0].passos.length===1&&!/[<>]/.test(JSON.stringify(suja)),suja);
// ---- missão do dia na tela Hoje ----
const d0=A.doDia(av,{feitos:[]},0),d2=A.doDia(av,{feitos:['a','b']},2),d3=A.doDia(av,{feitos:['a','b','c'],arv:{u2:1}},3),d9=A.doDia(av,{feitos:['a','b','c','d'],arv:{u2:2,u3:1}},4);
ok('Hoje: enquanto a unidade 1 não acaba, a missão do dia segue a unidade 1',d0.u==='u1'&&d0.i===0);
ok('Hoje: terminada a unidade 1, a missão do dia vem da unidade 2',d2.u==='u2'&&d2.i===0);
ok('Hoje: segue a missão seguinte da unidade em andamento',d3.u==='u2'&&d3.i===1);
ok('Hoje: com a árvore toda feita, volta a girar a unidade 1',d9.u==='u1'&&d9.i===0);
ok('Hoje: sem unidade nova, gira a unidade 1 como antes',A.doDia(A.montar(M,[]),{feitos:['a','b','c']},3).i===1);
// ---- servidor: o professor salva, ordena e apaga unidades; o aluno recebe na config ----
const store={rows:x=>db[x]||(db[x]=[]),put:(x,k,o)=>{const r=store.rows(x),i=r.findIndex(y=>String(y[k])===String(o[k]));i<0?r.push(o):r[i]=o},del:(x,k,v)=>{db[x]=store.rows(x).filter(y=>String(y[k])!==String(v))}};
const crypto=require('crypto');
const env={now:()=>1e12,hoje:()=>'2026-12-16',rand:(n,abc)=>{abc=abc||'abcdefghjk23456789';let s='';for(let i=0;i<n;i++)s+=abc[crypto.randomInt(abc.length)];return s},hash:s=>'h'+crypto.createHash('sha256').update(s).digest('base64url'),mail:()=>{},admins:['dono@exemplo.com'],teste:true,rodadas:5};
const n=N(store,env),p=n.exec('equipe.pedir',{email:'dono@exemplo.com'}),tk=n.exec('equipe.entrar',{email:'dono@exemplo.com',codigo:p.teste}).token;
ok('só a equipe salva unidade',n.exec('equipe.unidade.salvar',{unidade:{titulo:'X'}}).erro==='sessao');
ok('unidade sem nome é recusada',n.exec('equipe.unidade.salvar',{token:tk,unidade:{titulo:'  '}}).erro==='titulo');
const u2=n.exec('equipe.unidade.salvar',{token:tk,unidade:{titulo:'No trabalho',nivel:'A2',missoes:[miss('Reunião')]}});
const u3=n.exec('equipe.unidade.salvar',{token:tk,unidade:{titulo:'Viagem',nivel:'B1',missoes:[miss('Aeroporto')]}});
ok('professor cria duas unidades e o app recebe na config, em ordem',u2.ok&&u3.ok&&u3.config.unidades.map(u=>u.titulo).join()==='No trabalho,Viagem',u3);
let r=n.exec('equipe.unidade.salvar',{token:tk,unidade:{id:u2.id,titulo:'No trabalho',nivel:'A2',missoes:[miss('Reunião'),miss('Chamada')]}});
ok('editar mantém o mesmo id e não duplica',r.id===u2.id&&r.config.unidades.length===2&&r.config.unidades[0].missoes.length===2);
r=n.exec('equipe.unidade.mover',{token:tk,id:u3.id,dir:-1});
ok('professor muda a ordem',r.config.unidades[0].id===u3.id);
r=n.exec('config',{});
ok('o aluno recebe as unidades na config geral',r.config.unidades.length===2);
const grande={titulo:'Grande',missoes:Array.from({length:20},(_,i)=>({titulo:'M'+i,passos:Array.from({length:8},()=>({tipo:'palavras',itens:Array.from({length:8},()=>['x'.repeat(60),'y'.repeat(60)])}))}))};
ok('unidade grande demais para a célula da planilha é recusada',n.exec('equipe.unidade.salvar',{token:tk,unidade:grande}).erro==='grande');
r=n.exec('equipe.unidade.apagar',{token:tk,id:u3.id});
ok('apagar tira a unidade da ordem e da planilha',r.ok&&r.config.unidades.length===1&&!store.rows('config').some(x=>x.k==='un:'+u3.id));
// ---- o servidor colado no Apps Script leva a árvore junto ----
const junto=require(__dirname+'/../lab37/server/juntar.js')('avulso');
ok('o arquivo do servidor inclui a árvore antes do núcleo',junto.indexOf('LAB37_ARVORE=')>0&&junto.indexOf('LAB37_ARVORE=')<junto.indexOf('LAB37_NUCLEO='));
const html=fs.readFileSync(__dirname+'/../lab37/index.html','utf8'),prof=fs.readFileSync(__dirname+'/../lab37/prof/index.html','utf8'),sw=fs.readFileSync(__dirname+'/../lab37/sw.js','utf8');
ok('os dois apps carregam a árvore e o app do aluno guarda ela para usar sem internet',/src="arvore\.js"/.test(html)&&/src="\.\.\/arvore\.js"/.test(prof)&&/"arvore\.js"/.test(sw));
R.forEach(x=>console.log(x));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' PASS');process.exit(f?1:0);
