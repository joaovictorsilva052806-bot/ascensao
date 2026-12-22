// Enter nos campos de link da aba Mais (planilha, Tarefas do Duet, Ponte): antes não fazia nada; agora salva como o botão ao lado.
(function(){const MAP={syncUrl:"syncSave",dtUrl:"dtSave",ptKey:"ptSave"};
document.addEventListener("keydown",ev=>{if(ev.key!=="Enter"||ev.isComposing||ev.shiftKey||ev.altKey||ev.ctrlKey||ev.metaKey)return;const t=ev.target;if(!t||t.tagName!=="INPUT")return;
  if(t.id==="ptUrl"){const k=$("ptKey");if(k){ev.preventDefault();k.focus();}return;}
  const b=MAP[t.id]&&$(MAP[t.id]);if(!b||b.disabled)return;ev.preventDefault();b.click();});})();
