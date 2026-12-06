// ---------- Conquistas em faixas + Álbum de figurinhas por marcos (pedido do JV, 05/12) ----------
// Conquistas: as 10 antigas (ACH, base.html) + 40 novas em faixas (Sequência, Constância, Missões, Foco, Torre, Masmorra,
// Forja, Leitura, Guilda, Segredos, Baú, Lendárias), cada uma com barra de progresso e "perto de conquistar" no topo.
// Recompensa fixa e anunciada: XP pela conquista (mesmo caminho do ACH: "ach:<id>", não conta sequência nem masmorra).
// Álbum: cada conquista é uma figurinha. Página = faixa. Vazia = silhueta com o que falta. Raridade 1-4 (3 e 4 brilham).
// Página completa = +50 de Ouro uma vez (orGive "alb:<faixa>", respeita o teto do dia). Nada aleatório, nada comprável, nada em dinheiro.
// Tudo lido do que já existe no aparelho; só ADICIONA prog.ach[id] (como o ACH) e chaves no ouroX.got. As figurinhas coladas à mão
// (prog.mural.stk) continuam na página "Diário".
const CQ_F=[["jorn","Jornada","🧭"],["seq","Sequência","🔥"],["dias","Constância","📅"],["quest","Missões","🎯"],["foco","Foco","⏱️"],["torre","Torre do Véu","⚔️"],
 ["dun","Masmorra e chefes","🏰"],["forja","Forja","🏋️"],["ler","Leitura","📖"],["guilda","Guilda","🤝"],["seg","Segredos","🗝️"],["bau","Baú","🎁"],["lend","Lendárias","⚜️"]];
const CQ_PAGE=50;
function cqE(){try{return entries();}catch(e){return [];}}
const cqQ=e=>String(e&&e.q||"");
// contadores (cada um protegido: módulo ausente = 0)
const CQ_N={
 seq:()=>{let n=0;try{n=streakDays();}catch(e){}try{for(const k in ((prog.shield||{}).ms||{}))n=Math.max(n,+k||0);}catch(e){}return n;},
 dias:()=>{try{return activeDays();}catch(e){return 0;}},
 quest:()=>cqE().filter(e=>!/^(ach|checkin|tip|dun|adm|foco|forja|ler|boss|bt|tw|mq):/.test(cqQ(e))).length,
 foco:()=>cqE().filter(e=>cqQ(e).startsWith("foco:")).length,
 torre:()=>{try{return (prog.arena&&prog.arena.best)|0;}catch(e){return 0;}},
 dun:()=>cqE().filter(e=>cqQ(e).startsWith("dun:")).length,
 boss:()=>cqE().filter(e=>/^(boss:|ach:tb:)/.test(cqQ(e))).length,
 forja:()=>cqE().filter(e=>/^forja:\d{4}-\d{2}-\d{2}$/.test(cqQ(e))).length,
 pag:()=>{try{let n=0;const d=(prog.read&&prog.read.d)||{};for(const k in d)n+=+d[k]||0;return n;}catch(e){return 0;}},
 livro:()=>{try{return ((prog.read&&prog.read.books)||[]).length;}catch(e){return 0;}},
 amigo:()=>{try{return ((prog.friends&&prog.friends.l)||[]).length;}catch(e){return 0;}},
 seg:()=>{try{return Object.keys(prog.sec||{}).length;}catch(e){return 0;}},
 bau:()=>{try{return Object.keys((prog.chest&&prog.chest.got)||{}).length;}catch(e){return 0;}},
 lend:()=>{try{return typeof tpDone==="function"?tpDone():0;}catch(e){return 0;}}};
