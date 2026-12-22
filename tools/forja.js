// ---------- Forja: treino em casa, sem equipamento, que evolui sozinho (tools/forja.*) ----------
// Escada de 5 níveis por movimento + dupla progressão (8 a 12 repetições; core 20 a 45 s), mínimo viável de 10 min
// e quests opcionais dos 4 pilares (Alimentação, Rotina, Exercício, Sono). Nada sai do aparelho.
// Só ADICIONA dados: prog.forja = {lv, last, ses, ok, dias, pil, pt, cur, wk, temp}. Nenhum campo antigo muda.
// XP: "forja:<AAAA-MM-DD>" (1 treino com XP por dia), "forja:lv:<mov>:<n>" (subida, uma vez por nível),
// "forja:sem:<segunda>" (3 treinos na semana), "forja:volta:<dia>" (voltou depois de faltar, 1x/semana; spec ARES 07/12).
// Semanas seguidas com coringa (spec ARES 07/12): prog.forja.wk = {n, cor, usado:{<segunda>:1}} é recalculado de f.ses. Base: Schoenfeld 2017, Kikuchi & Nakazato 2017, Refalo 2023, OMS 2020.
const FJ_MOV={
  push:{n:"Empurrar",m:"peito",L:["Flexão na parede","Flexão na mesa/bancada","Flexão de joelhos","Flexão completa","Flexão com pés elevados"],t:"Consegue 8 flexões de joelho?"},
  pull:{n:"Puxar",m:"costas",L:["Remada com toalha na porta, corpo quase em pé","Remada com toalha, corpo mais inclinado","Remada embaixo de mesa firme, joelhos dobrados","Remada embaixo da mesa, pernas esticadas","Remada embaixo da mesa, descida em 3 s"],t:"Consegue 8 remadas embaixo de uma mesa firme, joelhos dobrados?"},
  omb:{n:"Ombro",m:"ombro",L:["Elevação dos braços em Y, deitado de bruços","Flexão pike com as mãos numa cadeira","Flexão pike no chão","Flexão pike com os pés numa cadeira","Pike com pés elevados, descida em 3 s"],t:"Consegue 8 flexões pike no chão?"},
  perna:{n:"Perna",m:"perna",L:["Agachamento até a cadeira","Agachamento livre","Agachamento com descida em 3 s","Afundo alternado","Agachamento búlgaro (pé de trás na cadeira)"],t:"Consegue 8 agachamentos descendo em 3 s?"},
  ponte:{n:"Perna (ponte)",m:"glúteo e posterior",L:["Ponte de glúteo com os dois pés","Ponte com pausa de 2 s no alto","Ponte com um pé","Ponte com um pé e pausa de 2 s","Stiff unilateral sem peso"],t:"Consegue 8 pontes com um pé só?"},
  core:{n:"Core",m:"abdômen",L:["Prancha de joelhos","Prancha","Prancha com toque no ombro","Prancha lateral","Hollow (canoa)"],t:"Aguenta 20 s de prancha com toque no ombro?",s:1}};
// como fazer, 1 linha por nível (instrução de execução: uma das técnicas que mais ajudam, Michie 2009)
const FJ_HOW={
  push:["Mãos na parede na altura do peito, corpo reto. Leve o peito até a parede.","Mãos numa beirada firme, corpo reto como prancha. Peito até a beirada.","Joelhos no chão, quadril alinhado. Peito até um palmo do chão.","Corpo em prancha, cotovelos a uns 45° do corpo. Peito quase no chão.","Pés numa cadeira, corpo reto. Desça controlando."],
  pull:["Prenda a toalha fechando a porta sobre ela. Puxe o peito até as mãos, ombros para trás.","Pés mais perto da porta para inclinar mais. Cotovelos junto do corpo.","Deitado sob uma mesa firme (teste antes se aguenta), segure a borda e puxe o peito até ela.","Mesma remada com as pernas esticadas, corpo reto como prancha.","Suba normal e desça contando 3 s."],
  omb:["De bruços, braços em Y, polegares para cima. Levante os braços e segure 2 s.","Mãos numa cadeira firme encostada na parede, quadril alto. A cabeça desce entre as mãos.","Mãos no chão, quadril alto (V invertido). A cabeça desce à frente das mãos.","Pés numa cadeira, quadril alto. Desça a cabeça devagar.","Igual ao nível 4, descendo em 3 s."],
  perna:["Sente e levante da cadeira sem usar as mãos, peso nos calcanhares.","Pés na largura do quadril. Quadril para trás, joelhos na direção dos pés.","Desça contando 3 s e suba normal.","Passo à frente, joelho de trás desce perto do chão. Alterne e conte por perna.","Peito do pé de trás na cadeira, desça o joelho de trás. Conte por perna."],
  ponte:["Deitado, pés no chão. Suba o quadril apertando o glúteo.","Suba e segure 2 s lá no alto.","Uma perna esticada no ar, suba com a outra. Conte por perna.","Um pé só e pausa de 2 s no alto. Conte por perna.","Em pé numa perna, quadril para trás, costas retas. Mão na parede se precisar. Conte por perna."],
  core:["Antebraços e joelhos no chão, corpo reto do joelho à cabeça.","Antebraços e pés no chão, corpo reto, glúteo contraído.","Prancha com as mãos. Toque o ombro oposto sem girar o quadril.","De lado, apoiado no antebraço, quadril alto. Divida o tempo entre os lados.","Deitado, lombar colada no chão, braços e pernas esticados e um pouco no ar."]};
