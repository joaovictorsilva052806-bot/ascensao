// ---------- Ascension 1.4: microinterações e estados vazios (tools/v14fx.*) ----------
// Só embrulha funções que já existem (toggle, fx, showNews, fzHeat, fzParkUI, lrUI, tmUI): não muda XP, não grava nada no progresso.
// 1) Tarefa feita: brilho que varre o cartão e o +XP sobe dele (~600 ms, só transform/opacity).
// 3) Estados vazios com runa (SVG em linha, sem imagem nova): Guilda sem ranking, Estacionamento, Mapa de foco zerado, Meta de leitura sem meta.
// 4) Cartão antigo "Novidades no app" (era 1.0) não aparece para quem já tem classe e mais de 7 dias de registro.
// 5) Painéis dobráveis: o que está abaixo desliza para o novo lugar (FLIP) e o conteúdo some suave ao fechar.
// Tudo desligado com "reduzir movimento".
const FX14_RM=()=>{try{return matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){return false;}};
// ---- 1) tarefa feita ----
let fx14Own=false;
{const _fx=fx;fx=function(xp,gold){if(fx14Own)return _fx.call(this,0,gold);return _fx.apply(this,arguments);};}
function fx14Burst(r,xp,gold){if(!r||r.width<40||r.height<20)return;
  const b=document.createElement("div");b.className="fx14burst"+(gold?" gold":"");b.setAttribute("aria-hidden","true");
  b.style.cssText="left:"+r.left+"px;top:"+r.top+"px;width:"+r.width+"px;height:"+r.height+"px";
  const sw=document.createElement("i");sw.className="fx14sweep";const n=document.createElement("b");n.className="fx14xp";n.textContent="+"+xp+" XP";
  b.append(sw,n);document.body.append(b);const tira=()=>{if(b.isConnected)b.remove();};n.addEventListener("animationend",tira);setTimeout(tira,900);}
{const _tg=toggle;toggle=function(q,kind){
  let r=null,had=null,anim=false;
  try{const tk=todayKey();had=(prog.log[tk]||[]).find(e=>e&&q&&e.q===q.id)||null;
    if(!FX14_RM()&&q&&!(had&&had.kind===kind)){const sel='.quest[data-q="'+CSS.escape(String(q.id))+'"]';
      const ae=document.activeElement&&document.activeElement.closest&&document.activeElement.closest(sel);
      let lp=null;try{lp=lastPt&&lastPt.el;}catch(e){}if(lp&&!(lp.isConnected&&lp.matches(sel)))lp=null;
      const c=ae||lp||[...document.querySelectorAll(sel)].find(x=>x.getClientRects().length);
      if(c){r=c.getBoundingClientRect();anim=r.bottom>0&&r.top<innerHeight;}}}catch(e){}
  fx14Own=anim;let out;try{out=_tg.apply(this,arguments);}finally{fx14Own=false;}
  if(anim)try{const now=(prog.log[todayKey()]||[]).find(e=>e&&e.q===q.id);
    if(now&&now.kind===kind){const xp=(now.xp||0)+(had?0:(now.bonus||0));if(xp>0)fx14Burst(r,xp,!had&&(now.bonus||0)>0);}}catch(e){}
  return out;};}
// ---- 3) estados vazios ----
const FX14_G={
  guilda:'<circle cx="24" cy="21" r="4.5"/><circle cx="16" cy="29" r="3.2"/><circle cx="32" cy="29" r="3.2"/><path d="M24 25.5v4M19 28l2.5-1.5M29 28l-2.5-1.5"/>',
  park:'<path d="M17 27a6 6 0 0 1 1-11.9 7 7 0 0 1 13 1.4A5 5 0 0 1 31 27z"/><circle cx="20" cy="32" r="1.6"/><circle cx="17" cy="35.5" r="1"/>',
  mapa:'<path d="M24 14c4 5 7 8 7 12.5a7 7 0 0 1-14 0c0-3 1.6-5 3.4-6.8.2 2.6 1.4 3.8 2.6 4.3-.4-3.4.4-6.6 1-10z"/>',
  ler:'<path d="M14 17c4-1.5 7-1 10 1.5 3-2.5 6-3 10-1.5v14c-4-1.5-7-1-10 1.5-3-2.5-6-3-10-1.5z"/><path d="M24 18.5v14"/>'};
function fx14Rune(k){return '<svg class="fx14rune" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path class="fx14hex" d="M24 3l18 10.5v21L24 45 6 34.5v-21z"/><path class="fx14tick" d="M24 3v4M24 41v4M6 13.5l3.4 2M38.6 32.5l3.4 2M42 13.5l-3.4 2M9.4 32.5L6 34.5"/>'+(FX14_G[k]||"")+'</svg>';}
function fx14Empty(k,txt,row){const d=document.createElement("div");d.className="fx14empty"+(row?" fx14row":"");d.dataset.fx=k;
  const i=document.createElement("span");i.className="fx14ico";i.innerHTML=fx14Rune(k);d.append(i);
  if(txt){const p=document.createElement("span");p.className="fx14txt";p.textContent=txt;d.append(p);}return d;}
if(typeof tmUI==="function"){const _u=tmUI;tmUI=function(){const r=_u.apply(this,arguments);
  try{const c=document.querySelector(".tmjoin");if(c&&!c.querySelector(":scope>.fx14ico")){c.classList.add("fx14join");const i=document.createElement("span");i.className="fx14ico";i.innerHTML=fx14Rune("guilda");c.prepend(i);}}catch(e){}return r;};}
