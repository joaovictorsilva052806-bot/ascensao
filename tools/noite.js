// ---------- Placar de dinheiro com centavos (12/12) ----------
// brl() do núcleo arredondava para o real inteiro: Pix de R$ 350,50 aparecia "R$ 351" no placar, no aviso e na caixinha.
// Agora mostra os centavos quando existem (arredonda em 2 casas, sem lixo de ponto flutuante); valor inteiro segue sem ",00".
brl=function(v){v=Math.round((+v||0)*100)/100;const c=Math.round(v*100)%100!==0;
  return "R$ "+v.toLocaleString("pt-BR",c?{minimumFractionDigits:2,maximumFractionDigits:2}:{maximumFractionDigits:0});};
// ---------- Revisão noturna (26/11): atritos do usuário novo ----------
// 1) Madrugada (0h-5h): as principais têm cadeado e o passo 1 do guia ("Toque em ▶") tocava no ▶ trancado (nada acontecia).
//    Agora abre a 1ª missão liberada (mesmo extra); se nenhuma estiver liberada, explica a hora e abre um desafio relâmpago.
// 2) A mensagem do [SISTEMA] com tudo trancado aponta o que dá para fazer agora.
// Não grava nada novo: só usa o que já existe (gdGo, sysLine, desafios relâmpago).
function ntLockHour(){let h=null;for(const c of document.querySelectorAll("#quests .quest.qtlock[data-q]")){try{const q=questById(c.dataset.q);const l=q&&typeof qtLocked==="function"?qtLocked(q):null;if(l!=null&&(h==null||l<h))h=l;}catch(e){}}return h;}
// 1ª missão liberada (principal ou extra)
function ntFreeMs(){return document.querySelector("#quests .quest.next .msgo:not(:disabled)")||[...document.querySelectorAll("#quests .msgo")].find(b=>!b.disabled)||null;}
if(typeof gdGo==="function"){const _gd=gdGo;gdGo=function(k){try{
  // sem PRÓXIMA liberada, o original tocava no ▶ trancado (nada acontecia): vai para a 1ª liberada, mesmo extra
  const nx=document.querySelector("#quests .quest.next .msgo:not(:disabled)"),fr=ntFreeMs();
  if(k==="q"&&!nx&&fr){fr.scrollIntoView({block:"center",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});setTimeout(()=>{try{fr.click();}catch(e){}},350);return;}
  if(k==="q"&&!fr&&document.querySelector("#quests .msgo")){
  const h=ntLockHour();const z=document.querySelector(".zapc:not(.done)");
  toast((h!=null?"🔒 Suas missões liberam às "+h+"h. ":"🔒 Suas missões ainda estão trancadas. ")+(z?"Agora: 1 desafio relâmpago ⚡ +10 XP.":""));
  if(z){z.scrollIntoView({block:"center",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});setTimeout(()=>{try{z.click();}catch(e){}},450);}
  return;}}catch(e){}return _gd.apply(this,arguments);};}
// embrulha depois de todos os módulos (qtidy também embrulha sysLine)
setTimeout(()=>{if(typeof sysLine!=="function")return;const _sl=sysLine;sysLine=function(){const t=_sl.apply(this,arguments);
  try{if(/libera às \d+h/.test(t)&&!ntFreeMs()&&document.querySelector(".zapc:not(.done)"))return t+" Agora vale 1 desafio relâmpago ⚡ (+10 XP).";}catch(e){}return t;};
  // 16/12: aqui havia um 2º render() inteiro, a maior tarefa logo depois de abrir no celular. O que ele mudava na tela era só
  // esta linha do Sistema e a régua dos painéis que os módulos remontaram nesse meio tempo: refaz só os dois (tela igual).
  try{const sl=$("sysLine");if(sl&&typeof typeSys==="function")typeSys(sl,sysLine());}catch(e){}
  try{if(typeof hxRegua==="function")hxRegua();}catch(e){}},0);
