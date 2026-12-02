// ---------- Escada v2.0 (Tasks Lendárias): Comum → Rara → Épica → Lendária. Spec da EVA na #22 (7333765710) ----------
// Vale para as 2 trilhas: Trilha Renda (18+, tools/tasks.js) e Trilha Ouro (14+, tools/provas.js). Cada trilha tem a sua escada.
// Regra 2/2/2: Comum sempre aberta; 2 Comuns feitas abrem as Raras, 2 Raras as Épicas, 2 Épicas as Lendárias.
// Dentro de uma raridade aberta: TP_SHOW à vista + 1 a cada task feita nela. Task com compra (buy) não conta para abrir a próxima.
// Migração sem perder nada: raridade com qualquer progresso antigo (nela ou acima) já nasce aberta, e task começada fica sempre à vista.
// Recompensa da subida é FIXA (nada sorteado): título + moldura (Explorador, Veterano, Lenda); a moldura nunca cai no baú.
// Só ADICIONA prog.ld = {up:{r|e|l: dia}, v2: dia da 1ª abertura na v2.0, bk: 1 (backup feito)} e prog.tp1r (dia do 1º real).
const LD_T=["c","r","e","l"],LD_NEED=2;
const LD_UP={r:["ld_t_exp","Explorador","ld_f_exp","Moldura do Explorador","#5aa9ff","#bfe0ff"],
  e:["ld_t_vet","Veterano","ld_f_vet","Moldura do Veterano","#b36bff","#e7c8ff"],
  l:["ld_t_lenda","Lenda","ld_f_lenda","Moldura da Lenda","#f5c542","#fff2b0"]};
const LD_PL={c:"COMUNS",r:"RARAS",e:"ÉPICAS",l:"LENDÁRIAS"},LD_DOT={c:"⚪",r:"🔵",e:"🟣",l:"🟡"};
const LD_PLN={c:"Comuns",r:"Raras",e:"Épicas",l:"Lendárias"};
function ldName(t,n){return n>1?LD_PLN[t]||"?":(TP_TIER[t]||["?"])[0];}
// f = {done(T), started(T)}. Itens com trail:1 (Mercador) ficam à vista em toda raridade aberta, fora da conta de reveladas.
function ldCalc(L,f){const o={open:{},cnt:{},dn:{},tot:{},vis:new Set(),nx:null};let prev=true;
  LD_T.forEach((t,i)=>{const TL=L.filter(T=>T.tier===t);
    const legacy=L.some(T=>LD_T.indexOf(T.tier)>=i&&f.started(T));const op=i===0||prev||legacy;
    o.open[t]=op;o.cnt[t]=TL.filter(T=>f.done(T)&&!T.buy).length;o.dn[t]=TL.filter(T=>f.done(T)).length;o.tot[t]=TL.length;
    if(op){const sl=TL.filter(T=>!T.trail&&!T.old);const n=Math.min(sl.length,TP_SHOW+o.dn[t]);
      sl.slice(0,n).forEach(T=>o.vis.add(T.id));TL.forEach(T=>{if(T.trail||f.started(T))o.vis.add(T.id);});}
    else if(!o.nx){const p=LD_T[i-1];o.nx={t,from:p,falta:Math.max(1,LD_NEED-o.cnt[p]),cnt:o.cnt[p]};}
    prev=op&&o.cnt[t]>=LD_NEED;});
  return o;}
// card fixo "próximo andar"
function ldFloor(o,ouro){const d=tpEl("div","ldfloor");
  if(o.nx){const n=o.nx;d.classList.add("t-"+n.t);
    d.append(tpEl("div","ldfh",LD_DOT[n.t]+" PRÓXIMO ANDAR"),tpEl("div","ldft","Falta"+(n.falta>1?"m ":" ")+n.falta+" "+ldName(n.from,n.falta)+" para abrir as "+LD_PL[n.t]));
    const pc=Math.round(100*Math.min(LD_NEED,n.cnt)/LD_NEED);const bar=tpEl("div","tpbar");bar.setAttribute("role","progressbar");bar.setAttribute("aria-label","Próximo andar: "+n.cnt+" de "+LD_NEED);
    bar.setAttribute("aria-valuemin","0");bar.setAttribute("aria-valuemax",String(LD_NEED));bar.setAttribute("aria-valuenow",String(Math.min(LD_NEED,n.cnt)));const i=tpEl("i");i.style.width=pc+"%";bar.append(i);d.append(bar);
    const up=LD_UP[n.t];d.append(tpEl("div","sm muted ldfr","Ao subir: título \""+up[1]+"\" + "+up[3]+". Fixo, sem sorteio."+(ouro?"":" Compra não conta.")));}
  else{d.classList.add("t-l");d.append(tpEl("div","ldfh","🟡 ÚLTIMO ANDAR"),tpEl("div","ldft","Todas as raridades abertas. Agora é colecionar Lendárias."));}
  return d;}
