// ÁRVORE DE HABILIDADES DO LAB 37 (estilo Duolingo, pedido do JV em 16/12 a partir da ideia do Dudu de 10/12).
// A trilha vira unidades em ordem. A unidade 1 são as missões do missoes.js (uma por dia, como sempre foi). As outras
// unidades o professor cria no painel; cada uma tem um nível (A1 a C2) e até 20 missões. Uma unidade abre quando a anterior
// termina, ou quando o teste de nível do aluno já chega ao nível dela (pular para a frente, como no Duolingo).
// Este arquivo roda igual no app do aluno, no painel e no servidor (o juntar.js cola ele antes do núcleo).
(function(g){"use strict";
var CEFR=["A1","A2","B1","B2","C1","C2"];
function txt(s,n){return String(s==null?"":s).replace(/[\u0000-\u001f<>]/g," ").replace(/\s+/g," ").trim().slice(0,n)}
// só os 4 tipos de passo que o painel edita; tudo que vem de fora é limpo e cortado (nada de HTML, nada gigante)
function limparPasso(p){p=p||{};var t=p.tipo;
  if(t==="palavras"){var it=(Array.isArray(p.itens)?p.itens:[]).slice(0,8).map(function(x){return [txt(x&&x[0],60),txt(x&&x[1],60)]}).filter(function(x){return x[0]&&x[1]});return it.length?{tipo:t,itens:it}:null}
  if(t==="falar"){var f=(Array.isArray(p.frases)?p.frases:[]).slice(0,5).map(function(x){return txt(x,120)}).filter(String);return f.length?{tipo:t,frases:f}:null}
  if(t==="quiz"){var q=txt(p.pergunta,200),o=(Array.isArray(p.opcoes)?p.opcoes:[]).slice(0,4).map(function(x){return txt(x,100)}).filter(String),c=Math.round(+p.certa);
    return q&&o.length>=2&&c>=0&&c<o.length?{tipo:t,pergunta:q,opcoes:o,certa:c,porque:txt(p.porque,200)}:null}
  if(t==="desafio"){var d=txt(p.pergunta,200);return d?{tipo:t,pergunta:d}:null}
  return null}
function limparUnidade(u,id){u=u||{};
  var ms=(Array.isArray(u.missoes)?u.missoes:[]).slice(0,20).map(function(m){m=m||{};return{titulo:txt(m.titulo,60),passos:(Array.isArray(m.passos)?m.passos:[]).slice(0,8).map(limparPasso).filter(Boolean)}})
    .filter(function(m){return m.titulo&&m.passos.length});
  var titulo=txt(u.titulo,40);return titulo?{id:id,titulo:titulo,nivel:CEFR.indexOf(u.nivel)>=0?u.nivel:"A1",missoes:ms}:null}
// unidade 1 fixa (missoes.js) + as do professor, com o número de cada missão ("2.3" = unidade 2, missão 3)
function montar(M,extras){var l=[{id:"u1",titulo:"Primeiros passos",nivel:"A1",missoes:M||[],base:true}];
  (Array.isArray(extras)?extras:[]).forEach(function(u){var x=limparUnidade(u,txt(u&&u.id,12).replace(/[^A-Za-z0-9]/g,""));if(x&&x.id&&x.id!=="u1")l.push(x)});
  l.forEach(function(u,k){if(!u.base)u.missoes=u.missoes.map(function(m,i){return{dia:(k+1)+"."+(i+1),titulo:m.titulo,passos:m.passos}})});
  return l}
// para cada unidade: quantas feitas, se está aberta, se terminou. Dado salvo é sagrado: a unidade 1 segue contando
// pelos dias feitos (S.feitos), como antes; as outras contam em S.arv[id].
function estado(arvore,S){S=S||{};var arv=S.arv||{},cefr=CEFR.indexOf(S.cefr),passa=true;
  return arvore.map(function(u,i){var total=u.missoes.length,feitas=u.base?Math.min((S.feitos||[]).length,total):Math.max(0,Math.min(total,Math.floor(+arv[u.id]||0)));
    var aberta=i===0||passa||(cefr>=0&&CEFR.indexOf(u.nivel)<=cefr),completa=total>0&&feitas>=total;
    passa=completa||(total===0&&passa); // unidade ainda vazia não tranca as seguintes
    return{id:u.id,titulo:u.titulo,nivel:u.nivel,total:total,feitas:feitas,aberta:aberta,completa:completa,vazia:total===0}})}
// terminou a missão idx da unidade uid: avança só se era a próxima da fila (rever missão antiga não conta)
function avancar(S,uid,idx,arvore){var u=null;arvore.forEach(function(x){if(x.id===uid)u=x});
  if(!u||u.base)return false;var f=Math.floor(+(S.arv||{})[uid]||0);
  if(idx!==f||idx>=u.missoes.length)return false;S.arv=S.arv||{};S.arv[uid]=f+1;return true}
// missão do dia (n = missões de dias anteriores): enquanto a unidade 1 não acaba, segue a unidade 1 como sempre;
// depois, a próxima missão da primeira unidade aberta e não terminada. Sem unidade nova, volta a girar a unidade 1.
function doDia(arvore,S,n){var M=arvore[0].missoes;n=Math.max(0,Math.floor(+n||0));if(n<M.length)return{u:"u1",i:n};
  var es=estado(arvore,S);for(var k=1;k<arvore.length;k++){var e=es[k];if(e.aberta&&!e.completa&&!e.vazia)return{u:arvore[k].id,i:e.feitas}}
  return{u:"u1",i:M.length?n%M.length:0}}
g.LAB37_ARVORE={CEFR:CEFR,doDia:doDia,limparPasso:limparPasso,limparUnidade:limparUnidade,montar:montar,estado:estado,avancar:avancar};
})(typeof globalThis!=="undefined"?globalThis:this);
