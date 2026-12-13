// CLIENTE DA API DO LAB 37: o app do aluno (lab37/) e o app do professor (lab37/prof/) falam com o servidor por aqui.
// CONFIG.api (em missoes.js) = endereço do Apps Script publicado. VAZIO = MODO TESTE LOCAL: o núcleo (nucleo.js) roda
// dentro do navegador e os dados ficam só neste aparelho, para testar o login e o painel sem servidor nenhum.
(function(){
"use strict";
var C=window.CONFIG||{},mem={},aqui=(document.currentScript&&document.currentScript.src||"").replace(/api\.js.*$/,"");
// guarda no aparelho; se o navegador bloquear o localStorage, segura na memória para a tela não quebrar
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}
  catch(e){if(v===undefined)return mem[k]||null;if(v===null)delete mem[k];else mem[k]=v}return null}
function hoje(d){d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function rand(n,abc){abc=abc||"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";var b=new Uint32Array(n),s="";crypto.getRandomValues(b);for(var i=0;i<n;i++)s+=abc[b[i]%abc.length];return s}

// ---------- modo teste local ----------
var nuc=null,db={},DBK="lab37-teste-db";
function local(){
  try{db=JSON.parse(ls(DBK))||{}}catch(e){db={}} // relê a cada chamada: aluno e professor abertos em abas diferentes veem o mesmo banco
  if(nuc)return nuc;
  var grava=function(){ls(DBK,JSON.stringify(db))};
  var store={rows:function(t){return db[t]||(db[t]=[])},
    put:function(t,k,o){var r=store.rows(t),i=r.findIndex(function(x){return String(x[k])===String(o[k])});if(i<0)r.push(o);else r[i]=o;grava()},
    del:function(t,k,v){db[t]=store.rows(t).filter(function(x){return String(x[k])!==String(v)});grava()}};
  var env={now:function(){return Date.now()},hoje:function(){return hoje()},rand:rand,mail:function(){},admins:["prof@teste.lab"],teste:true,
    hash:function(s){var h=5381,g=52711;for(var i=0;i<s.length;i++){h=(h*33^s.charCodeAt(i))>>>0;g=(g*31+s.charCodeAt(i))>>>0}return "t"+h.toString(36)+g.toString(36)}}; // hash fraco de propósito: só existe no modo teste
  nuc=window.LAB37_NUCLEO(store,env);
  if(!store.rows("alunos").length){ // turma de exemplo para o painel não abrir vazio
    var d=function(n){var x=new Date();x.setDate(x.getDate()-n);return hoje(x)};
    [["TST","Você (teste)","ALUNO1",[],0],["ANA","Ana","EXEMP1",[d(5),d(4),d(3),d(2),d(1),d(0)],520],["BRU","Bruno","EXEMP2",[d(6),d(3),d(1)],230],["CAR","Carla","EXEMP3",[d(9),d(8)],140]].forEach(function(a){
      store.put("alunos","id",{id:a[0],nome:a[1],turma:"Turma Fundadora",ch:env.hash("a|"+a[0]+a[2]),ativo:1,autorizado:1,criado:d(10),visto:a[3][a[3].length-1]||""});
      if(a[3].length)store.put("progresso","id",{id:a[0],atualizado:Date.now(),json:JSON.stringify({nome:a[1],nivel:2,obj:"Trabalho",duo:1,inicio:d(10),xp:a[4],feitos:a[3],acertos:3,cefr:a[4]>300?"B1":"A2",
        falas:a[3].map(function(x,i){return{d:x,p:55+i*7}}),dificeis:{through:3,thought:2,world:1},deck:{"nice to meet you":{pt:"prazer em te conhecer",cx:2,due:d(-3)},"actually":{pt:"na verdade",cx:0,due:d(0)}}})})});
  }
  return nuc;
}
function carregarNucleo(){return window.LAB37_NUCLEO?Promise.resolve():new Promise(function(ok,no){var s=document.createElement("script");s.src=aqui+"nucleo.js";s.onload=ok;s.onerror=no;document.head.appendChild(s)})}

// MODO TESTE só liga sozinho no computador de quem desenvolve (localhost). No endereço publicado, com CONFIG.api vazio,
// as contas ficam DESLIGADAS e o app do aluno abre como sempre abriu; quem quiser ver o teste no celular abre com ?teste=1
// (vale só para aquela aba e usa chaves próprias, sem encostar no progresso de verdade).
var emCasa=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname),pediu=false;
try{if(/[?&]teste=1(&|#|$)/.test(location.search))sessionStorage.setItem("lab37-teste","1");pediu=sessionStorage.getItem("lab37-teste")==="1"}catch(e){}
var teste=!C.api&&(emCasa||pediu);

window.LAB37={
  ligado:!!C.api||teste,teste:teste,separado:teste&&!emCasa,ls:ls,
  // chama uma ação do servidor e devolve a resposta ({ok:true,...} ou {ok:false,erro:"..."}). Rede fora = rejeita.
  chamar:function(acao,d){d=d||{};d.acao=acao;
    if(!C.api&&!teste)return Promise.reject(new Error("contas desligadas"));
    if(!C.api)return carregarNucleo().then(function(){return JSON.parse(JSON.stringify(local().exec(acao,JSON.parse(JSON.stringify(d)))))});
    // text/plain de propósito: o Apps Script não responde ao "preflight" de CORS que o application/json dispara
    return fetch(C.api,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(d),redirect:"follow"}).then(function(r){return r.json()})}
};
})();
