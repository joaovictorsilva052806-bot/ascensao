// ---------- 🎨 Artes da Torre do Véu e das Crônicas (Adapta ONE, estilo aprovado pelo JV em 08/12) ----------
// Só visual: troca o desenho vetorial dos Guardiões pela arte pintada, põe o fundo do andar no painel da Torre
// e uma ilustração no topo de cada capítulo das Crônicas. Imagens em /arte/*.webp (17-50 KB), carregadas só quando
// aparecem (lazy). Se a imagem não carregar, o desenho antigo continua por baixo. Não mexe em prog nem em cfg.
const ART_DIR=(location.pathname.indexOf("/comecar/")>=0?"../":"")+"arte/";
const ART_G={"Golem da Distração":"g10-golem","Fera do Scroll Infinito":"g20-fera","Quimera do Caos":"g30-quimera","Vaelgor, o Adiador":"g40-vaelgor",
 "Ossário das Desculpas":"g50-ossario","Mórdax, Dragão do Cansaço":"g60-mordax","Umbra da Madrugada":"g70-umbra","Grummok, o Perfeccionista":"g80-grummok",
 "Talos, o Desistente":"g90-talos","O Reflexo":"g100-reflexo",
 "Kurogane, Titã do Sofá":"b-kurogane","Nyxar, Sombra da Dúvida":"b-nyxar","Colosso do Barulho":"b-colosso","Ignis, Fera da Pressa":"b-ignis"};
const ART_BAND={"Porão das Sombras":"a1-porao","Salões do Eco":"a2-eco","Escadaria do Vento":"a3-vento","Galeria Escura":"a4-galeria","Torre Dourada":"a5-dourada","Coroa do Véu":"a6-coroa"};
const ART_CR={"O Véu":"h-veu","O Arquiteto":"h-arquiteto","A Torre do Véu":"torre","Você":"h-voce","O Pantheon":"h-pantheon","O Portão do Arquiteto":"h-portao"};
function artSrc(k){return ART_DIR+k+".webp";}
// Guardião: mesmo <svg class="tbsvg"> (as animações de dano, tremor e derrota seguem valendo), com a pintura dentro
{const _a=tbArt;tbArt=function(b,pct,dead){const k=b&&ART_G[b[0]];const svg=_a.apply(this,arguments);if(!k)return svg;
  try{const id="ta"+Math.random().toString(36).slice(2,7);
    const img='<defs><clipPath id="'+id+'"><rect x="22" y="2" width="156" height="156" rx="18"/></clipPath></defs>'+
      '<g class="tbbody tbpaint"><image href="'+artSrc(k)+'" x="22" y="2" width="156" height="156" clip-path="url(#'+id+')" preserveAspectRatio="xMidYMid slice"/>'+
      '<rect x="22" y="2" width="156" height="156" rx="18" fill="none" stroke="'+(b[4]||"#8cf2ff")+'" stroke-opacity=".55" stroke-width="1.5"/></g>';
    return svg.replace(/(<svg[^>]*class="tbsvg)([^"]*)"/,'$1$2 tbart"').replace(/<\/svg>$/,img+"</svg>");}catch(e){return svg;}};}
// Fundo do andar no painel da Torre (faixa de rank) e na janela da luta
{const _u=arUI;arUI=function(){_u.apply(this,arguments);try{const p=$("arPanel");if(!p||p.hidden)return;const bd=twBand(arSt().fl),k=ART_BAND[bd&&bd[2]];
  for(const el of [p,$("arModal")]){if(!el)continue;if(k){el.classList.add("twart");el.style.setProperty("--twbg",'url("'+artSrc(k)+'")');}else el.classList.remove("twart");}}catch(e){}};}
// Ilustração no topo do capítulo das Crônicas (capítulo selado fica sem imagem: não entrega o que está atrás do selo)
{const _c=crUI;crUI=function(){_c.apply(this,arguments);try{const p=$("cnPanel");if(!p||p.hidden)return;const pg=CR_PAGES[crPage];const k=pg&&ART_CR[pg[0]];
  const lk=pg&&pg[2]&&pg[2].lock&&pg[2].lock();const body=p.querySelector(".crbody");if(!k||lk||!body)return;
  const f=document.createElement("figure");f.className="crart";const im=document.createElement("img");im.src=artSrc(k);im.alt="";im.loading="lazy";im.decoding="async";
  im.width=k==="torre"?512:768;im.height=k==="torre"?768:512;if(k==="torre")f.classList.add("crtall");im.addEventListener("error",()=>f.remove());f.append(im);body.prepend(f);}catch(e){}};}
