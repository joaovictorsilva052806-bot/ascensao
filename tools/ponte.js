// ---------- Ponte Google (só no app do JV): Saúde, Agenda, planilha e Pix por um Apps Script grátis na conta dele ----------
// Endereço da ponte e chave ficam SÓ neste aparelho (ascensao-ponte). Nada no código, nada em planilha pública.
// Cada integração registra uma função em PT_PULL; a ponte chama todas ao abrir o app (no máximo a cada 10 min) e no "Buscar agora".
var PT_PULL=PT_PULL||[];
const PT_KEY="ascensao-ponte",PT_RE=/^https:\/\/script\.google\.com\/macros\/s\/[\w-]{20,}\/exec$/;
function ptGet(){try{const o=JSON.parse(localStorage.getItem(PT_KEY)||"null");if(o&&PT_RE.test(o.u)&&o.k)return o;}catch(e){}return null;}
async function ptCall(acao,dados){const o=ptGet();if(!o)return null;
  const r=await fetch(o.u,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(Object.assign({},dados||{},{k:o.k,acao}))});
  if(!r.ok)throw new Error("rede");const d=await r.json();if(!d||d.ok===false)throw new Error((d&&d.erro)||"ponte");return d;}
async function ptPull(manual){if(!ptGet())return;let last=0;try{last=+(sessionStorage.getItem("pt-last")||0);}catch(e){}
  if(!manual&&Date.now()-last<6e5)return;try{sessionStorage.setItem("pt-last",String(Date.now()));}catch(e){}
  let falhou=0;for(const f of PT_PULL){try{await f(manual);}catch(e){falhou++;}}
  if(manual)toast(falhou?"A ponte não respondeu em "+falhou+" item"+(falhou>1?"s":"")+". Confira o endereço e a chave.":"Ponte em dia.");}
function ptUI(){const sec=$("syncUrl")&&$("syncUrl").closest("section");if(!sec||$("ptBox"))return;
  const d=document.createElement("details");d.id="ptBox";
  d.innerHTML='<summary>Ponte Google (Saúde, Agenda, planilha, Pix)</summary><p class="sm muted">Cole o endereço da sua ponte (Apps Script, termina em /exec) e a chave. Os dois ficam só neste aparelho.</p>'+
    '<input id="ptUrl" aria-label="Endereço da ponte" inputmode="url" autocomplete="off" placeholder="https://script.google.com/macros/s/.../exec" style="font:inherit;width:100%;background:#0a1222;border:1px solid var(--line);color:var(--fg);border-radius:7px;padding:9px 10px">'+
    '<input id="ptKey" type="password" aria-label="Chave da ponte" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Chave (ASC_CHAVE)" style="font:inherit;width:100%;margin-top:6px;background:#0a1222;border:1px solid var(--line);color:var(--fg);border-radius:7px;padding:9px 10px">'+
    '<div class="row"><button type="button" id="ptSave">Salvar e buscar</button><button type="button" id="ptVer" aria-pressed="false" aria-controls="ptKey">Mostrar chave</button><button type="button" id="ptOff">Desligar</button></div>';
  sec.append(d);const o=ptGet();if(o){$("ptUrl").value=o.u;$("ptKey").value=o.k;}
  $("ptSave").addEventListener("click",()=>{const u=$("ptUrl").value.trim(),k=$("ptKey").value.trim();
    if(!PT_RE.test(u)){toast("O endereço começa com https://script.google.com/macros/s/ e termina em /exec.");return;}
    if(k.length<16){toast("Cole a chave inteira (a que o criarChave mostrou).");return;}
    try{localStorage.setItem(PT_KEY,JSON.stringify({u,k}));}catch(e){}ptVer(false);ptPull(true);});
  // Chave escondida por padrão (print ou alguém do lado não leva a senha da ponte); "Mostrar chave" alterna para conferir.
  const ptVer=v=>{$("ptKey").type=v?"text":"password";$("ptVer").setAttribute("aria-pressed",v?"true":"false");$("ptVer").textContent=v?"Esconder chave":"Mostrar chave";};
  $("ptVer").addEventListener("click",()=>ptVer($("ptKey").type==="password"));
  d.addEventListener("toggle",()=>{if(!d.open)ptVer(false);});
  $("ptOff").addEventListener("click",()=>{try{localStorage.removeItem(PT_KEY);}catch(e){}$("ptUrl").value="";$("ptKey").value="";toast("Ponte desligada neste aparelho.");});}
ptUI();setTimeout(()=>ptPull(false),2000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)ptPull(false);});
