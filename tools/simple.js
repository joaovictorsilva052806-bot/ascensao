
// ---------- Telas enxutas: cada aba mostra uma coisa principal; o resto vira linha que abre com um toque ----------
// Não apaga nada: só recolhe. O que fica aberto é lembrado nesta sessão (preferência de tela, não é progresso).
(function(){
  const KEEP=new Set(["focusPanel","dunPanel","invPanel","onb","quick","syncCard","zapPanel","gdPanel","chPanel","tpLine","tpPanel","mqPanel","cnPanel","kyPanel","arPanel"]);
  // cabeçalhos que viram linha: .qhead/h2 e os dos painéis de Progresso feitos em JS (Atributos, Arena, Meta de leitura)
  const HD=".qhead,h2,.athd,.arhd,.lrhd";
  const openKey="asc-ui-open";let opened={};try{opened=JSON.parse(sessionStorage.getItem(openKey)||"{}")||{};}catch(e){}
  const saveOpen=()=>{try{sessionStorage.setItem(openKey,JSON.stringify(opened));}catch(e){}};
  function foldAll(){for(const sec of document.querySelectorAll(".wrap>section.panel[data-tab]:not([data-sf])")){
    const tab=sec.dataset.tab;
    if(KEEP.has(sec.id)||sec.classList.contains("tip")||sec.classList.contains("onb")||tab==="criador"){sec.dataset.sf="1";continue;}
    const hd=sec.firstElementChild;if(!hd)continue; // ainda vazia: tenta de novo quando o conteúdo chegar
    sec.dataset.sf="1";if(!hd.matches(HD))continue;
    // Hoje: perfil e tarefas ficam abertos. Progresso: a masmorra fica aberta. Mais: tudo vira menu.
    if(tab==="hoje"&&sec.querySelector("#quests"))continue;
    const key=sec.id||(tab+":"+(hd.textContent||"").trim().slice(0,40));
    sec.classList.add("fold");sec._fkey=key;
    const set=(o)=>{sec.classList.toggle("open",o);const h=tgl(sec);if(h)h.setAttribute("aria-expanded",o?"true":"false");};
    sec._fset=set;markHd(sec);set(!!opened[key]);
    const flip=()=>{const o=!sec.classList.contains("open");
      if(o)for(const other of document.querySelectorAll('.panel.fold.open[data-tab="'+tab+'"]'))if(other!==sec){other.classList.remove("open");const ot=tgl(other);if(ot)ot.setAttribute("aria-expanded","false");for(const k in opened)if(opened[k]===tab)delete opened[k];}
      set(o);if(o)opened[key]=tab;else delete opened[key];saveOpen();
      if(o){const r=sec.getBoundingClientRect();if(r.top<0||r.top>innerHeight*.6)sec.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});}};
    // delegado na seção: o cabeçalho pode ser recriado (Amigos, Esquadrão, Álbum) e continua abrindo
    const onHd=e=>{const h=sec.firstElementChild;return h&&e.target.closest(".fhd")===h;};
    sec.addEventListener("click",e=>{if(!onHd(e))return;if(e.target.closest("a,input,select,textarea")||(e.target.closest("button")&&e.target.closest("button")!==sec.firstElementChild))return;flip();});
    // botão dentro do cabeçalho (ex.: "+ Nova" em Minhas tarefas): abre o painel ANTES do clique dele, senão o que ele mostra fica escondido
    sec.addEventListener("click",e=>{if(!onHd(e))return;const b=e.target.closest("button");if(b&&b!==sec.firstElementChild&&!sec.classList.contains("open"))flip();},true);
    // Enter/Espaço só dobram quando o foco está no próprio cabeçalho; num botão de dentro, o botão faz o trabalho dele
    sec.addEventListener("keydown",e=>{if(!onHd(e)||e.target!==tgl(sec))return;if(e.key==="Enter"||e.key===" "){e.preventDefault();flip();}});
    }}
  // quem dobra para o teclado e o leitor de tela: o próprio cabeçalho; se ele tem botão dentro (ex.: "+ Nova"), o título h2
  // (botão dentro de botão: o leitor de tela não chega no de dentro). O toque continua valendo no cabeçalho inteiro.
  // 30/11: o botão de dobrar fica DENTRO do título (span.fhdb), não no h2 nem no cabeçalho: role=button no h2 (ou num div com
  // o h2 dentro) apagava o título para o leitor de tela, e a navegação por títulos não achava nenhum painel. Padrão sanfona:
  // <h2><span role=button aria-expanded>Título</span></h2>. Cabeçalho sem título (raro) continua sendo o botão.
  function hdT(h){return h.matches("h2,h3")?h:h.querySelector(":scope>h2,:scope>h3");}
  function tgl(sec){const h=sec.firstElementChild;if(!h)return null;const t=hdT(h);return (t&&t.querySelector(":scope>.fhdb"))||(t?null:h);}
  function markHd(sec){const h=sec.firstElementChild;if(!h)return;
    if(!h.classList.contains("fhd")){if(!h.matches(HD))return;h.classList.add("fhd");}
    const exp=sec.classList.contains("open")?"true":"false",ttl=hdT(h);
    if(!ttl){if(h.getAttribute("role")!=="button"){h.setAttribute("role","button");h.tabIndex=0;h.setAttribute("aria-expanded",exp);}return;}
    if(ttl.querySelector(":scope>.fhdb"))return; // já marcado (o título reescrito por outro módulo volta a ganhar o botão aqui)
    if(ttl!==h&&h.querySelector("button,a[href],input,select,textarea"))ttl.classList.add("fhdt");
    const b=document.createElement("span");b.className="fhdb";b.setAttribute("role","button");b.tabIndex=0;b.setAttribute("aria-expanded",exp);
    while(ttl.firstChild)b.append(ttl.firstChild);ttl.append(b);}
  let rq=0;const refold=()=>{if(rq)return;rq=1;Promise.resolve().then(()=>{rq=0;foldAll();for(const sec of document.querySelectorAll(".wrap>section.panel.fold"))markHd(sec);});};
  foldAll();const w=document.querySelector(".wrap");if(w&&window.MutationObserver)new MutationObserver(refold).observe(w,{childList:true,subtree:true});
  // Foco: explicação longa vira uma linha
  const fn=document.getElementById("focusNote");if(fn&&/^Escolha a quest, aperte começar/.test(fn.textContent))fn.textContent="Celular virado para baixo. No fim, o XP entra sozinho.";
})();