const FJ_WARM="Aquecimento de 2 min: 20 círculos de braço, 10 agachamentos leves e 20 s de polichinelo leve.";
const FJ_TR={A:["push","pull","omb","perna","core"],B:["pull","push","omb","ponte","core"]};
const FJ_SETS=3,FJ_LO=8,FJ_HI=12,FJ_SLO=20,FJ_SHI=45,FJ_SSTEP=5,FJ_REST=90,FJ_REST_CORE=60;
const FJ_XP={full:40,ruim:20,lv:30,sem:25,volta:15};
const FJ_DN=["seg","ter","qua","qui","sex","sáb","dom"];
const FJ_SAFE="Pare na hora se sentir dor ou aperto no peito, coração disparado ou batendo irregular, tontura, falta de ar fora do normal ou visão turva. Sente, beba água e procure atendimento se não passar. Tem algum problema de saúde ou usa remédio contínuo? Converse com um profissional de saúde antes de começar. Este app não substitui orientação médica.";
const FJ_WALK=20,FJ_WALK_MIN=10; // caminhada: meta 20 min, conta a partir de 10 (regra do Desafio Forja 30)
const FJ_TALK="Ritmo em que dá para conversar, mas não para cantar. Tênis confortável, água e lugar seguro.";
const FJ_DOR="Parou certo. Dor é sinal para parar, não para insistir. Descanse hoje. Se for dor no peito, falta de ar, tontura ou se não passar, procure atendimento.";
const FJ_RIR="Pare quando ainda daria para fazer mais 2 ou 3. Nada de série até a falha.";
let fjPrev=null,fjView=null,fjTick=null,fjRestOk=false,fjOffers=[],fjRes=null,fjSetup={},fjWant=false,fjUp="";
function fjEl(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
function fjBtn(cls,txt,fn,id){const b=fjEl("button",cls,txt);b.type="button";if(id)b.id=id;b.addEventListener("click",fn);return b;}
// Lê prog.forja com valores padrão sem estragar dado antigo (perfil sem prog.forja continua valendo).
function fjS(){let f=prog.forja;if(!f||typeof f!=="object"||Array.isArray(f))f=prog.forja={};
  if(!f.lv||typeof f.lv!=="object")f.lv={};for(const k in FJ_MOV){const v=Math.floor(+f.lv[k]);f.lv[k]=v>=1&&v<=5?v:1;}
  if(!f.last||typeof f.last!=="object")f.last={};if(!Array.isArray(f.ses))f.ses=[];
  if(!Array.isArray(f.dias)||!f.dias.length)f.dias=[0,2,4];
  if(f.walk&&(typeof f.walk!=="object"||f.walk.d!==todayKey()||!(+f.walk.t0>0)))f.walk=null; // caminhada de outro dia não volta
  if(f.cur&&(typeof f.cur!=="object"||f.cur.d!==todayKey()||!FJ_TR[f.cur.tipo]))f.cur=null; // treino de outro dia não volta
  return f;}
const fjDow=()=>(new Date().getDay()+6)%7;
const fjSec=m=>!!FJ_MOV[m].s;
// próximo treino: alterna A/B; caminhada e treino parado por dor não contam (o próximo repete o que ficou pela metade)
function fjNext(f){let l=null;for(let i=f.ses.length-1;i>=0;i--){const x=f.ses[i];if(x&&(x.tipo==="A"||x.tipo==="B")&&!x.dor){l=x;break;}}return l&&l.tipo==="A"?"B":"A";}
function fjTodayE(){return (prog.log[todayKey()]||[]).find(e=>e.q==="forja:"+todayKey());}
// último dia de treino marcado (até 6 dias atrás) que passou sem treino, contado só depois do 1º treino
function fjMissed(f){if(!f.ses.length)return "";const first=f.ses[0].d;const done=new Set(f.ses.map(s=>s.d));
  for(let i=1;i<=6;i++){const x=new Date();x.setDate(x.getDate()-i);const k=dkey(x),d=(x.getDay()+6)%7;if(k<=first)return "";
    if(done.has(k))return "";if(f.dias.includes(d))return i===1?"ontem":FJ_DN[d];}return "";}
function fjNextDay(f){for(let i=1;i<=7;i++){const d=(fjDow()+i)%7;if(f.dias.includes(d))return FJ_DN[d];}return "";}
// alvo da série j: última vez +1 repetição (core +5 s), até o topo da faixa
function fjTarget(f,m,j){const L=f.last[m];const p=Array.isArray(L)?+L[j]||+L[L.length-1]||0:0;
  if(fjSec(m))return p?Math.min(FJ_SHI,Math.max(FJ_SLO,p+FJ_SSTEP)):FJ_SLO;return p?Math.min(FJ_HI,Math.max(FJ_LO,p+1)):FJ_LO;}
const fjTop=m=>fjSec(m)?FJ_SHI:FJ_HI;
const fjUnit=m=>fjSec(m)?"s":"reps";
function fjNSets(c){return c.ruim?1:FJ_SETS;}
function fjMotion(){return !matchMedia("(prefers-reduced-motion: reduce)").matches;}
// ---------- folha do treino ----------
function fjOpen(ruim){const f=fjS();let m=$("fjSheet");
  if(!m){m=fjEl("div","fjsheet");m.id="fjSheet";m.setAttribute("role","dialog");m.setAttribute("aria-modal","true");m.setAttribute("aria-label","Treino do Forja");document.body.append(m);}
  fjPrev=document.activeElement;m.hidden=false;document.body.classList.add("inforja","inmission");
  if(f.cur)fjView="run";
  else if(f.walk)fjView="walk";
  else if(!f.ok){fjView="safe";fjWant=!!ruim;}
  else if(!f.pt&&!f.ses.length){fjView="setup";fjWant=!!ruim;}
  else{fjStart(!!ruim);return;}
  fjRender();}
function fjClose(){const m=$("fjSheet");const was=m&&!m.hidden;if(was)fjShutAt=Date.now();if(m)m.hidden=true;document.body.classList.remove("inforja","inmission");if(was&&fjPrev&&fjPrev.isConnected)try{fjPrev.focus();}catch(e){}clearInterval(fjTick);fjTick=null;fjView=null;fjWake(false);fjUI();}
function fjWalk(){const f=fjS();if(f.cur){fjOpen();return;}
  if(!f.walk){f.walk={d:todayKey(),t0:Date.now()};save();}fjOpen();}
// tela acesa durante o treino e a caminhada (Wake Lock). Onde não existir, nada muda.
let fjWL=null,fjWLp=false;
async function fjWake(on){try{if(on){if(fjWL||fjWLp||!navigator.wakeLock||document.visibilityState!=="visible")return;fjWLp=true;
    const w=await navigator.wakeLock.request("screen");fjWLp=false;const m=$("fjSheet");
    if(!m||m.hidden||(fjView!=="run"&&fjView!=="walk")){try{await w.release();}catch(e){}return;}
    fjWL=w;w.addEventListener("release",()=>{if(fjWL===w)fjWL=null;});}
  else if(fjWL){const w=fjWL;fjWL=null;await w.release();}}catch(e){fjWLp=false;}}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState!=="visible")return;const m=$("fjSheet");if(m&&!m.hidden&&(fjView==="run"||fjView==="walk"))fjWake(true);});
function fjStart(ruim){const f=fjS();fjWant=false;
  f.cur={d:todayKey(),tipo:fjNext(f),ruim:ruim?1:0,i:0,sets:{},t0:Date.now(),rest:0,v:null};fjRestOk=false;save();fjView="run";fjRender();fjUI();}
function fjRender(){const m=$("fjSheet");if(!m||m.hidden)return;const ae0=document.activeElement;const keep=ae0&&m.contains(ae0)&&ae0.id?ae0.id:"";m.textContent="";const f=fjS();
  const c=fjEl("div","fjcard");const top=fjEl("div","fjtop");
  top.append(fjEl("span","fjtag","[ SISTEMA ] FORJA"+(fjView==="walk"?" · CAMINHADA":f.cur?" · TREINO "+f.cur.tipo+(f.cur.ruim?(fjS().ses.length?" · DIA RUIM":" · 1º TREINO, 10 MIN"):""):"")),fjBtn("link","Minimizar ⌄",fjClose,"fjMin"));c.append(top);
  if(fjView==="safe")fjSafeV(c,f);else if(fjView==="setup")fjSetupV(c,f);else if(fjView==="done")fjDoneV(c,f);else if(fjView==="walk"&&f.walk)fjWalkV(c,f);else if(f.cur)fjRunV(c,f);else{fjClose();return;}
  const ft=fjEl("details","fjstop");ft.append(fjEl("summary",null,"⚠ Quando parar"),fjEl("p","sm",FJ_SAFE));if(fjView!=="safe")c.append(ft);
  m.append(c);if(fjView==="run")fjRestUI();if(fjView==="walk")fjWalkUI();fjWake(fjView==="run"||fjView==="walk");
  // foco no botão principal (leitor de tela e teclado), sem roubar o foco de quem está no − / +
  const k=keep&&document.getElementById(keep);if(k&&m.contains(k)){try{k.focus({preventScroll:true});}catch(e){}return;}
  const ae=document.activeElement;if(!ae||!m.contains(ae)||!ae.isConnected){const g=m.querySelector(".fjbig")||m.querySelector("button");if(g)try{g.focus({preventScroll:true});}catch(e){}}}
