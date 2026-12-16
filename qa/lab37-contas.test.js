// LAB 37 dividido em dois apps (aluno em /lab37/, professor e admin em /lab37/prof/), cada um com login próprio.
// Antes: não existia conta nem servidor; qualquer um abria o app e não havia painel do professor.
// Este teste roda SÓ o núcleo (lab37/nucleo.js, o mesmo código do servidor) em Node, sem navegador: confere que
// cada papel só faz o que é dele, que nada de código/token fica guardado em claro e que progresso nunca anda para trás.
// Rode com: node qa/lab37-contas.test.js
const path=require('path');require(path.join(__dirname,'..','lab37','nucleo.js'));
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+JSON.stringify(x):''));
let agora=Date.parse('2026-12-13T15:00:00Z'),caixa=[],seq=0;const db={};
const store={rows:t=>db[t]||(db[t]=[]),put(t,k,o){const r=store.rows(t),i=r.findIndex(x=>String(x[k])===String(o[k]));
    const txt={};Object.keys(o).forEach(c=>txt[c]=String(o[c]));if(i<0)r.push(txt);else r[i]=txt}, // tudo vira texto, como na planilha
  del(t,k,v){db[t]=store.rows(t).filter(x=>String(x[k])!==String(v))}};
const env={teste:false,admins:['dono@exemplo.com'],now:()=>agora,hoje:()=>new Date(agora-3*36e5).toISOString().slice(0,10),
  hash:s=>'h('+require('crypto').createHash('sha256').update('sal|'+s).digest('hex')+')',mail:(to,c)=>caixa.push([to,c]),
  rand:(n,abc)=>{abc=abc||'abcdefghijklmnopqrstuvwxyz0123456789';let s='';for(let i=0;i<n;i++)s+=abc[(seq=(seq*1103515245+12345+i)>>>0)%abc.length];return s}};
const N=globalThis.LAB37_NUCLEO(store,env),X=(a,d)=>N.exec(a,d);
const entrarEquipe=email=>{caixa=[];X('equipe.pedir',{email});const c=caixa[0]&&caixa[0][1];return X('equipe.entrar',{email,codigo:c})};

// --- equipe: só e-mail da equipe recebe código; resposta não entrega quem é da equipe ---
const fora=X('equipe.pedir',{email:'curioso@exemplo.com'});
ok('e-mail de fora: resposta igual e nenhum e-mail enviado',fora.ok===true&&!fora.teste&&caixa.length===0,fora);
const dono=entrarEquipe('dono@exemplo.com');
ok('dono entra com o código do e-mail e é admin',dono.ok&&dono.eu.papel==='admin',dono);
ok('servidor não devolve o código de 6 dígitos fora do modo teste',!JSON.stringify(X('equipe.pedir',{email:'dono@exemplo.com'})).match(/\d{6}/));
ok('código errado não entra',X('equipe.entrar',{email:'dono@exemplo.com',codigo:'000000'}).ok===false);
caixa=[];X('equipe.pedir',{email:'dono@exemplo.com'});const velho=caixa[0][1];agora+=11*6e4;
ok('código vencido (11 min) não entra',X('equipe.entrar',{email:'dono@exemplo.com',codigo:velho}).ok===false);
ok('admin cadastra um professor',X('admin.equipe',{token:dono.token,email:'dudu@exemplo.com',nome:'Dudu',papel:'professor'}).ok);
const prof=entrarEquipe('dudu@exemplo.com');
ok('professor entra e NÃO é admin',prof.ok&&prof.eu.papel==='professor',prof);
ok('professor não muda ajustes do app',X('admin.config',{token:prof.token,config:{professor:'X'}}).erro==='sessao');
ok('professor não mexe na equipe',X('admin.equipe',{token:prof.token,email:'x@exemplo.com',papel:'admin'}).erro==='sessao');
ok('admin não tira o próprio acesso',X('admin.equipe',{token:dono.token,email:'dono@exemplo.com',ativo:false}).erro==='voce');