// selos "???" na cor da raridade; o 1º selado de uma raridade aberta é o próximo e pulsa (sem movimento com reduce-motion)
function ldSeal(t,nx,lock){const d=tpEl("div","tpm tpseal t-"+t+(nx?" nx":""));d.setAttribute("role","img");
  d.setAttribute("aria-label","Task selada, raridade "+ldName(t)+(nx?", é a próxima a se revelar":lock?", "+lock:""));
  d.append(tpEl("span","tptier",ldName(t)),tpEl("span","tpq","???"));if(nx)d.append(tpEl("span","tpnx","próxima"));return d;}
function ldHead(t,o){const h=tpEl("div","ldth t-"+t);h.append(tpEl("span","ldtn",LD_DOT[t]+" "+ldName(t).toUpperCase()+" · "+TP_TIER[t][1]+" 🪙"),
  tpEl("span","sm mono",o.open[t]?o.dn[t]+"/"+o.tot[t]+" feitas":"🔒 "+LD_NEED+" "+ldName(LD_T[LD_T.indexOf(t)-1],LD_NEED)+" abrem"));return h;}
// ---- subida de raridade: cena + título e moldura fixos (uma vez por raridade, valem para as 2 trilhas) ----
function ldSt(){let x=prog.ld;if(!x||typeof x!=="object"||Array.isArray(x))x=prog.ld={};if(!x.up||typeof x.up!=="object"||Array.isArray(x.up))x.up={};return x;}
function ldHook(){try{if(typeof BX_FR==="undefined")return;const c=bxSt();for(const t in LD_UP){const u=LD_UP[t];
  if(!BX_FR.some(f=>f[0]===u[2]))BX_FR.push([u[2],u[3],3,u[4],u[5],"escada"]);
  if(c.titles.some(x=>x.id===u[0])&&!BX_TT.some(x=>x[0]===u[0]))BX_TT.push([u[0],u[1],3]);}}catch(e){}}
function ldGrant(t){const u=LD_UP[t];if(!u)return;ldHook();try{const c=bxSt();
  if(!c.titles.some(x=>x.id===u[0])){if(!BX_TT.some(x=>x[0]===u[0]))BX_TT.push([u[0],u[1],3]);bxGiveTitle(u[0],u[1],"Escada");}
  if(!c.frames.includes(u[2])){c.frames.push(u[2]);save();try{bxColUI();}catch(e){}}}catch(e){}}
// o=antes, n=depois; quiet = só entrega (migração), sem cena
function ldUp(o,n,quiet){const x=ldSt();const got=[];for(const t of ["r","e","l"])if(n.open[t]&&!x.up[t]){x.up[t]=todayKey();ldGrant(t);got.push(t);}
  if(!got.length)return;save();const t=got[got.length-1],u=LD_UP[t];
  if(quiet)return;
  try{anon("lv-"+t);}catch(e){}
  try{haptic([15,40,15,40,15]);}catch(e){}try{if(typeof sparks==="function"&&!matchMedia("(prefers-reduced-motion: reduce)").matches)sparks(true);}catch(e){}
  try{sysPop("RARIDADE DESBLOQUEADA",LD_DOT[t]+" "+LD_PL[t]+" ABERTAS","Você subiu de andar. Recompensa fixa: título \""+u[1]+"\" e "+u[3]+", já na sua coleção.",null,"Ver as "+LD_PL[t].toLowerCase());}
  catch(e){toast(LD_PL[t]+" abertas: título "+u[1]);}}
