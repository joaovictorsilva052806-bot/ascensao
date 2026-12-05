// ---------- Quebrar correntes: largar um hábito, um dia de cada vez (v2, com base em evidência, 05/12/2026) ----------
// Check-in diário "Fiquei limpo hoje": +XP na hora e um bônus que cresce com a sequência (vai para o "cofre"); marcos pagam o cofre.
// v2: toda afirmação de saúde tem fonte (CH_SRC) e aparece numerada [n] na janela "Por que vale". O app NÃO é médico e NÃO indica remédio.
// Recaída = dado, não sentença (modelo de prevenção de recaída de Marlatt): sequência volta, mas recorde, total de dias limpos e cofre ficam.
// Fissura: janela de 5 min com respiração guiada. Plano se-então (até 3 por corrente). Contador de dinheiro e tempo (o próprio jogador informa).
// Substâncias, apostas e pornografia só aparecem para adulto (chList). Tudo fica no celular. Só mexe em prog.chains = [{...}].
const CH_MAX=3,CH_DAY=5,CH_MS=[3,7,14,30,60,90,180,365],CH_URGE_XP=2,CH_URGE_MAX=3,CH_PLAN_MAX=3;
const CH_LIST=[
  {h:"tela",n:"Menos tempo de tela",ic:"📵",age:"all"},{h:"redes",n:"Rolar redes sociais sem parar",ic:"📱",age:"all"},
  {h:"doce",n:"Doces e refrigerante",ic:"🍬",age:"all"},{h:"jogo",n:"Jogar além da conta",ic:"🎮",age:"all"},
  {h:"adiar",n:"Deixar tudo para depois",ic:"⏳",age:"teen"},{h:"unha",n:"Roer unha",ic:"✋",age:"teen"},
  {h:"cigarro",n:"Cigarro ou vape",ic:"🚭",age:"adult",apoio:1},{h:"alcool",n:"Álcool",ic:"🚫",age:"adult",apoio:1},
  {h:"aposta",n:"Apostas",ic:"🎲",age:"adult",apoio:1},{h:"porno",n:"Pornografia",ic:"🔞",age:"adult",apoio:1},{h:"outro",n:"Outro hábito",ic:"⛓️",age:"adult"}];
// Fontes (conferidas em 05/12/2026). Texto curto + link oficial.
const CH_SRC={
  oms:["OMS · Benefícios de parar de fumar","https://www.who.int/news-room/q-a-detail/health-benefits-of-smoking-cessation"],
  nhs:["NHS (Reino Unido) · Gatilhos e fissuras ao parar de fumar","https://www.nhs.uk/better-health/quit-smoking/staying-smoke-free/understand-your-smoking-triggers-and-cravings/"],
  sus:["Ministério da Saúde · Tratamento do tabagismo no SUS (2026)","https://agenciagov.ebc.com.br/noticias/202605/mais-de-2-5-milhoes-de-brasileiros-buscaram-tratamento-para-parar-de-fumar-no-sus-em-2025"],
  coch:["Cochrane 2021 · Apoio comportamental para parar de fumar (CD013229)","https://www.cochrane.org/CD013229/TOBACCO_does-behavioural-support-help-people-stop-smoking"],
  plano:["McWilliams et al. 2019 · Metanálise de planos se-então para parar de fumar (Health Psychology)","https://doi.org/10.1037/hea0000768"],
  gs:["Gollwitzer & Sheeran 2006 · Metanálise de planos se-então (94 estudos)","https://doi.org/10.1016/S0065-2601(06)38002-1"],
  marlatt:["Larimer, Palmer & Marlatt 1999 · Prevenção de recaída (NIAAA)","https://pubmed.ncbi.nlm.nih.gov/10890810/"],
  anvisa:["Anvisa · RDC 855/2024 mantém a proibição do cigarro eletrônico","https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2024/anvisa-atualiza-regulacao-de-cigarro-eletronico-e-mantem-proibicao"],
  omsalc:["OMS Europa 2023 · Nenhum nível de álcool é seguro para a saúde","https://www.who.int/europe/news/item/04-01-2023-no-level-of-alcohol-consumption-is-safe-for-our-health"],
  abst:["MedlinePlus (NIH) · Abstinência de álcool","https://medlineplus.gov/ency/article/000764.htm"],
  autoex:["Governo Federal · Plataforma Centralizada de Autoexclusão de apostas","https://www.gov.br/pt-br/servicos/plataforma-centralizada-de-autoexclusao-apostas"],
  cid:["OMS · CID-11 6C72, transtorno do comportamento sexual compulsivo","https://icd.who.int/browse/2024-01/mms/en#1630268048"]};
