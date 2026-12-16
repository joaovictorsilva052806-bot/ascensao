// ---------- Hoje enxuta para quem está começando (16/12): TDAH primeiro, uma coisa principal por tela ----------
// Antes: um perfil novo via ~10 blocos em Hoje de uma vez (cartão, 1ª vitória, tarefas, relâmpagos, Comece por aqui,
// chefão, Corpo de hoje, Treino do Sistema, Como você está, Raízes...). Agora, até jogar em 3 dias diferentes, Hoje mostra
// só: cartão do herói, barra do Sistema (1ª vitória / Próxima), Tarefas de hoje e Comece por aqui. O resto não some:
// fica atrás de uma linha "Mais coisas de hoje (N)" no fim da aba, e continua nas próprias abas (Foco, Progresso, Mais).
// Cartões que só aparecem numa situação de quem é novo ou voltou (Amanhã te espera, Que bom te ver de volta, Ajuste
// sugerido) continuam na hora em que aparecem. Dia jogado = mesma régua da sequência (stAct: check-in e conquista não contam).
// Não grava nada no progresso: "aberto" é preferência de tela desta sessão (sessionStorage, como tools/simple.js).
// Robôs de teste (navigator.webdriver) seguem a tela antiga, como o portão (tools/portao.js); "asc-hj-qa"=1 liga para eles.
const HJ_DIAS=3,HJ_FICA=["smBar","gdPanel","vtCard","ntVolta","adjCard"],HJ_OPEN="asc-ui-hj";
function hjDias(){try{const L=prog.log||{};return Object.keys(L).filter(k=>/^\d{4}-\d{2}-\d{2}$/.test(k)&&(typeof stAct==="function"?stAct(k):(L[k]||[]).length)).length;}catch(e){return HJ_DIAS;}}
function hjNovo(){try{if(navigator.webdriver&&localStorage.getItem("asc-hj-qa")!=="1")return false;}catch(e){}
  try{return !!(cfg&&!cfg.blank&&cfg.quests&&cfg.quests.length)&&hjDias()<HJ_DIAS;}catch(e){return false;}}
let hjN=0;
function hjAberto(){try{return sessionStorage.getItem(HJ_OPEN)==="1";}catch(e){return false;}}
// o que fica sempre: o cartão do herói e a seção das tarefas (estáticas, sem id) ganham a marca; o resto pela lista de ids
function hjFica(e){return e.classList.contains("hjkeep")||HJ_FICA.includes(e.id);}
function hjDaHoje(e){return e.id!=="hjMais"&&(e.dataset.tab==="hoje"||e.id==="tbStrip");}
function hjUI(){const w=document.querySelector(".wrap");if(!w)return;const on=hjNovo(),B=document.body;
  const st=w.querySelector(':scope>section[data-tab="hoje"] .status'),hero=st&&st.closest("section"),qs=$("quests"),qsec=qs&&qs.closest("section");
  if(hero&&!hero.classList.contains("hjkeep"))hero.classList.add("hjkeep");if(qsec&&!qsec.classList.contains("hjkeep"))qsec.classList.add("hjkeep");
  if(B.classList.contains("hjnovo")!==on)B.classList.toggle("hjnovo",on);
  const tudo=on&&hjAberto();if(B.classList.contains("hjtudo")!==tudo)B.classList.toggle("hjtudo",tudo);
  let t=$("hjMais");if(!on){if(t&&!t.hidden)t.hidden=true;return;}
  // quantos blocos de verdade ficaram guardados: mede com tudo aberto por um instante (classe hjmede na .wrap, sem pintar), porque outros módulos
  // também escondem por CSS (ex.: body.asc-fresh). Só mede com a aba Hoje na tela; fora dela guarda a última conta.
  let last=null;const cand=[];for(const e of w.children){if(!hjDaHoje(e))continue;last=e;if(!hjFica(e)&&!e.hidden)cand.push(e);}
  if(B.dataset.tab==="hoje"&&!B.classList.contains("onboarding")){w.classList.add("hjmede");hjN=cand.filter(e=>e.getClientRects().length).length;w.classList.remove("hjmede");}
  const n=hjN;
  if(!t){t=document.createElement("button");t.type="button";t.id="hjMais";t.className="ghost hjmais";
    t.addEventListener("click",()=>{const o=!hjAberto();try{sessionStorage.setItem(HJ_OPEN,o?"1":"0");}catch(e){}hjUI();try{haptic([8]);}catch(e){}});}
  // sempre no fim da aba Hoje: o que se abre aparece no lugar de sempre, e a linha não empurra as tarefas
  if(last&&last.nextElementSibling!==t)last.after(t);
  const h=!n;if(t.hidden!==h)t.hidden=h;
  const txt=tudo?"Mostrar menos":"Mais coisas de hoje ("+n+")",ae=tudo?"true":"false";
  if(t.textContent!==txt)t.textContent=txt;if(t.getAttribute("aria-expanded")!==ae)t.setAttribute("aria-expanded",ae);}
{const _r=render;render=function(){_r.apply(this,arguments);try{hjUI();}catch(e){}};}
// blocos chegam depois do render (relâmpagos, chefão, Raízes...) e alguns se mostram/escondem sozinhos: recontar 1x por rodada
// (espera 150 ms juntando as mudanças: a conta mede a tela, então no máximo ~7x por segundo)
{let q=0;const w=document.querySelector(".wrap");if(w&&window.MutationObserver)new MutationObserver(()=>{if(q)return;q=setTimeout(()=>{q=0;try{hjUI();}catch(e){}},150);})
  .observe(w,{childList:true,subtree:true,attributes:true,attributeFilter:["hidden"]});}
// voltar para a aba Hoje reconta (fora dela a conta não mede nada)
{const _g=goTab;goTab=function(t){const r=_g.apply(this,arguments);if(t==="hoje")try{hjUI();}catch(e){}return r;};}
// fechou um relâmpago aberto pelo "Comece por aqui": o cartão dele está guardado, então o foco volta para o passo da vez
if(typeof zapClose==="function"){const _zc=zapClose;zapClose=function(){const r=_zc.apply(this,arguments);try{const a=document.activeElement;
  if((!a||a===document.body)&&document.body.classList.contains("hjnovo")&&!document.body.classList.contains("hjtudo")){const f=document.querySelector("#gdPanel li.now button")||$("smBar");if(f)f.focus({preventScroll:true});}}catch(e){}return r;};}
// "Mostrar o card Corpo de hoje" (em Mais) leva para Hoje: abre o que está guardado para o card aparecer
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("#cpVolta")&&document.body.classList.contains("hjnovo")){try{sessionStorage.setItem(HJ_OPEN,"1");}catch(x){}try{hjUI();}catch(x){}}},true);
setTimeout(()=>{try{hjUI();}catch(e){}},0);
