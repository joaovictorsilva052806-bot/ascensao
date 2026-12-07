// ---------- Estudo (aba Foco): Hoje com 3 tarefas, prazos com alerta, flashcards com revisão espaçada e horas complementares ----------
// Feito para quem tem TDAH: uma tarefa em destaque, blocos de 25 min no timer que já existe, pausa de 5 (15 a cada 4 blocos).
// Grava prog.st = {tasks:[], hc:{goal,items:[]}, cfg:{blocks,train,sleep}, blk:{dia:n}, cur, curEnd, pause} (pequeno, sobe com o progresso).
// Os flashcards ficam só no aparelho, numa chave própria (ST_CK): podem crescer muito e a planilha guarda o progresso numa célula só (limite de 50 mil caracteres).
// XP novo: "st:t:<id>" (+10, tarefa entregue no prazo) e "st:c:<dia>" (+1 por card revisado, até 10 por dia).
const ST_INT=[1,3,7,14,30],ST_SESS=10,ST_CARDXP=10,ST_TYPES={adm:"Administrativo",prova:"Prova",atividade:"Atividade",trabalho:"Trabalho"};
function stS(){prog.st=prog.st||{};const s=prog.st;s.tasks=s.tasks||[];s.hc=s.hc||{goal:0,items:[]};s.hc.items=s.hc.items||[];
  s.cfg=s.cfg||{};s.blk=s.blk||{};
  // mantém o progresso pequeno: tarefa entregue e contagem de blocos com mais de 60 dias saem
  const old=stAdd(todayKey(),-60);if(s.tasks.some(t=>t.done&&t.done<old))s.tasks=s.tasks.filter(t=>!(t.done&&t.done<old));
  for(const k in s.blk)if(k<old)delete s.blk[k];return s;}
const ST_CK="asc-u-stcards";let stCards=null;
function stC(){if(stCards)return stCards;try{stCards=JSON.parse(localStorage.getItem(ST_CK)||"[]");}catch(e){stCards=null;}if(!Array.isArray(stCards))stCards=[];return stCards;}
function stCSave(){try{localStorage.setItem(ST_CK,JSON.stringify(stC()));}catch(e){toast("Sem espaço no aparelho para mais cards.");}}
function stEl(t,c,x){const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
// botão travado: continua tocável (o toque explica o porquê), mas com cara de desligado
function stOff(b){b.setAttribute("aria-disabled","true");b.classList.add("stoff");}
function stBtn(txt,cls,fn,lab){const b=stEl("button",cls||"ghost",txt);b.type="button";b.dataset.fk=txt;if(lab)b.setAttribute("aria-label",lab);b.addEventListener("click",fn);return b;}
function stId(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6);}
function stAdd(k,n){const [y,m,d]=k.split("-").map(Number);const x=new Date(y,m-1,d);x.setDate(x.getDate()+n);return dkey(x);}
function stDays(due){if(!due)return null;const [y,m,d]=String(due).split("-").map(Number);if(!y)return null;const t=new Date();t.setHours(0,0,0,0);return Math.round((new Date(y,m-1,d)-t)/864e5);}
function stWhen(dd){return dd==null?"sem data":dd<0?"atrasado "+(-dd)+(dd===-1?" dia":" dias"):dd===0?"é hoje":dd===1?"amanhã":"em "+dd+" dias";}
// ---- ordem do "Hoje": o passo de 10 min que a pessoa acabou de criar, depois administrativo; depois prazo, peso e tarefa mais curta ----
function stOrder(a,b){const rk=t=>t.step?0:t.type==="adm"?1:2;const A=rk(a),B=rk(b);if(A!==B)return A-B;
  const da=stDays(a.due),db=stDays(b.due);const x=(da==null?9e9:da)-(db==null?9e9:db);if(x)return x;
  return (b.w||2)-(a.w||2)||(a.blocks||1)-(b.blocks||1);}
function stOpen(){const tk=todayKey();return stS().tasks.filter(t=>!t.done&&t.sn!==tk).sort(stOrder);}
function stToday(){return stOpen().slice(0,3);}
// ---- treino e sono: nada de estudo no treino ±30 min nem 1 h antes de dormir ----
// Sem configuração, usa a tarefa de treino da rotina (dias + q.from) quando existir.
function stTrain(){const c=stS().cfg.train;if(c===false)return null; // desligado no ajuste: não volta a ler da rotina
  if(c&&Array.isArray(c.days)&&Number.isFinite(+c.hour))return {days:c.days,hour:+c.hour,dur:+c.dur||60};
  const q=((cfg&&cfg.quests)||[]).find(q=>q&&(/treino|academia|gym/i.test(q.id+" "+q.title))&&Number.isFinite(+q.from)&&q.from!==""&&q.from!=null);
  return q?{days:q.days||[0,1,2,3,4,5,6],hour:+q.from,dur:60,auto:true}:null;}
function stTrainDay(d){const t=stTrain();if(!t)return false;d=d||new Date();return t.days.includes((d.getDay()+6)%7);}
// devolve o motivo e a hora em que o estudo volta, ou null se agora pode estudar
// janelas em minutos do dia, dando a volta na meia-noite (treino às 0h, dormir à meia-noite)
const stIn=(m,a,len)=>((m-a)%1440+1440)%1440<len;
function stBlocked(now){now=now||new Date();const m=now.getHours()*60+now.getMinutes();const t=stTrain();
  if(t&&stTrainDay(now)){const a=t.hour*60-30,len=t.dur+60;if(stIn(m,a,len))return {why:"treino",back:(a+len)%1440};}
  const sl=stS().cfg.sleep;const sh=Number.isFinite(+sl)&&sl!==""&&sl!=null?+sl:null;
  if(sh!=null&&stIn(m,sh*60-60,60))return {why:"sono",back:null};
  return null;}