// Linha do tempo da OMS para quem para de fumar cigarro (média populacional, não é diagnóstico). d = dias desde o último cigarro.
const CH_TL=[[0,"20 min","a frequência cardíaca e a pressão caem"],[0.5,"12 horas","o monóxido de carbono no sangue volta ao normal"],
  [14,"2 a 12 semanas","a circulação melhora e a função do pulmão aumenta"],[30,"1 a 9 meses","tosse e falta de ar diminuem"],
  [365,"1 ano","o risco de doença coronariana cai para cerca da metade do de quem fuma"],[1825,"5 a 15 anos","o risco de AVC fica igual ao de quem não fuma"],
  [3650,"10 anos","o risco de câncer de pulmão cai para cerca da metade"],[5475,"15 anos","o risco de doença coronariana fica igual ao de quem não fuma"]];
// O que cada corrente mostra em "Por que vale": [texto, fonte]. Só o que a fonte diz.
const CH_FACTS={
  cigarro:[["A fissura costuma durar só alguns minutos. Segurar esses minutos é o jogo.","nhs"],
    ["Gatilhos comuns: café, depois de comer, estresse, tédio, álcool e ver alguém fumando. Saber os seus ajuda a planejar.","nhs"],
    ["Aconselhamento deixa as chances de ficar 6 meses ou mais sem fumar cerca de 1,4 vez maiores do que quase nenhum apoio (evidência de alta certeza).","coch"],
    ["Plano se-então: em 12 estudos, quem fez o plano parou mais (10,7% contra 4,9%).","plano"],
    ["O SUS trata de graça na UBS: acompanhamento em grupo ou individual, que pode incluir medicamento, sempre com avaliação do profissional.","sus"],
    ["Vape: a Anvisa proíbe fabricar, importar, vender e fazer propaganda de cigarro eletrônico no Brasil (RDC 855/2024).","anvisa"]],
  alcool:[["Para a OMS, não existe quantidade de álcool sem efeito na saúde: o risco começa na primeira dose.","omsalc"],
    ["Atenção: quem bebe muito todo dia pode ter abstinência perigosa ao parar de vez. Procure a UBS ou o CAPS AD antes. Convulsão, confusão forte ou alucinação: SAMU 192.","abst"],
    ["Um deslize não precisa virar recaída: a culpa depois do deslize é o que mais empurra de volta. Trate como dado.","marlatt"],
    ["Planos se-então (\"se X, então eu faço Y\") tiveram efeito médio a grande no cumprimento de metas, em 94 estudos.","gs"]],
  aposta:[["Você pode bloquear seu CPF em todos os sites de aposta autorizados de uma vez, pelo gov.br (de 1 a 12 meses ou por tempo indeterminado).","autoex"],
    ["Um deslize não precisa virar recaída: a culpa depois do deslize é o que mais empurra de volta. Trate como dado.","marlatt"],
    ["Planos se-então (\"se X, então eu faço Y\") tiveram efeito médio a grande no cumprimento de metas, em 94 estudos.","gs"]],
  porno:[["A OMS classifica a perda de controle persistente sobre o comportamento sexual, com sofrimento ou prejuízo, como condição de saúde (CID-11 6C72). Querer mudar é legítimo.","cid"],
    ["Um deslize não precisa virar recaída: a culpa depois do deslize é o que mais empurra de volta. Trate como dado.","marlatt"],
    ["Planos se-então (\"se X, então eu faço Y\") tiveram efeito médio a grande no cumprimento de metas, em 94 estudos.","gs"]],
  _:[["Planos se-então (\"se X, então eu faço Y\") tiveram efeito médio a grande no cumprimento de metas, em 94 estudos.","gs"],
    ["Um deslize não precisa virar recaída: a culpa depois do deslize é o que mais empurra de volta. Trate como dado.","marlatt"]]};