function fjSafeV(c,f){c.append(fjEl("h3",null,"Antes do 1º treino"));
  const q=fjEl("blockquote","fjsafe");const b=fjEl("b",null,"Pare na hora");q.append(b,document.createTextNode(FJ_SAFE.replace(/^Pare na hora/,"")));c.append(q);
  c.append(fjEl("div","sm muted","Este aviso fica sempre no rodapé do treino, em \"Quando parar\"."));
  c.append(fjBtn("go fjbig","Li e entendi",()=>{f.ok=true;save();if(!f.pt&&!f.ses.length){fjView="setup";fjRender();}else fjStart(fjWant);},"fjOk"));}
// 1ª abertura: teste de nível de 1 toque por movimento (opcional) + quests dos 4 pilares (opcional)
function fjSetupV(c,f){c.append(fjEl("h3",null,"Ajuste rápido (opcional)"));
  c.append(fjEl("div","sm muted","Todo mundo começa no nível 1. Se já treina, toque em Sim e o app pula para o nível 3 daquele movimento."));
  const box=fjEl("div","fjpt");
  for(const k of ["push","pull","omb","perna","ponte","core"]){const r=fjEl("div","fjptr");r.append(fjEl("span","sm",FJ_MOV[k].t));
    const y=fjBtn(fjSetup[k]?"go":"ghost",fjSetup[k]?"Sim ✓":"Sim",()=>{fjSetup[k]=!fjSetup[k];fjRender();});y.dataset.pt=k;y.setAttribute("aria-pressed",fjSetup[k]?"true":"false");r.append(y);box.append(r);}
  c.append(box);
  const pq=fjEl("div","fjpil");pq.append(fjEl("div","sm","Quer as quests dos 4 pilares em Hoje? Proteína nas refeições, treino no horário e tela fora antes de dormir. Dá para tirar depois em Mais."));
  const row=fjEl("div","row");
  row.append(fjBtn(fjSetup._pil===true?"go":"ghost",fjSetup._pil===true?"Quero ✓":"Quero",()=>{fjSetup._pil=true;fjRender();},"fjPilYes"),
    fjBtn(fjSetup._pil===false?"go":"ghost",fjSetup._pil===false?"Agora não ✓":"Agora não",()=>{fjSetup._pil=false;fjRender();},"fjPilNo"));
  pq.append(row);c.append(pq);
  c.append(fjBtn("go fjbig","Começar treino",()=>{for(const k in FJ_MOV)if(fjSetup[k]&&f.lv[k]<3)f.lv[k]=3;f.pt=1;
    if(fjSetup._pil===true)fjPil(true,1);else f.pil=false;fjSetup={};fjStart(fjWant);},"fjGo"));}
function fjRunV(c,f){const cu=f.cur,ex=FJ_TR[cu.tipo],m=ex[cu.i],M=FJ_MOV[m],lv=f.lv[m],n=fjNSets(cu),done=cu.sets[m]||[];
  c.append(fjEl("div","fjstep","Exercício "+(cu.i+1)+" de "+ex.length+" · "+M.n+" ("+M.m+")"));
  const h=fjEl("h3",null,M.L[lv-1]);h.id="fjEx";c.append(h);
  c.append(fjEl("div","sm muted","Nível "+lv+" de 5 · "+n+(n>1?" séries":" série")+" · faixa "+(fjSec(m)?FJ_SLO+" a "+FJ_SHI+" s":FJ_LO+" a "+FJ_HI+" repetições")));
  const how=fjEl("div","sm fjhow",FJ_HOW[m][lv-1]);how.id="fjHow";c.append(how);
  if(cu.i===0&&!done.length&&!Object.keys(cu.sets).length)c.append(fjEl("div","sm muted fjwarm",FJ_WARM));
  c.append(fjEl("div","sm fjrir",FJ_RIR));
  const sl=fjEl("div","fjsets");for(let j=0;j<n;j++){const d=done[j];sl.append(fjEl("span","fjset"+(d!=null?" ok":j===done.length?" cur":""),"S"+(j+1)+": "+(d!=null?d+(fjSec(m)?" s":"")+" ✓":"alvo "+fjTarget(f,m,j)+(fjSec(m)?" s":""))));}c.append(sl);
  if(cu.v==null)cu.v=fjTarget(f,m,done.length);
  const ctr=fjEl("div","fjctr");const step=fjSec(m)?FJ_SSTEP:1;
  const mi=fjBtn("ghost fjpm","−",()=>{cu.v=Math.max(0,cu.v-step);fjRender();},"fjMinus");mi.setAttribute("aria-label","Menos "+(fjSec(m)?FJ_SSTEP+" segundos":"1 repetição"));
  const val=fjEl("div","fjval");val.id="fjVal";val.textContent=cu.v;val.setAttribute("aria-live","polite");
  const pl=fjBtn("ghost fjpm","+",()=>{cu.v=Math.min(fjSec(m)?120:50,cu.v+step);fjRender();},"fjPlus");pl.setAttribute("aria-label","Mais "+(fjSec(m)?FJ_SSTEP+" segundos":"1 repetição"));
  ctr.append(mi,val,fjEl("span","sm muted",fjUnit(m)),pl);c.append(ctr);
  c.append(fjBtn("go fjbig","✓ Série "+(done.length+1)+": "+cu.v+" "+fjUnit(m),()=>fjLog(),"fjSet"));
  const rs=fjEl("div","fjrest");rs.id="fjRest";c.append(rs);
  const ro=fjEl("div","fjrest fjrestok");ro.id="fjRestOk";ro.setAttribute("role","status");c.append(ro);
  const nav=fjEl("div","row fjnav");
  if(cu.i<ex.length-1)nav.append(fjBtn("link","Pular exercício",()=>{cu.i++;cu.v=null;save();fjRender();},"fjSkip"));
  if(Object.values(cu.sets).some(a=>a&&a.length))nav.append(fjBtn("link","Terminar agora",()=>fjFinish(),"fjEnd"));
  c.append(nav);
  c.append(fjBtn("ghost fjdor","✋ Senti dor, parei",()=>{cu.dor=1;fjFinish();},"fjDor"));}