// 3) Botão Voltar do Android (e gesto de voltar) com a missão ou o desafio relâmpago aberto: antes fechava o app inteiro
//    (só havia 1 página no histórico). Agora o 1º Voltar só fecha a folha, como em diálogo de app nativo.
//    Abrir a folha empilha 1 estado; fechar pelo botão desempilha. Nada é salvo.
let ntIn=false,ntSkip=false;
new MutationObserver(()=>{const on=document.body.classList.contains("inmission");if(on===ntIn)return;ntIn=on;
  try{if(on)history.pushState({ntSheet:1},"");else if(history.state&&history.state.ntSheet){ntSkip=true;history.back();}}catch(e){}}).observe(document.body,{attributes:true,attributeFilter:["class"]});
addEventListener("popstate",()=>{if(ntSkip){ntSkip=false;return;}if(!document.body.classList.contains("inmission"))return;ntIn=false;
  try{if($("msSheet")&&!$("msSheet").hidden)msClose();else if($("zapSheet")&&!$("zapSheet").hidden)zapClose();else document.body.classList.remove("inmission");}catch(e){}});
// 4) Marcou sem querer? "Desfazer" no aviso por 5 s depois de concluir uma tarefa (antes: abrir "Concluídas" e achar o botão).
//    Desfazer = o mesmo que desmarcar pela lista (toggle de novo). Nada novo é salvo.
let ntPend=null,ntTgAt=0;
function ntCut(t,n){if(t.length<=n)return t;const c=t.slice(0,n-1),w=c.replace(/[\s,.;:·-]+\S*$/,"");return (w.length>=n/2?w:c).replace(/[\s,.;:·-]+$/,"")+"…";}
function ntAttach(){const t=$("toast");if(!t||!ntPend||Date.now()>ntPend.until||t.querySelector(".ntundo"))return;const {q,kind}=ntPend;
  // linha própria com o nome da tarefa: junto de "Check-in feito" o "Desfazer" parecia desfazer o check-in
  const row=document.createElement("span");row.className="ntrow";const full=(((typeof qtShort==="function"&&qtShort(q))||q.title)+"").trim();row.textContent="✓ "+ntCut(full,32);
  // nome cortado no meio da palavra ("trabalhos da s") virava enigma: corta na palavra e põe "…"; o leitor de tela ouve o nome inteiro
  const u=document.createElement("button");u.type="button";u.className="link ntundo";u.textContent="Desfazer";u.setAttribute("aria-label","Desfazer: "+full);row.append(" ",u);
  u.addEventListener("click",()=>{ntPend=null;const on=(prog.log[todayKey()]||[]).find(e=>e.q===q.id&&e.kind===kind);if(on)toggle(q,kind);const c=$("muChip");if(c)c.remove();toast("Desfeito.");});
  t.append(row);clearTimeout(toast._t);toast._t=setTimeout(ntTick,Math.max(1500,ntPend.until-Date.now()));}
// Janela do Sistema aberta (atributo, nível, baú) cobre o aviso: o "Desfazer" não some atrás dela.
// Os 5 s recomeçam quando a última janela fecha (antes: a 1ª missão do dia 1 abria "Intelecto nível 2" e o Desfazer expirava escondido).
// 06/12: as folhas de missão (.smsheet "Embalou?", .mssheet do relâmpago, Forja, segredo) também cobrem o aviso; antes o
//    "Sequência iniciada" e o "Tasks Lendárias abertas" do 1º Feito venciam escondidos atrás do "Embalou?" e ninguém via.
function ntCovered(){return [...document.querySelectorAll(".sysmodal,#levelup,.avmk,.smsheet,.mssheet,.fjsheet,.secsheet")].some(m=>!m.hidden&&m.getClientRects().length);}
function ntTick(){const t=$("toast");if(!t||t.hidden||!ntPend||!t.querySelector(".ntundo"))return;
  if(ntCovered()){ntPend.until=Date.now()+5000;toast._t=setTimeout(ntTick,400);return;}
  const left=ntPend.until-Date.now();if(left>50){toast._t=setTimeout(ntTick,left);return;}t.hidden=true;}
