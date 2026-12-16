// Janelas do Sistema acessíveis (.sysmodal e .levelup): o leitor de tela anuncia "janela, <título>",
// o foco vai para o botão principal quando a janela abre (Enter/Espaço já confirmam), o Tab não escapa
// para a tela de trás e, ao fechar, o foco volta para onde estava. A Sala de foco (.froom, tela cheia) entra
// na mesma regra: o foco vai para dentro, o Tab não cai no "Desistir" escondido atrás e o Esc sai da sala. Não muda visual, texto, XP nem dados.
(function(){
  // 06/12 (testador "Caio", teclado): folhas do Sistema (.smsheet "Missões") e do relâmpago/missão (.mssheet) já se diziam
  // aria-modal, mas o Tab escapava para a página escura atrás (22 de 25 Tabs). Entram na mesma regra das janelas.
  // 08/12: a galeria de Retratos do herói (.v15gal, 1.5) também: o Tab escapava para a ficha de trás.
  const SEL=".sysmodal,.levelup,.froom,.smsheet,.mssheet,.v15gal,.armodal";let n=0;const back=new WeakMap();
  const vis=m=>m.isConnected&&!m.hidden&&m.getClientRects().length>0;
  // a de cima é a de maior z-index (empate: a que vem depois na página). A luta da Arena/Torre (.armodal, z 85) fica por
  // cima da barra e das janelas comuns; sem ela no SEL, o Tab saía da luta e andava pela página escondida atrás (13/12).
  const zi=m=>parseInt(getComputedStyle(m).zIndex,10)||0;
  const open=()=>[...document.querySelectorAll(SEL)].filter(vis).map((m,i)=>[m,i]).sort((a,b)=>zi(a[0])-zi(b[0])||a[1]-b[1]).map(x=>x[0]);
  const focaveis=m=>[...m.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter(e=>!e.disabled&&!e.hidden&&e.getClientRects().length);
  function arm(m){
    if(!vis(m)||m.dataset.dlg)return;m.dataset.dlg="1";
    m.setAttribute("role","dialog");if(!m.hasAttribute("aria-modal"))m.setAttribute("aria-modal","true");
    if(!m.getAttribute("aria-label")&&!m.getAttribute("aria-labelledby")){
      const ids=[m.querySelector(".card>.tag"),m.querySelector("h3,h2")||m.querySelector(".card>*")].filter((h,i,a)=>h&&h.textContent.trim()&&a.indexOf(h)===i).map(h=>h.id||(h.id="dlgT"+(++n)));
      if(ids.length)m.setAttribute("aria-labelledby",ids.join(" "));}
    const a=document.activeElement;if(a&&a!==document.body&&!m.contains(a))back.set(m,a);
    setTimeout(()=>{if(!vis(m)||m.contains(document.activeElement))return;
      const b=focaveis(m).find(e=>e.matches("button.go"))||focaveis(m)[0];if(b)try{b.focus({preventScroll:true});}catch(e){}},60);}
  // Ao fechar: sem outra janela aberta, o foco volta para onde estava. Com outra janela ainda aberta (2 empilhadas),
  // o foco vai para a janela que ficou por cima (onde estava, se era nela; senão o botão principal) e não cai no fundo da página.
  function disarm(m){if(!m.dataset.dlg)return;delete m.dataset.dlg;const a=back.get(m);back.delete(m);
    setTimeout(()=>{const ae=document.activeElement,o=open();const ok=e=>e&&e.isConnected&&e.getClientRects().length;
      if(o.length){const t=o[o.length-1];if(ok(ae)&&t.contains(ae))return;
        const b=(ok(a)&&t.contains(a)&&a)||focaveis(t).find(e=>e.matches("button.go"))||focaveis(t)[0];if(b)try{b.focus({preventScroll:true});}catch(e){}return;}
      if(ae&&ae!==document.body&&ok(ae))return;
      if(ok(a))try{a.focus({preventScroll:true});}catch(e){}},0);}
  function scan(){document.querySelectorAll(SEL).forEach(m=>vis(m)?arm(m):disarm(m));}
  // desempenho (03/12): medir janela (getClientRects) no meio de uma mutação força o navegador a montar a tela inteira na hora.
  // Na abertura isso acontecia dezenas de vezes (~360 ms num celular lento). Agora junta tudo e mede 1x, no próximo quadro.
  let sq=0;function scanSoon(){if(sq)return;sq=1;const go=()=>{if(!sq)return;sq=0;scan();};try{requestAnimationFrame(go);}catch(e){}setTimeout(go,50);}
  if(window.MutationObserver)new MutationObserver(ms=>{let go=false;for(const r of ms){
      if(r.type==="attributes"){if(r.target.matches&&r.target.matches(SEL))go=true;continue;}
      for(const x of r.addedNodes)if(x.nodeType===1&&(x.matches(SEL)||x.querySelector&&x.querySelector(SEL)))go=true;
      for(const x of r.removedNodes)if(x.nodeType===1&&x.dataset&&x.dataset.dlg)disarm(x);}
    if(go)scanSoon();}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["hidden"]});
  // Tab dá a volta dentro da janela de cima
  document.addEventListener("keydown",e=>{if(e.key!=="Tab")return;const o=open();if(!o.length)return;const m=o[o.length-1];
    const f=focaveis(m);if(!f.length){e.preventDefault();return;}const i=f.indexOf(document.activeElement);
    if(i<0||(!e.shiftKey&&i===f.length-1)||(e.shiftKey&&i===0)){e.preventDefault();f[e.shiftKey?f.length-1:0].focus();}},true);
  // Esc fecha a janela de cima quando ela marca a saída segura com data-esc (Fechar/Voltar/Escolher depois):
  // faz o mesmo que tocar no botão. Janelas com escolha (aceitar amigo, idade) não marcam e seguem como estão.
  document.addEventListener("keydown",e=>{if(e.key!=="Escape"||e.repeat||e.defaultPrevented)return;const o=open();if(!o.length)return;
    const b=o[o.length-1].querySelector("[data-esc]");if(!b||b.disabled||!b.getClientRects().length)return;e.preventDefault();e.stopPropagation();b.click();});
  // Teclado: o que tem role="button" mas não é <button> (cabeçalho de painel, nome da quest, pílulas) responde a
  // Enter/Espaço como um toque. Quem já trata a tecla (e chama preventDefault) segue igual: aqui só cobre os que faltavam.
  document.addEventListener("keydown",e=>{if(e.defaultPrevented||e.repeat||(e.key!=="Enter"&&e.key!==" ")||e.altKey||e.ctrlKey||e.metaKey)return;
    const t=e.target;if(!t||t.nodeType!==1||!t.matches('[role="button"]')||t.isContentEditable||/^(BUTTON|A|INPUT|SELECT|TEXTAREA|SUMMARY)$/.test(t.tagName))return;
    if(t.getAttribute("aria-disabled")==="true")return;e.preventDefault();t.click();});
  // grupo de opções (role=radiogroup) feito de botões: setas/Home/End trocam a opção como num rádio nativo (padrão ARIA); quem já trata as setas (ex.: lembrete) chama preventDefault antes
  document.addEventListener("keydown",e=>{if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||!/^(Arrow(Right|Left|Up|Down)|Home|End)$/.test(e.key))return;
    const t=e.target;if(!t||t.nodeType!==1||!t.matches('[role="radio"]')||t.tagName==="INPUT")return;const g=t.closest('[role="radiogroup"]');if(!g)return;
    const L=[...g.querySelectorAll('[role="radio"]')].filter(b=>!b.disabled&&b.getAttribute("aria-disabled")!=="true"&&b.getClientRects().length);const i=L.indexOf(t);if(i<0||L.length<2)return;
    const k=e.key,n=k==="Home"?L[0]:k==="End"?L[L.length-1]:L[(i+(k==="ArrowRight"||k==="ArrowDown"?1:L.length-1))%L.length];
    e.preventDefault();n.click();n.focus();});
  setTimeout(scan,0);
})();
