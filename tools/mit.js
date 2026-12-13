// Missão nº 1 (Hoje > Como você está): o texto só era gravado no "change" (sair do campo). Quem digitava e trocava de app
// (WhatsApp, tela apagada) sem tocar fora perdia a missão; e o Enter gravava calado, sem resposta e com o teclado aberto.
// Agora grava enquanto digita (0,6 s depois da última letra), grava na hora ao ir para segundo plano e o Enter anota + avisa.
// Só o campo que já existe (prog.mit[dia].text); nada de campo novo, nada de XP: o +20 continua só no "Cumpri".
{const mi=$("mit");if(mi){let mtT=null;
  const mtSave=()=>{clearTimeout(mtT);mtT=null;const tk=todayKey();prog.mit=prog.mit||{};const m=prog.mit[tk]||{};const v=mi.value.trim();
    if((m.text||"")===v)return;m.text=v;prog.mit[tk]=m;save();};
  const mtFlush=()=>{if(mtT)mtSave();};
  mi.setAttribute("enterkeyhint","done");
  mi.addEventListener("input",()=>{clearTimeout(mtT);mtT=setTimeout(mtSave,600);});
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")mtFlush();});
  window.addEventListener("pagehide",mtFlush);
  mi.addEventListener("keydown",e=>{if(e.key!=="Enter"||e.isComposing)return;e.preventDefault();mtSave();
    if(!mi.value.trim()){toast("Escreva a missão nº 1 primeiro.");return;}
    mi.blur();toast("Missão nº 1 anotada. Fez? Toque em Cumpri.");});}}
