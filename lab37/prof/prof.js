// APP DO PROFESSOR E DO ADMIN DO LAB 37 (lab37/prof/). Separado do app do aluno: login próprio (e-mail + senha que a própria
// pessoa cria; o código de 6 dígitos por e-mail serve para o 1º acesso e para "esqueci a senha"), vê a turma e o progresso de cada aluno, cria aluno e gera o código de acesso dele. Admin também muda os
// ajustes do app e a equipe. Não guarda nada de aluno no aparelho: só a sessão do professor (lab37-prof-sessao).
(function(){
"use strict";
var A=window.LAB37,C=window.CONFIG||{},M=window.MISSOES||[],SK=A.separado?"lab37-prof-sessao-teste":"lab37-prof-sessao",SES=null,D=null,aba="turma",filtro="";
var app=document.getElementById("app"),nav=document.getElementById("nav");
try{SES=JSON.parse(A.ls(SK))||null}catch(e){SES=null}
function $(s){return document.querySelector(s)}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function toast(t){var el=$("#toast");el.textContent=t;el.classList.remove("hide");clearTimeout(toast.t);toast.t=setTimeout(function(){el.classList.add("hide")},2600)}
function dias(a,b){var pa=a.split("-"),pb=b.split("-");return Math.round((Date.UTC(+pb[0],+pb[1]-1,+pb[2])-Date.UTC(+pa[0],+pa[1]-1,+pa[2]))/864e5)}
function cab(){return '<div style="text-align:center;padding:24px 0 4px"><img src="../icon.svg" alt="" width="72" height="72" style="border-radius:18px"><h1>'+esc(C.appNome||"LAB 37")+' · Professor</h1><p class="mu">Painel do professor e do administrador.</p></div>'}
// toda chamada com a sessão do professor; sessão vencida volta para o login
function api(acao,d){d=d||{};if(SES)d.token=SES.token;
  return A.chamar(acao,d).then(function(r){if(r&&r.erro==="sessao"){SES=null;A.ls(SK,null);login("Sua sessão acabou. Entre de novo.")}return r||{ok:false}})
    .catch(function(){toast("Sem internet agora. Tente de novo.");return{ok:false,erro:"rede"}})}

// ---------- login: e-mail + senha, ou e-mail e depois o código de 6 dígitos (1º acesso e "esqueci a senha") ----------
function login(msg){
  nav.classList.add("hide");
  app.innerHTML=cab()+'<div class="card"><h2>Entrar</h2><label for="em">Seu e-mail de professor</label><input id="em" type="email" inputmode="email" autocomplete="username" autocapitalize="none" spellcheck="false">'+
  '<label for="sn">Senha</label><input id="sn" type="password" autocomplete="current-password" maxlength="64">'+
  '<div class="msg" id="er" role="alert">'+esc(msg||"")+'</div><button class="btn" id="es">Entrar com senha</button>'+
  '<p class="mu sm" style="margin:14px 0 6px">1º acesso, ainda sem senha ou esqueceu a senha? Receba um código no e-mail.</p><button class="btn sec" id="pe">Receber código por e-mail</button></div>'+
  (A.teste?'<p class="demo">Modo teste: use <b>prof@teste.lab</b>. O código aparece na tela e nada sai deste aparelho.</p>':'');
  var vai=function(){var e=$("#em").value.trim().toLowerCase();if(!e){$("#em").focus();return}
    $("#pe").disabled=true;
    A.chamar("equipe.pedir",{email:e}).then(function(r){codigo(e,r&&r.teste)}).catch(function(){$("#pe").disabled=false;$("#er").textContent="Sem internet agora. Tente de novo."})};
  var comSenha=function(){var e=$("#em").value.trim().toLowerCase(),s=$("#sn").value;if(!e){$("#em").focus();return}if(!s){$("#sn").focus();return}
    $("#es").disabled=true;
    A.chamar("equipe.entrarSenha",{email:e,senha:s}).then(function(r){
      if(r&&r.ok){SES={token:r.token,eu:r.eu};A.ls(SK,JSON.stringify(SES));carregar();return}
      $("#es").disabled=false;$("#sn").value="";
      $("#er").textContent=r&&r.erro==="travado"?"Muitas tentativas. Espere 15 minutos ou entre pelo código do e-mail.":"E-mail ou senha não conferem. Se ainda não criou senha, entre pelo código."})
    .catch(function(){$("#es").disabled=false;$("#er").textContent="Sem internet agora. Tente de novo."})};
  $("#pe").onclick=vai;$("#es").onclick=comSenha;$("#em").onkeydown=function(e){if(e.key==="Enter")$("#sn").focus()};$("#sn").onkeydown=function(e){if(e.key==="Enter")comSenha()};
}
function codigo(e,teste){
  app.innerHTML=cab()+'<div class="card"><h2>Digite o código</h2><p class="mu sm">Se <b>'+esc(e)+'</b> é da equipe, um código de 6 dígitos chegou nesse e-mail. Ele vale 10 minutos.</p>'+
  '<label for="cd">Código de 6 dígitos</label><input id="cd" inputmode="numeric" autocomplete="one-time-code" maxlength="6">'+
  '<div class="msg" id="er" role="alert"></div><button class="btn" id="en">Entrar</button><button class="btn sec" id="vt">Trocar o e-mail</button></div>'+
  (teste?'<p class="demo">Modo teste: seu código é <b id="tc">'+esc(teste)+'</b>.</p>':'');
  var vai=function(){var c=$("#cd").value.trim();if(!c){$("#cd").focus();return}
    $("#en").disabled=true;
    A.chamar("equipe.entrar",{email:e,codigo:c}).then(function(r){
      if(r&&r.ok){SES={token:r.token,eu:r.eu};A.ls(SK,JSON.stringify(SES));carregar();return}
      $("#en").disabled=false;$("#er").textContent="Código não confere ou venceu. Peça outro."})
    .catch(function(){$("#en").disabled=false;$("#er").textContent="Sem internet agora. Tente de novo."})};
  $("#en").onclick=vai;$("#cd").onkeydown=function(ev){if(ev.key==="Enter")vai()};$("#vt").onclick=function(){login()};$("#cd").focus();
}
function carregar(){
  app.innerHTML='<p class="mu" style="text-align:center;padding:40px 0">Abrindo a turma...</p>';
  return api("equipe.painel").then(function(r){if(!r.ok){if(r.erro!=="sessao")app.innerHTML='<div class="card"><h2>Não deu para abrir a turma</h2><p class="mu sm">Confira a internet e tente de novo.</p><button class="btn" id="tn">Tentar de novo</button></div>',$("#tn").onclick=carregar;return}
    D=r;SES.eu=r.eu;A.ls(SK,JSON.stringify(SES));go(aba)})}

// ---------- navegação ----------
function go(t){aba=t;nav.classList.remove("hide");
  [].forEach.call(nav.querySelectorAll("button"),function(b){var on=b.dataset.t===t;b.classList.toggle("on",on);if(on)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
  ({turma:turma,novo:novo,aulas:aulas,ajustes:ajustes,trilha:editorTrilha})[t]();window.scrollTo(0,0)}
[].forEach.call(nav.querySelectorAll("button"),function(b){b.onclick=function(){go(b.dataset.t)}});

// ---------- aulas agendadas: o professor abre horários de 20 ou 30 min e vê quem marcou (ideia do Dudu, 10/12) ----------
function quando(t){return new Date(t).toLocaleString("pt-BR",{weekday:"short",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}
function aulas(){
  app.innerHTML='<h1>Aulas</h1><p class="mu sm">Abra horários de 20 ou 30 min. O aluno marca pelo app e aqui aparece quem marcou.</p><div class="card"><h3>Abrir horário</h3>'+
  '<label for="ad">Dia</label><input type="date" id="ad"><label for="ah">Hora</label><input type="time" id="ah" step="300">'+
  '<label for="du">Duração</label><select id="du"><option value="30">30 min</option><option value="20">20 min</option></select>'+
  '<div class="msg" id="er" role="alert"></div><button class="btn" id="ab">Abrir horário</button></div><div id="la"><p class="mu" style="text-align:center">Carregando os horários...</p></div>';
  var msgs={data:"Escolha um dia e hora de 15 min a 60 dias à frente.",choque:"Você já tem um horário que se cruza com esse.",muitas:"Já são 150 horários abertos. Apague alguns antes.",dur:"Escolha 20 ou 30 min."};
  $("#ab").onclick=function(){var d=$("#ad").value,h=$("#ah").value;$("#er").textContent="";
    if(!d||!h){$("#er").textContent="Escolha o dia e a hora.";return}
    var t=new Date(d+"T"+h).getTime();$("#ab").disabled=true;
    api("equipe.aula.criar",{t:t,dur:+$("#du").value}).then(function(r){$("#ab").disabled=false;if(r.ok){toast("Horário aberto");listaAulas()}else $("#er").textContent=msgs[r.erro]||"Não deu para abrir. Tente de novo."}).catch(function(){$("#ab").disabled=false;$("#er").textContent="Sem internet agora. Tente de novo."})};
  listaAulas()}
function listaAulas(){
  api("equipe.aulas").then(function(r){var el=$("#la");if(!el)return;if(!r.ok){el.innerHTML='<p class="mu">Não deu para carregar os horários.</p>';return}
    el.innerHTML=r.aulas.length?'<div class="card"><h3>Próximos horários</h3>'+r.aulas.map(function(x){return '<div class="row"><span><b>'+esc(quando(x.t))+'</b> · '+x.dur+' min<br><span class="mu sm">'+(x.aluno?'Marcada por '+esc(x.aluno):'Livre')+'</span></span><button class="btn sec" style="width:auto;min-height:44px;padding:8px 14px" data-ap="'+esc(x.id)+'" data-al="'+esc(x.aluno)+'">'+(x.aluno?'Cancelar':'Apagar')+'</button></div>'}).join("")+'</div>'
      :'<div class="card"><p class="mu sm">Nenhum horário aberto ainda.</p></div>';
    [].forEach.call(document.querySelectorAll("[data-ap]"),function(b){b.onclick=function(){
      if(b.dataset.al&&!confirm("Cancelar a aula marcada por "+b.dataset.al+"? Avise o aluno."))return;
      api("equipe.aula.apagar",{id:b.dataset.ap}).then(function(x){if(x.ok){toast(b.dataset.al?"Aula cancelada":"Horário apagado");listaAulas()}})}})}).catch(function(){var el=$("#la");if(el)el.innerHTML='<p class="mu">Sem internet agora.</p>'})}

// ---------- trilha (árvore de habilidades): o professor cria unidades e missões; o app do aluno mostra na aba Trilha ----------
var ARV=window.LAB37_ARVORE,EU=null; // EU = unidade em edição (cópia)
function unidades(){return (D.config&&D.config.unidades)||[]}
function salvarUnidade(u,depois){return api("equipe.unidade.salvar",{unidade:u}).then(function(r){if(r.ok){D.config=r.config;toast("Trilha salva");depois&&depois(r.id)}else toast(r.erro==="titulo"?"Dê um nome à unidade.":r.erro==="grande"?"Unidade grande demais. Divida em duas.":r.erro==="muitas"?"Já são 30 unidades.":"Não deu para salvar. Tente de novo.");return r}).catch(function(){toast("Sem internet agora")})}
function editorTrilha(){
  var l=unidades();
  app.innerHTML='<h1>Trilha do app</h1><p class="mu sm">Cada unidade tem um nível (A1 a C2) e até 20 missões curtas. A próxima abre para o aluno quando ele termina a anterior, ou quando o teste de nível dele já chega ao nível dela.</p>'+
  '<div class="row"><span><b>Unidade 1 · Primeiros passos</b> <span class="badge">A1</span><br><span class="mu sm">'+M.length+' missões do arquivo de missões (uma por dia)</span></span></div>'+
  l.map(function(u,k){return '<div class="row"><span><b>Unidade '+(k+2)+' · '+esc(u.titulo)+'</b> <span class="badge">'+esc(u.nivel)+'</span><br><span class="mu sm">'+u.missoes.length+' missões</span></span><span style="display:flex;gap:6px;flex:none">'+
    '<button class="btn sec" style="width:auto;min-height:44px;padding:8px 12px" data-mv="'+esc(u.id)+'" data-d="-1" aria-label="Subir">↑</button><button class="btn sec" style="width:auto;min-height:44px;padding:8px 12px" data-mv="'+esc(u.id)+'" data-d="1" aria-label="Descer">↓</button>'+
    '<button class="btn" style="width:auto;min-height:44px;padding:8px 12px" data-ed="'+esc(u.id)+'">Editar</button></span></div>'}).join("")+
  '<button class="btn" id="nu" style="margin-top:14px">Nova unidade</button><button class="btn sec" id="vt" style="margin-top:10px">Voltar aos ajustes</button>';
  $("#nu").onclick=function(){EU={id:"",titulo:"",nivel:"A1",missoes:[]};editorUnidade()};
  $("#vt").onclick=function(){go("ajustes")};
  [].forEach.call(document.querySelectorAll("[data-ed]"),function(b){b.onclick=function(){EU=JSON.parse(JSON.stringify(l.filter(function(u){return u.id===b.dataset.ed})[0]));editorUnidade()}});
  [].forEach.call(document.querySelectorAll("[data-mv]"),function(b){b.onclick=function(){api("equipe.unidade.mover",{id:b.dataset.mv,dir:+b.dataset.d}).then(function(r){if(r.ok){D.config=r.config;editorTrilha()}})}});
}
function editorUnidade(){
  app.innerHTML='<h1>'+(EU.id?'Editar unidade':'Nova unidade')+'</h1><div class="card"><label for="ut">Nome da unidade</label><input id="ut" maxlength="40" value="'+esc(EU.titulo)+'">'+
  '<label for="un">Nível</label><select id="un">'+ARV.CEFR.map(function(n){return '<option'+(n===EU.nivel?' selected':'')+'>'+n+'</option>'}).join("")+'</select></div>'+
  '<h2>Missões</h2>'+(EU.missoes.length?EU.missoes.map(function(m,i){return '<div class="row"><span><b>'+(i+1)+'. '+esc(m.titulo)+'</b><br><span class="mu sm">'+m.passos.length+' passos</span></span><button class="btn sec" style="width:auto;min-height:44px;padding:8px 14px;flex:none" data-mi="'+i+'">Editar</button></div>'}).join(""):'<p class="mu sm">Nenhuma missão ainda.</p>')+
  '<button class="btn sec" id="nm2" style="margin-top:10px">Nova missão</button><button class="btn" id="su" style="margin-top:14px">Salvar unidade</button>'+
  (EU.id?'<button class="btn sec" id="au2" style="margin-top:10px">Apagar unidade</button>':'')+'<button class="btn sec" id="vt" style="margin-top:10px">Voltar à trilha</button>';
  var pega=function(){EU.titulo=$("#ut").value.trim();EU.nivel=$("#un").value};
  $("#nm2").onclick=function(){pega();editorMissao(-1)};
  [].forEach.call(document.querySelectorAll("[data-mi]"),function(b){b.onclick=function(){pega();editorMissao(+b.dataset.mi)}});
  $("#su").onclick=function(){pega();salvarUnidade(EU,function(id){EU.id=id;go("trilha")})};
  if($("#au2"))$("#au2").onclick=function(){if(!confirm("Apagar a unidade "+EU.titulo+"? O progresso dos alunos nela fica guardado."))return;api("equipe.unidade.apagar",{id:EU.id}).then(function(r){if(r.ok){D.config=r.config;toast("Unidade apagada");go("trilha")}})};
  $("#vt").onclick=function(){go("trilha")};
}
// uma missão vira um formulário simples: palavras, frases para falar, uma pergunta de 3 opções e um desafio (os mesmos passos do missoes.js)
function editorMissao(i){
  var m=i>=0?EU.missoes[i]:{titulo:"",passos:[]},p={};m.passos.forEach(function(x){p[x.tipo]=x});
  var pal=p.palavras?p.palavras.itens.map(function(x){return x[0]+" = "+x[1]}).join("\n"):"",fr=p.falar?p.falar.frases.join("\n"):"",q=p.quiz||{opcoes:["","",""],certa:0};
  var ta='style="width:100%;min-height:110px;padding:12px 14px;border-radius:12px;border:1px solid var(--line);background:var(--card2);color:var(--tx);font:16px system-ui,sans-serif;margin:6px 0 14px"';
  app.innerHTML='<h1>'+(i>=0?'Editar missão':'Nova missão')+'</h1><div class="card"><label for="mt">Título da missão</label><input id="mt" maxlength="60" value="'+esc(m.titulo)+'">'+
  '<label for="mp">📚 Palavras: uma por linha, inglês = português</label><textarea id="mp" '+ta+' placeholder="nice to meet you = prazer em te conhecer">'+esc(pal)+'</textarea>'+
  '<label for="mf">🎤 Frases para falar: uma por linha</label><textarea id="mf" '+ta+'>'+esc(fr)+'</textarea>'+
  '<label for="mq">✅ Pergunta (opcional)</label><input id="mq" maxlength="200" value="'+esc(q.pergunta||"")+'">'+
  [0,1,2].map(function(k){return '<label class="chk"><input type="radio" name="mc" value="'+k+'"'+((q.certa||0)===k?' checked':'')+'><input id="mo'+k+'" maxlength="100" style="margin:0" placeholder="Opção '+(k+1)+'" value="'+esc((q.opcoes||[])[k]||"")+'"></label>'}).join("")+
  '<p class="mu sm">Marque a bolinha da opção certa.</p><label for="mw">Por que é a certa (opcional)</label><input id="mw" maxlength="200" value="'+esc(q.porque||"")+'">'+
  '<label for="md">🏁 Desafio para gravar (opcional)</label><input id="md" maxlength="200" value="'+esc(p.desafio?p.desafio.pergunta:"")+'">'+
  '<div class="msg" id="er" role="alert"></div><button class="btn" id="sm">Guardar missão</button>'+(i>=0?'<button class="btn sec" id="am" style="margin-top:10px">Tirar esta missão</button>':'')+'<button class="btn sec" id="vt" style="margin-top:10px">Voltar sem guardar</button></div>';
  $("#sm").onclick=function(){
    var nova={titulo:$("#mt").value.trim(),passos:[]};
    var it=$("#mp").value.split("\n").map(function(l){var k=l.indexOf("=");return k>0?[l.slice(0,k).trim(),l.slice(k+1).trim()]:null}).filter(function(x){return x&&x[0]&&x[1]});
    if(it.length)nova.passos.push({tipo:"palavras",itens:it});
    var fs=$("#mf").value.split("\n").map(function(l){return l.trim()}).filter(String);if(fs.length)nova.passos.push({tipo:"falar",frases:fs});
    var os=[0,1,2].map(function(k){return $("#mo"+k).value.trim()}),c=+((document.querySelector('input[name=mc]:checked')||{}).value||0);
    if($("#mq").value.trim()){if(!os[c]||os.filter(String).length<2){$("#er").textContent="A pergunta precisa de pelo menos 2 opções, e a marcada como certa não pode ficar vazia.";return}
      var ok=[],certa=0;os.forEach(function(o,k){if(o){if(k===c)certa=ok.length;ok.push(o)}});nova.passos.push({tipo:"quiz",pergunta:$("#mq").value.trim(),opcoes:ok,certa:certa,porque:$("#mw").value.trim()})}
    if($("#md").value.trim())nova.passos.push({tipo:"desafio",pergunta:$("#md").value.trim()});
    if(!nova.titulo){$("#er").textContent="Dê um título à missão.";return}
    if(!nova.passos.length){$("#er").textContent="Preencha pelo menos palavras, frases, pergunta ou desafio.";return}
    if(i>=0)EU.missoes[i]=nova;else EU.missoes.push(nova);
    if(EU.missoes.length>20){EU.missoes.pop();$("#er").textContent="Cada unidade tem no máximo 20 missões.";return}
    editorUnidade();toast("Missão guardada. Salve a unidade para o aluno ver.")};
  if($("#am"))$("#am").onclick=function(){EU.missoes.splice(i,1);editorUnidade()};
  $("#vt").onclick=function(){editorUnidade()};
}

// ---------- turma ----------
function sumiu(a){ // dias sem treinar (null = nunca treinou)
  return a.r.ultimo?dias(a.r.ultimo,D.hoje):null}
function linhaAluno(a){var s=sumiu(a),at=!a.ativo?"desativado":(s===null?"ainda não treinou":(s>=3?"sem treinar há "+s+" dias":""));
  return '<button class="al'+(a.ativo?"":" off")+'" data-id="'+esc(a.id)+'"><span class="av" aria-hidden="true">'+esc(a.nome[0]||"?")+'</span><span class="grow"><b>'+esc(a.nome)+'</b> <span class="mu sm">'+esc(a.turma)+'</span><br>'+
  '<span class="mu sm">🔥 '+a.r.ofensiva+' · semana '+a.r.semana+' de 7'+(a.r.pronuncia==null?'':' · pronúncia '+a.r.pronuncia+'%')+'</span>'+(at?'<br><span class="at">'+at+'</span>':'')+'</span><span aria-hidden="true">›</span></button>'}
function turma(){
  var turmas={},ativos=D.alunos.filter(function(a){return a.ativo});D.alunos.forEach(function(a){turmas[a.turma]=1});
  var nomes=Object.keys(turmas).sort();if(filtro&&!turmas[filtro])filtro="";
  var lista=D.alunos.filter(function(a){return !filtro||a.turma===filtro}).sort(function(a,b){return (b.ativo-a.ativo)||(b.r.semana-a.r.semana)||a.nome.localeCompare(b.nome)});
  var sem=ativos.reduce(function(n,a){return n+a.r.semana},0),parados=ativos.filter(function(a){var s=sumiu(a);return s===null||s>=3}).length;
  app.innerHTML='<h1>Olá, '+esc(D.eu.nome)+' <span class="badge">'+(D.eu.papel==="admin"?"admin":"professor")+'</span></h1><p class="mu sm">Quem treinou, quem sumiu e onde cada um trava.</p>'+
  (D.eu.temSenha?'':'<div class="card" id="cs"><h3>Crie sua senha</h3><p class="mu sm">Assim da próxima vez você entra com e-mail e senha, sem esperar o código.</p><button class="btn" id="vcs">Criar minha senha</button></div>')+
  '<div class="grid"><div class="num"><b>'+ativos.length+'</b><span>alunos ativos</span></div><div class="num"><b>'+sem+'</b><span>missões em 7 dias</span></div><div class="num"><b>'+parados+'</b><span>parados há 3+ dias</span></div></div>'+
  (nomes.length>1?'<label for="ft" style="display:block;margin-top:14px">Turma</label><select id="ft"><option value="">Todas as turmas</option>'+nomes.map(function(n){return '<option'+(n===filtro?" selected":"")+'>'+esc(n)+'</option>'}).join("")+'</select>':'<div style="height:14px"></div>')+
  (lista.length?lista.map(linhaAluno).join(""):'<div class="card"><h3>Nenhum aluno ainda</h3><p class="mu sm">Crie o primeiro aluno e mande o código para ele.</p><button class="btn" id="pn">Criar aluno</button></div>')+
  '<button class="btn sec" id="at">Atualizar</button>';
  if($("#ft"))$("#ft").onchange=function(){filtro=this.value;turma()};
  if($("#pn"))$("#pn").onclick=function(){go("novo")};
  if($("#vcs"))$("#vcs").onclick=function(){go("ajustes");var x=$("#ns");if(x){x.scrollIntoView();x.focus()}};
  $("#at").onclick=function(){carregar().then(function(){toast("Turma atualizada")})};
  [].forEach.call(app.querySelectorAll(".al"),function(b){b.onclick=function(){aluno(b.dataset.id)}});
}

// ---------- um aluno ----------
function cartaoCodigo(nome,cod){ // o código só aparece agora: o servidor guarda apenas o hash
  var link=new URL("../",location.href).href,texto="Oi, "+nome+"! Seu código do "+(C.appNome||"LAB 37")+": "+cod+"\nAbra "+link+" e digite o código uma vez no seu celular.";
  app.innerHTML='<div class="card"><span class="tag">Código de acesso</span><h2>'+esc(nome)+'</h2><div class="cod" id="cod">'+esc(cod)+'</div><p class="mu sm">Mande para o aluno agora. O código aparece só desta vez; se perder, gere outro na ficha dele.</p>'+
  '<button class="btn" id="env">Enviar para o aluno</button><button class="btn sec" id="cop">Copiar a mensagem</button></div><button class="btn sec" id="vt">Voltar para a turma</button>';
  $("#env").onclick=function(){if(navigator.share)navigator.share({text:texto}).catch(function(){});else window.open("https://wa.me/?text="+encodeURIComponent(texto),"_blank","noopener")};
  $("#cop").onclick=function(){if(navigator.clipboard)navigator.clipboard.writeText(texto).then(function(){toast("Mensagem copiada")},function(){toast("Não deu para copiar. Anote o código.")});else toast("Anote o código que está na tela.")};
  $("#vt").onclick=function(){carregar()};
}
function aluno(id){
  var a=D.alunos.filter(function(x){return x.id===id})[0];if(!a)return go("turma");var r=a.r,s=sumiu(a);
  var L=function(k,v){return '<div class="row"><span>'+k+'</span><b>'+v+'</b></div>'};
  app.innerHTML='<button class="btn sec" id="vt" style="margin-bottom:12px">‹ Voltar para a turma</button>'+
  '<div class="card"><span class="tag">'+esc(a.turma)+(a.ativo?'':' · desativado')+'</span><h1>'+esc(a.nome)+'</h1><p class="mu sm">'+(s===null?'Ainda não treinou.':(s===0?'Treinou hoje.':'Último treino há '+s+' dia'+(s===1?'':'s')+'.'))+(a.visto?' Abriu o app em '+esc(a.visto.split("-").reverse().join("/"))+'.':' Ainda não entrou com o código.')+'</p></div>'+
  '<div class="card"><h3>Treino</h3>'+L("Missões na semana",r.semana+" de 7")+L("Ofensiva","🔥 "+r.ofensiva)+L("Missões feitas",r.missoes+(M.length?" de "+M.length+" na trilha":""))+L("XP",r.xp)+L("Missões no mundo real",r.mundo||0)+'</div>'+
  '<div class="card"><h3>Fala</h3>'+L("Pronúncia média (7 dias)",r.pronuncia==null?"sem dado":r.pronuncia+"% em "+r.frases+" frases")+L("Palavras fixadas",(r.fixadas||0)+" de "+(r.palavras||0))+L("Nível estimado",r.cefr?'<span class="badge">'+esc(r.cefr)+'</span>':"teste não feito")+L("Objetivo",esc(r.objetivo||"não disse"))+
  '<p class="mu sm" style="margin:10px 0 4px">Palavras que mais travam</p>'+((r.travam||[]).length?r.travam.map(function(w){return '<span class="chip">'+esc(w)+'</span>'}).join(""):'<span class="mu sm">Nenhuma ainda.</span>')+'</div>'+
  '<div class="card"><h3>Acesso</h3><p class="mu sm">Código novo desliga o código antigo e os celulares já conectados. O progresso do aluno continua guardado.</p><button class="btn sec" id="nc">Gerar código novo</button>'+
  (a.ativo?'<button class="btn bad" id="da">Desativar aluno</button>':'<button class="btn" id="ra">Reativar aluno</button>')+'</div>';
  $("#vt").onclick=function(){go("turma")};
  $("#nc").onclick=function(){if(!confirm("Gerar código novo para "+a.nome+"? O código antigo para de funcionar."))return;api("equipe.aluno.codigo",{id:id}).then(function(x){if(x.ok)cartaoCodigo(a.nome,x.codigo)})};
  var liga=function(v){api("equipe.aluno.ativo",{id:id,ativo:v}).then(function(x){if(x.ok)carregar().then(function(){toast(v?"Aluno reativado":"Aluno desativado")})})};
  if($("#da"))$("#da").onclick=function(){if(confirm("Desativar "+a.nome+"? Ele sai do app e do ranking, mas o progresso fica guardado."))liga(false)};
  if($("#ra"))$("#ra").onclick=function(){liga(true)};
}

// ---------- novo aluno ----------
function novo(){
  var turmas={};D.alunos.forEach(function(a){turmas[a.turma]=1});
  app.innerHTML='<h1>Novo aluno</h1><p class="mu sm">Você cria a conta e o app gera o código de acesso. O aluno não cria senha.</p><div class="card">'+
  '<label for="nm">Primeiro nome (como a turma chama)</label><input id="nm" maxlength="20" autocomplete="off">'+
  '<label for="tm">Turma</label><input id="tm" maxlength="20" list="tms" value="'+esc(filtro||Object.keys(turmas)[0]||"Turma 1")+'"><datalist id="tms">'+Object.keys(turmas).map(function(t){return '<option value="'+esc(t)+'">'}).join("")+'</datalist>'+
  '<label class="chk"><input type="checkbox" id="au"><span>Este aluno tem 18 anos ou mais, ou tem de 14 a 17 e o responsável autorizou. Menor de 14 usa o app sem conta.</span></label>'+
  '<div class="msg" id="er" role="alert"></div><button class="btn" id="cr">Criar e gerar o código</button></div>';
  $("#cr").onclick=function(){var n=$("#nm").value.trim();
    if(!n){$("#er").textContent="Escreva o nome do aluno.";$("#nm").focus();return}
    if(!$("#au").checked){$("#er").textContent="Marque a confirmação de idade para criar a conta.";return}
    $("#cr").disabled=true;
    api("equipe.aluno.criar",{nome:n,turma:$("#tm").value.trim(),autorizado:true}).then(function(r){if(r.ok)cartaoCodigo(r.aluno.nome,r.codigo);else{$("#cr").disabled=false;$("#er").textContent="Não deu para criar. Tente de novo."}})};
}

// ---------- ajustes (conta; admin também muda o app e a equipe) ----------
function ajustes(){
  var adm=D.eu.papel==="admin",c=D.config||{},v=function(k){return esc(c[k]!==undefined?c[k]:(C[k]!==undefined?C[k]:""))};
  var h='<h1>Ajustes</h1><div class="card"><h3>Sua conta</h3><p class="mu sm">'+esc(D.eu.nome)+' · '+esc(D.eu.email)+' · '+(adm?"administrador":"professor")+'</p>'+
  '<h3 style="margin-top:14px">'+(D.eu.temSenha?"Trocar sua senha":"Criar sua senha")+'</h3><p class="mu sm">Só você escolhe e só você sabe. Mínimo de 8 caracteres. Se esquecer, entre pelo código do e-mail e crie outra.</p>'+
  '<label for="ns">Senha nova</label><input id="ns" type="password" autocomplete="new-password" minlength="8" maxlength="64">'+
  '<label for="ns2">Repita a senha nova</label><input id="ns2" type="password" autocomplete="new-password" minlength="8" maxlength="64">'+
  '<div class="msg" id="sme" role="alert"></div><button class="btn" id="ss">'+(D.eu.temSenha?"Trocar senha":"Criar senha")+'</button>'+
  '<button class="btn sec" id="sai">Sair deste aparelho</button></div>';
  h+='<div class="card"><h3>🗺️ Trilha do app</h3><p class="mu sm">Unidades no estilo Duolingo. A unidade 1 são as missões de hoje; as próximas você cria aqui.</p><button class="btn" id="etr">Editar a trilha</button></div>';
  var planos=(c.planos||C.planos||[]).concat([{nome:"",preco:"",inclui:""}]);
  h+='<div class="card"><h3>Planos e preços</h3><p class="mu sm">É o que o aluno vê na aba Professor. Para tirar um plano, apague o nome dele. A última ficha, em branco, cria um plano novo.</p>'+
  planos.map(function(p,i){return '<div class="pl" style="border-top:1px solid var(--line);padding-top:12px;margin-top:4px"><label for="pn'+i+'">Nome do plano'+(p.nome?'':' (novo)')+'</label><input id="pn'+i+'" maxlength="30" value="'+esc(p.nome)+'">'+
    '<label for="pp'+i+'">Preço</label><input id="pp'+i+'" maxlength="30" value="'+esc(p.preco)+'"><label for="pi'+i+'">O que inclui</label><input id="pi'+i+'" maxlength="200" value="'+esc(p.inclui)+'"></div>'}).join("")+
  '<button class="btn" id="sp">Salvar planos e preços</button></div>';
  if(adm){
    h+='<div class="card"><span class="tag">Só admin</span><h3>O que o aluno vê no app</h3>'+
    '<label for="c1">Nome do professor</label><input id="c1" maxlength="30" value="'+v("professor")+'">'+
    '<label for="c2">Recado do professor</label><input id="c2" maxlength="200" value="'+v("fraseProfessor")+'">'+
    '<label for="c3">WhatsApp do professor (só números, com 55 e DDD)</label><input id="c3" inputmode="numeric" maxlength="15" value="'+v("whatsappProfessor")+'">'+
    '<label for="c4">Link do grupo da Guilda (chat.whatsapp.com)</label><input id="c4" inputmode="url" maxlength="200" value="'+v("whatsappGrupo")+'">'+
    '<label for="c5">Meta da Guilda (missões somadas por semana)</label><input id="c5" inputmode="numeric" maxlength="3" value="'+v("metaGuildaSemana")+'">'+
    '<button class="btn" id="sc">Salvar</button></div>'+
    '<div class="card"><span class="tag">Só admin</span><h3>Equipe</h3><p class="mu sm">Quem entra neste painel. Professor vê a turma e cria alunos; administrador também muda estes ajustes.</p>'+
    (D.equipe||[]).map(function(m){return '<div class="row"><span><b>'+esc(m.nome)+'</b><br><span class="mu sm">'+esc(m.email)+' · '+(m.papel==="admin"?"administrador":"professor")+(m.ativo?'':' · sem acesso')+'</span></span>'+
      (m.email===D.eu.email?'<span class="mu sm">você</span>':'<button class="btn sec eq" style="width:auto;min-width:96px" data-e="'+esc(m.email)+'" data-n="'+esc(m.nome)+'" data-p="'+esc(m.papel)+'" data-a="'+(m.ativo?0:1)+'">'+(m.ativo?'Tirar acesso':'Devolver')+'</button>')+'</div>'}).join("")+
    '<label for="e1" style="display:block;margin-top:14px">E-mail de quem vai entrar</label><input id="e1" type="email" inputmode="email" autocapitalize="none" maxlength="254">'+
    '<label for="e2">Nome</label><input id="e2" maxlength="30"><label for="e3">Papel</label><select id="e3"><option value="professor">Professor</option><option value="admin">Administrador</option></select>'+
    '<div class="msg" id="er" role="alert"></div><button class="btn" id="se">Dar acesso</button></div>';
  }
  app.innerHTML=h;
  $("#ss").onclick=function(){var a=$("#ns").value,b=$("#ns2").value,me=$("#sme");
    if(a.length<8){me.textContent="A senha precisa de pelo menos 8 caracteres.";$("#ns").focus();return}
    if(a!==b){me.textContent="As duas senhas não são iguais.";$("#ns2").focus();return}
    $("#ss").disabled=true;
    api("equipe.senha",{senha:a}).then(function(r){$("#ss").disabled=false;$("#ns").value=$("#ns2").value="";
      if(r.ok){D.eu=r.eu;SES.eu=r.eu;A.ls(SK,JSON.stringify(SES));toast("Senha salva. Da próxima vez, entre com e-mail e senha.");ajustes();return}
      me.textContent={curta:"A senha precisa de pelo menos 8 caracteres.",longa:"A senha pode ter no máximo 64 caracteres.",fraca:"Escolha uma senha mais difícil: sem o seu e-mail e sem repetir um caractere só."}[r.erro]||"Não deu para salvar agora. Tente de novo."})};
  if($("#etr"))$("#etr").onclick=function(){go("trilha")};
  $("#sai").onclick=function(){var t=SES&&SES.token;SES=null;D=null;A.ls(SK,null);if(t)A.chamar("equipe.sair",{token:t}).catch(function(){});login()};
  $("#sp").onclick=function(){var l=[].map.call(app.querySelectorAll(".pl"),function(x,i){return{nome:$("#pn"+i).value,preco:$("#pp"+i).value,inclui:$("#pi"+i).value}});
    api("equipe.planos",{planos:l}).then(function(r){if(r.ok){D.config=r.config;ajustes();toast("Planos salvos. O aluno vê na próxima vez que abrir o app.")}else if(r.erro!=="sessao"&&r.erro!=="rede")toast("Não deu para salvar os planos.")})};
  if(!adm)return;
  $("#sc").onclick=function(){api("admin.config",{config:{professor:$("#c1").value,fraseProfessor:$("#c2").value,whatsappProfessor:$("#c3").value,whatsappGrupo:$("#c4").value,metaGuildaSemana:$("#c5").value}}).then(function(r){if(r.ok){D.config=r.config;toast("Salvo. Os alunos veem na próxima vez que abrirem o app.");ajustes()}})};
  var eq=function(d){return api("admin.equipe",d).then(function(r){if(r.ok)return carregar().then(function(){go("ajustes");toast("Equipe atualizada")});if($("#er"))$("#er").textContent=r.erro==="email"?"Confira o e-mail.":"Não deu para salvar. Tente de novo."})};
  $("#se").onclick=function(){eq({email:$("#e1").value,nome:$("#e2").value,papel:$("#e3").value,ativo:true})};
  [].forEach.call(app.querySelectorAll(".eq"),function(b){b.onclick=function(){var tirar=b.dataset.a==="0";if(tirar&&!confirm("Tirar o acesso de "+b.dataset.n+"?"))return;eq({email:b.dataset.e,nome:b.dataset.n,papel:b.dataset.p,ativo:!tirar})}});
}

// servidor ainda não configurado (e fora do modo teste): o painel avisa e não oferece login nenhum
if(!A.ligado)app.innerHTML=cab()+'<div class="card"><h2>Painel ainda não ligado</h2><p class="mu sm">O painel do professor abre aqui assim que o servidor do LAB 37 for ligado. Enquanto isso, o app do aluno segue funcionando como sempre.</p></div>';
else if(SES)carregar();else login();
})();