// caminhada: timer que continua mesmo com o app fechado (f.walk.t0); conta a partir de FJ_WALK_MIN
function fjWalkV(c,f){c.append(fjEl("h3",null,"Caminhada de "+FJ_WALK+" min"));c.append(fjEl("div","sm fjhow",FJ_TALK));
  const t=fjEl("div","fjval fjwt");t.id="fjWalkT";t.setAttribute("role","timer");c.append(t);const s=fjEl("div","fjrest");s.id="fjWalkS";c.append(s);
  c.append(fjBtn("go fjbig","✓ Terminei a caminhada",()=>fjWalkEnd(0),"fjWalkEnd"));
  const nav=fjEl("div","row fjnav");nav.append(fjBtn("link","Cancelar caminhada",()=>{f.walk=null;save();fjClose();},"fjWalkX"),fjBtn("link","✋ Senti dor, parei",()=>fjWalkEnd(1),"fjWalkDor"));c.append(nav);}
function fjWalkMin(f){return f.walk?Math.max(0,(Date.now()-f.walk.t0)/60000):0;}
function fjWalkUI(){const el=$("fjWalkT"),st=$("fjWalkS"),f=prog.forja;if(!el||!f||!f.walk){clearInterval(fjTick);fjTick=null;return;}const ms=Date.now()-f.walk.t0,mn=ms/60000;
  el.textContent=fmt(ms)+" / "+FJ_WALK+":00";const left=Math.ceil(FJ_WALK_MIN-mn);if(st){st.textContent=mn>=FJ_WALK?"Meta de "+FJ_WALK+" min batida. Pode terminar.":mn>=FJ_WALK_MIN?"Já conta. Continue até os "+FJ_WALK+" min se der.":"Conta a partir de "+FJ_WALK_MIN+" min · faltam "+left+" min";st.className="fjrest"+(mn>=FJ_WALK_MIN?" on":"");}
  if(!fjTick)fjTick=setInterval(fjWalkUI,1000);}
function fjWalkEnd(dor){const f=fjS();if(!f.walk)return;const mn=fjWalkMin(f);
  if(!dor&&mn<FJ_WALK_MIN){toast("A caminhada conta a partir de "+FJ_WALK_MIN+" min. Faltam "+Math.ceil(FJ_WALK_MIN-mn)+" min.");return;}
  const tk=todayKey();f.ses.push({d:tk,tipo:"C",min:Math.max(1,Math.round(mn)),r:1,...(dor?{dor:1}:{})});if(f.ses.length>400)f.ses=f.ses.slice(-400);f.walk=null;clearInterval(fjTick);fjTick=null;
  fjRes={tipo:"C",walk:1,dor:dor?1:0,min:Math.max(1,Math.round(mn)),xp:fjDayXP(tk,FJ_XP.ruim,"min"),sets:[]};fjOffers=[];fjView="done";fjRender();fjUI();}
// XP do dia do Forja (forja:<dia>), uma vez por dia; marca a quest de treino do perfil sem XP dobrado. Devolve o XP que entrou agora.
function fjDayXP(tk,xp,kind){const L=prog.log[tk]=prog.log[tk]||[];const iso=new Date().toISOString();
  if(todaysQuests().some(q=>q.id==="s_treino")&&!L.some(e=>e.q==="s_treino"))L.push({q:"s_treino",kind,xp:0,stat:"corpo",bonus:0,t:iso});
  const key="forja:"+tk,had=L.find(e=>e.q===key);
  if(!had){addXP({q:key,kind,xp,stat:"corpo",bonus:0,t:iso},"");return xp;}
  if((had.xp||0)<xp){const d=xp-(had.xp||0);had.xp=xp;had.kind=kind;save();render();return d;}
  save();render();return 0;}
function fjLog(){const f=fjS(),cu=f.cur;if(!cu)return;const ex=FJ_TR[cu.tipo],m=ex[cu.i],n=fjNSets(cu);
  const a=cu.sets[m]=(cu.sets[m]||[]);a.push(Math.max(0,Math.round(+cu.v||0)));cu.v=null;fjRestOk=false;try{haptic(12);}catch(e){}
  if(a.length>=n){if(cu.i>=ex.length-1){save();fjFinish();return;}cu.i++;}
  cu.rest=Date.now()+(fjSec(m)?FJ_REST_CORE:FJ_REST)*1000;save();fjRender();}
// descanso automático: conta sozinho; dá para registrar a próxima série a qualquer hora
// fim do descanso (29/11): o aviso fica na tela (o iPhone não vibra) e o leitor de tela anuncia uma vez, até a próxima série
function fjRestUI(){const el=$("fjRest"),ok=$("fjRestOk");const cu=prog.forja&&prog.forja.cur;if(!el||!cu)return;const left=(cu.rest||0)-Date.now();
  if(left>0){el.textContent="Descanso "+fmt(left)+" · respira e bebe água";el.className="fjrest on";el.hidden=false;if(ok){ok.textContent="";ok.hidden=true;}if(!fjTick)fjTick=setInterval(fjRestUI,1000);}
  else{if(cu.rest){cu.rest=0;fjRestOk=true;try{haptic([20,60,20]);}catch(e){}}el.textContent="";el.className="fjrest";clearInterval(fjTick);fjTick=null;
    if(ok){const m=FJ_TR[cu.tipo]&&FJ_TR[cu.tipo][cu.i],n=m?(cu.sets[m]||[]).length+1:0;const msg=fjRestOk&&n?"✓ Descanso feito · bora a série "+n:"";
      el.hidden=!!msg;ok.hidden=!msg;if(ok.textContent!==msg)ok.textContent=msg;ok.className="fjrest fjrestok"+(msg?" on":"");}}}
function fjFinish(){const f=fjS(),cu=f.cur;if(!cu)return;const tk=todayKey();const ex=FJ_TR[cu.tipo];
  const any=ex.some(m=>(cu.sets[m]||[]).length);if(!any&&!cu.dor){f.cur=null;save();fjClose();return;}
  const full=!cu.ruim&&!cu.dor&&ex.every(m=>(cu.sets[m]||[]).length>=FJ_SETS);
  const volta=!cu.dor&&!f.ses.some(s=>s&&s.d===tk)&&!!fjMissed(f);
  fjOffers=[];
  const dl={};
  for(const m of ex){const a=cu.sets[m]||[];if(!a.length)continue;const pv=f.last[m];const had=Array.isArray(pv)&&pv.length;
    if(had&&pv.length===Math.min(a.length,FJ_SETS))dl[m]=a.slice(0,FJ_SETS).reduce((x,y)=>x+y,0)-pv.reduce((x,y)=>x+(+y||0),0);
    if(!((cu.ruim||cu.dor)&&had))f.last[m]=a.slice(0,FJ_SETS); // dia ruim ou dor não rebaixa o alvo do próximo treino
    if(!cu.ruim&&!cu.dor&&a.length>=FJ_SETS&&a.every(v=>v>=fjTop(m))&&f.lv[m]<5)fjOffers.push(m);}
  f.ses.push({d:tk,tipo:cu.tipo,min:Math.max(1,Math.round((Date.now()-cu.t0)/60000)),r:full?0:1,...(cu.ruim?{ruim:1}:{}),...(cu.dor?{dor:1}:{})});if(f.ses.length>400)f.ses=f.ses.slice(-400);
  f.cur=null;clearInterval(fjTick);fjTick=null;
  // a quest de treino do perfil fica marcada (sem XP dobrado: o XP do treino vem do Forja)
  const iso=new Date().toISOString();
  fjRes={tipo:cu.tipo,full,dor:cu.dor?1:0,xp:0,dl,sets:ex.map(m=>[m,cu.sets[m]||[]])};
  fjRes.xp=fjDayXP(tk,full?FJ_XP.full:FJ_XP.ruim,full?"full":"min");
  // semana forjada: 3 dias de treino na mesma semana
  const ws=weekStart(tk),wk=fjWeekDays(f,ws);
  if(wk>=3&&!entries().some(e=>e.q==="forja:sem:"+ws)){fjRes.sem=1;addXP({q:"forja:sem:"+ws,kind:"full",xp:FJ_XP.sem,stat:"corpo",bonus:0,t:iso},"");}
  // voltou depois de faltar num dia de treino: +15, no máximo 1x por semana (Milkman 2021: bônus por voltar)
  if(volta&&!entries().some(e=>/^forja:volta:/.test(e.q)&&weekStart(String(e.q).slice(12))===ws)){fjRes.volta=1;addXP({q:"forja:volta:"+tk,kind:"full",xp:FJ_XP.volta,stat:"corpo",bonus:0,t:iso},"");}
  if(fjAco(f)&&typeof unlockSec==="function")setTimeout(()=>{try{unlockSec("s_aco");}catch(e){}},400);
  fjView="done";const m=$("fjSheet");if(!m||m.hidden)fjOpenDone();else fjRender();fjUI();}