function stGoal(){const g=+stS().cfg.blocks||4;return Math.max(1,stTrainDay()?g-1:g);}
function stHM(min){return pad(Math.floor(min/60)%24)+":"+pad(min%60);}
// ---- timer: usa o foco que já existe; ao terminar, pergunta como foi ----
function stStart(t){const s=stS();if(prog.focus&&prog.focus.end){toast("Já tem um bloco rodando.");return;}
  // #138: no horário do treino nenhum botão liga bloco de estudo (nem o "Começar esta" das outras tarefas)
  const bk=stBlocked();if(bk&&bk.why==="treino"){toast("Hora do treino. Estudo volta às "+stHM(bk.back)+".");return;}
  s.cur=t.id;s.pause=null;const sel=$("focusQuest");if(sel){try{fillFocusSelect();}catch(e){}sel.value="";}
  startFocus(25);s.curEnd=prog.focus&&prog.focus.end;save();stRender();}
function stAfterBlock(id){const s=stS(),tk=todayKey();s.blk[tk]=(s.blk[tk]||0)+1;const t=s.tasks.find(x=>x.id===id);
  if(t)t.bd=(t.bd||0)+1;s.ask=id;s.cur=null;s.curEnd=null;save();stRender();
  const p=$("stPanel");if(p&&typeof goTab==="function"&&document.body.dataset.tab!=="foco")goTab("foco");}
function stPause(){const s=stS(),n=s.blk[todayKey()]||0;const min=n>0&&n%4===0?15:5;s.pause={end:Date.now()+min*60000,min};s.ask=null;save();stRender();}
function stDone(t){const s=stS();t.done=todayKey();s.ask=null;const dd=stDays(t.due);
  if(dd==null||dd>=0)addXP({q:"st:t:"+t.id,kind:"full",xp:10,stat:"mente",bonus:0,t:new Date().toISOString()},"Entregue no prazo: "+t.t+". +10 XP");
  else{save();toast("Entregue: "+t.t);}stRender();}
// "Travei" ou 2º adiamento: quebrar em um passo de 10 min, que entra no topo
function stBreak(t){const s=stS();s.brk=t.id;s.ask=null;save();stRender();setTimeout(()=>{const i=$("stBrkIn");if(i)i.focus();},50);}
function stSnooze(t){const tk=todayKey();if((t.sc||0)>=1){stBreak(t);return;}t.sc=(t.sc||0)+1;t.sn=tk;save();stRender();toast("Adiado para amanhã. Se travar de novo, a gente quebra em pedaço menor.");}
// ---- flashcards: caixas 1-3-7-14-30 dias; errou volta para 1 dia ----
function stDue(){const tk=todayKey();return stC().filter(c=>!c.next||c.next<=tk);}
function stGrade(c,ok){const tk=todayKey();if(ok){c.box=Math.min(ST_INT.length-1,(c.box==null?-1:c.box)+1);}else c.box=0;c.next=stAdd(tk,ST_INT[c.box]);}
function stCardXP(){const tk=todayKey(),k="st:c:"+tk;const e=(prog.log[tk]||[]).find(x=>x.q===k);
  if(e){if(e.xp<ST_CARDXP){const b=levelOf(totalXP());e.xp++;save();const a=levelOf(totalXP());if(a>b)levelUp(a);}return;}addXP({q:k,kind:"full",xp:1,stat:"mente",bonus:0,t:new Date().toISOString()},"Revisão do dia: +XP por card");}
// importa "frente;verso" (ou tab / vírgula), um card por linha
function stParse(txt,deck){const out=[];for(const ln of String(txt||"").split(/\r?\n/)){const l=ln.trim();if(!l)continue;
    const sep=l.includes(";")?";":l.includes("\t")?"\t":",";const i=l.indexOf(sep);if(i<1)continue;const f=l.slice(0,i).trim(),b=l.slice(i+1).trim();
    if(f&&b)out.push({id:stId(),deck:deck||"Geral",f:f.slice(0,300),b:b.slice(0,600),box:null,next:null});}return out;}
// ---- horas complementares: só "validado" conta como cumprido ----
function stHC(){const h=stS().hc;let v=0,c=0;for(const i of h.items){const n=+i.h||0;if(i.st==="validado")v+=n;else if(i.st==="concluido")c+=n;}return {v,c,goal:+h.goal||0};}
// ---- baralhos prontos e simulado: o conteúdo (do ATLAS) fica em estudo-baralhos.json, fora do código, e só baixa quando a pessoa abre a seção ----
// Card pronto entra no aparelho (ST_CK) com id fixo "pk:<baralho>:<card>": adicionar de novo não duplica nem mexe no que já foi revisado ou editado,
// e a pergunta que a pessoa já tinha colado à mão (mesma frente) também não entra de novo.
// Simulado: até ST_QN questões sorteadas, alternativas embaralhadas, resposta comentada na hora. Cada resposta conta como card revisado
// (mesmo XP "st:c:<dia>", mesmo teto do dia: nada muda na economia). Errou: a questão vira card do baralho, para revisar hoje.
// Grava só o placar em prog.st.qz = {<baralho>:{b: melhor %, u: último %, n: vezes, d: dia}} (pequeno, cabe na célula da planilha).
const ST_QN=10;let stPk=null,stPkSt=0,stQz=null; // stPkSt: 0 = parado, 1 = baixando, 2 = falhou (só tenta de novo no toque)
function stPkUrl(){return (location.pathname.indexOf("/comecar/")>=0?"../":"")+"estudo-baralhos.json";}
// confere tudo o que vem do arquivo: campo faltando, gabarito fora das alternativas ou texto grande demais = o item fica de fora
function stPkClean(j){const S=(x,n)=>typeof x==="string"?x.trim().slice(0,n):"",out=[];
  for(const d of (j&&Array.isArray(j.baralhos)?j.baralhos:[])){if(!d||!S(d.id,40)||!S(d.titulo,60))continue;
    const cards=(Array.isArray(d.cards)?d.cards:[]).filter(c=>c&&S(c.id,40)&&S(c.f,300)&&S(c.b,600)).map(c=>({id:S(c.id,40),f:S(c.f,300),b:S(c.b,600)}));
    const quiz=(Array.isArray(d.quiz)?d.quiz:[]).filter(q=>q&&S(q.id,40)&&S(q.p,300)&&Array.isArray(q.o)&&q.o.length>=2&&q.o.length<=5&&q.o.every(o=>S(o,200))&&Number.isInteger(q.c)&&q.c>=0&&q.c<q.o.length)
      .map(q=>({id:S(q.id,40),p:S(q.p,300),o:q.o.map(o=>S(o,200)),c:q.c,e:S(q.e,400)}));
    if(cards.length||quiz.length)out.push({id:S(d.id,40),titulo:S(d.titulo,60),area:S(d.area,40),fontes:S(d.fontes,400),meta:+d.meta>0&&+d.meta<=1?+d.meta:.6,cards,quiz});}
  return out;}
