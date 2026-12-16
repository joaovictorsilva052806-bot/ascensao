// NÚCLEO DO SERVIDOR DO LAB 37 (contas, login e dados compartilhados entre o app do aluno e o app do professor).
// O MESMO arquivo roda em dois lugares: no Google Apps Script (servidor real, colado como nucleo.gs)
// e no navegador (modo teste local, quando CONFIG.api está vazio). Por isso não usa nada de DOM nem de planilha:
// recebe um "store" (tabelas) e um "env" (relógio, sorteio, hash, e-mail) de quem o chama.
// Login SEM SENHA (regra 3 do repo): aluno entra com código pessoal gerado pelo professor;
// equipe (professor e admin) entra com e-mail + código de 6 dígitos mandado por e-mail.
// Nada aqui guarda código ou token em claro: só o hash.
(function(g){
"use strict";
var DIA=864e5,MIN=6e4,PEDACO=45000,FATIAS=6,ABC="ABCDEFGHJKMNPQRSTUVWXYZ23456789",CFG=["professor","fraseProfessor","whatsappProfessor","whatsappGrupo","metaGuildaSemana"];
function Nucleo(store,env){
  function achar(t,k,v){if(store.find){var f=store.find(t,k,v);if(f!==undefined)return f}var r=store.rows(t);for(var i=0;i<r.length;i++)if(String(r[i][k])===String(v))return r[i];return null}
  function erro(c){return{ok:false,erro:c}}
  // texto que vai para a planilha: sem controle, sem < >, e sem começar com = + - @ ' (não vira fórmula nem perde o 1º sinal)
  function txt(s,n){return String(s==null?"":s).replace(/[\u0000-\u001f<>]/g," ").trim().replace(/^[=+\-@'\s]+/,"").slice(0,n)}
  function lista(x){return Array.isArray(x)?x:[]}
  function mapa(x){return x&&typeof x==="object"&&!Array.isArray(x)?x:{}}
  function mail(s){s=String(s||"").trim().toLowerCase();return s.length<=254&&/^[a-z0-9][a-z0-9._%+-]{0,63}@[a-z0-9][a-z0-9.-]{0,180}\.[a-z]{2,}$/.test(s)?s:""}

  // ---- freio de tentativas (por aluno ou por e-mail): 5 erros em 15 min travam só aquela chave ----
  function travado(k){var f=achar("falhas","k",k);return !!f&&+f.n>=5&&+f.ate>env.now()}
  function falhou(k){
    store.rows("falhas").filter(function(x){return +x.ate<env.now()}).forEach(function(x){store.del("falhas","k",x.k)}); // travas vencidas saem: a aba não cresce para sempre
    var f=achar("falhas","k",k)||{k:k,n:0};f.n=+f.n+1;f.ate=env.now()+15*MIN;store.put("falhas","k",f)}
  function limpou(k){store.del("falhas","k",k)}

  // ---- sessões: o aparelho guarda o token; o servidor só o hash ----
  function sessao(uid,papel,dias){
    store.rows("sessoes").filter(function(s){return +s.exp<env.now()}).forEach(function(s){store.del("sessoes","th",s.th)});
    var t=env.rand(40);store.put("sessoes","th",{th:env.hash("s|"+t),uid:uid,papel:papel,exp:env.now()+dias*DIA});return t}
  function quem(t,papeis){if(!t)return null;var s=achar("sessoes","th",env.hash("s|"+String(t)));
    return s&&+s.exp>env.now()&&papeis.indexOf(String(s.papel))>=0?s:null}
  function derrubar(uid){store.rows("sessoes").filter(function(s){return String(s.uid)===String(uid)}).forEach(function(s){store.del("sessoes","th",s.th)})}

  // ---- configuração pública (o que o app do aluno pode ler) ----
  function config(){var o={};CFG.forEach(function(k){var c=achar("config","k",k);if(c&&String(c.v)!=="")o[k]=k==="metaGuildaSemana"?+c.v:String(c.v)});
    var p=achar("config","k","planos");if(p){try{var l=JSON.parse(p.v);if(Array.isArray(l))o.planos=l}catch(e){}}
    var un=ordemUnidades();if(un.length)o.unidades=un.map(function(id){var r=achar("config","k","un:"+id);try{return r?JSON.parse(r.v):null}catch(e){return null}}).filter(Boolean);
    return o}
  // árvore de habilidades: a ordem das unidades fica em config "unidades"; cada unidade numa linha própria "un:<id>" (cabe na célula)
  function ordemUnidades(){var r=achar("config","k","unidades");try{var l=r?JSON.parse(r.v):[];return Array.isArray(l)?l.map(String):[]}catch(e){return []}}

  // ---- progresso do aluno (o mesmo objeto que o app guarda no aparelho) ----
  // a célula da planilha guarda no máximo 50 mil caracteres: o progresso vai em até 3 pedaços (json, json2, json3)
  function progresso(id){var p=achar("progresso","id",id);if(!p)return null;try{return JSON.parse(["json","json2","json3","json4","json5","json6"].map(function(k){return String(p[k]||"")}).join(""))}catch(e){return null}}
  function fatiar(j){var o=[],i=0;while(o.length<FATIAS){var f=o.length===FATIAS-1?j.length:Math.min(j.length,i+PEDACO);
      while(f<j.length&&f>i+1&&"=+-@'".indexOf(j.charAt(f))>=0)f--; // nenhum pedaço começa com sinal que a planilha leria como fórmula
      o.push(j.slice(i,f));i=f}return o}
  function valido(p){return !!p&&typeof p==="object"&&typeof p.nome==="string"&&Array.isArray(p.feitos)&&typeof p.xp==="number"}
  function dif(a,b){var pa=String(a).split("-"),pb=String(b).split("-");return Math.round((Date.UTC(+pb[0],+pb[1]-1,+pb[2])-Date.UTC(+pa[0],+pa[1]-1,+pa[2]))/DIA)}
  // resumo do aluno para o painel. O progresso vem do aparelho do aluno, então nada aqui confia no formato:
  // dado torto de UM aluno vira resumo zerado, nunca derruba o painel da turma inteira.
  function resumo(p){
    var zero={missoes:0,semana:0,ofensiva:0,xp:0};
    if(!valido(p))return zero;
    try{
      var h=env.hoje(),ds={},sem=0,ult="";
      // só datas de verdade, uma por dia, nunca no futuro: o ranking não conta missão inventada nem repetida
      var dias={};p.feitos.forEach(function(d){d=String(d);if(/^\d{4}-\d\d-\d\d$/.test(d)&&dif(d,h)>=0)dias[d]=1});var feitos=Object.keys(dias);
      feitos.forEach(function(d){var x=dif(d,h);ds[x]=1;if(x<7)sem++;if(d>ult)ult=d});
      lista(p.congelados).forEach(function(d){ds[dif(d,h)]=1});
      var of=0,x=ds[0]?0:1;while(ds[x]){of++;x++}
      var f7=lista(p.falas).filter(function(f){var z=f?dif(f.d,h):-1;return z>=0&&z<7}),med=f7.length?Math.round(f7.reduce(function(a,f){return a+(+f.p||0)},0)/f7.length):null;
      var dc=mapa(p.dificeis),deck=mapa(p.deck);
      return{missoes:feitos.length,semana:Math.min(sem,7),ofensiva:of,xp:p.xp,ultimo:ult,pronuncia:med===null?null:Math.max(0,Math.min(100,med)),frases:f7.length,
        travam:Object.keys(dc).sort(function(a,b){return (+dc[b]||0)-(+dc[a]||0)}).slice(0,5).map(function(w){return txt(w,40)}).filter(String),
        fixadas:Object.keys(deck).filter(function(k){return deck[k]&&deck[k].cx>=2}).length,palavras:Object.keys(deck).length,
        cefr:txt(p.cefr,4),objetivo:txt(p.obj,30),mundo:+p.mundo||0};
    }catch(e){return zero}
  }
  // ranking da turma: só primeiro nome, missões e ofensiva (nada além disso sai para os colegas)
  function guilda(turma,eu){ // calculado no máximo a cada 2 min por turma (com cache): sincronizar não relê a turma inteira
    var ck="g|"+env.hoje()+"|"+turma,l=null,c=env.cache&&env.cache.get(ck);if(c){try{l=JSON.parse(c)}catch(e){l=null}}
    if(!l){l=store.rows("alunos").filter(function(a){return +a.ativo===1&&String(a.turma)===String(turma)}).map(function(a){
      var r=resumo(progresso(a.id));return{id:String(a.id),nome:String(a.nome),missoes:r.missoes,ofensiva:r.ofensiva}});
      if(env.cache)try{env.cache.put(ck,JSON.stringify(l),120)}catch(e){}}
    return l.map(function(x){return{nome:x.nome,missoes:x.missoes,ofensiva:x.ofensiva,eu:x.id===String(eu)?1:0}});
  }
  function esquecerGuilda(turma){if(env.cache)try{env.cache.remove("g|"+env.hoje()+"|"+turma)}catch(e){}}
  function novoCodigo(a){var seg=env.rand(6,ABC);a.ch=env.hash("a|"+a.id+seg);return a.id+"-"+seg}
  function membro(email){
    var m=achar("equipe","email",email);
    if(!m&&(env.admins||[]).indexOf(email)>=0){m={email:email,nome:email.split("@")[0],papel:"admin",ativo:1};store.put("equipe","email",m)} // 1º acesso dos donos
    return m&&+m.ativo===1?m:null}
  function eu(m){return{email:String(m.email),nome:String(m.nome),papel:String(m.papel),temSenha:!!achar("senhas","email",String(m.email))}}
  // ---- senha da equipe (opcional): a pessoa cria a própria senha depois de entrar com o código do e-mail ----
  // guarda só o hash, com sal próprio de cada pessoa e o sal secreto do servidor, repetido muitas vezes (deixa o chute caro)
  function hashSenha(e,sal,senha){var h="p|"+e+"|"+sal+"|"+senha,n=env.rodadas||2000;for(var i=0;i<n;i++)h=env.hash(i+"|"+h);return h}

  // ---- aulas agendadas: o professor abre horários, o aluno logado escolhe um (ideia do Dudu em 10/12) ----
  // o aluno só vê horário livre e a própria aula; nome de colega nunca sai para outro aluno
  function aulaPub(x){return{id:String(x.id),t:+x.t,dur:+x.dur}}
  function alunoLogado(d){var s=quem(d.token,["aluno"]),a=s&&achar("alunos","id",s.uid);return a&&+a.ativo===1?a:null}
  function minhaAula(id){return store.rows("aulas").filter(function(x){return String(x.aluno)===String(id)&&+x.t>env.now()})[0]||null}

  var acoes={
    // ---------- qualquer um ----------
    "config":function(){return{ok:true,config:config()}},

    // ---------- app do ALUNO ----------
    "aluno.entrar":function(d){
      var c=String(d.codigo||"").toUpperCase().replace(/[^A-Z0-9]/g,""),id=c.slice(0,3),k="al:"+id;
      if(c.length!==9)return erro("codigo");
      if(travado(k))return erro("travado");
      var a=achar("alunos","id",id);
      if(!a||+a.ativo!==1||String(a.ch)!==env.hash("a|"+c)){falhou(k);return erro("codigo")}
      limpou(k);a.visto=env.hoje();store.put("alunos","id",a);
      return{ok:true,token:sessao(a.id,"aluno",180),aluno:{id:String(a.id),nome:String(a.nome),turma:String(a.turma)},progresso:progresso(a.id),guilda:guilda(a.turma,a.id),config:config()}},
    "aluno.sync":function(d){
      var s=quem(d.token,["aluno"]),a=s&&achar("alunos","id",s.uid);
      if(!a||+a.ativo!==1)return erro("sessao");
      var atual=progresso(a.id),volta=null;
      if(d.progresso!==undefined){
        if(!valido(d.progresso))return erro("dados");
        var j=JSON.stringify(d.progresso);if(j.length>FATIAS*PEDACO-8)return erro("grande");
        // dado salvo é sagrado: o servidor nunca troca um progresso maior por um menor; devolve o maior para o aparelho
        if(atual&&valido(atual)&&atual.xp>d.progresso.xp)volta=atual;
        else{var f=fatiar(j);store.put("progresso","id",{id:a.id,json:f[0],json2:f[1],json3:f[2],json4:f[3],json5:f[4],json6:f[5],atualizado:env.now()})}
      }
      if(String(a.visto)!==env.hoje()){a.visto=env.hoje();store.put("alunos","id",a)}
      return{ok:true,progresso:volta,guilda:guilda(a.turma,a.id),config:config()}},
    "aluno.sair":function(d){var s=quem(d.token,["aluno"]);if(s)store.del("sessoes","th",s.th);return{ok:true}},

    // ---------- app do PROFESSOR (professor e admin) ----------
    "equipe.pedir":function(d){
      var e=mail(d.email),k="eqp:"+e,out={ok:true}; // resposta igual para e-mail da equipe ou não (não revela quem é da equipe)
      var m=e&&membro(e);
      if(!m||travado(k)||travado("eq:"+e))return out; // e-mail de fora não dispara nem grava nada (ninguém enche a planilha pedindo código)
      falhou(k); // freio dos PEDIDOS (eqp:): no máximo 5 e-mails de código a cada 15 min. Conta separado dos chutes (eq:),
                 // então quem só sabe o e-mail do professor e fica pedindo código não tranca a entrada dele
      store.rows("codigos").filter(function(x){return +x.exp<env.now()}).forEach(function(x){store.del("codigos","email",x.email)});
      var c=env.rand(6,"0123456789");store.put("codigos","email",{email:e,ch:env.hash("c|"+e+c),exp:env.now()+10*MIN,n:0});
      env.mail(e,c);if(env.teste)out.teste=c;return out},
    "equipe.entrar":function(d){
      var e=mail(d.email),k="eq:"+e,c=achar("codigos","email",e),m=e&&membro(e);
      if(!c||!m||+c.exp<env.now()||+c.n>=5||travado(k))return erro("codigo");
      // código errado conta no freio dos chutes (eq:), que pedir código novo não zera: no máximo 5 chutes a cada 15 min
      if(String(c.ch)!==env.hash("c|"+e+String(d.codigo||"").replace(/\D/g,""))){c.n=+c.n+1;store.put("codigos","email",c);falhou(k);return erro("codigo")}
      store.del("codigos","email",e);limpou("eq:"+e);limpou("eqp:"+e);
      return{ok:true,token:sessao(e,String(m.papel),30),eu:eu(m)}},
    "equipe.entrarSenha":function(d){ // e-mail + senha; erro igual para e-mail de fora, sem senha ou senha errada (não revela quem é da equipe)
      var e=mail(d.email),k="eqs:"+e,senha=String(d.senha||""); // freio próprio: errar a senha não trava o login por código, e vice-versa
      if(!e||!senha)return erro("senha");
      if(travado(k))return erro("travado");
      var m=membro(e),p=m&&achar("senhas","email",e);
      if(!p||String(p.sh)!==hashSenha(e,String(p.sal),senha)){falhou(k);return erro("senha")}
      limpou(k);return{ok:true,token:sessao(e,String(m.papel),30),eu:eu(m)}},
    "equipe.senha":function(d){ // cria ou troca a própria senha (só logado; "esqueci a senha" = entrar pelo código e criar outra)
      var s=quem(d.token,["professor","admin"]),m=s&&membro(String(s.uid));if(!m)return erro("sessao");
      var senha=String(d.senha||"");
      if(senha.length<8)return erro("curta");if(senha.length>64)return erro("longa");
      if(/^(.)\1*$/.test(senha)||senha.toLowerCase().indexOf(String(m.email).split("@")[0])>=0)return erro("fraca");
      var e=String(m.email),sal=env.rand(16);store.put("senhas","email",{email:e,sal:sal,sh:hashSenha(e,sal,senha),em:env.now()});
      limpou("eqs:"+e);return{ok:true,eu:eu(m)}},
    "equipe.sair":function(d){var s=quem(d.token,["professor","admin"]);if(s)store.del("sessoes","th",s.th);return{ok:true}},
    "equipe.painel":function(d){
      var s=quem(d.token,["professor","admin"]),m=s&&membro(String(s.uid));if(!m)return erro("sessao");
      var out={ok:true,eu:eu(m),config:config(),hoje:env.hoje(),
        alunos:store.rows("alunos").map(function(a){return{id:String(a.id),nome:String(a.nome),turma:String(a.turma),ativo:+a.ativo,criado:String(a.criado||""),visto:String(a.visto||""),r:resumo(progresso(a.id))}})};
      if(String(m.papel)==="admin")out.equipe=store.rows("equipe").map(function(x){return{email:String(x.email),nome:String(x.nome),papel:String(x.papel),ativo:+x.ativo}});
      return out},
    "equipe.aluno.criar":function(d){
      var s=quem(d.token,["professor","admin"]);if(!s||!membro(String(s.uid)))return erro("sessao");
      var nome=txt(d.nome,20),turma=txt(d.turma,20)||"Turma 1";
      if(!nome)return erro("nome");
      if(d.autorizado!==true)return erro("autorizacao"); // regra 3: menor de 14 não tem conta; 14 a 17 só com o responsável autorizando
      var id;do{id=env.rand(3,ABC)}while(achar("alunos","id",id));
      // quem confirmou a idade/autorização e quando fica registrado (prova para a LGPD, art. 14), sem guardar dado do responsável
      var a={id:id,nome:nome,turma:turma,ativo:1,autorizado:1,autorizadoPor:String(s.uid),autorizadoEm:env.hoje(),criado:env.hoje(),visto:""},cod=novoCodigo(a);
      store.put("alunos","id",a);esquecerGuilda(turma);return{ok:true,codigo:cod,aluno:{id:id,nome:nome,turma:turma}}},
    "equipe.aluno.codigo":function(d){ // código novo: o antigo e os aparelhos já conectados deixam de valer
      var s=quem(d.token,["professor","admin"]),a=s&&membro(String(s.uid))&&achar("alunos","id",d.id);if(!a)return erro(s?"aluno":"sessao");
      var cod=novoCodigo(a);store.put("alunos","id",a);derrubar(a.id);limpou("al:"+a.id);return{ok:true,codigo:cod}},
    "equipe.aluno.ativo":function(d){ // desativar não apaga o progresso (dado salvo é sagrado); só fecha a porta
      var s=quem(d.token,["professor","admin"]),a=s&&membro(String(s.uid))&&achar("alunos","id",d.id);if(!a)return erro(s?"aluno":"sessao");
      a.ativo=d.ativo?1:0;store.put("alunos","id",a);esquecerGuilda(String(a.turma));if(!a.ativo)derrubar(a.id);return{ok:true}},

    "equipe.planos":function(d){ // planos e preços que o aluno vê: professor também edita (decisão do JV em 13/12: "Dudu pode")
      var s=quem(d.token,["professor","admin"]);if(!s||!membro(String(s.uid)))return erro("sessao");
      if(!Array.isArray(d.planos)||d.planos.length>6)return erro("dados");
      var l=d.planos.map(function(p){p=p||{};return{nome:txt(p.nome,30),preco:txt(p.preco,30),inclui:txt(p.inclui,200)}}).filter(function(p){return p.nome});
      store.put("config","k",{k:"planos",v:JSON.stringify(l)});return{ok:true,config:config()}},

    // ---------- AULAS AGENDADAS (20 ou 30 min) ----------
    "equipe.aulas":function(d){
      var s=quem(d.token,["professor","admin"]);if(!s||!membro(String(s.uid)))return erro("sessao");
      var l=store.rows("aulas").filter(function(x){return +x.t>env.now()-DIA}).sort(function(a,b){return +a.t-+b.t}).slice(0,200)
        .map(function(x){var o=aulaPub(x);o.aluno=x.aluno?String(x.nome||""):"";return o});
      return{ok:true,aulas:l}},
    "equipe.aula.criar":function(d){
      var s=quem(d.token,["professor","admin"]),m=s&&membro(String(s.uid));if(!m)return erro("sessao");
      var t=Math.round(+d.t),dur=+d.dur===20||+d.dur===30?+d.dur:0;
      if(!dur)return erro("dur");
      if(!(t>env.now()+15*MIN)||t>env.now()+60*DIA)return erro("data"); // de 15 min a 60 dias à frente
      var prof=String(m.email),fut=store.rows("aulas").filter(function(x){return +x.t>env.now()});
      if(fut.length>=150)return erro("muitas");
      if(fut.some(function(x){return String(x.prof)===prof&&t<+x.t+x.dur*MIN&&+x.t<t+dur*MIN}))return erro("choque"); // o mesmo professor não fica em duas aulas ao mesmo tempo
      var id;do{id=env.rand(6,ABC)}while(achar("aulas","id",id));
      var a={id:id,t:t,dur:dur,prof:prof,aluno:"",nome:"",marcado:""};store.put("aulas","id",a);return{ok:true,aula:aulaPub(a)}},
    "equipe.aula.apagar":function(d){ // apaga horário livre ou cancela aula marcada (o painel confirma antes)
      var s=quem(d.token,["professor","admin"]);if(!s||!membro(String(s.uid)))return erro("sessao");
      var x=achar("aulas","id",d.id);if(!x)return erro("aula");store.del("aulas","id",x.id);return{ok:true}},
    "aluno.aulas":function(d){
      var a=alunoLogado(d);if(!a)return erro("sessao");
      var limite=env.now()+60*MIN,livres=store.rows("aulas").filter(function(x){return !x.aluno&&+x.t>limite}).sort(function(p,q){return +p.t-+q.t}).slice(0,40).map(aulaPub),m=minhaAula(a.id);
      return{ok:true,minha:m?aulaPub(m):null,livres:livres}},
    "aluno.aula.marcar":function(d){ // uma aula futura por aluno; até 1 h antes do horário
      var a=alunoLogado(d);if(!a)return erro("sessao");
      if(minhaAula(a.id))return erro("ja");
      var x=achar("aulas","id",d.id);if(!x||x.aluno||+x.t<=env.now()+60*MIN)return erro("ocupada");
      x.aluno=String(a.id);x.nome=String(a.nome);x.marcado=env.now();store.put("aulas","id",x);return{ok:true,minha:aulaPub(x)}},
    "aluno.aula.desmarcar":function(d){ // desmarca a própria aula até 2 h antes; o horário volta a ficar livre
      var a=alunoLogado(d);if(!a)return erro("sessao");
      var x=achar("aulas","id",d.id);if(!x||String(x.aluno)!==String(a.id))return erro("aula");
      if(+x.t-env.now()<2*60*MIN)return erro("tarde");
      x.aluno="";x.nome="";x.marcado="";store.put("aulas","id",x);return{ok:true}},

    // ---------- ÁRVORE DE HABILIDADES: o professor cria e edita unidades e missões (a unidade 1 é o missoes.js) ----------
    "equipe.unidade.salvar":function(d){
      var s=quem(d.token,["professor","admin"]);if(!s||!membro(String(s.uid)))return erro("sessao");
      var ARV=g.LAB37_ARVORE;if(!ARV)return erro("servidor");
      var ordem=ordemUnidades(),id=String((d.unidade||{}).id||"").replace(/[^A-Za-z0-9]/g,""),nova=ordem.indexOf(id)<0;
      if(nova){if(ordem.length>=30)return erro("muitas");do{id="u"+env.rand(6,ABC)}while(ordem.indexOf(id)>=0)}
      var u=ARV.limparUnidade(d.unidade,id);if(!u)return erro("titulo");
      var j=JSON.stringify(u);if(j.length>45000)return erro("grande");
      store.put("config","k",{k:"un:"+id,v:j});if(nova){ordem.push(id);store.put("config","k",{k:"unidades",v:JSON.stringify(ordem)})}
      return{ok:true,id:id,config:config()}},
    "equipe.unidade.apagar":function(d){ // o progresso dos alunos nessa unidade fica guardado no aparelho/planilha (dado salvo é sagrado)
      var s=quem(d.token,["professor","admin"]);if(!s||!membro(String(s.uid)))return erro("sessao");
      var ordem=ordemUnidades(),id=String(d.id||"");if(ordem.indexOf(id)<0)return erro("unidade");
      store.put("config","k",{k:"unidades",v:JSON.stringify(ordem.filter(function(x){return x!==id}))});store.del("config","k","un:"+id);return{ok:true,config:config()}},
    "equipe.unidade.mover":function(d){
      var s=quem(d.token,["professor","admin"]);if(!s||!membro(String(s.uid)))return erro("sessao");
      var ordem=ordemUnidades(),i=ordem.indexOf(String(d.id||"")),j=i+(+d.dir<0?-1:1);if(i<0)return erro("unidade");
      if(j>=0&&j<ordem.length){var t=ordem[i];ordem[i]=ordem[j];ordem[j]=t;store.put("config","k",{k:"unidades",v:JSON.stringify(ordem)})}
      return{ok:true,config:config()}},

    // ---------- só ADMIN ----------
    "admin.config":function(d){
      var s=quem(d.token,["admin"]);if(!s||!membro(String(s.uid)))return erro("sessao");
      var c=d.config||{};CFG.forEach(function(k){if(c[k]===undefined)return;var v=txt(c[k],200);
        if(k==="whatsappProfessor")v=v.replace(/\D/g,"").slice(0,15);
        if(k==="whatsappGrupo"&&v&&!/^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]+$/.test(v))v="";
        if(k==="metaGuildaSemana")v=String(Math.max(1,Math.min(999,parseInt(v,10)||30)));
        store.put("config","k",{k:k,v:v})});
      return{ok:true,config:config()}},
    "admin.equipe":function(d){
      var s=quem(d.token,["admin"]);if(!s||!membro(String(s.uid)))return erro("sessao");
      var e=mail(d.email);if(!e)return erro("email");
      var ativo=d.ativo===false?0:1,papel=d.papel==="admin"?"admin":"professor";
      if(e===String(s.uid)&&(!ativo||papel!=="admin"))return erro("voce"); // ninguém tira o próprio acesso de admin (não tranca a casa por dentro)
      store.put("equipe","email",{email:e,nome:txt(d.nome,30)||e.split("@")[0],papel:papel,ativo:ativo});
      if(!ativo)derrubar(e);return{ok:true}}
  };
  return{exec:function(acao,d){var f=Object.prototype.hasOwnProperty.call(acoes,acao)&&acoes[acao];return f?f(d||{}):erro("acao")}};
}
g.LAB37_NUCLEO=Nucleo;
})(typeof globalThis!=="undefined"?globalThis:this);
