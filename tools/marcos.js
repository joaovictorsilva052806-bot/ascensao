// ---------- Marcos da página para leitor de tela: topo = banner, conteúdo = main, barra de abas já é nav. ----------
// Cada aba sem o card do herói ganha um título h1 invisível com o nome da aba ("Lendárias", "Foco"…), para o leitor
// de tela dizer onde a pessoa está (no onboarding a tela tem o próprio título) e "pular para o título/conteúdo" funcionar. Só tela: nada salvo, nada visual muda.
(function(){
const MK_NOMES={hoje:"Hoje",foco:"Foco",prog:"Progresso",amigos:"Amigos",lenda:"Lendárias",mais:"Mais",criador:"Criador"};
function mkSetup(){const top=document.querySelector(".hudtop");if(top&&!top.getAttribute("role"))top.setAttribute("role","banner");
  const w=document.querySelector(".wrap");if(!w)return null;if(!w.getAttribute("role"))w.setAttribute("role","main");if(!w.id)w.id="conteudo";
  let h=document.getElementById("tabH1");if(!h){h=document.createElement("h1");h.id="tabH1";h.className="srlive";h.tabIndex=-1;w.prepend(h);}return h;}
function mkTab(t){const h=mkSetup();if(!h)return;const hero=document.getElementById("titleName");
  const heroVis=document.body.classList.contains("onboarding")||!!(hero&&t==="hoje"&&hero.closest('section[data-tab="hoje"]'));
  const b=document.querySelector('#tabbar [data-go="'+t+'"]');const nome=MK_NOMES[t]||(b?b.textContent.trim():"")||"Ascension";
  if(h.textContent!==nome)h.textContent=nome;if(h.hidden!==heroVis)h.hidden=heroVis;}
const _g=typeof goTab==="function"?goTab:null;
if(_g)goTab=function(t){const r=_g.apply(this,arguments);try{mkTab(t);}catch(e){}return r;};
try{mkTab(document.body.dataset.tab||"hoje");}catch(e){}
})();