// --- alunos: conta criada pelo professor, com confirmação de idade; entra só com o código ---
ok('sem confirmar idade/autorização não cria aluno',X('equipe.aluno.criar',{token:prof.token,nome:'Ana',turma:'T1'}).erro==='autorizacao');
const ana=X('equipe.aluno.criar',{token:prof.token,nome:'Ana',turma:'T1',autorizado:true}),bia=X('equipe.aluno.criar',{token:prof.token,nome:'=Bia<script>',turma:'T1',autorizado:true});
ok('professor cria aluno e recebe o código (XXX-XXXXXX)',ana.ok&&/^[A-Z0-9]{3}-[A-Z0-9]{6}$/.test(ana.codigo),ana);
ok('nome é limpo antes de ir para a planilha (sem = nem < >)',bia.ok&&!/[=<>]/.test(bia.aluno.nome),bia.aluno);
ok('nada de código ou token em claro no banco',!JSON.stringify(db).includes(ana.codigo.slice(4))&&!JSON.stringify(db).includes(dono.token)&&!JSON.stringify(db).includes(velho),'vazou');
const sa=X('aluno.entrar',{codigo:ana.codigo.toLowerCase().replace('-',' ')});
ok('aluno entra com o código (aceita minúscula e espaço)',sa.ok&&sa.aluno.nome==='Ana'&&sa.progresso===null,sa);
ok('código errado não entra',X('aluno.entrar',{codigo:ana.codigo.slice(0,4)+'ZZZZZZ'}).erro==='codigo');
ok('token de aluno NÃO abre o painel do professor',X('equipe.painel',{token:sa.token}).erro==='sessao');
ok('token de aluno NÃO cria aluno',X('equipe.aluno.criar',{token:sa.token,nome:'Z',autorizado:true}).erro==='sessao');
ok('token de professor NÃO serve no app do aluno',X('aluno.sync',{token:prof.token}).erro==='sessao');
ok('sem token não abre nada',X('equipe.painel',{}).erro==='sessao'&&X('aluno.sync',{}).erro==='sessao');
ok('ação que não existe é recusada (nem __proto__)',X('__proto__',{}).erro==='acao'&&X('constructor',{}).erro==='acao');