// Onde pedir ajuda (serviços públicos e gratuitos). [texto, link]
const CH_HELP={
  cigarro:[["📞 Disque Saúde 136 (gratuito)","tel:136"],["🏥 UBS perto de casa: tratamento gratuito para parar de fumar","https://agenciagov.ebc.com.br/noticias/202605/mais-de-2-5-milhoes-de-brasileiros-buscaram-tratamento-para-parar-de-fumar-no-sus-em-2025"]],
  alcool:[["📞 Disque Saúde 136 (gratuito)","tel:136"],["🏥 CAPS AD ou UBS: atendimento gratuito para álcool e outras drogas",""],["🚑 Emergência: SAMU 192","tel:192"]],
  aposta:[["🔒 Bloquear meu CPF nas bets (gov.br)","https://www.gov.br/pt-br/servicos/plataforma-centralizada-de-autoexclusao-apostas"],["🏥 CAPS ou UBS: atendimento gratuito",""]],
  porno:[["🏥 UBS ou CAPS: atendimento gratuito em saúde mental",""]],
  _:[]};
const CH_CVV=["💬 Se a cabeça pesar: CVV 188, 24 h, gratuito","tel:188"];
const CH_TRIG=["Estresse","Tédio","Ansiedade","Tristeza","Solidão","Comemoração","Gente usando perto","Bebida","Depois de comer","Celular na mão","Cansaço","Outro"];
const CH_THEN={cigarro:["beber um copo d'água","sair andando 5 min","fazer a respiração de 5 min","escovar os dentes","mandar mensagem pra alguém"],
  alcool:["pedir um refri ou água com gás","sair andando 5 min","fazer a respiração de 5 min","ligar pra alguém","ir embora mais cedo"],
  aposta:["deixar o celular em outro cômodo","fazer a respiração de 5 min","sair andando 5 min","mandar mensagem pra alguém"],
  _:["deixar o celular em outro cômodo","fazer a respiração de 5 min","sair andando 5 min","beber um copo d'água","fazer 10 polichinelos"]};
function chList(){let a=typeof ageNow==="function"?ageNow():"";if(!a&&typeof AGE_UNK_MINOR!=="undefined"&&AGE_UNK_MINOR)a="teen";return CH_LIST.filter(x=>x.age==="all"||(x.age==="teen"&&a!=="kid")||(x.age==="adult"&&a!=="kid"&&a!=="teen"));}
function chSt(){if(!Array.isArray(prog.chains))prog.chains=[];for(const c of prog.chains){if(c.tot==null)c.tot=Math.max(c.best||0,c.run||0);if(!Array.isArray(c.plans))c.plans=[];if(!c.trig||typeof c.trig!=="object")c.trig={};}return prog.chains;}
const chDk=d=>dkey(d||new Date());
function chYest(){const d=new Date();d.setDate(d.getDate()-1);return chDk(d);}
// sequência atual: dias seguidos com check-in até hoje ou ontem
function chRun(c){if(!c.last)return 0;if(c.last!==chDk()&&c.last!==chYest())return 0;return c.run||0;}
function chBonus(run){return Math.min(20,run*2);}
function chNext(run){return CH_MS.find(m=>m>run)||null;}
function chEl(t,cl,x){const e=document.createElement(t);if(cl)e.className=cl;if(x!=null)e.textContent=x;return e;}
const chDd=n=>n+(n===1?" dia":" dias");
const chFacts=h=>CH_FACTS[h]||CH_FACTS._,chHelp=h=>(CH_HELP[h]||CH_HELP._).concat([CH_CVV]),chThen=h=>CH_THEN[h]||CH_THEN._;
function chMoney(v){return "R$ "+(Math.round(v*100)/100).toLocaleString("pt-BR",{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2});}
function chHours(min){return min<60?min+" min":(Math.round(min/6)/10).toLocaleString("pt-BR")+" h";}
function chCheck(c){const tk=chDk();if(c.last===tk||c.rday===tk)return;const run=chRun(c)+1;c.run=run;c.last=tk;c.best=Math.max(c.best||0,run);c.tot=(c.tot||0)+1;
  const b=chBonus(run);c.bank=(c.bank||0)+b;let pay=0,ms=null;if(CH_MS.includes(run)){pay=c.bank;c.bank=0;ms=run;}
  save();addXP({q:"ch:"+c.id+":"+tk,kind:"chain",xp:CH_DAY+pay,stat:"mente",bonus:0,t:new Date().toISOString()},"Corrente: dia "+run+" (+"+(CH_DAY+pay)+" XP)");
  try{haptic([12,30,12]);}catch(e){}try{if(typeof sendRank==="function")sendRank("corrente",true);}catch(e){}
  if(ms)sysPop("CORRENTE",ms+" dias: um elo quebrado","\""+c.n+"\": "+ms+" dias seguidos. O cofre abriu: +"+pay+" XP. Próximo marco: "+(chNext(run)||"você decide")+" dias.",null,"Continuar");
  chUI();}