function ntUndo(q,kind){ntPend={q,kind,until:Date.now()+5000};setTimeout(()=>{try{const t=$("toast");if(!t)return;
  if(t.hidden||!t.textContent.trim())toast("Feito!");else ntAttach();}catch(e){}},120);}
// Aviso que chega com uma janela do Sistema aberta (ex.: "Conquista" junto de "Sequência iniciada" no 1º Feito) fica escondido
// pelo CSS e só começa a contar os 2,6 s quando a janela fecha: primeiro a janela, depois o aviso. O do "Desfazer" já tem o ntTick.
let ntHeld=0;
function ntHold(){const t=$("toast");if(!t||t.hidden||t.querySelector(".ntundo")){ntHeld=0;return;}
  if(ntCovered()&&ntHeld<150){ntHeld++;clearTimeout(toast._t);toast._t=setTimeout(ntHold,400);return;} // no máximo ~1 min esperando
  if(ntHeld){ntHeld=0;ntGuardTo=Date.now()+2600;clearTimeout(toast._t);toast._t=setTimeout(()=>{t.hidden=true;},2600);}}
// 06/12: o aviso que esperou a janela fechar ganha os 2,6 s inteiros; o próximo (ex.: "Check-in do dia 1" logo depois) entra
//    na fila e aparece em seguida, em vez de apagar o "Tasks Lendárias abertas" com 0,3 s na tela. Fila curta: só os 2
//    últimos (o mais novo é o estado de agora; uma rajada de 5 avisos não vira 13 s de leitura).
let ntGuardTo=0;const ntQ=[];
function ntFlush(){ntQ._t=0;ntGuardTo=0;const a=ntQ.shift();if(!a)return;toast.apply(null,a);if(ntQ.length){ntGuardTo=Date.now()+2600;ntQ._t=setTimeout(ntFlush,2600);}}
setTimeout(()=>{if(typeof toast!=="function")return;const _to=toast;toast=function(){const r=_to.apply(this,arguments);try{ntHeld=0;ntHold();}catch(e){}return r;};},0);
// outro aviso no meio dos 5 s (conquista, baú, check-in) não some com o "Desfazer"
setTimeout(()=>{if(typeof toast!=="function")return;const _to=toast;toast=function(){const r=_to.apply(this,arguments);try{ntAttach();}catch(e){}return r;};},0);
// a fila do aviso protegido fica por fora: um aviso que espera não ganha o "Desfazer" de outro
setTimeout(()=>{if(typeof toast!=="function")return;const _to=toast;toast=function(){const w=ntGuardTo-Date.now();
  if(w>50&&!ntCovered()){if(ntQ.length>=2)ntQ.shift();ntQ.push([...arguments]);if(!ntQ._t)ntQ._t=setTimeout(ntFlush,w);return;}return _to.apply(this,arguments);};},0);
setTimeout(()=>{if(typeof toggle!=="function")return;const _t=toggle;toggle=function(q,kind){let had=true;try{had=(prog.log[todayKey()]||[]).some(e=>e.q===q.id);}catch(e){}
  const r=_t.apply(this,arguments);ntTgAt=Date.now();try{const now=(prog.log[todayKey()]||[]).find(e=>e.q===q.id);if(!had&&now)ntUndo(q,now.kind);}catch(e){}return r;};},0);
// 5) Volta depois de faltar um dia: antes a 1ª tela não tinha nenhuma tarefa (ranking, avatar, chefe, desafios) e a primeira
//    ficava a ~2 telas de rolagem, com "Dívida" logo acima. Agora, no topo da aba Hoje, 1 cartão sem cobrança e 1 toque que
//    abre a 1ª missão liberada (o mínimo dela já vale). Some quando a 1ª tarefa do dia é feita. Nada é salvo ("Agora não"
//    vale só até fechar o app).
const NT_NOT=/^(ach|checkin|tip|dun|boss|sq|adm|hook|volta|rec|smb):/;
let ntVoltaOff=false;
function ntReal(k){return ((prog&&prog.log&&prog.log[k])||[]).some(e=>!NT_NOT.test(String(e.q)));}
function ntMissed(){if(!prog||!prog.log||!cfg||cfg.blank)return false;const tk=todayKey();if(ntReal(tk))return false;
  const y=new Date();y.setHours(12,0,0,0);y.setDate(y.getDate()-1);const yk=dkey(y);if(ntReal(yk)||(prog.rest||{})[yk])return false;
  return Object.keys(prog.log).some(k=>k<yk&&ntReal(k));}
