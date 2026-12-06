// ---------- Retenção rodada 2 (05/12): relâmpago de 1 min no dia 0 + gancho "Amanhã te espera" ----------
// Painel do Criador 05/12: 21 perfis → 7 ativaram → só 1 voltou no dia seguinte. Dois ajustes, só para quem é novo:
// 1) Dia 0, depois da 1ª vitória: a barra do Sistema oferece "2ª vitória: ⚡ <desafio de 1 min>" (abre o relâmpago direto)
//    em vez de mandar de volta para a tarefa grande. A lista de relâmpagos do dia 0 sempre tem um de 1 min.
// 2) Nos 2 primeiros dias jogados: cartão "Amanhã te espera" com o que existe de verdade amanhã (+20 de Ouro de volta,
//    sequência, relâmpagos novos) e "Me chama amanhã" (o aviso diário de tools/lemb.js). Voltou no dia seguinte = +20 Ouro.
// Só adiciona prog.volta = {d:[dias em que o cartão apareceu], x:dia fechado}. Ouro pela chave "volta:<dia>" (1x).
const VT_OURO=20,VT_1MIN=["resp","alon","agua","cama","grat"];
function vtSt(){let v=prog.volta;if(!v||typeof v!=="object"||Array.isArray(v))v=prog.volta={};if(!Array.isArray(v.d))v.d=[];return v;}
function vtAdd(k,n){const [y,m,d]=k.split("-").map(Number);const x=new Date(y,m-1,d);x.setDate(x.getDate()+n);return dkey(x);}
// dias com atividade de verdade (mesma régua da sequência: check-in e conquista não contam)
function vtDays(){try{return Object.keys(prog.log||{}).filter(k=>stAct(k)).sort();}catch(e){return [];}}
function vtDay0(){try{return typeof ascDay1==="function"&&ascDay1();}catch(e){return false;}}
// ---- 1) relâmpago de 1 min no dia 0 ----
{const _zt=zapToday;zapToday=function(){const l=_zt.apply(this,arguments);try{if(!vtDay0()||l.some(z=>VT_1MIN.includes(z.id)))return l;
  const one=ZAP_POOL.find(z=>z.id==="resp");return one?l.slice(0,2).concat([one]):l;}catch(e){return l;}};}
function vtZap1(){try{if(!vtDay0()||typeof smFirst!=="function"||smFirst()||typeof smZapNext!=="function"||!smZapNext())return null;
  const l=zapToday();if(l.some(z=>zapDone(z.id)))return null;const ids=VT_1MIN.slice();return l.filter(z=>ids.includes(z.id)).sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id))[0]||null;}catch(e){return null;}}
{const _sb=smBar;smBar=function(){_sb.apply(this,arguments);const b=$("smBar");if(!b)return;if(!b._smGo)b._smGo=b.onclick;
  // só troca o "Próxima: <tarefa grande>"; "Nada liberado" com relâmpago já leva ao relâmpago pela janela do Sistema
  const z=b.classList.contains("smq")?vtZap1():null;b.classList.toggle("vtz",!!z);
  if(!z){if(b.onclick!==b._smGo)b.onclick=b._smGo;return;}
  if(typeof smRecNeeded==="function"&&smRecNeeded()&&!(typeof smRecDone==="function"&&smRecDone()))return;
  const n=b.querySelector(".smbn"),g=b.querySelector(".smbg");if(n)n.textContent="2ª vitória: ⚡ "+z.t;if(g)g.textContent="BORA ›";
  b.classList.remove("smq");b.onclick=()=>{try{zapOpen(z);}catch(e){}};};}
// ---- 2) gancho "Amanhã te espera" ----
function vtLembOn(){for(const k of ["asc-u-lemb","ascensao-lemb"]){try{const s=JSON.parse(localStorage.getItem(k)||"{}");if(s&&s.r==="sim")return true;}catch(e){}}return false;}
// o cartão aparece hoje? só nos 2 primeiros dias jogados, depois de algo feito hoje, e se não foi fechado hoje
function vtShow(){try{if(!cfg||cfg.blank||typeof orReady==="function"&&!orReady())return false;const tk=todayKey();if(!stAct(tk))return false;
  const ds=vtDays();if(ds.length>2||ds[ds.length-1]!==tk)return false;return vtSt().x!==tk;}catch(e){return false;}}