// ---- janela (mesma base visual do Modo Sistema: .smsheet/.smcard) ----
let chBack=null,chBackK=null; // foco volta ao botão que abriu (chave data-chf sobrevive ao redesenho do painel)
function chSheet(tag,label){let m=$("chSheet");if(!m){m=chEl("div","smsheet chsheet");m.id="chSheet";m.setAttribute("role","dialog");m.setAttribute("aria-modal","true");document.body.append(m);}
  chUrgeStop();m.setAttribute("aria-label",label||"Quebrar correntes");{const a=document.activeElement;if(!a||!m.contains(a)){chBack=a;chBackK=a&&a.dataset?a.dataset.chf||null:null;}}m.textContent="";m.hidden=false;const c=chEl("div","smcard");m.append(c);c.append(chEl("div","smtag","[ SISTEMA ] "+tag));
  const x=chEl("button","smx","✕");x.type="button";x.setAttribute("aria-label","Fechar");x.onclick=chClose;m.append(x);setTimeout(()=>{try{x.focus();}catch(e){}},40);return c;}
function chClose(){chUrgeStop();const m=$("chSheet");if(m)m.hidden=true;chUI();try{let t=chBack&&chBack.isConnected?chBack:null;if(!t&&chBackK)t=document.querySelector('#chPanel [data-chf="'+chBackK+'"]');if(t)t.focus();}catch(e){}}
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&$("chSheet")&&!$("chSheet").hidden)chClose();});
function chLink(txt,url){if(!url)return chEl("span",null,txt);const a=chEl("a",null,txt);a.href=url;if(!/^tel:/.test(url)){a.target="_blank";a.rel="noopener";}return a;}
function chRefs(c,keys){const box=chEl("ol","chrefs");for(const k of keys){const s=CH_SRC[k];const li=chEl("li");li.id="chref-"+k;li.append(chLink(s[0],s[1]));box.append(li);}c.append(chEl("div","smlbl","FONTES (conferidas em 05/12/2026)"),box);}
function chFactList(list,keys){const ul=chEl("ul","chfacts");for(const [t,k] of list){if(!keys.includes(k))keys.push(k);const li=chEl("li",null,t+" ");li.append(chEl("sup","chsup","["+(keys.indexOf(k)+1)+"]"));ul.append(li);}return ul;}
// "Por que vale": linha do tempo (só cigarro), fatos com fonte, ajuda gratuita
function chWhy(c){const card=chSheet("POR QUE VALE","Por que vale largar: "+c.n),keys=[];card.append(chEl("h3","smh",c.ic+" "+c.n));
  if(c.h==="cigarro"){const run=chRun(c);card.append(chEl("div","smlbl","O QUE MELHORA NO CORPO (OMS)"));
    const ul=chEl("ul","chtl");let nextDone=false;for(const [d,when,what] of CH_TL){const ok=run>=1&&run>=d;const li=chEl("li",ok?"on":(!nextDone?"next":""));if(!ok)nextDone=true;
      li.append(chEl("b",null,(ok?"✓ ":"")+when),chEl("span",null," "+what));ul.append(li);}keys.push("oms");
    const nt=chEl("p","sm muted","Média de quem parou de fumar cigarro, contada do último cigarro; aqui contamos pela sua sequência atual. Não é diagnóstico. Para vape ainda não há linha do tempo oficial equivalente. ");nt.append(chEl("sup","chsup","[1]"));card.append(ul,nt);}
  card.append(chEl("div","smlbl","O QUE A EVIDÊNCIA DIZ"),chFactList(chFacts(c.h),keys));
  const help=chHelp(c.h);if(help.length){card.append(chEl("div","smlbl","AJUDA GRATUITA"));const hl=chEl("div","chhelp");for(const [t,u] of help)hl.append(chLink(t,u));card.append(hl);}
  card.append(chEl("p","sm muted","O Ascension não é médico e não indica remédio. Remédio só com avaliação de um profissional de saúde."));chRefs(card,keys);
  const ok=chEl("button","go smgo","Entendi");ok.type="button";ok.onclick=chClose;card.append(ok);}
