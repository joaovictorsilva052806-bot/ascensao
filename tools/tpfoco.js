// Lendárias: cada passo marcado, filtro ou "Caiu ✓" redesenha a aba inteira (tpRender). O controle tocado era
// recriado, o foco caía no <body> (teclado e leitor de tela perdiam o lugar a cada passo) e, na 1ª task concluída,
// a Carteira nascia ACIMA do card e empurrava o passo tocado ~380 px para baixo (o jogador perdia onde estava
// no momento da recompensa). Aqui: antes de redesenhar, guarda qual controle foi tocado e onde ele estava na
// tela; depois, devolve o foco a ele (sem rolar) e compensa a rolagem para ele ficar no mesmo lugar.
// Só tela: nada salvo, XP, Ouro e regras iguais. Rolagem sempre instantânea (vale também com reduce-motion).
{const _tpRender=tpRender;let tpTap=null;
  const TPK=[".tpbtn",".tpchip","summary.tpt",".tpwok",".mcopt",".mcpick",".mcday",".mcnext",".tpjat"];
  function tpKey(el,p){if(!el||!p||!el.closest||!p.contains(el))return null;const k=TPK.find(s=>el.matches(s));if(!k)return null;
    const c=el.closest("[data-tp]"),sc=c||p;return {tp:c?c.dataset.tp:"",k,n:[...sc.querySelectorAll(k)].indexOf(el),top:el.getBoundingClientRect().top};}
  function tpFind(a,p){const sc=a.tp?[...p.querySelectorAll("[data-tp]")].find(e=>e.dataset.tp===a.tp):p;return sc&&a.n>=0?sc.querySelectorAll(a.k)[a.n]:null;}
  // toque (no iPhone o botão não ganha foco ao toque): anota antes do tratador do botão, que redesenha na hora
  document.addEventListener("click",e=>{const p=$("tpPanel");const el=e.target&&e.target.closest&&e.target.closest(TPK.join(","));
    tpTap=tpKey(el,p);if(tpTap)setTimeout(()=>{tpTap=null;},0);},true);
  tpRender=function(){const p=$("tpPanel");const a=tpTap||tpKey(document.activeElement,p);tpTap=null;
    const r=_tpRender.apply(this,arguments);
    try{const q=$("tpPanel");if(a&&q&&!q.hidden){const el=tpFind(a,q);if(el&&el.getClientRects().length){
      const d=el.getBoundingClientRect().top-a.top;if(Math.abs(d)>1)window.scrollTo({top:window.scrollY+d,behavior:"instant"});
      if(document.activeElement!==el)el.focus({preventScroll:true});}}}catch(e){}
    return r;};}