// quem vê cada faixa: Guilda só 14+ (amigos), Lendárias só 18+ (mesma trava da aba)
const CQ_GATE={guilda:()=>{try{return typeof muKid!=="function"||!muKid();}catch(e){return true;}},lend:()=>{try{return typeof tpOn==="function"&&tpOn();}catch(e){return false;}}};
// [id, faixa, nome, descrição, contador, alvo, XP, figurinha, raridade 1-4]
const CQ=[
 ["cq_s3","seq","Chama acesa","3 dias seguidos","seq",3,15,"🔥",1],["cq_s7","seq","Semana em chamas","7 dias seguidos","seq",7,40,"☄️",2],
 ["cq_s14","seq","Inquebrável","14 dias seguidos","seq",14,70,"🛡️",2],["cq_s30","seq","Mês de ferro","30 dias seguidos","seq",30,120,"⛓️",3],["cq_s100","seq","Centenário","100 dias seguidos","seq",100,300,"👑",4],
 ["cq_d50","dias","Veterano do Sistema","50 dias ativos","dias",50,150,"🎖️",3],["cq_d100","dias","Cem dias","100 dias ativos","dias",100,250,"💯",4],
 ["cq_q10","quest","Dez missões","10 tarefas concluídas","quest",10,15,"🎯",1],["cq_q50","quest","Cinquenta","50 tarefas concluídas","quest",50,40,"🏹",2],
 ["cq_q150","quest","Máquina de missões","150 tarefas concluídas","quest",150,90,"⚙️",3],["cq_q500","quest","Lenda das missões","500 tarefas concluídas","quest",500,250,"🌟",4],
 ["cq_f25","foco","Monge digital","25 blocos de foco","foco",25,60,"🧘",2],["cq_f100","foco","Mente de aço","100 blocos de foco","foco",100,150,"🧠",3],
 ["cq_t5","torre","Primeiros degraus","Andar 5 da Torre","torre",5,15,"🪜",1],["cq_t10","torre","Guardião caído","Andar 10 da Torre","torre",10,40,"🗡️",2],
 ["cq_t25","torre","Acima das nuvens","Andar 25 da Torre","torre",25,80,"☁️",3],["cq_t50","torre","Meio do Véu","Andar 50 da Torre","torre",50,150,"🌀",3],["cq_t100","torre","Topo da Torre","Andar 100 da Torre","torre",100,300,"🏯",4],
 ["cq_m1","dun","Masmorra vencida","1 baú da masmorra aberto","dun",1,20,"🏰",1],["cq_m4","dun","Senhor das masmorras","4 masmorras vencidas","dun",4,60,"🐲",2],["cq_m12","dun","Conquistador","12 masmorras vencidas","dun",12,150,"👹",3],
 ["cq_b3","dun","Caçador de elite","3 chefes derrotados","boss",3,50,"⚔️",2],
 ["cq_fj1","forja","Primeira forja","1 treino da Forja","forja",1,10,"🔨",1],["cq_fj10","forja","Aço temperado","10 treinos da Forja","forja",10,50,"🏋️",2],["cq_fj30","forja","Corpo forjado","30 treinos da Forja","forja",30,120,"💪",3],
 ["cq_p50","ler","Leitor","50 páginas lidas","pag",50,15,"📖",1],["cq_p300","ler","Devorador de páginas","300 páginas lidas","pag",300,60,"📚",2],
 ["cq_l1","ler","Fim do livro","1 livro terminado","livro",1,30,"📕",2],["cq_l5","ler","Biblioteca viva","5 livros terminados","livro",5,120,"🏛️",3],
 ["cq_a1","guilda","Primeiro aliado","1 amigo no app","amigo",1,15,"🤝",1],["cq_a3","guilda","Esquadrão","3 amigos no app","amigo",3,40,"👥",2],["cq_a5","guilda","Guilda formada","5 amigos no app","amigo",5,80,"🏰",3],
 ["cq_x1","seg","Curioso","1 segredo achado","seg",1,15,"🔍",2],["cq_x3","seg","Caçador de segredos","3 segredos achados","seg",3,50,"🗝️",3],["cq_x7","seg","Guardião do Véu","7 segredos achados","seg",7,120,"👁️",4],
 ["cq_c7","bau","Colecionador","7 baús do dia abertos","bau",7,20,"🎁",1],["cq_c30","bau","Tesouro farto","30 baús do dia abertos","bau",30,80,"💎",3],
 ["cq_lt1","lend","Primeiro passo real","1 Task Lendária concluída","lend",1,20,"⚜️",2],["cq_lt3","lend","Explorador da renda","3 Tasks Lendárias concluídas","lend",3,50,"🧭",3],["cq_lt7","lend","Lenda da renda","7 Tasks Lendárias concluídas","lend",7,120,"🏆",4]];