function fjOpenDone(){const m=$("fjSheet");if(m){m.hidden=false;document.body.classList.add("inforja","inmission");fjRender();}}
function fjWeekDays(f,ws){return new Set(f.ses.filter(s=>s&&s.d&&s.tipo!=="C"&&weekStart(s.d)===ws).map(s=>s.d)).size;}
// semanas seguidas (segunda a domingo) com treinos >= dias marcados; a semana atual só conta ao fechar.
// Coringa: 1 a cada 4 semanas completas (máx. 1). Semana com algum treino, mínimo ou caminhada abaixo da meta gasta o coringa;
// semana vazia (ou sem coringa) recomeça a contagem. XP e níveis nunca mudam por isso. Base: Sharif & Shu; Silverman & Barasch 2023.
function fjWkGoal(f){return Math.max(1,Math.min(7,(f.dias||[]).length||3));}
function fjWeeks(f){const g=fjWkGoal(f),cw=weekStart(todayKey());const r={n:0,cor:0,usado:{},g,cur:fjWeekDays(f,cw),closed:0};
  const ds=f.ses.filter(s=>s&&/^\d{4}-\d{2}-\d{2}$/.test(s.d||"")).map(s=>s.d).sort();
  if(ds.length){let ws=weekStart(ds[0]),full=0,guard=0;
    while(ws<cw&&guard++<600){const tr=fjWeekDays(f,ws),any=f.ses.some(s=>s&&s.d&&weekStart(s.d)===ws);r.closed++;
      if(tr>=g){r.n++;full++;if(full>=4){full=0;r.cor=1;}}
      else if(any&&r.cor){r.cor=0;r.usado[ws]=1;}
      else{r.n=0;full=0;}
      const [y,m,d]=ws.split("-").map(Number);ws=dkey(new Date(y,m-1,d+7));}}
  const w={n:r.n,cor:r.cor,usado:r.usado};try{if(JSON.stringify(f.wk)!==JSON.stringify(w))f.wk=w;}catch(e){}
  return r;}
function fjWkLine(f,goal){const w=fjWeeks(f);let t="";
  if(w.n)t="🔥 "+w.n+(w.n>1?" semanas seguidas":" semana seguida")+(w.cor?" · 🛡️ coringa guardado":"");
  else if(w.closed)t="Semana 1 começa hoje";
  if(!goal)t+=(t?" · ":"")+"esta semana: "+w.cur+" de "+w.g;
  const e=fjEl("div","sm fjwk",t);e.id="fjWk";return e;}
function fjAco(f){try{if(fjWeeks(f).n>=4)return true;}catch(e){}const d=new Date();for(let w=0;w<4;w++){const x=new Date(d);x.setDate(x.getDate()-7*w);if(fjWeekDays(f,weekStart(dkey(x)))<3)return false;}return true;}
function fjDoneV(c,f){const r=fjRes||{};
  c.append(fjEl("h3",null,r.dor?"Dia contado. Cuide-se 🛡️":r.walk?"Caminhada feita: "+r.min+" min 🚶":r.full?"Treino "+r.tipo+" forjado 🔥":"Mínimo feito. Sequência protegida 🛡️"));
  if(r.dor)c.append(fjEl("blockquote","fjsafe",FJ_DOR));
  if(r.volta)c.append(fjEl("div","sm fjok fjvolta","Voltou. É isso que constrói o hábito. +"+FJ_XP.volta+" XP"));
  c.append(fjEl("div","fjxp",r.xp?"+"+r.xp+" XP"+(r.sem?" · +"+FJ_XP.sem+" Semana forjada":""):"Treino registrado. O XP do Forja de hoje já tinha entrado."));
  const ul=fjEl("ul","sm fjsum");for(const [m,a] of r.sets||[])if(a.length)ul.append(fjEl("li",null,FJ_MOV[m].n+": "+a.join(" / ")+" "+fjUnit(m)+(r.dl&&r.dl[m]>0?" (↑ +"+r.dl[m]+" vs. a última vez)":"")));c.append(ul);
  const up=Object.values(r.dl||{}).filter(v=>v>0).length;if(up)c.append(fjEl("div","sm fjok","Você melhorou em "+up+(up>1?" movimentos":" movimento")+" desde a última vez."));
  for(const m of fjOffers){const lv=f.lv[m];const o=fjEl("div","fjoffer");o.dataset.mov=m;
    o.append(fjEl("div","sm","Você bateu o topo em todas as séries de "+FJ_MOV[m].n+". Subir para o nível "+(lv+1)+" ("+FJ_MOV[m].L[lv]+") no próximo treino?"));
    const row=fjEl("div","row");row.append(fjBtn("go","Subir de nível",()=>fjLevel(m)),fjBtn("ghost","Agora não",()=>{fjOffers=fjOffers.filter(x=>x!==m);fjRender();}));o.append(row);c.append(o);}
  if(fjUp){c.append(fjEl("div","fjup",fjUp));fjUp="";}
  c.append(fjEl("div","sm muted","Próximo: Treino "+fjNext(f)+(fjNextDay(f)?" ("+fjNextDay(f)+")":"")+". Descanso também faz o músculo crescer."));
  c.append(fjBtn("go fjbig","Fechar",fjClose,"fjClose"));}
