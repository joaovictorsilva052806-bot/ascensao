// ---------- Spotify no modo Foco: sua playlist abre no app do Spotify quando o foco começa ----------
// Sem conta de desenvolvedor, sem chave, sem servidor: só o link público da playlist (open.spotify.com), guardado no aparelho
// (ascensao-spotify). O link abre o app do Spotify pelo próprio iPhone. Na sala de foco aparece o botão "🎵 Spotify".
const SP_KEY="ascensao-spotify";
// Aceita link de playlist, álbum, música, podcast ou episódio (com ou sem /intl-pt/ e ?si=...). Devolve o link limpo ou "".
function spLink(v){try{const u=new URL(String(v||"").trim());if(u.protocol!=="https:"||u.hostname!=="open.spotify.com")return "";
  const m=u.pathname.replace(/^\/intl-[a-z]{2}(-[a-z]{2})?\//i,"/").match(/^\/(playlist|album|track|show|episode|artist)\/([A-Za-z0-9]{10,40})\/?$/);
  return m?"https://open.spotify.com/"+m[1]+"/"+m[2]:"";}catch(e){return "";}}
function spCfg(){try{const o=JSON.parse(localStorage.getItem(SP_KEY)||"null");if(o&&spLink(o.u))return {u:spLink(o.u),auto:o.auto!==false};}catch(e){}return null;}
function spAbrir(){const c=spCfg();if(!c)return false;try{window.open(c.u,"_blank","noopener");}catch(e){return false;}return true;} // se o navegador bloquear, o botão 🎵 da sala de foco abre
// com o atalho de silêncio do iPhone ligado (dev.sc), não abre sozinho: 2 apps no mesmo toque falham; o botão 🎵 da sala resolve
{const _sf=startFocus;startFocus=function(){const r=_sf.apply(this,arguments);try{const c=spCfg();if(c&&c.auto&&!(typeof dev!=="undefined"&&dev&&dev.sc))spAbrir();}catch(e){}return r;};}
{const _ro=roomOpen;roomOpen=function(){const r=_ro.apply(this,arguments);try{const row=document.querySelector("#froom .froom-row");let b=$("froomSpot");
  if(!b&&row){b=document.createElement("button");b.type="button";b.className="ghost";b.id="froomSpot";b.textContent="🎵 Spotify";b.addEventListener("click",spAbrir);row.insertBefore(b,$("froomOut"));}
  if(b)b.hidden=!spCfg();}catch(e){}return r;};}
(function spUI(){const sec=$("syncUrl")&&$("syncUrl").closest("section");if(!sec||$("spBox"))return;
  const d=document.createElement("details");d.id="spBox";
  d.innerHTML='<summary>Spotify no Foco</summary><p class="sm muted">No Spotify: abra a playlist, toque em ··· > Compartilhar > Copiar link. Cole aqui. O link fica só neste aparelho.</p>'+
    '<input id="spUrl" aria-label="Link da playlist do Spotify" inputmode="url" autocomplete="off" placeholder="https://open.spotify.com/playlist/..." style="font:inherit;width:100%;background:#0a1222;border:1px solid var(--line);color:var(--fg);border-radius:7px;padding:9px 10px">'+
    '<label class="sm"><input type="checkbox" id="spAuto" checked> Abrir sozinho quando o foco começar</label>'+
    '<div class="row"><button type="button" id="spSave">Salvar</button><button type="button" id="spTest">Testar</button><button type="button" id="spOff">Desligar</button></div>';
  sec.append(d);const c=spCfg();if(c){$("spUrl").value=c.u;$("spAuto").checked=c.auto;}
  $("spSave").addEventListener("click",()=>{const u=spLink($("spUrl").value);if(!u){toast("Cole o link do Spotify (open.spotify.com/playlist/...).");return;}
    try{localStorage.setItem(SP_KEY,JSON.stringify({u,auto:$("spAuto").checked}));}catch(e){}$("spUrl").value=u;toast("Spotify ligado ao Foco.");});
  $("spTest").addEventListener("click",()=>{if(!spAbrir())toast("Salve um link do Spotify primeiro.");});
  // Enter no link liga o Spotify (antes não fazia nada: o campo fica fora de <form>)
  $("spUrl").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.isComposing){e.preventDefault();$("spSave").click();}});
  $("spOff").addEventListener("click",()=>{try{localStorage.removeItem(SP_KEY);}catch(e){}$("spUrl").value="";toast("Spotify desligado do Foco.");});})();