// Fissura agora: 5 min, respiração lenta guiada (5 s inspira, 5 s solta). Venceu: +2 XP (até 3 por dia).
let chUT=null;
function chUrgeStop(){if(chUT){clearInterval(chUT);chUT=null;}}
function chUrge(c){const card=chSheet("FISSURA AGORA","Fissura agora: "+c.n);const cig=c.h==="cigarro";
  card.append(chEl("h3","smh","Segura 5 minutos"));const p=chEl("p","sm",cig?"A fissura costuma durar só alguns minutos. Respire junto com o círculo até o relógio zerar. ":"A vontade sobe e desce. Respire junto com o círculo até o relógio zerar e use o seu plano.");
  if(cig)p.append(chLink("[NHS]",CH_SRC.nhs[1]));card.append(p);
  const orb=chEl("div","chorb out");orb.setAttribute("aria-hidden","true");setTimeout(()=>orb.classList.remove("out"),60);const say=chEl("div","chsay","Inspire…");say.setAttribute("aria-live","polite");const clk=chEl("div","smclock","5:00");card.append(orb,say,clk);
  if(c.plans&&c.plans.length){card.append(chEl("div","smlbl","SEU PLANO"));const ul=chEl("ul","chplans");for(const pl of c.plans)ul.append(chEl("li",null,"Se "+pl.se+", então "+pl.entao+"."));card.append(ul);}
  const end=Date.now()+5*60000;let ph=0;const tick=()=>{const left=Math.max(0,end-Date.now()),s=Math.ceil(left/1000);clk.textContent=Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
    const nph=Math.floor((300000-left)/5000)%2;if(nph!==ph){ph=nph;say.textContent=ph?"Solte devagar…":"Inspire…";orb.classList.toggle("out",!!ph);}
    if(!left){chUrgeStop();clk.classList.add("end");say.textContent="Passou o tempo. Como está?";}};chUT=setInterval(tick,250);tick();
  const row=chEl("div","smrow");const won=chEl("button","go","✓ Venci a fissura");won.type="button";won.onclick=()=>chUrgeWin(c);
  const still=chEl("button","ghost","Ainda tô com vontade");still.type="button";still.onclick=()=>{chUrgeStop();chWhy(c);};row.append(won,still);card.append(row);}
function chUrgeWin(c){chUrgeStop();const tk=chDk();c.urges=(c.urges||0)+1;if(c.ud!==tk){c.ud=tk;c.un=0;}c.un++;save();
  if(c.un<=CH_URGE_MAX)addXP({q:"chu:"+c.id+":"+tk+":"+c.un,kind:"chain",xp:CH_URGE_XP,stat:"mente",bonus:0,t:new Date().toISOString()},"Fissura vencida (+"+CH_URGE_XP+" XP)");
  else toast("Fissura vencida. Mais uma pra conta.");try{haptic([12,30,12]);}catch(e){}chClose();}