// ---- migração v2.0: backup ANTES (uma vez), depois só calcula. Volta: nada antigo mudou; o backup fica em <prefixo>-prog-pretp2 ----
const LD_BK=(location.pathname.indexOf("/comecar/")>=0?"asc-u":"ascensao")+"-prog-pretp2";
function ldMig(){if(prog.ld&&prog.ld.v2)return;
  try{if(!localStorage.getItem(LD_BK))localStorage.setItem(LD_BK,JSON.stringify(prog));}catch(e){return;}// backup ANTES de tocar em qualquer campo; sem backup, não migra
  const x=ldSt();x.bk=1;x.v2=todayKey();save();
  // raridades que o jogador já tinha alcançado: entrega título e moldura sem cena
  try{ldUp({open:{}},tpLadder(),true);}catch(e){}try{if(typeof pvLadder==="function")ldUp({open:{}},pvLadder(),true);}catch(e){}}
// ---- Chama da semana: 1 task por semana mantém acesa. Perder a semana não tira XP nem Ouro ----
function ldMon(k){const [y,m,d]=String(k).split("-").map(Number);const x=new Date(y,m-1,d);x.setDate(x.getDate()-((x.getDay()+6)%7));return dkey(x);}
function ldWeeks(){const W=new Set();const add=f=>{if(/^\d{4}-\d{2}-\d{2}$/.test(String(f||"")))W.add(ldMon(f));};
  try{for(const k in (prog.tp||{}))if(prog.tp[k]&&typeof prog.tp[k]==="object")add(prog.tp[k].f);}catch(e){}
  try{for(const k in (prog.pv||{}))if(prog.pv[k]&&typeof prog.pv[k]==="object")add(prog.pv[k].f);}catch(e){}return W;}
function ldFlame(){const W=ldWeeks(),cur=ldMon(todayKey()),on=W.has(cur);let n=0;const d=new Date(cur+"T12:00:00");if(!on)d.setDate(d.getDate()-7);
  for(let i=0;i<104;i++){if(!W.has(dkey(d)))break;n++;d.setDate(d.getDate()-7);}
  const e=tpEl("div","ldflame"+(on?" on":""));e.append(tpEl("span","ldfi",on?"🔥":"🕯️"),
    tpEl("span","ldfx",on?"Chama da semana acesa"+(n>1?" · "+n+" semanas seguidas":"")+".":"Chama da semana: 1 task até domingo acende"+(n?" (já são "+n+" semana"+(n>1?"s":"")+")":"")+". Se apagar, você não perde XP nem Ouro."));return e;}
// ---- Conquista "1º real" (só 18+, dentro da Carteira): o card para compartilhar NUNCA mostra o valor ----
const LD_SHARE="Conquistei meu 1º real com as Tasks Lendárias do Ascension. ⚜️ Bora subir de raridade junto? https://joaovictorsilva052806-bot.github.io/ascensao/comecar/";
function ld1r(){if(prog.tp1r||typeof tpW!=="function")return;if(!tpW().some(x=>x.st!=="p"))return;prog.tp1r=todayKey();save();
  try{anon("lv-1real");}catch(e){}try{haptic([15,40,15]);}catch(e){}
  try{sysPop("CONQUISTA","🏅 1º real","O primeiro dinheiro de verdade, direto de quem pagou. O valor fica só com você: o card de compartilhar não mostra quanto.",null,"Fechar");}catch(e){}}
function ld1rCard(){if(!prog.tp1r)return null;const d=tpEl("div","ld1r");d.append(tpEl("div","ld1rt","🏅 Conquista: 1º real"),tpEl("div","sm muted","Card sem valor, pronto para mandar."));
  const b=tpEl("button","ghost ld1rb","📤 Compartilhar a conquista");b.type="button";
  b.addEventListener("click",()=>{try{if(navigator.share){navigator.share({text:LD_SHARE}).catch(()=>{});return;}}catch(e){}
    try{navigator.clipboard.writeText(LD_SHARE).then(()=>toast("Texto copiado: cole onde quiser."),()=>toast(LD_SHARE));}catch(e){toast(LD_SHARE);}});d.append(b);return d;}
// ---- métricas (funil anônimo, só com opt-in, tools/tele.js): 1ª Comum, raridades abertas, 1º real e trilha ativa ----
function ldAnon(trail,T,o){try{if(typeof anon!=="function")return;anon("lv-"+trail);if(T.tier==="c"&&o.dn.c===1)anon("lv-"+trail+"-c1");}catch(e){}}
