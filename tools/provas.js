// ---------- Provas Lendárias (versão 1.2): 15 provas de desenho, estudo e corpo, 14+ (tools/provas.*) ----------
// Conteúdo: ORION (desenho), ATLAS (estudo) e ARES (corpo e hábito), anexo da EVA na #22 (29/11/2026, comentário 7257768104).
// Regras: 14+ (até 13 e "sem idade" no /comecar/ = some), custo zero, a prova nunca mostra rosto, corpo, documento ou endereço.
// O app NÃO recebe foto nem arquivo: a prova fica no aparelho do jogador e o app só marca o check. Nada aqui fala de dinheiro.
// Ouro 1 vez por prova (chave pv:<id>), valor pela dificuldade, igual nas 3 trilhas (calibrado com a Loja de 80 a 300 e o teto de 200/dia).
// Se o teto do dia não comporta o valor inteiro, a prova fica concluída e o Ouro entra inteiro no dia seguinte (nunca pela metade).
// Desenho: destrava em ordem, 1 por dia. Contagem por dias (estudo e corpo): no máximo 1 check-in por dia em cada prova; a rodada
// vence sem culpa e recomeça no próximo toque. Corpo: sem ranking, sem dado de saúde, "Senti dor, parei" conta o dia.
// Só ADICIONA prog.pv = {id:{s:{passo:dia}, f:dia, c:{dia:1|"d"}, r:dia de início da rodada}}. Nenhum campo antigo muda.
const PV_G={1:30,2:50,3:80,4:100,5:150};
const PV_TR={o:["✏️","Traço","desenho"],a:["📚","Saber","estudo"],r:["🔥","Corpo","físico e hábito"]};
const PV_DOR="Dia contado. Pare o que doeu e descanse. Procure um profissional de saúde se a dor continuar.";
const PV_ARES="⚠️ Leve água e, para caminhar, escolha um lugar movimentado e de dia.";
const PV_FOTO="📷 Foto só da folha (sem rosto, mão, documento ou endereço). Ela fica no seu aparelho: o app só marca o check.";
const PV_L=[
 // ⚪ Comum
 {id:"o_mao",tier:"c",ch:1,tr:"o",d:1,t:"✏️ Mão Firme",p:PV_FOTO,s:["Numa folha A4, desenhar 20 linhas paralelas à mão livre.","Na mesma folha, desenhar 10 círculos à mão livre.","Tirar a foto só da folha e guardar no seu aparelho."]},
 {id:"r_quarto",tier:"c",tr:"r",d:1,t:"🧹 Quarto organizado",p:"Foto opcional só do canto arrumado (sem rosto nem documento). Fica no seu aparelho.",
  s:["Escolher 1 canto do quarto: mesa, cama ou chão.","Guardar ou separar para doar 10 coisas fora do lugar.","Olhar o canto pronto e marcar. Foto, se quiser, só do canto."]},
 {id:"r_cama",tier:"c",tr:"r",d:1,t:"🛏️ Comandante da Manhã",n:7,w:7,k:1,unit:"manhã",p:"Toque em \"feito\" antes das 10h ou guarde uma foto só da cama arrumada.",how:"Arrumar a cama ao acordar por 7 dias.",btn:"✓ Arrumei hoje"},
 {id:"r_agua",tier:"c",tr:"r",d:1,t:"💧 Água em dia",n:5,w:7,k:1,unit:"dia",p:"Sem foto e sem número: o app só conta o dia.",how:"Deixar uma garrafa de água à vista e terminar ela até a noite, em 5 de 7 dias.",btn:"✓ Bebi a garrafa hoje"},
 {id:"o_ideia",tier:"c",tr:"o",d:1,t:"💡 Ideia em 1 min",p:"A folha fica com você. O app só marca o check.",
  s:["Pôr um cronômetro de 1 minuto.","Anotar 5 ideias para melhorar algo da sua casa, rua ou escola.","Circular a melhor e escrever 1 frase de como testar."]},
 // 🔵 Rara
 {id:"o_escala",tier:"r",ch:1,tr:"o",d:2,t:"📐 Escala Mestre",p:PV_FOTO+" Na folha: as 2 vistas, a escala \"1:5\" e 4 cotas.",s:["Escolher um objeto da casa e medir com régua ou trena (em cm).","Desenhar a vista de frente e a vista de topo em escala 1:5.","Escrever \"1:5\" e 4 cotas em cm. Foto só da folha."]},
 {id:"o_redes",tier:"r",tr:"o",d:2,t:"🪑 Redesenhe um objeto",p:PV_FOTO,
  s:["Escolher um objeto do dia a dia (copo, cadeira, mochila).","Desenhar como ele é hoje e anotar 1 problema dele.","Desenhar a sua versão melhorada. Foto só da folha."]},
 {id:"a_ensine",tier:"r",tr:"a",d:2,t:"🗣️ Ensine para Aprender",p:"Prova: um áudio só da sua voz ou as 3 perguntas anotadas. Fica no seu aparelho.",
  s:["Escolher um tema que você está estudando.","Explicar em 3 minutos para alguém leigo, sem ler.","Anotar as 3 perguntas que a pessoa fez (ou guardar o áudio)."]},
 {id:"a_resumo",tier:"r",tr:"a",d:2,t:"📄 Resumo de 1 página",p:"O resumo fica com você. O app só marca o check.",
  s:["Escolher 1 aula ou capítulo que você estudou esta semana.","Resumir em 1 página, com as suas palavras e sem copiar.","Fechar o material e explicar o resumo em voz alta em 1 minuto."]},
 {id:"r_passos",tier:"r",tr:"r",d:2,t:"🥾 Passos do Explorador",n:5,w:7,k:1,unit:"caminhada",dor:1,p:"Sem foto: o app só conta o dia.",how:"Caminhada de 20 min ao ar livre em 5 de 7 dias.",btn:"✓ Caminhei hoje"},
 // 🟣 Épica
 {id:"o_quarto",tier:"e",ch:1,tr:"o",d:3,t:"🏠 Quarto dos Sonhos",p:PV_FOTO,s:["Desenhar a planta de um quarto imaginário de 3 x 4 m em escala 1:50.","Colocar porta, janela e cama.","Colocar mais 2 móveis e tirar a foto só da folha."]},
 {id:"o_fuga",tier:"e",ch:1,tr:"o",d:4,t:"🌆 Ponto de Fuga",p:PV_FOTO+" As linhas-guia ficam visíveis.",s:["Marcar a linha do horizonte e 2 pontos de fuga.","Desenhar uma esquina inventada com 3 prédios, deixando as linhas-guia.","Desenhar 1 árvore e tirar a foto só da folha."]},
 {id:"a_memoria",tier:"e",tr:"a",d:3,t:"🧠 Maratona da Memória",n:5,w:7,k:1,unit:"sessão",p:"A prova é o seu caderno de erros: fica com você. O app só conta as sessões.",
  how:"Sessão de 25 min: estude, feche o material e teste-se sem olhar. Anote o que errou.",btn:"✓ Fiz 1 sessão hoje"},
 {id:"a_simulado",tier:"e",tr:"a",d:3,t:"📝 Simulado de Verdade",p:"A folha de respostas fica com você. O app só marca o check.",
  s:["Separar uma prova antiga inteira e o tempo oficial dela.","Fazer no tempo oficial, sem consulta.","Corrigir e explicar 3 erros com as suas palavras."]},
 {id:"r_forja",tier:"e",tr:"r",d:3,t:"⚒️ Forja de Ferro",n:3,w:7,k:1,unit:"treino",dor:1,p:"Sem foto: o app só conta o dia.",how:"3 treinos do Forja (10 min ou mais) em 7 dias.",btn:"✓ Treinei hoje"},
 {id:"r_noite",tier:"e",tr:"r",d:4,t:"🌙 Guardião da Noite",n:5,w:7,k:1,unit:"noite",p:"Sem horário e sem horas de sono: o app só conta a noite.",how:"Telas fora 30 min antes de dormir em 5 de 7 noites.",btn:"✓ Fiz ontem à noite"},
 // 🟡 Lendária
 {id:"o_2050",tier:"l",ch:1,tr:"o",d:5,t:"🏛️ Arquiteto de 2050",p:PV_FOTO,s:["Fazer o croqui de uma praça ou prédio público do futuro.","Desenhar a planta e a fachada.","Escrever 3 linhas sobre uma ideia sustentável do projeto. Foto só da folha."]},
 {id:"a_cert",tier:"l",tr:"a",d:4,t:"🎓 Certificado na Mão",p:"O certificado fica no seu aparelho. Serve o que mostra só nome, carga horária e data, sem CPF.",
  s:["Escolher 1 curso gratuito de 20 h ou mais (de escola, governo ou plataforma conhecida).","Assistir e fazer as atividades até o fim, no seu ritmo.","Baixar o certificado e conferir: nome, carga e data, sem CPF."]},
 {id:"a_portfolio",tier:"l",tr:"a",d:4,t:"📁 Portfólio Vivo",p:"O arquivo fica com você. Sem telefone, endereço ou documento no que for mostrar.",
  s:["Escolher 1 trabalho novo seu (da escola, da faculdade ou pessoal).","Descrever em 3 linhas: o problema, a ferramenta e o resultado.","Colocar no currículo ou no portfólio e salvar a versão nova."]},
 {id:"r_corrente",tier:"l",tr:"r",d:5,t:"⛓️ Corrente Inquebrável",n:5,w:7,k:3,unit:"dia",dor:1,p:"Sem foto: o app só conta o dia.",how:"21 dias com 1 ação física mínima. Cada semana aceita 2 folgas: 5 dias de ação em cada uma das 3 semanas.",btn:"✓ Fiz minha ação hoje"},
 {id:"a_cv",tier:"l",tr:"a",d:5,t:"🧾 Currículo v1",p:"O currículo fica com você. Sem CPF, endereço completo ou foto: só cidade e um contato, se quiser.",
  s:["Montar o currículo em 1 página: objetivo, formação, cursos e projetos.","Conferir: nada de CPF, endereço completo ou foto.","Pedir para 1 pessoa ler, fazer 1 ajuste e salvar em PDF."]}];