// as 10 antigas ganham faixa, figurinha e raridade (texto e XP não mudam)
const CQ_OLD={a_first:["jorn","👣",1],a_3d:["dias","🌤️",1],a_7d:["dias","🗓️",2],a_21d:["dias","🌳",3],a_focus5:["foco","⏳",1],a_boss:["dun","🐉",2],
 a_pix:["jorn","💰",2],a_review:["jorn","👁️‍🗨️",1],a_faith:["jorn","🙏",2],a_once:["jorn","✅",3]};
const CQ_OLDN={a_3d:["dias",3],a_7d:["dias",7],a_21d:["dias",21],a_focus5:["foco",5]};
function cqOk(f){const g=CQ_GATE[f];return !g||g();}
function cqCnt(k){try{return +CQ_N[k]()||0;}catch(e){return 0;}}
// desbloqueio: fora do ACH, em lote e depois do render (o ACH libera 1 por render e re-renderiza a cada uma, o que
// atropelava as janelas do Sistema quando várias conquistas antigas abrem de uma vez). Mesmo formato: prog.ach[id] + entrada "ach:<id>".
let cqBusy=false;
// ⚡ cqCnt1: dentro de UMA varredura (nada muda no meio dela) cada contador roda 1x e é reaproveitado pelas conquistas da mesma faixa.
function cqMemo(){const M={};return k=>(k in M)?M[k]:(M[k]=cqCnt(k));}
function cqCheck(){if(cqBusy||!cfg||cfg.blank)return;prog.ach=prog.ach||{};const got=[];const cnt=cqMemo();
  for(const [id,f,n,d,k,t,xp] of CQ){if(prog.ach[id]||!cqOk(f)||cnt(k)<t)continue;got.push([id,n,xp]);}
  if(!got.length&&prog.cqT0)return;cqBusy=true;try{const tk=todayKey();let sum=0;
    // 1ª vez neste save: o que já estava cumprido entra como "antes" (figurinha colada, sem XP retroativo), como os marcos
    // da sequência (prog.shield.ms). O log antigo fica intacto. Daqui pra frente cada conquista nova paga o XP dela.
    // XP sem atributo: conta no nível geral, mas não sobe Foco sozinho (senão "Habilidade desbloqueada" pipoca no meio de outra janela).
    const first=!prog.cqT0;if(first)prog.cqT0=tk;
    for(const [id,n,xp] of got){if(first){prog.ach[id]="antes";continue;}prog.ach[id]=tk;sum+=xp;prog.log[tk]=(prog.log[tk]||[]).concat([{q:"ach:"+id,kind:"full",xp,bonus:0,t:new Date().toISOString()}]);}
    // silencioso: nada de aviso por cima das janelas do Sistema nem render extra. O XP aparece no próximo render e a
    // figurinha nova ganha o selo "NOVA" no álbum até a pessoa ver a página (prog.cqSeen).
    save();if(!first){try{cqAchUI();muAlbumUI();}catch(e){}if(sum&&typeof toast==="function")toast("🏆 "+(got.length>1?got.length+" conquistas novas":"Conquista: "+got[0][1])+" · +"+sum+" XP");}}finally{cqBusy=false;}}