// Recaída: vira dado. Escolhe o gatilho (opcional). Sequência volta; recorde, total limpo e cofre ficam.
function chLapse(c){const card=chSheet("RECAÍDA","Registrar recaída: "+c.n);card.append(chEl("h3","smh","Recaída é dado, não sentença"));
  const p=chEl("p","sm","A culpa depois de um deslize é o que mais puxa de volta. Aqui nada se perde: seu recorde, seus dias limpos e o cofre ficam. Só a sequência recomeça. ");p.append(chLink("[Marlatt]",CH_SRC.marlatt[1]));card.append(p);
  card.append(chEl("div","smlbl","O QUE PUXOU? (OPCIONAL, FICA SÓ NO SEU CELULAR)"));const g=chEl("div","chpick");let pick="";
  for(const t of CH_TRIG){const b=chEl("button","chip",t);b.type="button";b.setAttribute("aria-pressed","false");b.onclick=()=>{pick=pick===t?"":t;for(const x of g.children)x.setAttribute("aria-pressed",String(x.textContent===pick));};g.append(b);}card.append(g);
  const ok=chEl("button","go smgo","Registrar e seguir");ok.type="button";ok.onclick=()=>{const tk=chDk();c.restarts=(c.restarts||0)+1;c.run=0;c.last=null;c.since=tk;c.rday=tk;
    if(pick){c.trig[pick]=(c.trig[pick]||0)+1;}c.lapses=(Array.isArray(c.lapses)?c.lapses:[]).concat([{d:tk,t:pick}]).slice(-20);save();
    const card2=chSheet("RECAÍDA","Recaída registrada");card2.append(chEl("h3","smh","Registrado. Amanhã é dia 1."),chEl("p","sm","Recorde: "+chDd(c.best||0)+" · Dias limpos no total: "+(c.tot||0)+" · Cofre: "+(c.bank||0)+" XP. Nada disso foi embora."));
    if(pick&&c.plans.length<CH_PLAN_MAX){card2.append(chEl("p","sm","Próximo passo que mais funciona: um plano para quando \""+pick.toLowerCase()+"\" aparecer de novo."));const pl=chEl("button","go smgo","Criar plano se-então");pl.type="button";pl.onclick=()=>chPlan(c,pick.toLowerCase());card2.append(pl);}
    const cl=chEl("button","ghost","Fechar");cl.type="button";cl.onclick=chClose;card2.append(cl);};
  const cx=chEl("button","link","Cancelar");cx.type="button";cx.onclick=chClose;card.append(ok,cx);}