function stPkLoad(force){if(stPk||stPkSt===1||(stPkSt===2&&!force))return;stPkSt=1;
  fetch(stPkUrl(),{cache:"no-cache"}).then(r=>r.ok?r.json():Promise.reject(r.status)).then(j=>{stPk=stPkClean(j);stPkSt=0;},()=>{stPkSt=2;}).then(()=>stRender());}
const stNorm=x=>String(x||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9]+/g," ").trim();
function stPkIn(d){const cs=stC(),ids=new Set(cs.map(c=>c.id)),fs=new Set(cs.map(c=>stNorm(c.f)));return {ids,fs,n:d.cards.filter(c=>ids.has("pk:"+d.id+":"+c.id)||fs.has(stNorm(c.f))).length};}
function stPkAdd(d){const {ids,fs}=stPkIn(d),cs=stC();let n=0;
  for(const c of d.cards){const id="pk:"+d.id+":"+c.id,k=stNorm(c.f);if(ids.has(id)||fs.has(k))continue;cs.push({id,deck:d.titulo,f:c.f,b:c.b,box:null,next:null});ids.add(id);fs.add(k);n++;}
  if(n)stCSave();return n;}
function stMix(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const ST_L="ABCDE",stN=(n,w)=>n+" "+w+(n===1?"":"s");
function stQzFocus(sel){setTimeout(()=>{const b=document.querySelector(sel);if(b)b.focus({preventScroll:true});},30);}
function stQzStart(d){if(!d.quiz.length)return;const q=stMix(d.quiz.slice()).slice(0,ST_QN).map(x=>{const o=stMix(x.o.map((_,i)=>i));return {id:x.id,p:x.p,o:o.map(i=>x.o[i]),c:o.indexOf(x.c),e:x.e};});
  stQz={id:d.id,t:d.titulo,meta:d.meta,fontes:d.fontes,q,i:0,ok:0,pick:null,err:[],end:false};stRev=null;stEdC=null;stRender();stQzFocus("#stPanel .stqopt");}
function stQzPick(k){const z=stQz;if(!z||z.end||z.pick!=null)return;const q=z.q[z.i];z.pick=k;if(k===q.c)z.ok++;else z.err.push(q);stCardXP();stRender();stQzFocus("#stQzNext");}
function stQzNext(){const z=stQz;if(!z||z.pick==null)return;z.i++;z.pick=null;if(z.i>=z.q.length)stQzEnd();stRender();stQzFocus(z.end?"#stQzRev,#stQzClose":"#stPanel .stqopt");}
function stQzEnd(){const z=stQz,s=stS(),cs=stC();z.end=true;const pct=Math.round(z.ok/z.q.length*100);s.qz=s.qz||{};const r=s.qz[z.id]||{};
  s.qz[z.id]={b:Math.max(+r.b||0,pct),u:pct,n:(+r.n||0)+1,d:todayKey()};
  // errou: a questão vira card do mesmo baralho, para revisar hoje (se já era card, volta para o começo da escada)
  z.rev=[];for(const q of z.err){const id="qz:"+z.id+":"+q.id,a=q.o[q.c];let c=cs.find(x=>x.id===id);
    if(!c){c={id,deck:z.t,f:q.p,b:("✓ "+a+(/[.!?]$/.test(a)?"":".")+(q.e?" "+q.e:"")).slice(0,600),box:null,next:null};cs.push(c);}else{c.box=null;c.next=null;}z.rev.push(id);}
  if(z.rev.length)stCSave();save();}

// ---------- tela ----------
function stPanel(){let p=$("stPanel");if(p)return p;const fp=$("focusPanel");if(!fp)return null;
  p=stEl("section","panel stpanel");p.id="stPanel";p.dataset.tab="foco";
  p.dataset.sf="1"; // fica sempre aberto (telas enxutas recolhem o resto): o "Hoje" do estudo precisa estar à vista
  fp.after(p);return p;}
function stField(lab,inp){const l=stEl("label","stf");l.append(stEl("span","sm muted",lab),inp);return l;}
function stInput(id,type,ph,max){const i=document.createElement("input");i.id=id;i.type=type||"text";if(ph)i.placeholder=ph;if(max)i.maxLength=max;return i;}
function stSelect(id,opts,v){const s=document.createElement("select");s.id=id;for(const [k,t] of opts){const o=stEl("option",null,t);o.value=k;s.append(o);}if(v!=null)s.value=v;return s;}
function stDetails(sum,open){const d=document.createElement("details");d.className="stdet";const s=stEl("summary",null,sum);d.append(s);if(open)d.open=true;return d;}
let stTick=null,stRev=null,stEdC=null,stEdH=null;
// apagar com 2 toques (mesmo jeito do ✕ dos Prazos): 1º toque pergunta, volta sozinho em 3 s (#139)
function stSure(b,lab,fn){b.addEventListener("click",()=>{if(b.dataset.sure){fn();return;}const t0=b.textContent,a0=b.getAttribute("aria-label");
  b.dataset.sure="1";b.textContent="Apagar?";b.setAttribute("aria-label","Toque de novo para apagar "+lab);setTimeout(()=>{if(b.isConnected&&b.dataset.sure){delete b.dataset.sure;b.textContent=t0;if(a0)b.setAttribute("aria-label",a0);}},3000);});return b;}
function stRender(){const p=stPanel();if(!p)return;const s=stS(),tk=todayKey();
  if(s.cur&&!(prog.focus&&prog.focus.end&&prog.focus.end===s.curEnd)){s.cur=null;s.curEnd=null;save();} // o foco acabou por outro caminho
  // o painel é refeito a cada ação: guarda quem tinha o foco do teclado/leitor de tela para devolver depois
  const ae=document.activeElement,fk=ae&&p.contains(ae)?(ae.dataset.fk||"go"):null;
  const keep={};for(const d of p.querySelectorAll("details[data-k]"))keep[d.dataset.k]=d.open;
  p.textContent="";const hd=stEl("div","qhead");hd.append(stEl("h2",null,"📚 Estudo"));
  const nb=s.blk[tk]||0,gl=stGoal();hd.append(stEl("span","xp mono",nb+"/"+gl+" blocos hoje"));p.append(hd);
  const run=!!(prog.focus&&prog.focus.end&&s.cur);
  // 1) depois do bloco: como foi?
  if(s.ask){const t=s.tasks.find(x=>x.id===s.ask);const box=stEl("div","stbox stask");box.setAttribute("role","status");box.append(stEl("b",null,"Bloco feito"+(t?": "+t.t:"")+". Como foi?"));
    const r=stEl("div","row");
    if(t)r.append(stBtn("✓ Terminei a tarefa","go",()=>stDone(t)));
    r.append(stBtn("Avancei","ghost",()=>stPause()));
    if(t)r.append(stBtn("Travei","ghost",()=>stBreak(t)));
    box.append(r);p.append(box);}
  // 2) quebrar em passo menor
  if(s.brk){const t=s.tasks.find(x=>x.id===s.brk);const box=stEl("div","stbox");
    box.append(stEl("b",null,"Quebra em um passo de 10 min"),stEl("div","sm muted","Qual é a menor coisa que dá para fazer agora? Ex.: abrir o material e ler só o 1º tópico."));
    const i=stInput("stBrkIn","text","Primeiro passo",120);box.append(i);const r=stEl("div","row");
    r.append(stBtn("Pôr no topo","go",()=>{const v=i.value.trim();if(!v){i.focus();return;}
      s.tasks.push({id:stId(),t:v,disc:t?t.disc:"",type:t&&t.type==="adm"?"adm":"atividade",due:todayKey(),w:3,blocks:1,step:1});
      if(t){t.sn=null;}s.brk=null;save();stRender();}));
    r.append(stBtn("Cancelar","ghost",()=>{s.brk=null;save();stRender();}));box.append(r);p.append(box);}
  // 3) pausa
  const pz=s.pause&&s.pause.end>Date.now()?s.pause:null;
  if(pz){const box=stEl("div","stbox stpause");box.append(stEl("b",null,"☕ Pausa de "+pz.min+" min"),stEl("div","timer sttimer mono",fmt(pz.end-Date.now())));
    box.append(stEl("div","sm muted","Levanta, bebe água, olha longe. Nada de celular."));box.append(stBtn("Pular pausa","ghost",()=>{s.pause=null;save();stRender();}));p.append(box);
    if(!stTick)stTick=setInterval(()=>{const q=stS().pause;if(!q||q.end<=Date.now()){clearInterval(stTick);stTick=null;if(q){stS().pause=null;save();toast("Pausa acabou. Bora o próximo bloco?");}stRender();return;}const e=document.querySelector("#stPanel .sttimer");if(e)e.textContent=fmt(q.end-Date.now());},1000);}
  else if(s.pause){s.pause=null;}
  // 4) Hoje: até 3 tarefas, uma em destaque
  const bl=stBlocked();
  if(bl){const m=stEl("div","stbox stblock");m.append(stEl("b",null,bl.why==="treino"?"🏋️ Hora do treino":"🌙 Hora de desacelerar"));
    m.append(stEl("div","sm muted",bl.why==="treino"?"Estudo volta às "+stHM(bl.back)+". Treino também é tarefa.":"Perto da hora de dormir: revisão leve só se quiser, nada de matéria nova."));p.append(m);}
  const list=stToday(),all=stOpen();
  if(!s.tasks.length){p.append(stEl("div","sm muted","Cadastre a próxima prova, atividade ou documento. O app escolhe o que vem primeiro."));}
  else if(!list.length){p.append(stEl("div","sm stall","Nada pendente para hoje. Vitória: revisa os cards ou descansa."));}
  list.forEach((t,i)=>{const dd=stDays(t.due);const row=stEl("div","sttask"+(i===0?" top":"")+(dd!=null&&dd<0?" late":dd!=null&&dd<=7?" hot":""));row.dataset.id=t.id;
    const top=stEl("div","sttop");const ti=stEl("b",null,(t.type==="adm"?"📌 ":"")+t.t);top.append(ti,stEl("span","sm mono stdue",stWhen(dd)));row.append(top);
    const meta=[ST_TYPES[t.type]||"Tarefa"];if(t.disc)meta.push(t.disc);meta.push((t.blocks||1)+" bloco"+((t.blocks||1)>1?"s":"")+" de 25 min");if(t.bd)meta.push(t.bd+" feito"+(t.bd>1?"s":""));
    row.append(stEl("div","sm muted",meta.join(" · ")));
    if(i===0){const r=stEl("div","row");
      if(run&&s.cur===t.id)r.append(stEl("span","sm stgo","⏱ Bloco rodando no timer acima"));
      else{const b=stBtn("▶ Começar 25 min","go",()=>stStart(t),"Começar 25 minutos em "+t.t);if(bl&&bl.why==="treino")stOff(b);r.append(b);
        r.append(stBtn("Não consigo agora","ghost",()=>stSnooze(t)));}
      row.append(r);}
    else{const r=stEl("div","row");const cb=stBtn("Começar esta","ghost",()=>stStart(t));if(bl&&bl.why==="treino")stOff(cb);r.append(cb,stBtn("✓ Entreguei","ghost",()=>stDone(t),"Marcar "+t.t+" como entregue"));row.append(r);}
    p.append(row);});
  if(all.length>3)p.append(stEl("div","sm muted","+ "+(all.length-3)+" na fila. Uma coisa de cada vez."));
  // 5) nova tarefa / prazo
  {const d=stDetails("+ Prova, atividade ou prazo",keep.add);d.dataset.k="add";const f=stEl("div","stform");
    const ti=stInput("stT","text","Ex.: Prova 2 de Disciplina A",80),di=stInput("stD","text","Disciplina (opcional)",40),ty=stSelect("stTy",Object.entries(ST_TYPES),"prova"),
      du=stInput("stDue","date"),w=stSelect("stW",[["3","Peso alto"],["2","Peso médio"],["1","Peso baixo"]],"2"),bk=stSelect("stBk",[["1","1 bloco (25 min)"],["2","2 blocos"],["3","3 blocos"],["4","4 blocos"],["6","6 blocos"]],"2");
    f.append(stField("O quê",ti),stField("Disciplina",di),stField("Tipo",ty),stField("Prazo",du),stField("Peso",w),stField("Tempo estimado",bk));
    f.append(stBtn("Salvar","go",()=>{const v=ti.value.trim();if(!v){ti.focus();return;}s.tasks.push({id:stId(),t:v,disc:di.value.trim(),type:ty.value,due:du.value||null,w:+w.value,blocks:+bk.value});
      save();stRender();toast("Salvo. Alerta a 7, 3 e 1 dia do prazo.");}));d.append(f);p.append(d);}
  // 6) prazos (todos, com alerta)
  // tarefa sem data também entra (no fim, "sem data"): era a única sem ✕ e ficava presa no Hoje (#137)
  {const pend=s.tasks.filter(t=>!t.done).sort((a,b)=>!a.due?(!b.due?0:1):!b.due?-1:a.due<b.due?-1:a.due>b.due?1:0);
    if(pend.length){const d=stDetails("📅 Prazos ("+pend.length+")",keep.due);d.dataset.k="due";const ul=stEl("ul","stlist");
      for(const t of pend){const dd=stDays(t.due);const li=stEl("li",dd==null?"":dd<0?"late":dd<=7?"hot":"");li.append(stEl("span",null,(t.type==="adm"?"📌 ":"")+t.t),stEl("span","sm mono",stWhen(dd)));
        const x=stBtn("✕","ghost stx",()=>{if(x.dataset.sure){s.tasks=s.tasks.filter(y=>y.id!==t.id);save();stRender();toast("Apagado: "+t.t);return;}
          x.dataset.sure="1";x.textContent="Apagar?";x.setAttribute("aria-label","Toque de novo para apagar "+t.t);setTimeout(()=>{if(x.isConnected){delete x.dataset.sure;x.textContent="✕";x.setAttribute("aria-label","Apagar "+t.t);}},3000);},"Apagar "+t.t);li.append(x);ul.append(li);}
      d.append(ul);p.append(d);}}
  // 7) flashcards
  {const due=stDue();const d=stDetails("🧠 Flashcards · "+due.length+" para revisar hoje",keep.cards||!!stRev);d.dataset.k="cards";
    if(stRev&&stRev.q.length&&stEdC===stRev.q[0].id){const c=stRev.q[0];const box=stEl("div","stbox stcard");box.append(stEl("div","sm muted","Editar card"));
      const ed=stInput("stEd","text","Baralho",40),ef=stInput("stEf","text","Frente (pergunta)",300),eb=stInput("stEb","text","Verso (resposta)",600);ed.value=c.deck||"";ef.value=c.f;eb.value=c.b;
      const f=stEl("div","stform");f.append(stField("Baralho",ed),stField("Frente",ef),stField("Verso",eb));
      const r=stEl("div","row");r.append(stBtn("Salvar card","go",()=>{const a=ef.value.trim(),b=eb.value.trim();if(!a||!b){(a?eb:ef).focus();return;}
        const real=stC().find(x=>x.id===c.id);for(const o of [c,real])if(o){o.f=a;o.b=b;o.deck=ed.value.trim()||"Geral";}stEdC=null;stCSave();stRender();toast("Card salvo.");}),
        stBtn("Cancelar","ghost",()=>{stEdC=null;stRender();}));f.append(r);box.append(f);d.append(box);}
    else if(stRev&&stRev.q.length){const c=stRev.q[0];const box=stEl("div","stbox stcard");box.append(stEl("div","sm muted",c.deck+" · "+(stRev.n+1)+" de "+stRev.tot));
      box.append(stEl("div","stfront",c.f));
      if(stRev.show){box.append(stEl("div","stback",c.b));const r=stEl("div","row");
        r.append(stBtn("Errei","ghost",()=>stAnswer(false)),stBtn("Acertei","go",()=>stAnswer(true)));box.append(r);}
      else box.append(stBtn("Mostrar resposta","go",()=>{stRev.show=true;stRender();}));
      const r2=stEl("div","row stcardx");r2.append(stBtn("Parar","ghost",()=>{stRev=null;stEdC=null;stRender();}),
        stBtn("✎ Editar","ghost",()=>{stEdC=c.id;stRender();setTimeout(()=>{const i=$("stEf");if(i)i.focus();},50);},"Editar este card"),
        stSure(stBtn("✕ Apagar","ghost stx",()=>{},"Apagar este card"),"este card",()=>{stCards=stC().filter(x=>x.id!==c.id);stCSave();stRev.q.shift();stRev.tot--;
          if(!stRev.q.length){const n=stRev.n;stRev=null;toast(n?"Card apagado. Revisão feita: "+n+" cards.":"Card apagado.");}else toast("Card apagado.");stRender();}));
      box.append(r2);d.append(box);}
    else{if(due.length){d.append(stBtn("Revisar "+Math.min(ST_SESS,due.length)+" agora (cabe em 5 min)","go",()=>{const q=stDue().slice(0,ST_SESS);stRev={q,n:0,tot:q.length,show:false};stRender();}));}
      else d.append(stEl("div","sm muted",stC().length?"Tudo revisado hoje. Os próximos voltam no dia certo.":"Nenhum card ainda. Crie abaixo ou cole uma lista."));
      const f=stEl("div","stform");const dk=stInput("stDk","text","Baralho (ex.: Disciplina A)",40);dk.value=s.cfg.deck||"";const fr=stInput("stFr","text","Frente (pergunta)",300),bk=stInput("stBkv","text","Verso (resposta)",600);
      f.append(stField("Baralho",dk),stField("Frente",fr),stField("Verso",bk));
      f.append(stBtn("+ Card","go",()=>{const a=fr.value.trim(),b=bk.value.trim();if(!a||!b){(a?bk:fr).focus();return;}const dv=dk.value.trim();s.cfg.deck=dv;stC().push({id:stId(),deck:dv||"Geral",f:a,b,box:null,next:null});stCSave();save();stRender();toast("Card criado.");setTimeout(()=>{const i=$("stFr");if(i)i.focus();},50);}));
      const ta=document.createElement("textarea");ta.id="stCsv";ta.rows=3;ta.placeholder="Colar vários: frente;verso (1 por linha)";
      f.append(stField("Importar lista",ta),stBtn("Importar","ghost",()=>{const n=stParse(ta.value,dk.value.trim());if(!n.length){toast("Nada para importar. Use frente;verso.");return;}s.cfg.deck=dk.value.trim();stC().push(...n);stCSave();save();stRender();toast(n.length+" cards importados.");}));
      d.append(f);}
    p.append(d);}
  // 7b) baralhos prontos e simulado (o arquivo só baixa quando a seção abre; sem internet, avisa e tenta de novo no toque)
  {const d=stDetails("📦 Baralhos prontos e simulados",keep.pk||!!stQz);d.dataset.k="pk";d.addEventListener("toggle",()=>{if(d.open)stPkLoad();});
    const z=stQz;
    if(z&&!z.end){const q=z.q[z.i],box=stEl("div","stbox stqz");
      box.append(stEl("div","sm muted",z.t+" · questão "+(z.i+1)+" de "+z.q.length+" · ✓ "+z.ok));
      const pq=stEl("div","stfront",q.p);pq.id="stQzQ";box.append(pq);
      const g=stEl("div","stqopts");g.setAttribute("role","group");g.setAttribute("aria-labelledby","stQzQ");
      q.o.forEach((o,k)=>{const b=stBtn(ST_L[k]+") "+o,"ghost stqopt",()=>stQzPick(k),"Alternativa "+ST_L[k]+": "+o);
        if(z.pick!=null){b.setAttribute("aria-disabled","true");if(k===q.c){b.classList.add("ok");b.setAttribute("aria-label","Certa, "+ST_L[k]+": "+o);}else if(k===z.pick){b.classList.add("no");b.setAttribute("aria-label","Sua resposta, errada, "+ST_L[k]+": "+o);}}
        g.append(b);});box.append(g);
      if(z.pick!=null){const hit=z.pick===q.c,fb=stEl("div","sm stqfb "+(hit?"ok":"no"),(hit?"✓ Certo. ":"✗ Era a "+ST_L[q.c]+". ")+(q.e||""));fb.setAttribute("role","status");box.append(fb);
        const nx=stBtn(z.i+1<z.q.length?"Próxima questão":"Ver resultado","go",()=>stQzNext());nx.id="stQzNext";box.append(nx);}
      const r=stEl("div","row stcardx");r.append(stBtn("Parar simulado","ghost",()=>{stQz=null;stRender();}));box.append(r);d.append(box);}
    else if(z){const n=z.q.length,pct=Math.round(z.ok/n*100),meta=Math.round(z.meta*100),ok=pct>=meta,box=stEl("div","stbox stqz stqend");box.setAttribute("role","status");
      box.append(stEl("div","sm muted","Simulado · "+z.t),stEl("b","stqscore",(ok?"🏆 ":"📌 ")+z.ok+" de "+n+" ("+pct+"%)"));
      box.append(stEl("div","sm "+(ok?"stall":"muted"),ok?"Acima da meta de "+meta+"%. Revise os erros e chegue mais firme na prova.":"Abaixo da meta de "+meta+"%. Revise os erros hoje e refaça o simulado amanhã."));
      if(z.rev.length)box.append(stEl("div","sm muted",z.rev.length===1?"1 erro virou card do baralho "+z.t+", para revisar hoje.":z.rev.length+" erros viraram cards do baralho "+z.t+", para revisar hoje."));
      if(z.fontes)box.append(stEl("div","sm muted stqsrc","Fontes: "+z.fontes));
      const r=stEl("div","row");
      if(z.rev.length){const rb=stBtn("Revisar os erros agora","go",()=>{const ids=new Set(z.rev),q=stC().filter(c=>ids.has(c.id));stQz=null;if(q.length)stRev={q,n:0,tot:q.length,show:false};stRender();
          setTimeout(()=>{const c=document.querySelector('#stPanel details[data-k="cards"]');if(c&&c.scrollIntoView)c.scrollIntoView({block:"start"});const b=document.querySelector('#stPanel button[data-fk="Mostrar resposta"]');if(b)b.focus({preventScroll:true});},50);});rb.id="stQzRev";r.append(rb);}
      const cb=stBtn("Fechar","ghost",()=>{stQz=null;stRender();});cb.id="stQzClose";r.append(cb);box.append(r);d.append(box);}
    else if(stPk){d.append(stEl("div","sm muted","Cards com revisão espaçada e simulado de "+ST_QN+" questões, com a resposta comentada. O que você errar vira card."));
      if(!stPk.length)d.append(stEl("div","sm muted","Nenhum baralho disponível agora."));
      let area="";for(const k of stPk){if(k.area&&k.area!==area){area=k.area;d.append(stEl("div","sm stparea",area));}
        const row=stEl("div","stpk");row.dataset.id=k.id;const top=stEl("div","sttop"),r0=s.qz&&s.qz[k.id];
        top.append(stEl("b",null,k.titulo),stEl("span","sm mono",r0?"melhor "+r0.b+"%":""));row.append(top);
        const hv=stPkIn(k).n,all=hv>=k.cards.length;
        const nq=Math.min(ST_QN,k.quiz.length);row.append(stEl("div","sm muted",[k.cards.length?stN(k.cards.length,"card")+(hv?" ("+(all?"todos":hv)+" no seu baralho)":""):"",nq?(nq===1?"1 questão":nq+" questões")+" por simulado":""].filter(Boolean).join(" · ")));
        const r=stEl("div","row");
        // data-fk próprio por baralho: depois de refazer o painel, o foco volta para o botão do MESMO baralho
        if(k.cards.length){const add=stBtn(all?"✓ Cards no baralho":"+ "+stN(k.cards.length-hv,"card"),"ghost",()=>{if(stPkIn(k).n>=k.cards.length){toast("Esses cards já estão no seu baralho.");return;}
            const n=stPkAdd(k);stRender();toast(stN(n,"card")+" em "+k.titulo+". Revise 10 por vez.");},all?"Cards de "+k.titulo+" já estão no seu baralho":"Adicionar os cards de "+k.titulo);add.dataset.fk="pk+"+k.id;if(all)stOff(add);r.append(add);}
        if(k.quiz.length){const qb=stBtn("📝 Simulado","go",()=>stQzStart(k),"Fazer o simulado de "+k.titulo);qb.dataset.fk="pkq+"+k.id;r.append(qb);}
        row.append(r);d.append(row);}
      d.append(stEl("div","sm muted stqsrc","Material de revisão. Números de norma e de lei: confira no texto oficial."));}
    else if(stPkSt===2){d.append(stEl("div","sm muted","Não deu para baixar os baralhos agora (sem internet?)."),stBtn("Tentar de novo","ghost",()=>{stPkLoad(true);stRender();}));}
    else{d.append(stEl("div","sm muted","Baixando os baralhos…"));if(d.open)stPkLoad();}
    p.append(d);}
  // 8) horas complementares
  {const h=stHC();const d=stDetails("🎓 Horas complementares"+(h.goal?" · "+h.v+"/"+h.goal+" h":""),keep.hc);d.dataset.k="hc";
    if(h.goal){const bar=stEl("div","bar stbar");const iv=stEl("i");iv.style.width=Math.min(100,h.v/h.goal*100)+"%";const ic=stEl("i","stc");ic.style.width=Math.min(100,h.c/h.goal*100)+"%";bar.append(iv,ic);d.append(bar);
      d.append(stEl("div","sm muted",h.v+" h validadas · "+h.c+" h concluídas esperando validação · faltam "+Math.max(0,h.goal-h.v)+" h"));}
    const ul=stEl("ul","stlist");for(const it of s.hc.items){const li=stEl("li","sthc"+(it.st==="validado"?" ok":""));li.append(stEl("span",null,it.t+(it.inst?" · "+it.inst:"")),stEl("span","sm mono",(+it.h||0)+" h"));
      const sel=stSelect("",[["fazendo","Fazendo"],["concluido","Concluído"],["validado","Validado"]],it.st||"fazendo");sel.removeAttribute("id");sel.setAttribute("aria-label","Status de "+it.t);
      sel.addEventListener("change",()=>{it.st=sel.value;save();stRender();});li.append(sel);
      li.append(stBtn("✎","ghost stx",()=>{stEdH=it.id;stRender();setTimeout(()=>{const i=$("stHh");if(i){i.focus();i.select&&i.select();}},50);},"Editar "+it.t),
        stSure(stBtn("✕","ghost stx",()=>{},"Apagar "+it.t),it.t,()=>{s.hc.items=s.hc.items.filter(y=>y.id!==it.id);if(stEdH===it.id)stEdH=null;save();stRender();toast("Apagado: "+it.t);}));ul.append(li);}
    if(s.hc.items.length)d.append(ul);
    const f=stEl("div","stform");const g=stInput("stHg","number","Ex.: 200");g.min="0";g.value=h.goal||"";
    const n=stInput("stHn","text","Curso",80),ins=stInput("stHi","text","Instituição",60),hh=stInput("stHh","number","Horas");hh.min="0";
    const eh=stEdH&&s.hc.items.find(y=>y.id===stEdH);if(!eh)stEdH=null;else{n.value=eh.t;ins.value=eh.inst||"";hh.value=+eh.h||"";}
    f.append(stField("Meta (horas)",g),stBtn("Salvar meta","ghost",()=>{s.hc.goal=Math.max(0,+g.value||0);save();stRender();}));
    if(eh)f.append(stEl("div","sm muted","Editando: "+eh.t+". O status fica como está."));
    f.append(stField("Curso",n),stField("Instituição",ins),stField("Horas",hh),stBtn(eh?"Salvar curso":"+ Curso","go",()=>{const v=n.value.trim();if(!v||!(+hh.value>0)){(v?hh:n).focus();return;}
      if(eh){eh.t=v;eh.inst=ins.value.trim();eh.h=+hh.value;stEdH=null;save();stRender();toast("Curso salvo.");return;}
      s.hc.items.push({id:stId(),t:v,inst:ins.value.trim(),h:+hh.value,date:todayKey(),st:"fazendo"});save();stRender();}));
    if(eh)f.append(stBtn("Cancelar","ghost",()=>{stEdH=null;stRender();}));
    d.append(f);p.append(d);}
  // 9) ajustes: blocos por dia, treino, sono
  {const d=stDetails("⚙️ Ritmo, treino e sono",keep.cfg);d.dataset.k="cfg";const f=stEl("div","stform");const c=s.cfg,tr=stTrain();
    const bk=stSelect("stCb",[["2","2 blocos por dia"],["3","3 blocos"],["4","4 blocos"],["6","6 blocos"],["8","8 blocos"]],String(c.blocks||4));
    const th=stInput("stTh","number","Hora (0-23)");th.min="0";th.max="23";th.value=tr?tr.hour:"";
    const sl=stInput("stSl","number","Ex.: 23");sl.min="0";sl.max="23";sl.value=c.sleep!=null?c.sleep:"";
    const dw=stEl("div","stdays");const DN=["S","T","Q","Q","S","S","D"],DL=["segunda","terça","quarta","quinta","sexta","sábado","domingo"];// quem usa o Forja já marcou os dias de treino lá: vêm pré-marcados, falta só a hora
    const fj=!tr&&c.train!==false&&prog.forja&&Array.isArray(prog.forja.dias)&&Array.isArray(prog.forja.ses)&&prog.forja.ses.length?prog.forja.dias.filter(d=>d>=0&&d<7):null;
    const sel=new Set(tr?tr.days:fj||[]);
    DN.forEach((x,i)=>{const b=stBtn(x,"ghost stday"+(sel.has(i)?" on":""),()=>{sel.has(i)?sel.delete(i):sel.add(i);b.classList.toggle("on");b.setAttribute("aria-pressed",sel.has(i));},"Treino na "+DL[i]);b.setAttribute("aria-pressed",sel.has(i));dw.append(b);});
    f.append(stField("Meta de blocos",bk),stEl("span","sm muted","Dias de treino"),dw,stField("Hora do treino",th),stField("Hora de dormir",sl));
    if(tr&&tr.auto)f.append(stEl("div","sm muted","Treino lido da sua rotina. Salve para ajustar."));
    else if(fj&&fj.length)f.append(stEl("div","sm muted","Dias do Forja já marcados. Diga a hora e salve."));
    f.append(stEl("div","sm muted","Em dia de treino a meta cai 1 bloco, e nada de estudo 30 min antes e depois."));
    f.append(stBtn("Salvar","go",()=>{c.blocks=+bk.value;const h=th.value===""?null:Math.max(0,Math.min(23,+th.value));
      c.train=h==null||!sel.size?false:{days:[...sel].sort(),hour:h,dur:60};c.sleep=sl.value===""?null:Math.max(0,Math.min(23,+sl.value));save();stRender();toast("Ritmo salvo.");}));
    d.append(f);p.append(d);}
  if(fk){const t=p.querySelector('[data-fk="'+CSS.escape(fk)+'"]')||p.querySelector("button.go:not([disabled]):not([aria-disabled=true])");if(t)t.focus({preventScroll:true});}
  stAlert();}
function stAnswer(ok){if(!stRev)return;const c=stRev.q.shift();const real=stC().find(x=>x.id===c.id);if(real)stGrade(real,ok);stRev.n++;stRev.show=false;stCSave();stCardXP();
  if(!stRev.q.length){const n=stRev.tot;stRev=null;toast("Revisão feita: "+n+" cards.");}stRender();}
// ---- alerta na aba Hoje: próximo prazo a 7 dias ou menos (ou atrasado) ----
function stAlert(){const host=document.querySelector('section[data-tab="hoje"].panel');if(!host)return;let a=$("stAlert");
  const pend=stS().tasks.filter(t=>!t.done&&t.due&&stDays(t.due)<=7).sort(stOrder);
  if(!pend.length){if(a)a.remove();return;}
  if(!a){a=stEl("button","stalert");a.type="button";a.id="stAlert";a.addEventListener("click",()=>{if(typeof goTab==="function")goTab("foco");stRender();setTimeout(()=>{const p=$("stPanel");if(p)p.scrollIntoView({block:"start"});},50);});host.append(a);}
  const t=pend[0],dd=stDays(t.due);a.className="stalert"+(dd<0?" late":dd<=3?" hot":"");
  a.textContent=(dd<0?"⚠️ ":"📚 ")+t.t+": "+stWhen(dd)+(pend.length>1?" · +"+(pend.length-1)+" prazo"+(pend.length>2?"s":"")+" na semana":"");}
// ---- ganchos no foco que já existe ----
{const _ff=finishFocus;finishFocus=function(){const s=prog.st,f=prog.focus;const id=s&&s.cur&&f&&f.end===s.curEnd?s.cur:null;_ff.apply(this,arguments);if(id)stAfterBlock(id);};}
{const fs=$("focusStop");if(fs)fs.addEventListener("click",()=>{if(prog.st&&prog.st.cur){prog.st.cur=null;prog.st.curEnd=null;save();stRender();}});}
{const tb=document.querySelector('#tabbar [data-go="foco"]');if(tb)tb.addEventListener("click",()=>setTimeout(stRender,0));}
// não refaz o painel com a pessoa digitando nele (o texto do formulário não se perde)
{const _sr=render;render=function(){_sr.apply(this,arguments);try{const p=$("stPanel"),ae=document.activeElement;
  // fora da aba Foco só o alerta de prazo é atualizado (o painel é refeito ao abrir a aba)
  if(document.body.dataset.tab!=="foco"||(p&&ae&&p.contains(ae)&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName))){stS();stAlert();return;}stRender();}catch(e){}};}