function ntVolta(){let c=$("ntVolta");const show=!ntVoltaOff&&ntMissed()&&!document.body.classList.contains("onboarding")&&!($("onb")&&!$("onb").hidden);
  // o presente de volta dos primeiros dias (hook) já faz esse papel: não repete
  const hk=$("hkPanel");if(!show||(hk&&!hk.hidden&&hk.dataset.mode==="gift")){if(c)c.hidden=true;return;}
  const b=ntFreeMs();const card=b&&b.closest(".quest[data-q]");let q=null;try{q=card&&questById(card.dataset.q);}catch(e){}
  const first=document.querySelector('section[data-tab="hoje"]');if(!first)return;
  if(!c){c=document.createElement("section");c.id="ntVolta";c.className="panel ntvolta";c.dataset.tab="hoje";c.dataset.sf="1";c.setAttribute("aria-live","polite");}
  if(c.nextElementSibling!==first&&c!==first)first.before(c);
  c.hidden=false;c.textContent="";const h=document.createElement("h2");h.textContent="👋 Que bom te ver de volta";
  const p=document.createElement("p");p.className="sm";p.textContent="Sem cobrança: o que passou, passou. Recomece pelo mínimo"+(q?": "+(q.minTitle?q.title+" ("+q.minTitle+")":q.title)+".":".");
  const row=document.createElement("div");row.className="row";const go=document.createElement("button");go.type="button";go.className="go";
  go.textContent=b?"▶ Começar agora":"Ver as tarefas de hoje";
  go.addEventListener("click",()=>{const bb=ntFreeMs();const tgt=bb||$("quests");if(!tgt)return;
    tgt.scrollIntoView({block:"center",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});if(bb)setTimeout(()=>{try{bb.click();}catch(e){}},300);});
  const no=document.createElement("button");no.type="button";no.className="link";no.textContent="Agora não";no.addEventListener("click",()=>{ntVoltaOff=true;c.hidden=true;});
  row.append(go,no);c.append(h,p,row);}
setTimeout(()=>{const _r=render;render=function(){const x=_r.apply(this,arguments);try{ntVolta();}catch(e){}return x;};try{ntVolta();}catch(e){}},0);
// 6) Galeria de classes: abria sozinha logo depois de "Criar meu jogo", 1 janela entre a pessoa e a 1ª missão.
//    No dia em que o jogo foi criado, ela espera a 1ª tarefa feita (abre no render seguinte, depois da vitória).
//    Trocar de classe pela pílula (openCls.force) continua abrindo na hora. Nada novo é salvo.
let ntClsT=0;
setTimeout(()=>{if(typeof openCls!=="function")return;const _oc=openCls;openCls=function(){try{
  if(!openCls.force&&!(rpgState().cls)&&cfg&&cfg.startDate===todayKey()){if(!ntReal(todayKey()))return;
    // logo depois da 1ª tarefa vêm os avisos da vitória (marco, conquista): a galeria espera eles fecharem, uma janela por vez
    const busy=(typeof sysQ!=="undefined"&&sysQ.length)||[...document.querySelectorAll(".sysmodal,.levelup")].some(m=>m.id!=="secZen"&&m.getClientRects().length)||Date.now()-ntTgAt<2500;
    if(busy){clearTimeout(ntClsT);ntClsT=setTimeout(()=>{try{openCls();}catch(e){}},1500);return;}}}catch(e){}
  return _oc.apply(this,arguments);};},0); // o original lê openCls.force pelo nome, que agora aponta para este embrulho