// Plano se-então (até 3) + contador de dinheiro/tempo
function chPlan(c,preSe){const card=chSheet("PLANO SE-ENTÃO","Plano se-então: "+c.n);card.append(chEl("h3","smh","Se acontecer X, então eu faço Y"));
  const p=chEl("p","sm","Decidir antes o que fazer na hora da vontade aumenta a chance de cumprir. ");p.append(chLink(c.h==="cigarro"?"[McWilliams 2019]":"[Gollwitzer 2006]",CH_SRC[c.h==="cigarro"?"plano":"gs"][1]));card.append(p);
  if(c.plans.length){const ul=chEl("ul","chplans");c.plans.forEach((pl,i)=>{const li=chEl("li",null,"Se "+pl.se+", então "+pl.entao+". ");const rm=chEl("button","link","apagar");rm.type="button";rm.setAttribute("aria-label","Apagar plano "+(i+1));rm.onclick=()=>{c.plans.splice(i,1);save();chPlan(c);};li.append(rm);ul.append(li);});card.append(ul);}
  const r=chEl("div","chcost");
  const mo=chEl("input");mo.inputMode="decimal";mo.maxLength=8;mo.placeholder="R$ por dia";mo.setAttribute("aria-label","Reais por dia");if(c.cost)mo.value=String(c.cost).replace(".",",");
  const mi=chEl("input");mi.inputMode="numeric";mi.maxLength=4;mi.placeholder="min por dia";mi.setAttribute("aria-label","Minutos por dia");if(c.mins)mi.value=c.mins;
  const keepCost=()=>{c.cost=Math.min(10000,Math.max(0,parseFloat(String(mo.value).replace(",","."))||0));c.mins=Math.min(1440,Math.max(0,parseInt(mi.value,10)||0));};
  const sv=chEl("button","ghost","Salvar");sv.type="button";sv.onclick=()=>{keepCost();save();toast("Contador atualizado.");chUI();};

    const top=Object.entries(c.trig||{}).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0].toLowerCase());
  if(c.plans.length<CH_PLAN_MAX){const se=chEl("input");se.maxLength=40;se.placeholder="Se… (ex.: bater o estresse)";se.setAttribute("aria-label","Se");se.value=preSe||"";
    const en=chEl("input");en.maxLength=40;en.placeholder="então eu…";en.setAttribute("aria-label","Então");
    const sg=chEl("div","chpick");for(const t of (top.length?top:["bater o estresse","bater o tédio","depois de comer"])){const b=chEl("button","chip","se "+t);b.type="button";b.onclick=()=>{se.value=t;};sg.append(b);}
    const tg=chEl("div","chpick");for(const t of chThen(c.h)){const b=chEl("button","chip","então "+t);b.type="button";b.onclick=()=>{en.value=t;};tg.append(b);}
    const add=chEl("button","go","Salvar plano");add.type="button";add.onclick=()=>{const cl=v=>String(v||"").trim().replace(/[|<>]/g,"").slice(0,40);const s=cl(se.value),e=cl(en.value);if(!s||!e){toast("Preencha o \"se\" e o \"então\".");return;}
      c.plans.push({se:s,entao:e});keepCost();save();toast("Plano salvo. Ele aparece na hora da fissura.");chPlan(c);};
    card.append(se,sg,en,tg,add);}
  card.append(chEl("div","smlbl","QUANTO ISSO TE CUSTAVA (OPCIONAL)"));r.append(mo,mi,sv);card.append(r,chEl("p","sm muted","Conta só os dias limpos que você marcou."));
  const ok=chEl("button","ghost","Fechar");ok.type="button";ok.onclick=chClose;card.append(ok);}
function chAdd(item,custom){const L=chSt();if(L.length>=CH_MAX){toast("Até "+CH_MAX+" correntes ao mesmo tempo.");return;}
  const n=item.h==="outro"?String(custom||"").trim().replace(/[|<>]/g,"").slice(0,40):item.n;if(!n)return;
  if(L.some(c=>c.h===item.h&&item.h!=="outro")){toast("Essa corrente já está aqui.");return;}
  const c={id:Math.random().toString(36).slice(2,8),h:item.h,n,ic:item.ic,since:chDk(),run:0,best:0,bank:0,restarts:0,last:null,tot:0,plans:[],trig:{}};L.push(c);save();chOpen=false;chUI();
  toast("Corrente criada. Marque todo dia que conseguir.");if(item.h==="alcool")chWhy(c);}