function fjLevel(m){const f=fjS();if(f.lv[m]>=5)return;f.lv[m]++;const n=f.lv[m];delete f.last[m];fjOffers=fjOffers.filter(x=>x!==m);
  fjUp="⬆ "+FJ_MOV[m].n+" · nível "+n+": "+FJ_MOV[m].L[n-1];
  const key="forja:lv:"+m+":"+n;
  if(!entries().some(e=>e.q===key))addXP({q:key,kind:"full",xp:FJ_XP.lv,stat:"corpo",bonus:0,t:new Date().toISOString()},"Subiu de nível no Forja. +"+FJ_XP.lv+" XP");else{save();toast("Nível novo gravado.");}
  try{haptic([15,40,15]);}catch(e){}fjRender();fjUI();}
// ---------- quests dos 4 pilares (leves, opcionais, nunca principais: não geram dívida) ----------
function fjPilQ(f){return [
  {id:"fj_prot",title:"Proteína em cada refeição (ovo, frango, feijão, leite, sardinha)",xp:15,stat:"corpo",minTitle:"2 refeições",ifThen:"Quando montar o prato, a proteína vai primeiro.",fj:1},
  {id:"fj_hora",title:"Treino do Forja "+(fjHora(f)?"às "+fjHora(f):"no horário marcado"),xp:10,stat:"foco",days:f.dias.slice(),ifThen:"Quando der o horário, troco de roupa antes de pensar.",fj:1},
  {id:"fj_tela",title:"Tela fora 30 min antes de deitar",xp:15,stat:"corpo",minTitle:"10 min",ifThen:"Quando der o horário, celular no carregador longe da cama.",fj:1}];}
function fjCfgSave(){try{localStorage.setItem(CFG_KEY,JSON.stringify(cfg));}catch(e){}}
function fjEnsure(){const f=prog.forja;if(!f||f.pil!==true||!cfg||cfg.blank||!Array.isArray(cfg.quests)||!cfg.quests.length)return false;let ch=false;
  for(const q of fjPilQ(fjS())){const i=cfg.quests.findIndex(x=>x.id===q.id);
    if(i<0){cfg.quests.push(q);ch=true;}else if(q.days&&(String(cfg.quests[i].days)!==String(q.days)||cfg.quests[i].title!==q.title)){cfg.quests[i].days=q.days;cfg.quests[i].title=q.title;ch=true;}}
  if(ch)fjCfgSave();return ch;}
function fjPil(on,quiet){const f=fjS();f.pil=!!on;
  if(on)fjEnsure();else if(cfg&&Array.isArray(cfg.quests)){cfg.quests=cfg.quests.filter(q=>!/^fj_/.test(q.id));fjCfgSave();}
  save();if(!quiet){render();toast(on?"Quests dos 4 pilares em Hoje.":"Quests dos 4 pilares removidas. Seu XP continua.");}}
function fjSetDay(d){const f=fjS();const has=f.dias.includes(d);if(has&&f.dias.length<=1){toast("Deixe pelo menos 1 dia de treino.");return;}
  f.dias=has?f.dias.filter(x=>x!==d):f.dias.concat([d]).sort((a,b)=>a-b);save();if(f.pil===true)fjEnsure();render();}
function fjHora(f){return /^\d{2}:\d{2}$/.test(f.hora||"")?f.hora:"";}
function fjHoraIn(box){const f=fjS();const l=fjEl("label","sm fjhr");l.append(document.createTextNode("Horário fixo (opcional) "));const i=fjEl("input");i.type="time";i.value=fjHora(f);i.id=box.id==="fjCard"?"fjHoraC":"fjHoraP";
  i.addEventListener("change",()=>{const v=String(i.value||"");f.hora=/^\d{2}:\d{2}$/.test(v)?v:"";save();if(f.pil===true)fjEnsure();render();toast(f.hora?"Treino marcado para "+f.hora+". Mesmo horário vira hábito mais rápido.":"Horário tirado.");});l.append(i);box.append(l);}
function fjDays(box){const r=fjEl("div","fjdays");for(let d=0;d<7;d++){const on=fjS().dias.includes(d);const b=fjBtn("fjday"+(on?" on":""),FJ_DN[d],()=>fjSetDay(d));b.setAttribute("aria-pressed",on?"true":"false");b.dataset.d=d;r.append(b);}box.append(r);}
// ---------- Temporada da Forja (spec ARES 07/12, adesão nº 3): a cada 4 segundas desde 07/12/2026 ----------
// Na 1ª abertura do dia na temporada nova, o card mostra 1 tela com 1 botão: treinos feitos x planejados nas 4 semanas,
// níveis subidos e 1 quest nova de um rodízio fixo, já colocada em Hoje (sem decisão). Marco = "fresh start" (Dai 2014);
// o efeito da novidade cai em semanas (Mazeas 2022). Só ADICIONA prog.forja.temp = {k, d, q, ok}.
const FJ_T0="2026-12-07";
const FJ_TQ=[
  {id:"fjt_tela",title:"Tela fora 30 min antes de deitar",xp:15,stat:"corpo",minTitle:"10 min",ifThen:"Quando der o horário, celular no carregador longe da cama.",fj:1,alt:"fj_tela"},
  {id:"fjt_cam",title:"Caminhada de 10 min depois do almoço",xp:10,stat:"corpo",minTitle:"5 min",ifThen:"Quando terminar o almoço, tênis no pé e porta afora.",fj:1},
  {id:"fjt_ombw",title:"Ombro em W na porta: 10 deslizes",xp:10,stat:"corpo",ifThen:"Quando passar pela porta do quarto, costas no batente e 10 deslizes em W.",fj:1},
  {id:"fjt_peit",title:"Alongar o peitoral no batente: 1 min",xp:10,stat:"corpo",ifThen:"Quando levantar da cadeira, antebraço no batente e 30 s de cada lado.",fj:1}];
function fjDay(k){const [y,m,d]=k.split("-").map(Number);return Date.UTC(y,m-1,d)/864e5;}
function fjAdd(k,n){const [y,m,d]=k.split("-").map(Number);return dkey(new Date(y,m-1,d+n));}
function fjTk(k){return Math.floor((fjDay(k)-fjDay(FJ_T0))/28);}
// devolve os dados da tela da temporada se ela deve aparecer hoje; grava o 1º dia e a quest nova uma vez por temporada
function fjTemp(f){const hj=todayKey(),k=fjTk(hj);if(k<1||!f.ses.length)return null;const ini=fjAdd(FJ_T0,28*k),ant=fjAdd(ini,-28);
  if(!f.ses.some(s=>s&&s.d&&s.d<ini))return null; // só para quem já usava a Forja antes da temporada começar
  let t=f.temp&&typeof f.temp==="object"?f.temp:null;
  if(t&&t.k===k&&(t.ok||t.d!==hj))return null;
  if(!t||t.k!==k){let q=null;const has=id=>cfg&&Array.isArray(cfg.quests)&&cfg.quests.some(x=>x.id===id);
    for(let i=0;i<FJ_TQ.length&&!q;i++){const c=FJ_TQ[(k-1+i)%FJ_TQ.length];if(!has(c.id)&&!(c.alt&&has(c.alt)))q=c;}
    if(q&&cfg&&Array.isArray(cfg.quests)){const o=Object.assign({},q);delete o.alt;cfg.quests.push(o);fjCfgSave();}
    t=f.temp={k,d:hj,q:q?q.id:"",ok:0};setTimeout(()=>{try{save();}catch(e){}},0);}
  const feitos=new Set(f.ses.filter(s=>s&&s.d&&s.tipo!=="C"&&s.d>=ant&&s.d<ini).map(s=>s.d)).size;
  let niv=0;try{niv=entries().filter(e=>/^forja:lv:/.test(e.q)&&String(e.date)>=ant&&String(e.date)<ini).length;}catch(e){}
  const q=FJ_TQ.find(x=>x.id===t.q);return {k,feitos,plan:fjWkGoal(f)*4,niv,q:q?q.title:""};}