if(typeof fzParkUI==="function"){const _u=fzParkUI;fzParkUI=function(){const r=_u.apply(this,arguments);
  try{const ul=document.getElementById("fzPl");const li=ul&&ul.children.length===1&&ul.firstElementChild;
    if(li&&li.classList.contains("muted")&&!li.querySelector("button")){li.className="fx14li";li.textContent="";
      li.append(fx14Empty("park","Mente livre. No foco, toque em 💭 para guardar o que distrair e voltar.",true));}}catch(e){}return r;};}
if(typeof fzHeat==="function"){const _u=fzHeat;fzHeat=function(){const r=_u.apply(this,arguments);
  try{const w=document.getElementById("fzHeat"),g=w&&w.querySelector(".fzgrid");
    if(g&&!g.querySelector(".fzc.l1,.fzc.l2,.fzc.l3,.fzc.l4")&&!w.querySelector(".fx14empty")){w.classList.add("fx14zero");
      g.before(fx14Empty("mapa","O mapa acende a cada bloco de foco. O primeiro já pinta o dia de hoje.",true));}}catch(e){}return r;};}
if(typeof lrUI==="function"){const _u=lrUI;lrUI=function(){const r=_u.apply(this,arguments);
  try{const p=document.getElementById("lrPanel"),s=typeof lrSt==="function"?lrSt():null;
    if(p&&s&&!s.goal&&!p.querySelector(".fx14empty")){const hd=p.querySelector(":scope>.lrhd");if(hd)hd.after(fx14Empty("ler","Nenhuma meta ainda. Escolha um ritmo pequeno e a estante começa a encher.",true));}}catch(e){}return r;};}
// ---- 4) cartão antigo de Novidades: só para quem está começando ----
function fx14Veteran(){try{if(typeof prog==="undefined"||!prog)return false;const c=prog.rpg&&prog.rpg.cls;if(!c)return false;
  let n=0;for(const k in prog.log||{})if(Array.isArray(prog.log[k])&&prog.log[k].length&&++n>7)return true;}catch(e){}return false;}
function fx14News(){try{const n=document.getElementById("newsCard");if(n&&!n.hidden&&fx14Veteran())n.hidden=true;}catch(e){}}
if(typeof showNews==="function"){const _s=showNews;showNews=function(){const r=_s.apply(this,arguments);fx14News();return r;};}
setTimeout(fx14News,0);
// ---- 5) painéis dobráveis: FLIP do que está abaixo + fechar suave ----
function fx14FoldHd(e){const t=e.target;if(!t||!t.closest)return null;const h=t.closest(".fhd");const sec=h&&h.parentElement;
  if(!sec||!sec.matches(".wrap>section.panel.fold")||sec.firstElementChild!==h)return null;
  if(t.closest("a,input,select,textarea"))return null;const bt=t.closest("button");if(bt&&bt!==h)return null;return sec;}
let fx14Snap=null;
function fx14Take(sec){const tab=sec.dataset.tab;const L=[];
  for(const s of document.querySelectorAll('.wrap>section.panel[data-tab="'+tab+'"]')){if(!s.getClientRects().length)continue;L.push([s,s.getBoundingClientRect().top+scrollY]);}return L;}
function fx14Play(){const S=fx14Snap;fx14Snap=null;if(!S)return;const vh=innerHeight;
  for(const [s,y0] of S){if(!s.isConnected||!s.getClientRects().length)continue;const r=s.getBoundingClientRect(),dy=y0-(r.top+scrollY);
    if(Math.abs(dy)<2||r.top>vh+80||r.bottom<-80)continue;
    try{s.animate([{transform:"translateY("+dy+"px)"},{transform:"none"}],{duration:280,easing:"cubic-bezier(.22,.9,.24,1)"});}catch(e){}}}
function fx14Pre(e){fx14Snap=null;if(FX14_RM())return;if(e.type==="keydown"&&e.key!=="Enter"&&e.key!==" ")return;const sec=fx14FoldHd(e);if(!sec)return;
  if(e.type==="keydown"&&!(e.target.classList.contains("fhdb")||e.target===sec.firstElementChild))return;
  // fechar: o conteúdo sai suave e só depois o painel recolhe (o clique original é repetido no cabeçalho)
  if(e.type==="click"&&sec.classList.contains("open")&&!sec._fx14go){e.stopPropagation();e.preventDefault();if(sec.classList.contains("fx14shut"))return;
    sec.classList.add("fx14shut");setTimeout(()=>{sec._fx14go=1;try{sec.firstElementChild.click();}finally{sec._fx14go=0;sec.classList.remove("fx14shut");}},130);return;}
  fx14Snap=fx14Take(sec);}
try{document.addEventListener("click",fx14Pre,true);document.addEventListener("keydown",fx14Pre,true);
  window.addEventListener("click",()=>{if(fx14Snap)fx14Play();});window.addEventListener("keydown",()=>{if(fx14Snap)fx14Play();});}catch(e){}
// ganchos para a qa/ (não gravam nada sozinhos)
try{window.v14fx={burst:fx14Burst,veteran:fx14Veteran,rune:fx14Rune,
  qa:{heat:m=>{fzSt().min[todayKey()]=m;fzHeat();},park:t=>{fzSt().park.unshift({t,d:todayKey()});fzParkUI();},news:()=>showNews()}};}catch(e){}