function cqNew(id){const s=prog.cqSeen||{};return !!(prog.ach&&prog.ach[id]&&prog.ach[id]!=="antes"&&!s[id]&&CQ.some(c=>c[0]===id));}
// lista unificada para a tela: {id, f, n, d, xp, e, r, cur, tgt, on}
function cqAll(){prog.ach=prog.ach||{};const L=[];let base=[];const cnt=cqMemo();try{base=(typeof achList==="function"?achList():ACH)||[];}catch(e){base=[];}
  for(const a of base){const [id,n,d,xp]=a;
    const o=CQ_OLD[id]||["jorn","🏅",1],on=!!prog.ach[id],pn=CQ_OLDN[id];
    L.push({id,f:o[0],n,d,xp,e:o[1],r:o[2],cur:on?1:pn?cnt(pn[0]):0,tgt:pn?pn[1]:1,on});}
  for(const [id,f,n,d,k,t,xp,e,r] of CQ)if(cqOk(f))L.push({id,f,n,d,xp,e,r,cur:cnt(k),tgt:t,on:!!prog.ach[id]});
  for(const c of L){if(c.on)c.cur=Math.max(c.cur,c.tgt);c.cur=Math.min(c.cur,c.tgt);}
  return L;}
function cqEl(t,c,x){const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
function cqBar(cur,tgt,lbl){const b=cqEl("div","cqbar");b.setAttribute("role","progressbar");b.setAttribute("aria-label",lbl);b.setAttribute("aria-valuemin","0");b.setAttribute("aria-valuemax",String(tgt));b.setAttribute("aria-valuenow",String(cur));
  const i=cqEl("i");i.style.width=Math.round(100*cur/Math.max(1,tgt))+"%";b.append(i);return b;}
const CQ_RN=["","Comum","Rara","Épica","Lendária"];
// ---- painel Conquistas: roda o renderAch da base (no /comecar/ ele também chama renderRPG, applyCopy, check-in…) e depois
// troca só a lista e o contador (mesmo #achList/#achCount e classe .badge) ----
const cqRA0=renderAch;renderAch=function(){cqRA0.apply(this,arguments);cqAchUI();};
function cqAchUI(){const box=$("achList");if(!box)return;box.textContent="";const L=cqAll(),got=L.filter(c=>c.on).length;
  $("achCount").textContent=got+" / "+L.length;
  // perto de conquistar: as 3 mais próximas (meta de curto prazo, recompensa à vista)
  const near=L.filter(c=>!c.on).sort((a,b)=>b.cur/b.tgt-a.cur/a.tgt||a.tgt-b.tgt).slice(0,3);
  if(near.length){const nb=cqEl("div","cqnear");nb.append(cqEl("div","cqnh","🎯 Perto de conquistar"));
    for(const c of near){const r=cqEl("div","cqnr r"+c.r);const t=cqEl("div","cqnt");t.append(cqEl("span","cqne",c.e),cqEl("b",null,c.n),cqEl("span","sm mono cqnx",c.cur+"/"+c.tgt));
      r.append(t,cqEl("div","sm muted",c.d+" · +"+c.xp+" XP · figurinha "+CQ_RN[c.r]),cqBar(c.cur,c.tgt,c.n));nb.append(r);}box.append(nb);}
  for(const [f,fn,fi] of CQ_F){const G=L.filter(c=>c.f===f);if(!G.length)continue;const gg=G.filter(c=>c.on).length;
    const d=cqEl("details","cqfx"+(gg===G.length?" full":""));d.dataset.f=f;const sm=cqEl("summary");sm.append(cqEl("span",null,fi+" "+fn),cqEl("span","sm mono",gg+"/"+G.length));d.append(sm);
    const g=cqEl("div","ach cqgrid");for(const c of G){const b=cqEl("div","badge r"+c.r+(c.on?" on":""));const h=cqEl("b");h.textContent=(c.on?c.e+" ":"🔒 ")+c.n+(c.on&&cqNew(c.id)?" · NOVA":"");
      b.append(h,document.createTextNode(c.d+" · +"+c.xp+" XP"));if(!c.on&&c.tgt>1)b.append(cqBar(c.cur,c.tgt,c.n),cqEl("span","sm mono cqbn",c.cur+"/"+c.tgt));g.append(b);}
    d.append(g);box.append(d);}}
// ---- Álbum: páginas por faixa + Diário (figurinhas coladas à mão) ----
let cqPg="",cqScr=0;
function cqPageGive(f,n){try{if(typeof orGive==="function")return orGive("alb:"+f,CQ_PAGE,"Página do álbum: "+n);}catch(e){}return 0;}
function cqAlbumScan(L){for(const [f,fn] of CQ_F){const G=L.filter(c=>c.f===f);if(G.length&&G.every(c=>c.on))cqPageGive(f,fn);}}
muAlbumUI=function(){let p=$("muAlbum");const anchor=$("bxCol")||$("avPanel")||document.querySelector('.wrap>section[data-tab="prog"]');if(!anchor)return;
  if(!p){p=cqEl("section","panel mualb");p.id="muAlbum";p.dataset.tab="prog";anchor.after(p);}
  if(!cfg||cfg.blank){p.hidden=true;return;}p.hidden=false;
  const L=cqAll(),got=L.filter(c=>c.on).length;let paid={};try{paid=orX().got;}catch(e){}
  const was=p.classList.contains("closed");
  (typeof bxHead==="function"?bxHead:(p,t,m)=>{p.textContent="";const hd=cqEl("div","qhead");hd.append(cqEl("h2",null,t),cqEl("span","sm mono",m));p.append(hd);})(p,"⭐ Álbum de figurinhas",got+"/"+L.length+((()=>{const n=L.filter(c=>c.on&&cqNew(c.id)).length;return n?" · "+n+" nova"+(n>1?"s":""):"";})()));
  p.append(cqEl("div","sm muted cqai","Cada conquista cola uma figurinha. Complete uma página e ganhe +"+CQ_PAGE+" 🪙 de Ouro (uma vez por página)."));
  const pages=CQ_F.filter(([f])=>L.some(c=>c.f===f));const s=typeof muSt==="function"?muSt():{stk:{}};const dd=Object.keys(s.stk||{}).sort().reverse().filter(d=>(s.stk[d]||[]).length);
  if(!cqPg||(cqPg!=="diario"&&!pages.some(x=>x[0]===cqPg))){const pf=pages.find(([f])=>L.some(c=>c.f===f&&c.on&&cqNew(c.id)))||pages.find(([f])=>{const G=L.filter(c=>c.f===f);return G.some(c=>c.on)&&!G.every(c=>c.on);})||pages.find(([f])=>!L.filter(c=>c.f===f).every(c=>c.on))||pages[0];cqPg=pf?pf[0]:"diario";}
  const nav=cqEl("div","cqpgs");nav.setAttribute("role","group");nav.setAttribute("aria-label","Páginas do álbum");
  const chip=(id,lb,full)=>{const nw=id!=="diario"&&L.some(c=>c.f===id&&c.on&&cqNew(c.id));const b=cqEl("button","cqpg"+(cqPg===id?" on":"")+(full?" full":"")+(nw?" nw":""),lb+(nw?" •":""));b.type="button";b.setAttribute("aria-pressed",cqPg===id?"true":"false");b.addEventListener("click",()=>{cqPg=id;cqScr=1;muAlbumUI();const n=$("muAlbum")&&$("muAlbum").querySelector(".cqpg.on");if(n)try{n.focus({preventScroll:true});}catch(e){}});return b;};
  for(const [f,fn,fi] of pages){const G=L.filter(c=>c.f===f),g=G.filter(c=>c.on).length;nav.append(chip(f,fi+" "+fn+" "+g+"/"+G.length,g===G.length));}
  nav.append(chip("diario","📔 Diário",false));p.append(nav);if(cqScr){cqScr=0;setTimeout(()=>{const o=nav.querySelector(".cqpg.on");if(o&&nav.scrollWidth>nav.clientWidth)nav.scrollLeft=Math.max(0,o.offsetLeft-nav.offsetLeft-12);},0);}
  if(cqPg==="diario"){const box=cqEl("div","cqdiary");box.append(cqEl("h3","cqph","📔 Diário · figurinhas que você colou"));
    if(!dd.length)box.append(cqEl("div","sm muted","Concluiu uma tarefa? Toque em « ⭐ Colar figurinha » e ela entra aqui como prova. Fica só no seu aparelho."));
    for(const d of dd.slice(0,14)){const row=cqEl("div","muday");const [y,mo,da]=d.split("-");row.append(cqEl("span","mudd",da+"/"+mo));
      const g=cqEl("div","mudg");for(const x of s.stk[d]){const t=cqEl("span","mut",x.e);t.title=x.q;t.setAttribute("aria-label",x.e+" "+x.q);g.append(t);}row.append(g);box.append(row);}
    p.append(box);}
  else{const pg=CQ_F.find(x=>x[0]===cqPg),G=L.filter(c=>c.f===cqPg),g=G.filter(c=>c.on).length,full=g===G.length;
    const pw=cqEl("div","cqpage"+(full?" full":""));pw.append(cqEl("h3","cqph",pg[2]+" "+pg[1]+" · "+g+"/"+G.length));
    const grid=cqEl("div","cqslots");for(const c of G){const sl=cqEl("div","cqslot r"+c.r+(c.on?" on":""));sl.setAttribute("role","img");
      sl.setAttribute("aria-label",c.on?"Figurinha "+CQ_RN[c.r]+": "+c.n:"Vazia: "+c.n+". "+c.d+". Progresso "+c.cur+" de "+c.tgt);
      sl.append(cqEl("span","cqse",c.e),cqEl("span","cqsn",c.on?c.n:"???"),cqEl("span","cqsr",c.on?CQ_RN[c.r]:c.tgt>1?c.cur+"/"+c.tgt:c.d));if(c.on&&cqNew(c.id)){sl.classList.add("nova");sl.append(cqEl("span","cqnew","NOVA"));}grid.append(sl);}
    pw.append(grid);pw.append(cqEl("div","sm cqprize"+(full?" ok":""),full?(paid["alb:"+cqPg]?"✓ Página completa · +"+CQ_PAGE+" 🪙 já entrou":"✓ Página completa · o Ouro entra quando houver espaço no teto de hoje"):"Complete a página: +"+CQ_PAGE+" 🪙 de Ouro"));
    p.append(pw);
    // visto: só quando o álbum está aberto na tela (a figurinha "NOVA" perde o selo no próximo render)
    if(document.body.dataset.tab==="prog"&&p.classList.contains("open")){const sn=prog.cqSeen=prog.cqSeen&&typeof prog.cqSeen==="object"?prog.cqSeen:{};let ch=0;for(const c of G)if(c.on&&!sn[c.id]&&CQ.some(x=>x[0]===c.id)){sn[c.id]=1;ch=1;}if(ch)setTimeout(()=>{try{save();}catch(e){}},0);}}
  if(was)p.classList.add("closed");};
// prêmio das páginas: confere a cada render (orGive ignora chave já paga)
// depois do render, fora da pilha dele: conquistas novas em lote e prêmio das páginas completas
let cqT=null;{const _r=render;render=function(){_r.apply(this,arguments);if(cqBusy)return;clearTimeout(cqT);cqT=setTimeout(cqTick,700);};}
// Não solta conquista nova (com XP) durante o Modo Zen ou a subida de nível: a XP nova pode abrir "Habilidade
// desbloqueada" por cima e esconder o que o jogador está vendo. Tenta de novo depois.
function cqBusyUI(){if(!prog||!prog.cqT0)return false;const vis=e=>!!e&&!e.hidden&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=="hidden";return vis(document.getElementById("secZen"))||vis(document.getElementById("levelup"));}
function cqTick(){if(cqBusyUI()){clearTimeout(cqT);cqT=setTimeout(cqTick,1500);return;}try{cqCheck();}catch(e){}try{if(typeof orReady==="function"&&orReady())cqAlbumScan(cqAll());}catch(e){}}
