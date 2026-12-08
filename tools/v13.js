// ---------- Ascension 1.3 (08/12): abertura, transições e telas mais limpas ----------
// 1) Abertura: 1x por sessão, a Torre do Véu aparece com o nome do app e some revelando o app (toque pula). Sem "reduzir movimento".
// 2) Transição entre abas: o conteúdo da aba nova entra em cascata (só transform/opacity).
// 3) Torre compacta: tesouro, status, relicário, engrenagem e "como cada atributo luta" ficam em "Ver detalhes da Torre".
// Não grava nada no progresso; a abertura usa sessionStorage, o "ver detalhes" só a memória da página.
const V13_RM=()=>{try{return matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){return false;}};
function v13Splash(){try{if(navigator.webdriver||V13_RM())return;if(sessionStorage.getItem("asc-splash"))return;sessionStorage.setItem("asc-splash","1");}catch(e){return;}
  const s=document.createElement("div");s.id="v13Splash";s.setAttribute("aria-hidden","true");
  s.innerHTML='<i class="v13bg" style="background-image:url(\''+(typeof ART_DIR!=="undefined"?ART_DIR:"arte/")+'torre.webp\')"></i><i class="v13vig"></i><i class="v13ray"></i>'+
    '<div class="v13mark"><span class="v13t">ASCENSION</span><i class="v13line"></i><span class="v13s">O VÉU ESPERA</span></div>';
  let done=false;const fim=()=>{if(done)return;done=true;s.classList.add("v13out");document.body.classList.add("v13reveal");
    const tira=()=>{if(s.isConnected)s.remove();document.body.classList.remove("v13reveal");};s.addEventListener("animationend",e=>{if(e.target===s)tira();});setTimeout(tira,700);};
  s.addEventListener("click",fim);document.body.append(s);
  // fim pela própria animação (relógio real) e, de reserva, pelo timer: um timer atrasado nunca deixa a abertura presa na tela
  const bg=s.querySelector(".v13bg");if(bg)bg.addEventListener("animationend",fim);setTimeout(fim,1700);}
// Transição de aba: reinicia a cascata a cada troca
function v13Tab(){const b=document.body;b.classList.remove("v13tab");void b.offsetWidth;b.classList.add("v13tab");clearTimeout(v13Tab._t);v13Tab._t=setTimeout(()=>b.classList.remove("v13tab"),700);}
try{document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("#tabbar [data-go]");if(t&&t.dataset.go!==document.body.dataset.tab)setTimeout(v13Tab,0);},true);}catch(e){}
// Torre compacta
let v13TwOpen=false;
{const _u=arUI;arUI=function(){_u.apply(this,arguments);try{const p=$("arPanel");if(!p||p.hidden)return;
  const ks=[...p.querySelectorAll(":scope>.twprize,:scope>.arstats,:scope>.twvault,:scope>.twgear,:scope>.arhow")];if(!ks.length)return;
  let d=p.querySelector(":scope>details.v13more");
  if(!d){d=document.createElement("details");d.className="v13more";const sm=document.createElement("summary");sm.textContent="Ver detalhes da Torre";
    const n=document.createElement("span");n.className="v13cnt";sm.append(n);d.append(sm);d.addEventListener("toggle",()=>{v13TwOpen=d.open;});}
  const go=p.querySelector(":scope>#arGo");if(go)go.after(d);else p.append(d);
  d.open=v13TwOpen;for(const k of ks)d.append(k);
  const v=p.querySelector(".twvault"),c=d.querySelector(".v13cnt");if(c){const m=v&&(v.textContent.match(/(\d+)\/10/)||[])[0];c.textContent=m?" · relíquias "+m:"";}}catch(e){}};}
try{if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",v13Splash);else v13Splash();}catch(e){}
// Retratos pintados das classes (Adapta ONE): no cartão do herói (Hoje) e na escolha de classe. Classe da vida real usa "Você, o Desperto".
const V13_CLS={mago:"c-mago",guerreiro:"c-guerreiro",arqueiro:"c-arqueiro",cavaleiro:"c-cavaleiro",druida:"c-druida",ladino:"c-ladino",clerigo:"c-clerigo",bardo:"c-bardo",paladino:"c-paladino",realeza:"c-realeza",monge:"c-monge"};
const V13_CLSN={"Mago":"c-mago","Guerreiro":"c-guerreiro","Arqueiro":"c-arqueiro","Cavaleiro":"c-cavaleiro","Druida":"c-druida","Ladino":"c-ladino","Clérigo":"c-clerigo","Bardo":"c-bardo","Paladino":"c-paladino","Realeza":"c-realeza","Monge":"c-monge"};
function v13ClsArt(){try{const r=typeof rpgState==="function"?rpgState():null,c=r&&r.cls;if(!c)return "";return V13_CLS[c.id]||(c.style==="fant"?"":"h-voce");}catch(e){return "";}}
function v13Hero(){try{const h=document.querySelector('.wrap>section[data-tab="hoje"] h1');const sec=h&&h.closest(".wrap>section");if(!sec)return;
  const k=v13ClsArt();let a=sec.querySelector(":scope>.v13heroart");
  if(!k){if(a)a.remove();sec.classList.remove("v13hero");return;}
  if(!a){a=document.createElement("div");a.className="v13heroart";a.setAttribute("aria-hidden","true");sec.prepend(a);}
  const u='url("'+artSrc(k)+'")';if(a.dataset.k!==k){a.dataset.k=k;a.style.backgroundImage=u;}sec.classList.add("v13hero");}catch(e){}}
{const _r=render;render=function(){_r.apply(this,arguments);v13Hero();};}
function v13ClsCards(m){try{for(const b of m.querySelectorAll(".clsbtn:not([data-v13])")){b.dataset.v13="1";const t=b.querySelector("b");const k=t&&V13_CLSN[t.textContent.trim()];
  if(!k)continue;const i=document.createElement("i");i.className="v13clsart";i.setAttribute("aria-hidden","true");i.style.backgroundImage='url("'+artSrc(k)+'")';b.prepend(i);b.classList.add("v13cls");}}catch(e){}}
try{new MutationObserver(ms=>{for(const x of ms)for(const n of x.addedNodes)if(n.nodeType===1&&(n.id==="clsModal"||n.closest&&n.closest("#clsModal"))){v13ClsCards(document.getElementById("clsModal"));return;}}).observe(document.body,{childList:true,subtree:true});}catch(e){}
try{window.v13QA={hero:v13Hero,art:v13ClsArt};}catch(e){}