// Barra de abas (revisão horária 28/11 13h23): os rótulos (HOJE, FOCO, PROGRESSO...) estavam em 8px para TODO jogador.
// A regra "6 abas" contava o botão escondido de Lendárias como 6ª aba. Agora o rótulo usa o maior tamanho que cabe
// na aba (8 a 11,5px), medido depois do layout: muda com a largura da tela, a fonte carregada e as abas visíveis (Amigos, Lendárias, Criador).
let ntTbRaf=0;
function ntTabFit(){const bar=document.getElementById("tabbar");if(!bar)return;
  const bs=[...bar.querySelectorAll("button")].filter(b=>!b.hidden&&b.getClientRects().length);if(!bs.length)return;
  // só leitura: mede no tamanho atual e converte para 10px/.04em (largura = fs*(base + letras*espaçamento)); escreve 1x, só se mudar
  let r=0;for(const b of bs){const cs=getComputedStyle(b),fs=parseFloat(cs.fontSize)||10,ls=parseFloat(cs.letterSpacing)||0;let tw=0,nc=0;
    for(const n of b.childNodes)if(n.nodeType===3&&n.textContent.trim()){const g=document.createRange();g.selectNodeContents(n);tw+=g.getBoundingClientRect().width;nc+=n.textContent.length;}
    const aw=b.clientWidth-4;if(aw>0&&tw)r=Math.max(r,((tw-nc*ls)*10/fs+nc*.4)/aw);}
  if(!r)return;const v=Math.floor(Math.min(11.5,Math.max(8,10/r))*4)/4,px=v+"px",sp=v<=8.5?"0":".04em";
  if(bar.style.getPropertyValue("--tbfs")!==px)bar.style.setProperty("--tbfs",px);if(bar.style.getPropertyValue("--tbls")!==sp)bar.style.setProperty("--tbls",sp);}
// mede depois do layout do quadro (ResizeObserver), sem forçar recálculo no meio dos render() da abertura (#214)
const ntTbRO=typeof ResizeObserver==="function"?new ResizeObserver(()=>{try{ntTabFit();}catch(e){}}):null;
function ntTabFitSoon(){const bar=document.getElementById("tabbar");if(!bar)return;
  if(ntTbRO){ntTbRO.unobserve(bar);ntTbRO.observe(bar);return;}
  if(ntTbRaf)return;ntTbRaf=requestAnimationFrame(()=>{ntTbRaf=0;try{ntTabFit();}catch(e){}});}
(function(){try{const bar=document.getElementById("tabbar");if(!bar)return;
  new MutationObserver(ntTabFitSoon).observe(bar,{childList:true,subtree:true,attributes:true,attributeFilter:["hidden"]});
  new MutationObserver(ntTabFitSoon).observe(document.body,{attributes:true,attributeFilter:["class"]});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(ntTabFitSoon);
  // fonte que chega depois (rede lenta, 1ª visita): o fonts.ready já tinha resolvido e a barra ficava presa no tamanho medido com a fonte reserva (9px em vez de 11,5px)
  if(document.fonts&&document.fonts.addEventListener)document.fonts.addEventListener("loadingdone",ntTabFitSoon);ntTabFitSoon();}catch(e){}})();
// 6) Aviso em cima da barra [ SISTEMA ]: o "+XP · Desfazer" e o "⭐ Colar figurinha" ficam fixos no rodapé e caíam bem em cima de
//    "Próxima: … ACEITAR" logo depois de concluir. O nome da próxima missão sumia e o toque na barra podia cair no "Desfazer"
//    (desmarcava a tarefa recém-feita). Agora, enquanto um deles está na tela e encostaria na barra, os dois sobem para logo
//    acima dela. Sem animação (pula direto), nada é salvo.
let ntDgRaf=0,ntDgT=0;
function ntDodge(){ntDgRaf=0;clearTimeout(ntDgT);const root=document.documentElement;
  const els=[$("toast"),$("muChip")].filter(e=>e&&!e.hidden&&e.getClientRects().length);const bar=$("smBar");let sh=0;
  if(els.length&&bar&&!bar.hidden&&bar.getClientRects().length&&!document.body.classList.contains("inmission")){
    const cur=parseFloat(root.style.getPropertyValue("--ntdg"))||0,B=bar.getBoundingClientRect();let top=1e9,bot=-1e9,l=1e9,r=-1e9;
    for(const e of els){const x=e.getBoundingClientRect();top=Math.min(top,x.top+cur);bot=Math.max(bot,x.bottom+cur);l=Math.min(l,x.left);r=Math.max(r,x.right);}
    if(B.bottom>top&&B.top<bot&&B.right>l&&B.left<r){const need=Math.ceil(bot-B.top+8);if(top-need>=56)sh=need;}}
  const v=sh?sh+"px":"";if(root.style.getPropertyValue("--ntdg")!==v){if(v)root.style.setProperty("--ntdg",v);else root.style.removeProperty("--ntdg");}
  if(els.length)ntDgT=setTimeout(ntDodgeSoon,250);} // a barra muda de lugar quando a lista se refaz: confere de novo enquanto o aviso está na tela