function fjTempV(p,r){const b=fjEl("div","fjtemp");b.id="fjTemp";b.setAttribute("role","group");b.setAttribute("aria-labelledby","fjTempH");
  const h=fjEl("h3",null,"Nova temporada da Forja");h.id="fjTempH";b.append(h);
  const ul=fjEl("ul","sm fjsum");ul.append(fjEl("li",null,"Últimas 4 semanas: "+r.feitos+" de "+r.plan+" treinos"),fjEl("li",null,r.niv?r.niv+(r.niv>1?" níveis subidos":" nível subido"):"Níveis: firmes no lugar"));b.append(ul);
  if(r.q)b.append(fjEl("div","sm fjok","Quest nova já está em Hoje: "+r.q));
  b.append(fjBtn("go fjbig","Bora",()=>{const f=fjS();if(f.temp)f.temp.ok=1;save();fjCard();try{const s=$("fjStart")||$("fjFirst");if(s)s.focus({preventScroll:true});}catch(e){}},"fjTempOk"));p.append(b);
  // telas enxutas (tools/simple.js) podem ter recolhido o card da Forja: a tela da temporada não tem cabeçalho para abrir, então abre sozinha
  try{const sec=p.closest?p.closest("section.panel"):null;if(sec&&sec.classList.contains("fold")&&!sec.classList.contains("open")&&sec._fset)sec._fset(true);}catch(e){}}
// ---------- card em Hoje ----------
let fjEdit=false;
function fjReady(){const hid=id=>{const e=$(id);return !e||e.hidden;};return !!(cfg&&!cfg.blank&&cfg.quests&&cfg.quests.length)&&hid("quick")&&hid("onb")&&!document.body.classList.contains("onboarding");}
function fjCard(){let p=$("fjCard");const q=$("quests");const anchor=q&&q.closest(".wrap>section");if(!anchor)return;
  if(!p){p=fjEl("section","panel fjhome");p.id="fjCard";p.dataset.tab="hoje";}
  const f=fjS(),cu=f.cur,dia=f.dias.includes(fjDow()),feito=fjTodayE(),t=fjNext(f);
  // dia de treino: o card vem antes das tarefas; feito ou descanso: vai para depois, sem empurrar as tarefas
  // no 1º uso (body[data-hrstart]) quem posiciona a Forja é o hrOrder (tools/heroi.js), abaixo das tarefas
  const top=!!cu||(dia&&!feito);if(!p.parentNode||!document.body.dataset.hrstart){if(top){if(p.nextElementSibling!==anchor)anchor.before(p);}else if(anchor.nextElementSibling!==p)anchor.after(p);}
  // QA 60 s (B3): no dia 1, a Forja só aparece para quem escolheu "Saúde e corpo"
  let fo=null;try{fo=cfg&&cfg.profile&&Array.isArray(cfg.profile.focus)?cfg.profile.focus:null;}catch(e){}
  if(!fjReady()||(fo&&!fo.includes("corpo")&&typeof ascQuietD1==="function"&&ascQuietD1()&&!f.ses.length&&!cu)){p.hidden=true;return;}p.hidden=false;p.textContent="";
  const hd=fjEl("div","qhead");hd.append(fjEl("h2",null,"🔥 Forja"));
  const ed=fjBtn("link fjdl",f.dias.map(d=>FJ_DN[d]).join(" · ")+(fjHora(f)?" · "+fjHora(f):"")+" ✎",()=>{fjEdit=!fjEdit;fjCard();},"fjDaysBtn");ed.setAttribute("aria-label","Dias de treino: "+f.dias.map(d=>FJ_DN[d]).join(", ")+". Toque para mudar");ed.setAttribute("aria-expanded",fjEdit?"true":"false");hd.append(ed);p.append(hd);
  if(fjEdit){fjDays(p);fjHoraIn(p);}
  if(f.walk&&!cu){p.append(fjEl("div","sm","Caminhada em andamento · "+Math.floor(fjWalkMin(f))+" min"));p.append(fjBtn("go fjbig","Continuar caminhada",()=>fjOpen(),"fjResume"));return;}
  if(cu){p.append(fjEl("div","sm","Treino "+cu.tipo+" em andamento · exercício "+(cu.i+1)+" de "+FJ_TR[cu.tipo].length));p.append(fjBtn("go fjbig","Continuar treino",()=>fjOpen(),"fjResume"));return;}
  // temporada nova (1 tela, 1 botão); nunca por cima de treino aberto ou de outra janela (inmission)
  if(!document.body.classList.contains("inmission")){let r=null;try{r=fjTemp(f);}catch(e){}if(r){fjTempV(p,r);return;}}
  if(feito){const hj=f.ses.filter(s=>s&&s.d===todayKey()),so=hj.length&&hj.every(s=>s.tipo==="C");p.append(fjEl("div","sm fjok",(so?"Caminhada de hoje feita ✓":"Treino de hoje feito ✓")+" · próximo: Treino "+t+(fjNextDay(f)?" ("+fjNextDay(f)+")":"")));p.append(fjWkLine(f));return;}
  const wk=fjWeekDays(f,weekStart(todayKey())),ms=fjMissed(f);
  // 1º treino: começa pequeno (10 min, sem equipamento); o completo fica a 1 toque
  if(!f.ses.length){p.append(fjEl("div","sm fjline","1º treino: 10 min, sem equipamento."));
    const row=fjEl("div","row fjrow");row.append(fjBtn("go","Começar (10 min)",()=>fjOpen(true),"fjFirst"),fjBtn("ghost","Treino completo (~30 min)",()=>fjOpen(false),"fjStart"));p.append(row);
    p.append(fjBtn("link fjwalk","🚶 Hoje só uma caminhada de "+FJ_WALK+" min",fjWalk,"fjWalk"));}
  else if(dia){p.append(fjEl("div","sm fjline","Treino "+t+" · 5 exercícios · ~30 min"));
    if(ms)p.append(fjEl("div","sm fjback","Faltou "+(ms==="ontem"?"ontem":"na "+ms)+"? Normal. Um dia não quebra o hábito; o que pesa é faltar dois seguidos. Hoje vale até o Dia ruim."));
    else if(wk===2)p.append(fjEl("div","sm fjgoal","2 de 3 treinos na semana. Falta 1 para a Semana forjada (+"+FJ_XP.sem+" XP)."));
    p.append(fjWkLine(f,!ms&&wk===2));
    const row=fjEl("div","row fjrow");row.append(fjBtn("go","Começar",()=>fjOpen(false),"fjStart"),fjBtn("ghost","Dia ruim (10 min)",()=>fjOpen(true),"fjRuim"));p.append(row);
    p.append(fjBtn("link fjwalk","🚶 Hoje só uma caminhada de "+FJ_WALK+" min",fjWalk,"fjWalk"));}
  else{p.append(fjWkLine(f));p.append(fjEl("div","sm muted","Hoje é descanso. Próximo: Treino "+t+(fjNextDay(f)?" ("+fjNextDay(f)+")":"")+"."));
    const row=fjEl("div","row fjrow");row.append(fjBtn("ghost","Treinar mesmo assim",()=>fjOpen(false),"fjStart"),fjBtn("link","Dia ruim (10 min)",()=>fjOpen(true),"fjRuim"));p.append(row);
    p.append(fjBtn("link fjwalk","🚶 Caminhada de "+FJ_WALK+" min",fjWalk,"fjWalk"));}}
