// ---------- ✨ Imersão (08/12, pedido do JV: "mais bonito, mais imersivo, inovador") ----------
// 1) Céu vivo: uma camada fixa atrás do app muda de cor com a hora do dia (aurora, dia, entardecer, noite com estrelas)
//    e tem névoa do Véu e brasas subindo bem devagar. Só transform/opacity (regra do app: nada que repinte a tela).
// 2) Torre viva: o fundo pintado do andar respira (zoom lento) e a névoa passa por cima.
// 3) Entrada do Guardião: ao começar a luta num andar de Guardião, 1,6 s de cena (arte grande, nome, fala). Toque pula.
// Tudo some com "reduzir movimento" e quando a aba fica escondida o navegador já pausa as animações. Não grava nada.
const IM_RM=()=>{try{return matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){return false;}};
function imFase(h){return h>=5&&h<8?"aurora":h>=8&&h<17?"dia":h>=17&&h<19?"tarde":"noite";}
function imCeu(){try{let c=document.getElementById("imCeu");
  if(!c){c=document.createElement("div");c.id="imCeu";c.setAttribute("aria-hidden","true");
    let h='<i class="imsky"></i><i class="imstars"></i><i class="immist"></i><i class="immist im2"></i>';
    for(let i=0;i<9;i++)h+='<b class="imember" style="--x:'+((i*37+11)%100)+'%;--d:'+(18+(i*7)%14)+'s;--w:'+(-(i*3.1)%20).toFixed(1)+'s;--s:'+(.6+(i%3)*.35)+'"></b>';
    c.innerHTML=h;document.body.prepend(c);}
  const f=imFase(new Date().getHours());if(document.documentElement.dataset.fase!==f)document.documentElement.dataset.fase=f;}catch(e){}}
// Torre viva: camada própria (transform) com a arte do andar; a classe twart do arte.js continua como reserva
{const _u=arUI;arUI=function(){_u.apply(this,arguments);try{const p=$("arPanel");if(!p||p.hidden||!p.classList.contains("twart"))return;
  const bg=p.style.getPropertyValue("--twbg");let l=p.querySelector(":scope>.twlive");
  if(!l){l=document.createElement("div");l.className="twlive";l.setAttribute("aria-hidden","true");l.innerHTML='<i class="twlbg"></i><i class="twlmist"></i>';p.prepend(l);}
  const i=l.firstChild;if(i.dataset.bg!==bg){i.dataset.bg=bg;i.style.backgroundImage=bg;}p.classList.add("twviva");}catch(e){}};}
// Entrada do Guardião
function imIntro(){try{const B=arB_,m=$("arModal");if(!B||!m||!B.foe||!B.foe.b)return;const k=ART_G[B.foe.b[0]];if(!k||!B.foe.guard&&!(B.foe.n%10===0))return;
  if(IM_RM()||navigator.webdriver)return;
  const o=document.createElement("div");o.className="imintro";o.setAttribute("aria-hidden","true");o.style.setProperty("--gc",B.foe.b[4]||"#ff5fd2");
  o.innerHTML='<i class="imiflash"></i><img alt="" src="'+artSrc(k)+'"><div class="imitxt"><small>GUARDIÃO · ANDAR '+B.foe.n+'</small><b></b><em></em></div>';
  o.querySelector("b").textContent=B.foe.b[0];o.querySelector("em").textContent=B.foe.b[5]||"";
  // Teclado: Enter/Espaço/Esc durante a cena só pulam a cena (antes atacavam por baixo, sem ver o dado)
  const tec=e=>{if(!o.isConnected){off();return;}if(e.key!=="Enter"&&e.key!==" "&&e.key!=="Spacebar"&&e.key!=="Escape")return;
    e.preventDefault();e.stopImmediatePropagation();if(e.type==="keydown")fim();};
  const off=()=>{window.removeEventListener("keydown",tec,true);window.removeEventListener("keyup",tec,true);};
  const fim=()=>{if(!o.isConnected||o.classList.contains("imout"))return;o.classList.add("imout");setTimeout(()=>{o.remove();setTimeout(off,60);},320);};
  window.addEventListener("keydown",tec,true);window.addEventListener("keyup",tec,true);
  o.addEventListener("click",fim);m.append(o);setTimeout(fim,1900);
  try{if(navigator.vibrate)navigator.vibrate([25,60,45]);}catch(e){}}catch(e){}}
{const _o=arOpen;arOpen=function(){const r=_o.apply(this,arguments);imIntro();return r;};}
// Liga o céu ao abrir e confere a fase a cada 5 min (troca de aurora para dia etc. sem recarregar)
try{if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",imCeu);else imCeu();setInterval(imCeu,300000);}catch(e){}
try{window.imQA={fase:imFase,ceu:imCeu};}catch(e){}