function ntDodgeSoon(){if(!ntDgRaf)ntDgRaf=requestAnimationFrame(ntDodge);}
(function(){try{const t=$("toast");if(t)new MutationObserver(ntDodgeSoon).observe(t,{attributes:true,attributeFilter:["hidden"],childList:true});
  new MutationObserver(ms=>{if(ms.some(m=>[...m.addedNodes,...m.removedNodes].some(n=>n.id==="muChip")))ntDodgeSoon();}).observe(document.body,{childList:true});
  addEventListener("scroll",()=>{const t=$("toast");if((t&&!t.hidden)||$("muChip"))ntDodgeSoon();},{passive:true});addEventListener("resize",ntDodgeSoon);}catch(e){}})();

// Uma janela de personalização por vez (revisão horária 02/12 8h23). Antes, quem tocava "Escolher depois" na galeria de classes
// via a galeria de novo em TODA abertura do app, e no dia 2 o "Monte seu avatar" vinha logo atrás dela: 5 janelas seguidas
// (classe, avatar, missão, check-in, habilidade) antes de ver a lista. Agora "Escolher depois" vale por 3 dias (só a abertura
// automática descansa; a pílula "Escolher classe" abre na hora), o convite do avatar não abre na mesma abertura que a galeria
// e o check-in do dia aparece logo depois que a galeria fecha.
// Guardado fora do progresso, numa chave só de tela: nada do jogo muda.
const NT_CLK=(location.pathname.indexOf("/comecar/")>=0?"asc-u":"ascensao")+"-clsdepois",NT_CLD=3;
let ntGalAuto=false;
function ntClsRest(){try{const d=localStorage.getItem(NT_CLK);if(!d||!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;
  const n=Math.round((new Date(todayKey()+"T12:00:00")-new Date(d+"T12:00:00"))/864e5);return n>=0&&n<NT_CLD;}catch(e){return false;}}
document.addEventListener("click",e=>{const b=e.target&&e.target.closest&&e.target.closest("#clsModal button.link");
  if(b&&/Escolher depois/.test(b.textContent)){try{localStorage.setItem(NT_CLK,todayKey());}catch(x){}
    // o check-in desiste enquanto a galeria está aberta e só voltava no próximo toque: depois de fechá-la, ele vem sozinho
    setTimeout(()=>{try{if(!document.getElementById("clsModal")&&typeof dailyCheckin==="function")dailyCheckin();}catch(x){}},600);}},true);
setTimeout(()=>{if(typeof openCls==="function"){const _oc=openCls;openCls=function(){let auto=false,had=true;try{
    auto=!openCls.force&&!(rpgState().cls);if(auto&&ntClsRest())return;had=!!document.getElementById("clsModal");}catch(e){}
    const r=_oc.apply(this,arguments);if(auto&&!had&&document.getElementById("clsModal"))ntGalAuto=true;return r;};}
  if(typeof avAskNow==="function"){const _aa=avAskNow;avAskNow=function(){try{if(ntGalAuto&&!avSt().ok&&!prog.avAsk)return;}catch(e){}return _aa.apply(this,arguments);};}},0);