// --- progresso: sobe, aparece no painel, e nunca anda para trás ---
const hoje=env.hoje(),P={nome:'Ana',nivel:2,obj:'Trabalho',xp:120,feitos:[hoje],acertos:2,falas:[{d:hoje,p:80},{d:hoje,p:60}],dificeis:{through:3,world:1},cefr:'B1'};
const s1=X('aluno.sync',{token:sa.token,progresso:P});
ok('progresso do aluno é aceito e o ranking da turma volta',s1.ok&&s1.guilda.length===2&&s1.guilda.some(l=>l.eu===1&&l.missoes===1),s1);
ok('ranking só leva nome, missões e ofensiva',Object.keys(s1.guilda[0]).sort().join()==='eu,missoes,nome,ofensiva',s1.guilda[0]);
const s2=X('aluno.sync',{token:sa.token,progresso:Object.assign({},P,{xp:10,feitos:[]})});
ok('progresso menor NÃO apaga o maior: servidor devolve o que tinha',s2.ok&&s2.progresso&&s2.progresso.xp===120,s2);
ok('progresso inválido é recusado',X('aluno.sync',{token:sa.token,progresso:{xp:'muito'}}).erro==='dados');
ok('progresso gigante é recusado (acima de 6 células de 45 mil caracteres)',X('aluno.sync',{token:sa.token,progresso:Object.assign({},P,{xp:999,lixo:'x'.repeat(280000)})}).erro==='grande');
// progresso grande (aluno de muitos meses): vai em até 3 pedaços, cada um cabendo numa célula da planilha (limite de 50 mil caracteres)
const sb=X('aluno.entrar',{codigo:bia.codigo}),G=Object.assign({},P,{nome:'Bia',xp:50,deck:{}});for(let i=0;i<1500;i++)G.deck['=palavra '+i]={pt:"-tradução '"+i,cx:i%4,due:hoje};
const sg=X('aluno.sync',{token:sb.token,progresso:G}),lb=db.progresso.find(x=>x.id===bia.aluno.id)||{};
ok('progresso grande é guardado em pedaços que cabem na célula',sg.ok&&JSON.stringify(G).length>90000&&[lb.json,lb.json2,lb.json3].every(x=>typeof x==='string'&&x.length>0&&x.length<=45000),[JSON.stringify(G).length,(lb.json||'').length,(lb.json2||'').length,(lb.json3||'').length]);
ok('nenhum pedaço começa com sinal que a planilha leria como fórmula',[lb.json,lb.json2,lb.json3].every(x=>!/^[=+\-@']/.test(x)));
ok('...e volta inteiro em outro celular',JSON.stringify(X('aluno.entrar',{codigo:bia.codigo}).progresso)===JSON.stringify(G));
// dado torto de um aluno (formato errado em cada campo) não derruba o painel da turma
const torto={nome:'Bia',xp:60,feitos:[{},null,5,'ontem',hoje],congelados:7,falas:[null,3,{d:hoje,p:'<b>'}],dificeis:['a'],deck:'x',cefr:'<script>alert(1)</script>',obj:{},mundo:'n'};
ok('progresso com campos tortos é aceito sem erro',X('aluno.sync',{token:sb.token,progresso:torto}).ok===true);
let pt=null;try{pt=X('equipe.painel',{token:prof.token})}catch(e){pt={erro:String(e)}}
const rb=pt.alunos&&pt.alunos.find(a=>a.id===bia.aluno.id),ra=pt.alunos&&pt.alunos.find(a=>a.nome==='Ana');
ok('painel abre mesmo com o dado torto, e os outros alunos seguem certos',pt.ok===true&&!!rb&&rb.r.missoes===1&&rb.r.ofensiva===1&&!/[<>]/.test(JSON.stringify(rb.r))&&ra.r.pronuncia===70,pt.erro||rb);
const muitos=Object.assign({},P,{nome:'Bia',xp:70,feitos:Array.from({length:3000},(_,i)=>new Date(Date.parse(hoje)-i*864e5).toISOString().slice(0,10))}),t0=Date.now();
X('aluno.sync',{token:sb.token,progresso:muitos});const rm=X('equipe.painel',{token:prof.token}).alunos.find(a=>a.id===bia.aluno.id).r;
ok('3 mil dias seguidos: ofensiva certa e conta rápida',rm.ofensiva===3000&&rm.semana===7&&Date.now()-t0<1500,[rm.ofensiva,rm.semana,Date.now()-t0]);
const painel=X('equipe.painel',{token:prof.token}),pa=painel.alunos.find(a=>a.nome==='Ana');
ok('painel do professor mostra o treino do aluno',pa&&pa.r.semana===1&&pa.r.ofensiva===1&&pa.r.pronuncia===70&&pa.r.travam[0]==='through'&&pa.r.cefr==='B1',pa);
ok('painel do professor não lista a equipe (só admin vê)',painel.equipe===undefined&&Array.isArray(X('equipe.painel',{token:dono.token}).equipe));
const outro=X('aluno.entrar',{codigo:ana.codigo});
ok('outro celular com o mesmo código recebe o progresso salvo',outro.ok&&outro.progresso&&outro.progresso.xp===120);

// --- freio do painel: chutar o código de 6 dígitos não rende; pedir código novo não zera as tentativas ---
agora+=16*6e4;caixa=[];X('equipe.pedir',{email:'dudu@exemplo.com'});const bom=caixa[0][1],ruim=String((+bom+1)%1000000).padStart(6,'0');
// 16/12: pedidos e chutes contam em freios separados. Pedir código (o que qualquer um que saiba o e-mail consegue) não tranca
// a entrada do professor; 5 chutes errados trancam, e pedir código novo não zera os chutes.
for(let i=0;i<4;i++){caixa=[];X('equipe.pedir',{email:'dudu@exemplo.com'})}
const ultimo=caixa[0][1];
ok('4 pedidos de código seguidos (alguém que só sabe o e-mail) não trancam a entrada: o último código entra',X('equipe.entrar',{email:'dudu@exemplo.com',codigo:ultimo}).ok===true);
caixa=[];X('equipe.pedir',{email:'dudu@exemplo.com'});const bom2=caixa[0][1],ruim2=String((+bom2+1)%1000000).padStart(6,'0');
for(let i=0;i<5;i++)X('equipe.entrar',{email:'dudu@exemplo.com',codigo:ruim2});
caixa=[];X('equipe.pedir',{email:'dudu@exemplo.com'});
ok('5 chutes errados travam o e-mail: nem código novo sai, nem o código certo entra',caixa.length===0&&X('equipe.entrar',{email:'dudu@exemplo.com',codigo:bom2}).ok===false);
ok('...e a sessão que o professor já tinha continua valendo',X('equipe.painel',{token:prof.token}).ok===true);
const nf=db.falhas.length;for(let i=0;i<30;i++)X('equipe.pedir',{email:'curioso'+i+'@exemplo.com'});
ok('pedidos de e-mails de fora não gravam nada (não enchem a planilha)',db.falhas.length===nf&&(db.codigos||[]).every(c=>c.email==='dudu@exemplo.com'),[nf,db.falhas.length]);
agora+=16*6e4;ok('depois de 15 min o professor pede código e entra de novo',entrarEquipe('dudu@exemplo.com').ok===true);
ok('travas vencidas saem da lista',db.falhas.every(f=>+f.ate>agora-1),db.falhas);

// --- freio de tentativas, código novo, desativar, sair ---
for(let i=0;i<5;i++)X('aluno.entrar',{codigo:ana.codigo.slice(0,4)+'AAAAA'+i});
ok('5 erros travam só aquele aluno por 15 min (até o código certo espera)',X('aluno.entrar',{codigo:ana.codigo}).erro==='travado');
ok('...e não travam os outros alunos',X('aluno.entrar',{codigo:bia.codigo}).ok===true);
agora+=16*6e4;ok('depois de 15 min volta a entrar',X('aluno.entrar',{codigo:ana.codigo}).ok===true);
const nc=X('equipe.aluno.codigo',{token:prof.token,id:ana.aluno.id});
ok('código novo: o antigo para de valer e os celulares conectados saem',nc.ok&&X('aluno.entrar',{codigo:ana.codigo}).ok===false&&X('aluno.sync',{token:sa.token}).erro==='sessao');
const sa2=X('aluno.entrar',{codigo:nc.codigo});ok('...e o novo entra com o progresso guardado',sa2.ok&&sa2.progresso.xp===120);
X('equipe.aluno.ativo',{token:prof.token,id:ana.aluno.id,ativo:false});
ok('aluno desativado sai e não entra, mas o progresso fica guardado',X('aluno.sync',{token:sa2.token}).erro==='sessao'&&X('aluno.entrar',{codigo:nc.codigo}).ok===false&&db.progresso.some(x=>x.id===ana.aluno.id));
ok('admin salva ajustes e o app do aluno lê',X('admin.config',{token:dono.token,config:{professor:'Dudu',whatsappProfessor:'+55 (37) 99999-0000',whatsappGrupo:'http://site-falso.com',metaGuildaSemana:'40'}}).ok&&
  (c=>c.professor==='Dudu'&&c.whatsappProfessor==='5537999990000'&&c.whatsappGrupo===undefined&&c.metaGuildaSemana===40)(X('config',{}).config),X('config',{}).config);
const pl=X('equipe.planos',{token:prof.token,planos:[{nome:'Guilda',preco:'R$ 149/mês',inclui:'=tudo<b>'},{nome:'',preco:'x'}]});
ok('professor muda planos e preços (JV: "Dudu pode") e o app do aluno lê limpo',pl.ok&&(p=>p.length===1&&p[0].preco==='R$ 149/mês'&&!/[=<>]/.test(p[0].inclui))(X('config',{}).config.planos),X('config',{}).config.planos);
ok('aluno NÃO muda preço; lista gigante é recusada',X('equipe.planos',{token:sa2.token,planos:[]}).erro==='sessao'&&X('equipe.planos',{token:prof.token,planos:new Array(7).fill({nome:'a'})}).erro==='dados');
X('admin.equipe',{token:dono.token,email:'dudu@exemplo.com',nome:'Dudu',papel:'professor',ativo:false});
ok('professor sem acesso: a sessão dele cai e não recebe mais código',X('equipe.painel',{token:prof.token}).erro==='sessao'&&(caixa=[],X('equipe.pedir',{email:'dudu@exemplo.com'}),caixa.length===0));
agora+=31*864e5;ok('sessão da equipe vence em 30 dias',X('equipe.painel',{token:dono.token}).erro==='sessao');

console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} PASS`);process.exit(f?1:0);
