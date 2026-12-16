// Fé sobre o medo (aba Foco): o medo do dia e os 3 agradecimentos só eram gravados no "Salvar o dia". Quem escrevia e trocava
// de app (WhatsApp, tela apagada) ou fechava o app perdia o texto; e o Enter no medo do dia não fazia nada.
// Agora guarda um RASCUNHO no aparelho enquanto digita (0,6 s depois da última letra) e na hora ao ir para segundo plano,
// devolve o rascunho ao abrir de novo (só o do dia, com o painel já aberto) e o Enter passa para os agradecimentos.
// Rascunho fica numa chave própria (<cfg>-fe); prog.faith não muda (só o "Salvar o dia" grava e dá +10 XP, como antes),
// para a conquista "7 dias com o painel de fé" continuar contando só dias salvos.
{const fa=$("fIntent"),fb=$("fGrat"),fs=$("fSave");if(fa&&fb&&fs){const FE_KEY=CFG_KEY+"-fe";let feT=null,feAb=0;
  const feGet=()=>{try{const r=JSON.parse(localStorage.getItem(FE_KEY)||"null");return r&&r.d===todayKey()?r:null;}catch(e){return null;}};
  const feSaved=()=>(prog.faith||{})[todayKey()]||{};
  const feNote=document.createElement("div");feNote.id="fRasc";feNote.className="sm muted";feNote.setAttribute("role","status");fs.after(feNote);
  const feShow=()=>{const r=feGet();feNote.textContent=r?"Rascunho guardado neste aparelho. Toque em Salvar o dia para registrar"+(feSaved().intent||feSaved().grat?".":" e ganhar +10 XP."):"";};
  const feSave=()=>{clearTimeout(feT);feT=null;const s=feSaved(),i=fa.value.trim(),g=fb.value.trim();
    try{if(i===(s.intent||"")&&g===(s.grat||""))localStorage.removeItem(FE_KEY);else localStorage.setItem(FE_KEY,JSON.stringify({d:todayKey(),i:fa.value,g:fb.value}));}catch(e){}feShow();};
  const feFlush=()=>{if(feT)feSave();};
  [fa,fb].forEach(el=>el.addEventListener("input",()=>{clearTimeout(feT);feT=setTimeout(feSave,600);}));
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")feFlush();});
  window.addEventListener("pagehide",feFlush);
  fa.setAttribute("enterkeyhint","next");
  fa.addEventListener("keydown",e=>{if(e.key!=="Enter"||e.isComposing)return;e.preventDefault();feSave();fb.focus();});
  fs.addEventListener("click",()=>{clearTimeout(feT);feT=null;const s=feSaved();if(s.intent||s.grat){try{localStorage.removeItem(FE_KEY);}catch(e){}}feShow();});
  const _ff=fillFaith;fillFaith=function(){const r=_ff.apply(this,arguments);try{const d=feGet();
    if(d){if(document.activeElement!==fa)fa.value=d.i||"";if(document.activeElement!==fb)fb.value=d.g||"";
    // painel dobrado (telas enxutas): com rascunho do dia, abre 1x por abertura do app, se nenhum outro do Foco está aberto
    const sec=fa.closest("section.panel");if(!feAb&&sec&&sec._fset&&!sec.classList.contains("open")&&!document.querySelector('.panel.fold.open[data-tab="foco"]')){feAb=1;sec._fset(true);}}
    feShow();}catch(e){}return r;};}}