let chOpen=false;
function chUI(){let p=$("chPanel");const anchor=$("quests")&&$("quests").closest("section");if(!anchor)return;
  if(!p){p=chEl("section","panel chn");p.id="chPanel";p.dataset.tab="hoje";anchor.after(p);}
  if(!cfg||cfg.blank){p.hidden=true;return;}p.hidden=false;p.textContent="";const L=chSt();
  const hd=chEl("div","qhead");hd.append(chEl("h2",null,"⛓️ Quebrar correntes"),chEl("span","xp",L.length?L.filter(c=>c.last===chDk()).length+"/"+L.length+" hoje":"um dia de cada vez"));p.append(hd);
  if(!L.length&&!chOpen){p.append(chEl("div","sm muted","Escolha um hábito que você quer largar. Cada dia limpo dá XP, a sequência enche um cofre que abre nos marcos, e uma recaída não apaga o que você já fez."));}
  for(const c of L){const run=chRun(c),done=c.last===chDk(),rd=c.rday===chDk(),nx=chNext(run);
    const card=chEl("div","chc"+(done?" done":""));const top=chEl("div","chtop");top.append(chEl("span","ic",c.ic||"⛓️"),chEl("b",null,c.n),chEl("span","chrun",chDd(run)));card.append(top);
    const links=chEl("div","chlinks");const pct=nx?Math.round(run/nx*100):100;for(let i=0;i<10;i++){const k=chEl("i",i<Math.round(pct/10)?"on":"");links.append(k);}card.append(links);
    card.append(chEl("div","sm muted",(nx?"Marco de "+nx+" dias: "+(nx-run===1?"falta ":"faltam ")+chDd(nx-run)+". ":"")+"Cofre: "+(c.bank||0)+" XP. Recorde: "+chDd(c.best||0)+". Limpo no total: "+chDd(c.tot||0)+"."));
    if(c.cost||c.mins){const parts=[];if(c.cost)parts.push(chMoney(c.cost*(c.tot||0))+" economizados");if(c.mins)parts.push(chHours(c.mins*(c.tot||0))+" de volta");card.append(chEl("div","chsave","💰 "+parts.join(" · ")));}
    const row=chEl("div","row chrow");const ok=chEl("button",done||rd?"ghost":"go",done?"✓ Limpo hoje":rd?"Recomeço hoje · dia 1 amanhã":"Fiquei limpo hoje · +"+CH_DAY+" XP");ok.type="button";ok.dataset.chf=c.id+":ok";ok.disabled=done||rd;ok.addEventListener("click",()=>chCheck(c));
    const ug=chEl("button","ghost churge","🌊 Fissura agora");ug.type="button";ug.dataset.chf=c.id+":ug";ug.addEventListener("click",()=>chUrge(c));row.append(ok,ug);card.append(row);
    const lk=chEl("div","chmore");const mk=(t,f,cl)=>{const b=chEl("button","link"+(cl?" "+cl:""),t);b.type="button";b.dataset.chf=c.id+":"+t.split(" ")[0];b.addEventListener("click",f);lk.append(b);};
    mk("Por que vale",()=>chWhy(c));mk("Plano se-então"+(c.plans.length?" ("+c.plans.length+")":""),()=>chPlan(c));mk("Tive uma recaída",()=>chLapse(c));
    mk("Remover",()=>{if(!confirm("Remover a corrente \""+c.n+"\"? O XP que você ganhou continua."))return;prog.chains=chSt().filter(x=>x!==c);save();chUI();},"chrm");card.append(lk);
    const help=chHelp(c.h);if(help.length>1||c.h==="cigarro"){const a=chEl("div","chapoio");a.append(help[0][1]?chLink(help[0][0],help[0][1]):chEl("span",null,help[0][0]));card.append(a);}
    p.append(card);}
  if(L.length<CH_MAX){if(!chOpen){const b=chEl("button","ghost",L.length?"+ Outra corrente":"Escolher um hábito");b.type="button";b.addEventListener("click",()=>{chOpen=true;chUI();});p.append(b);}
    else{const g=chEl("div","chpick");for(const x of chList()){if(L.some(c=>c.h===x.h&&x.h!=="outro"))continue;const b=chEl("button","chip",x.ic+" "+x.n);b.type="button";
        b.addEventListener("click",()=>{if(x.h!=="outro"){chAdd(x);return;}const r=chEl("div","add");const inp=chEl("input");inp.maxLength=40;inp.placeholder="Qual hábito?";inp.setAttribute("aria-label","Qual hábito você quer largar?");const s=chEl("button","go","Criar");s.type="button";s.addEventListener("click",()=>chAdd(x,inp.value));r.append(inp,s);g.after(r);inp.focus();});g.append(b);}
      const cx=chEl("button","link","Cancelar");cx.type="button";cx.addEventListener("click",()=>{chOpen=false;chUI();});p.append(g,cx);}}}
{const _r=render;render=function(){_r.apply(this,arguments);try{if(!$("chPanel")||!$("chPanel").contains(document.activeElement))chUI();}catch(e){}};}
setTimeout(()=>{try{chUI();}catch(e){}},0);