// ---------- Mais: Forja, meus níveis ----------
function fjPanel(){let p=$("fjPanel");const first=document.querySelector('.wrap>section[data-tab="mais"]');if(!first)return;
  if(!p){p=fjEl("section","panel fjlv");p.id="fjPanel";p.dataset.tab="mais";p.append(fjEl("h2",null,"🔥 Forja: meus níveis"));const b=fjEl("div","fjbody");b.id="fjBody";p.append(b);first.before(p);}
  const b=$("fjBody");if(!b)return;b.textContent="";const f=fjS();
  b.append(fjEl("div","sm muted","Treino em casa, sem equipamento. Bateu "+FJ_HI+" repetições (core: "+FJ_SHI+" s) em todas as "+FJ_SETS+" séries = o app sugere o próximo nível."));
  for(const k in FJ_MOV){const M=FJ_MOV[k],lv=f.lv[k];const d=fjEl("details","fjmov");d.dataset.mov=k;
    const s=fjEl("summary",null,M.n+" · nível "+lv+"/5 · "+M.L[lv-1]);d.append(s);
    const ol=fjEl("ol","sm fjlad");M.L.forEach((x,i)=>ol.append(fjEl("li",i+1<lv?"ok":i+1===lv?"cur":"",x+(i+1<lv?" ✓":i+1===lv?" ← você":""))));d.append(ol);
    const L=f.last[k];d.append(fjEl("div","sm muted",lv>=5?"Nível máximo. Para evoluir: descida em 3 s e pausa de 1 s embaixo.":"Para subir: "+fjTop(k)+" "+fjUnit(k)+" em todas as "+FJ_SETS+" séries"+(Array.isArray(L)&&L.length?" (última vez: "+L.join(" / ")+")":"")+"."));
    b.append(d);}
  const dw=fjEl("div","fjsub");dw.id="fjDw";dw.append(fjEl("div","sm","Dias de treino"));fjDays(dw);fjHoraIn(dw);b.append(dw);
  const pl=fjEl("div","row");pl.append(fjBtn("ghost",f.pil===true?"Tirar as quests dos 4 pilares":"Colocar as quests dos 4 pilares em Hoje",()=>fjPil(f.pil!==true),"fjPilT"));b.append(pl);
  const ws=weekStart(todayKey());b.append(fjEl("div","sm muted","Esta semana: "+fjWeekDays(f,ws)+" de 3 treinos · total: "+f.ses.length+" treinos"));
  const st=fjEl("details","fjstop");st.append(fjEl("summary",null,"⚠ Quando parar"),fjEl("p","sm",FJ_SAFE));b.append(st);}
// ---------- leitura para outros módulos (Desafio Forja 30): só lê, nunca grava ----------
// fjDia("AAAA-MM-DD"): "dor" | "treino" | "ruim" | "caminhada" | null (o mais forte do dia)
function fjDia(d){const f=prog&&prog.forja;if(!f||!Array.isArray(f.ses))return null;const hj=f.ses.filter(s=>s&&s.d===d);if(!hj.length)return null;
  if(hj.some(s=>s.dor))return "dor";if(hj.some(s=>s.tipo!=="C"&&!s.ruim))return "treino";if(hj.some(s=>s.tipo!=="C"))return "ruim";return "caminhada";}
// fjNivelSubiu("AAAA-MM-DD"): true se algum movimento subiu de nível no Forja nesse dia ou depois
function fjNivelSubiu(desde){try{return entries().some(e=>/^forja:lv:/.test(e.q)&&String(e.date)>=String(desde));}catch(e){return false;}}
// os módulos daqui de dentro chamam fjDia/fjNivelSubiu direto; o teste e o console leem por window.ascForja (só leitura)
try{window.ascForja=Object.freeze({dia:fjDia,nivelSubiu:fjNivelSubiu});}catch(e){}
function fjUI(){try{fjCard();fjPanel();}catch(e){}}
// conquista oculta "Aço" (tools/secret.js): 4 semanas seguidas com 3 treinos
if(typeof SEC!=="undefined"&&Array.isArray(SEC)&&!SEC.some(s=>s[0]==="s_aco"))SEC.push(["s_aco","⚙️","Aço","Forjado no Aço","Quatro semanas sem deixar a forja apagar.","4 semanas seguidas com 3 treinos. Isso já não é fase, é hábito: o ciclo de parar foi quebrado.",40]);
// ▶ na quest de treino do perfil abre o Forja no lugar do timer genérico
if(typeof msOpen==="function"){const _mo=msOpen;msOpen=function(q){if(q&&q.id==="s_treino"){fjOpen(false);return;}return _mo.apply(this,arguments);};}
{const _r=render;render=function(){try{fjEnsure();}catch(e){}_r.apply(this,arguments);fjUI();};}
// uma janela por vez (#135): com o Forja aberto, a galeria de classes automática espera ele fechar e os avisos da vitória passarem.
// Trocar de classe pela pílula (openCls.force) continua abrindo na hora.
let fjClsT=0,fjShutAt=0; // só segura a galeria por causa do Forja: aberto, ou fechado há menos de 10 s com aviso na tela
setTimeout(()=>{if(typeof openCls!=="function")return;const _oc=openCls;openCls=function(){try{if(!openCls.force){const fs=$("fjSheet");
  const busy=(fs&&!fs.hidden)||Date.now()-fjShutAt<10000&&((typeof sysQ!=="undefined"&&sysQ.length)||[...document.querySelectorAll(".sysmodal,.levelup")].some(m=>!m.hidden&&m.getClientRects().length));
  if(busy){clearTimeout(fjClsT);fjClsT=setTimeout(()=>{try{openCls();}catch(e){}},1500);return;}}}catch(e){}return _oc.apply(this,arguments);};},0);
document.addEventListener("keydown",e=>{const m=$("fjSheet");if(!m||m.hidden)return;if(e.key==="Escape"){fjClose();return;}
  if(e.key==="Tab"){const f=[...m.querySelectorAll("button,summary,[tabindex]")].filter(x=>!x.disabled&&x.getClientRects().length);if(!f.length)return;
    const i=f.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus();}else if(!e.shiftKey&&(i<0||i===f.length-1)){e.preventDefault();f[0].focus();}}});
setTimeout(fjUI,0);