// voltou no dia seguinte a um cartão: paga o Ouro prometido (1x por dia de cartão)
function vtPay(){try{if(!cfg||cfg.blank||typeof orGive!=="function"||typeof orReady==="function"&&!orReady())return;const v=vtSt(),tk=todayKey(),y=vtAdd(tk,-1);
  if(!v.d.includes(y))return;const g=orGive("volta:"+y,VT_OURO,"Voltou no dia seguinte");if(g&&typeof toast==="function")toast("🌅 Voltou! +"+g+" de Ouro. 1 tarefa hoje e a sequência sobe 🔥");}catch(e){}}
function vtEl(t,c,x){const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
function vtUI(){let c=$("vtCard");const show=vtShow();
  if(!show){if(c)c.hidden=true;return;}
  const v=vtSt(),tk=todayKey();if(!v.d.includes(tk)){v.d.push(tk);v.d=v.d.slice(-5);save();}
  const bar=$("smBar"),qs=$("quests"),sec=qs&&qs.closest("section");const at=bar||sec;if(!at)return;
  if(!c){c=vtEl("section","panel vtcard");c.id="vtCard";c.dataset.tab="hoje";c.setAttribute("aria-label","Amanhã te espera");}
  if(bar){if(bar.nextElementSibling!==c)bar.after(c);}else if(sec.previousElementSibling!==c)sec.before(c);
  c.hidden=false;
  // Só redesenha quando o conteúdo muda: o render roda várias vezes e trocar os botões no meio jogava o foco
  // do teclado/leitor de tela no topo da página (ex.: Esc na oferta do aviso aberta pelo "Me chama amanhã").
  const sk=(()=>{try{return typeof streakDays==="function"?streakDays():0;}catch(e){return 0;}})();
  const lo=vtLembOn(),lb=$("lembMais"),sig=[sk,lo?1:0,lb?1:0].join("|");
  if(c.dataset.sig===sig&&c.firstChild)return;
  const fo=document.activeElement,fk=fo&&c.contains(fo)?fo.className:"";
  c.dataset.sig=sig;c.textContent="";
  const hd=vtEl("div","vthd");hd.append(vtEl("span","vtt","🌅 AMANHÃ TE ESPERA"));const x=vtEl("button","vtx","✕");x.type="button";x.setAttribute("aria-label","Fechar o cartão de amanhã");
  // ✕ some com o cartão: o foco vai para a barra do Sistema logo acima, em vez de cair no topo da página.
  x.onclick=()=>{vtSt().x=todayKey();save();vtUI();const t=$("smBar");if(t&&t.getClientRects().length)try{t.focus({preventScroll:true});}catch(e){}};hd.append(x);c.append(hd);
  const ul=vtEl("ul","vtl");
  ul.append(vtEl("li",null,"🪙 +"+VT_OURO+" de Ouro só por abrir o app amanhã"));
  ul.append(vtEl("li",null,"🔥 1 tarefa amanhã e a sequência vira "+(Math.max(1,sk)+1)+" dias"));
  ul.append(vtEl("li",null,"⚡ 3 desafios relâmpago novos"));c.append(ul);
  if(lo)c.append(vtEl("div","vtok","⏰ Aviso diário ligado ✓"));
  else{if(lb){const b=vtEl("button","vtgo","⏰ Me chama amanhã");b.type="button";b.onclick=()=>{const l=$("lembMais");try{(l||lb).click();}catch(e){}};c.append(b);}}
  if(fk){const n=c.getElementsByClassName(fk.split(" ")[0])[0]||c.querySelector("button");if(n)try{n.focus({preventScroll:true});}catch(e){}}}
{const _r=render;render=function(){_r.apply(this,arguments);try{vtPay();}catch(e){}try{vtUI();}catch(e){}};}