let pvOpenId=null;
function pvEl(t,c,x){const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
function pvName(T){return T.t.replace(/^\S+\s/,"");}
function pvDay(k,n){const [y,m,d]=String(k).split("-").map(Number);const x=new Date(y,m-1,d);x.setDate(x.getDate()+n);return dkey(x);}
function pvDiff(a,b){const p=k=>{const [y,m,d]=String(k).split("-").map(Number);return Date.UTC(y,m-1,d);};const n=Math.round((p(b)-p(a))/864e5);return isFinite(n)?n:0;}
// 14+: só faixas conhecidas (teen, young, adult, senior). Até 13 e faixa desconhecida não; sem idade só onde o app não trata "sem idade" como menor (raiz do JV).
function pvOn(){try{if(!(cfg&&!cfg.blank&&cfg.quests&&cfg.quests.length))return false;const a=typeof ageNow==="function"?ageNow():"";
  if(!a)return !(typeof AGE_UNK_MINOR!=="undefined"&&AGE_UNK_MINOR);return ["teen","young","adult","senior"].includes(a);}catch(e){return false;}}
function pvSt(){let r=prog.pv;if(!r||typeof r!=="object"||Array.isArray(r))r=prog.pv={};
  for(const T of PV_L){let x=r[T.id];if(!x||typeof x!=="object"||Array.isArray(x))x=r[T.id]={};
    if(T.s&&(!x.s||typeof x.s!=="object"||Array.isArray(x.s)))x.s={};if(T.n&&(!x.c||typeof x.c!=="object"||Array.isArray(x.c)))x.c={};}return r;}
// v2.0: Ouro pela raridade da escada (TP_TIER, tools/tasks.js), igual à Trilha Renda. PV_G fica só como referência da 1.2.
function pvG(T){return (TP_TIER[T.tier]||[0,PV_G[T.d]||30])[1];}
function pvStarted(T){const x=pvSt()[T.id];return !!(x.f||x.r||Object.keys(x.s||{}).length||Object.keys(x.c||{}).length);}
function pvLadder(){return ldCalc(PV_L,{done:pvDone,started:pvStarted});}
function pvPaid(T){try{return !!orX().got["pv:"+T.id];}catch(e){return false;}}
// paga inteiro ou deixa para amanhã (o orGive corta no teto do dia e gastaria a chave)
function pvPay(T){try{if(typeof orGive!=="function"||pvPaid(T))return 0;const cap=typeof OR_CAP!=="undefined"?OR_CAP:200;const x=orX();
  if(cap-(+x.d[todayKey()]||0)<pvG(T))return 0;return orGive("pv:"+T.id,pvG(T),"Prova "+pvName(T));}catch(e){return 0;}}
function pvRetry(){const r=pvSt();let g=0;for(const T of PV_L)if(r[T.id].f&&!pvPaid(T))g+=pvPay(T);return g;}
// ---- contagem por dias: k blocos de w dias a partir de r, cada um pede n check-ins ----
function pvBlocks(T,x){const out=[];if(!x.r)return out;for(let b=0;b<T.k;b++){const a=pvDay(x.r,b*T.w),z=pvDay(x.r,b*T.w+T.w-1);let c=0;for(const k in x.c)if(k>=a&&k<=z)c++;out.push({a,z,c});}return out;}
function pvBroken(T,x){if(!x.r||x.f)return false;const tk=todayKey();return pvBlocks(T,x).some(b=>b.z<tk&&b.c<T.n);}
function pvCnt(T,x){if(!x.r||pvBroken(T,x))return 0;return pvBlocks(T,x).reduce((s,b)=>s+Math.min(T.n,b.c),0);}
function pvTot(T){return T.n?T.n*T.k:T.s.length;}
function pvDone(T){return !!pvSt()[T.id].f;}
function pvProg(T){const x=pvSt()[T.id];if(x.f)return pvTot(T);return T.n?pvCnt(T,x):T.s.filter((s,i)=>x.s[i]).length;}
// desenho: em ordem, 1 por dia (a próxima abre no dia seguinte ao da anterior)
function pvLock(T){if(!T.ch)return "";const L=PV_L.filter(t=>t.ch),i=L.indexOf(T);if(i<=0)return "";const pv=pvSt()[L[i-1].id];
  if(!pv.f)return i===L.findIndex(t=>!pvSt()[t.id].f)+1?"Conclua "+pvName(L[i-1])+" para abrir.":"Abre depois da anterior.";if(pv.f>=todayKey())return "Abre amanhã: 1 prova de desenho por dia.";return "";}
function pvWin(T,g){const msg=(g?"+"+g+" 🪙 de Ouro. ":pvPaid(T)?"":"O teto de Ouro de hoje encheu: os "+pvG(T)+" 🪙 entram inteiros amanhã. ")+(T.ch&&T.id!=="o_2050"?"A próxima prova de desenho em escala abre amanhã.":"A prova fica com você: o app só marcou o check.");
  try{haptic([10,30,10]);}catch(e){}try{sysPop("PROVA LENDÁRIA CONCLUÍDA",pvName(T),msg,null,"Fechar");}catch(e){toast("✓ Prova concluída"+(g?" · +"+g+" 🪙":""));}}
function pvStep(T,i){if(pvLock(T))return;const lo=pvLadder();const x=pvSt()[T.id];if(x.s[i])delete x.s[i];else x.s[i]=todayKey();
  const all=T.s.every((s,k)=>x.s[k]);let fin=false;if(all&&!x.f){x.f=todayKey();fin=true;}else if(!all&&x.f&&!pvPaid(T))delete x.f;
  save();const g=fin?pvPay(T):0;if(fin){pvWin(T,g);const n=pvLadder();ldAnon("ouro",T,n);ldUp(lo,n);}pvOpenId=T.id;pvRefresh();}
function pvCheck(T,dor){const x=pvSt()[T.id],tk=todayKey();if(x.f||x.c[tk])return;const lo=pvLadder();
  if(!x.r||pvBroken(T,x)||pvDiff(x.r,tk)>=T.w*T.k)x.r=tk;x.c[tk]=dor?"d":1;
  const old=pvDay(tk,-60);for(const k in x.c)if(k<old)delete x.c[k];
  let fin=false;if(pvBlocks(T,x).every(b=>b.c>=T.n)){x.f=tk;fin=true;}save();
  if(dor){try{sysPop("SENTI DOR, PAREI",pvName(T),PV_DOR,null,"Entendi");}catch(e){toast(PV_DOR);}}
  const g=fin?pvPay(T):0;if(fin){pvWin(T,g);const n=pvLadder();ldAnon("ouro",T,n);ldUp(lo,n);}else if(!dor)toast("✓ "+pvName(T)+": "+pvCnt(T,x)+" de "+pvTot(T));pvOpenId=T.id;pvRefresh();}
function pvUndo(T){const x=pvSt()[T.id],tk=todayKey();if(x.f||!x.c[tk])return;delete x.c[tk];if(x.r===tk&&!Object.keys(x.c).some(k=>k>tk))delete x.r;save();pvOpenId=T.id;pvRefresh();}
function pvCard(T){const x=pvSt()[T.id],lk=pvLock(T),done=!!x.f,n=pvProg(T),tot=pvTot(T),tk=todayKey();
  if(lk){const d=pvEl("div","pvm pvseal t-"+T.tier);d.dataset.pv=T.id;d.setAttribute("role","img");d.setAttribute("aria-label","Prova selada: "+lk);
    d.append(pvEl("span","pvd tptier",ldName(T.tier)),pvEl("span","pvq","???"),pvEl("span","sm muted pvwhy",lk));return d;}
  const c=pvEl("details","pvm t-"+T.tier+(done?" ok":""));c.dataset.pv=T.id;c.open=pvOpenId===T.id;c.addEventListener("toggle",()=>{if(c.open)pvOpenId=T.id;else if(pvOpenId===T.id)pvOpenId=null;});
  const sm=pvEl("summary","pvt");const nm=pvEl("span","pvnm");nm.append(pvEl("span","pvd tptier",ldName(T.tier)+" · "+PV_TR[T.tr][0]+" "+PV_TR[T.tr][1]+" · "+pvG(T)+" 🪙"),pvEl("span",null,(done?"✓ ":"")+T.t));sm.append(nm,pvEl("span","sm mono",n+"/"+tot));c.append(sm);
  if(T.n){c.append(pvEl("p","pvhow",T.how));
    const bx=pvEl("div","pvdots");bx.setAttribute("role","img");bx.setAttribute("aria-label",n+" de "+tot+" "+T.unit+(tot>1?"s":""));
    for(let i=0;i<tot;i++)bx.append(pvEl("i",i<n?"on":null));c.append(bx);
    if(!done){const brk=pvBroken(T,x);
      if(x.r&&!brk){const dia=pvDiff(x.r,tk)+1,fim=T.w*T.k;c.append(pvEl("p","sm muted pvround","Dia "+Math.min(dia,fim)+" de "+fim+" da rodada."+(T.k>1?" Semana "+Math.min(T.k,Math.floor((dia-1)/T.w)+1)+": até 2 folgas não quebram a corrente.":"")));}
      if(brk)c.append(pvEl("p","sm muted pvround","A rodada passou. Sem problema: o próximo toque começa uma nova, do zero."));
      const row=pvEl("div","row pvrow");
      if(x.c[tk]){row.append(pvEl("span","sm pvok",x.c[tk]==="d"?"✓ Dia contado (senti dor, parei).":"✓ Hoje já contou. Volte amanhã."));
        const u=pvEl("button","ghost pvundo","Desfazer hoje");u.type="button";u.addEventListener("click",()=>pvUndo(T));row.append(u);}
      else{const b=pvEl("button","go pvgo",T.btn);b.type="button";b.addEventListener("click",()=>pvCheck(T,false));row.append(b);
        if(T.dor){const d=pvEl("button","ghost pvdor","Senti dor, parei");d.type="button";d.addEventListener("click",()=>pvCheck(T,true));row.append(d);}}
      c.append(row);}}
  else{const ol=pvEl("ol","pvsteps");T.s.forEach((s,i)=>{const li=pvEl("li");const b=pvEl("button",(x.s[i]?"ghost":"go")+" pvbtn",(x.s[i]?"✓ ":"")+s);b.type="button";b.dataset.i=i;
      b.setAttribute("aria-pressed",x.s[i]?"true":"false");b.addEventListener("click",()=>pvStep(T,i));li.append(b);ol.append(li);});c.append(ol);}
  c.append(pvEl("p","sm pvproof",T.p));
  c.append(pvEl("p","sm muted",done?(pvPaid(T)?"✓ Concluída. +"+pvG(T)+" 🪙 já entrou (uma vez só).":"✓ Concluída. Os "+pvG(T)+" 🪙 entram amanhã (teto do dia)."):"Ao concluir: +"+pvG(T)+" 🪙 de Ouro (uma vez só)."));
  return c;}
function pvSection(){const s=pvEl("div","pvsec");s.id="pvSec";const fd=PV_L.filter(pvDone).length;const o=pvLadder();try{ldUp({open:{}},o);}catch(e){}
  const hd=pvEl("div","pvhd");hd.append(pvEl("div","pvh","🪙 Trilha Ouro · Provas Lendárias"),pvEl("span","sm mono",fd+"/"+PV_L.length));s.append(hd);
  s.append(pvEl("p","sm muted pvintro","Desenho, estudo e corpo. Custo zero, sem dinheiro. Comece pelas Comuns: cada 2 feitas abrem a próxima raridade."));
  s.append(ldFloor(o,true));
  s.append(pvEl("p","sm pvwarn",PV_ARES+" Sem ranking: aqui é você contra você."));
  for(const t of LD_T){const sec=pvEl("div","ldtier t-"+t);sec.dataset.tier=t;sec.append(ldHead(t,o));const sg=pvEl("div","tpseals");let k=0;
    for(const T of PV_L.filter(x=>x.tier===t)){if(o.open[t]&&o.vis.has(T.id))sec.append(pvCard(T));else{sg.append(ldSeal(t,o.open[t]&&k===0,o.open[t]?"":"raridade fechada"));k++;}}
    if(sg.children.length){sec.append(pvEl("div","sm muted tpslh","🔒 "+sg.children.length+" selada"+(sg.children.length>1?"s":"")+(o.open[t]?" · cada prova feita aqui revela a próxima":" · abre com "+LD_NEED+" "+ldName(LD_T[LD_T.indexOf(t)-1],LD_NEED)+" feitas")));sec.append(sg);}
    s.append(sec);}
  s.append(pvEl("p","sm pvnote","Nenhuma prova mostra rosto, corpo, documento ou endereço. O app não recebe foto nem arquivo: a prova fica no seu aparelho e o app só marca o check."));
  return s;}
// 14 a 17 (ou 18+ ainda sem a trava liberada): a aba Lendárias mostra só as Provas, sem nada de dinheiro
function pvSolo(){const w=document.querySelector(".wrap");if(!w)return;let p=$("tpPanel");
  if(!p){p=pvEl("section","panel tppanel");p.id="tpPanel";p.dataset.tab="lenda";w.append(p);}
  p.hidden=false;p.textContent="";p.classList.add("pvsolo");const hd=pvEl("div","qhead");p.append(hd);
  const open=typeof tpMission==="function"?tpMission():true;
  if(!open){p.classList.add("tplock");hd.append(pvEl("h2",null,"⚔️ Provas Lendárias"),pvEl("span","sm mono","🔒"));
    const v=pvEl("div","tpvault");v.append(pvEl("div","tpsig","🔒"),pvEl("p","tpq","O Sistema guarda "+PV_L.length+" provas lendárias."),pvEl("p","sm muted","Só se revelam para quem já provou constância."));
    const ul=pvEl("ul","tpreq");ul.append(pvEl("li","ok","✓ 14+ confirmado"),pvEl("li",null,"○ Conclua 1 missão de hoje (um desafio relâmpago já vale)"));v.append(ul);
    const go=pvEl("button","go","Ir para as missões de hoje");go.type="button";go.addEventListener("click",()=>goTab("hoje"));v.append(go);p.append(v);return;}
  p.classList.remove("tplock");try{ldMig();}catch(e){}hd.append(pvEl("h2",null,"⚔️ Provas Lendárias"),pvEl("span","sm mono",PV_L.filter(pvDone).length+"/"+PV_L.length));
  p.append(ldFlame());const s=pvSection();s.querySelector(".pvhd").remove();p.append(s);}
function pvMount(){const p=$("tpPanel");
  if(typeof tpOn==="function"&&tpOn()){if(p)p.classList.remove("pvsolo");const o=$("pvSec");if(o)o.remove();if(!p||p.hidden||p.classList.contains("tplock")||tpTrail!=="ouro")return;
    const s=pvSection(),nt=p.querySelector(".tpnote");if(nt)p.insertBefore(s,nt);else p.append(s);return;}
  if(pvOn())pvSolo();else if(p&&p.classList.contains("pvsolo"))p.hidden=true;}
// redesenha só a seção (rápido); no painel 14-17 refaz o painel
function pvRefresh(){try{if(typeof tpOn==="function"&&tpOn()){const o=$("pvSec");if(o){const s=pvSection();o.replaceWith(s);const c=pvOpenId&&s.querySelector('[data-pv="'+pvOpenId+'"]');if(c)try{(c.querySelector(".pvgo,.pvbtn.go,.pvundo")||c).focus({preventScroll:true});}catch(e){}return;}}pvMount();}catch(e){}}
{const _tr=tpRender;tpRender=function(){_tr.apply(this,arguments);try{pvRetry();}catch(e){}try{pvMount();}catch(e){}};}
