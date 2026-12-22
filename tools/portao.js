// ---------- Portão do dia (tools/portao.js): no máximo 1 janela antes da 1ª ação ----------
// Testadores simulados (06/12): do dia 2 em diante abriam 4 a 9 janelas antes de a pessoa conseguir marcar 1 tarefa
// (Galeria de classes, Check-in, Atributo, Escudo, Moeda, Marco, Avatar, folha da missão). Para cérebro com TDAH isso é a
// porta de saída. Regra nova, a cada abertura do app, até a 1ª ação real dela (tarefa, mínimo, relâmpago):
//   1. O check-in entra sozinho (mesmo XP e mesmo bônus de sequência), com um aviso curto em vez de janela.
//   2. A única janela é a folha do Sistema com a próxima missão (ela leva direto à ação).
//   3. Os outros avisos automáticos (atributo, habilidade, segredo, escudo, marco, LEVEL UP, Novidades, galeria, convite do avatar)
//      esperam na fila. Depois de cada ação real sai no máximo 1, com a tela livre há 2,5 s (a comemoração da ação vem antes).
// O que a pessoa abre com um toque (trocar de classe, Loja, códigos) nunca espera. Nada é salvo: a fila vive só na memória
// e os avisos se recriam sozinhos na próxima abertura. Robôs de teste (navigator.webdriver) seguem o fluxo antigo,
// a não ser que gravem asc-gate-qa=1 (como asc-d1-qa / asc-sm-qa).
const PT_NOT=/^(ach|checkin|tip|dun|boss|sq|adm|hook|volta|rec|smb):/;
let ptHeld=[],ptOut=0,ptOutDay="",ptTouch=0,ptCi="",ptRel=false;const ptBurst={t:0,n:0},ptPass=new Set(); // ptPass: já saiu da fila nesta sessão (se ele mesmo se reagendar, passa)
function ptOn(){try{if(navigator.webdriver&&localStorage.getItem("asc-gate-qa")!=="1")return false;}catch(e){}return !!(cfg&&!cfg.blank&&cfg.quests&&cfg.quests.length);}
// ações reais de hoje (o check-in e conquistas automáticas não contam)
function ptActs(){const L=(prog&&prog.log&&prog.log[todayKey()])||[];let n=0;for(const e of L)if(!PT_NOT.test(String(e.q)))n++;return n;}
// conta por abertura: quem volta à tarde (já fez algo de manhã) também vê só a Missão antes de agir de novo.
// A base é lida na 1ª consulta, que sempre vem depois de o progresso carregar (timers e toques); virou o dia com o app aberto, zera.
let ptB={d:null,b:0};
function ptSess(){const tk=todayKey(),n=ptActs();if(ptB.d!==tk)ptB={d:tk,b:ptB.d===null?n:0};return Math.max(0,n-ptB.b);}
function ptClosed(){return ptOn()&&ptSess()===0;}
// toque/tecla de agora há pouco: a janela foi pedida pela pessoa (ou é a resposta ao toque) e abre na hora
function ptAsked(){return Date.now()-ptTouch<1500;}
addEventListener("pointerdown",()=>{ptTouch=Date.now();},true);addEventListener("keydown",e=>{if(!e.repeat)ptTouch=Date.now();},true);
function ptHold(key,fn){if(ptHeld.some(h=>h.key===key))return;ptHeld.push({key,fn});}
// 1) e 3) avisos do Sistema
{const _sp=sysPop;sysPop=function(tag,title,text,cb,lbl){
  try{if(ptClosed()){
    if(tag==="CHECK-IN DIÁRIO"&&cb){const tk=todayKey();if(ptCi===tk)return;ptCi=tk;cb();try{toast("Você voltou, e isso já conta. Check-in feito.");}catch(e){}return;}
    if(!ptAsked()){const a=arguments;ptHold("s:"+tag+"|"+title,()=>_sp.apply(this,a));return;}}
    // depois da 1ª ação: um toque traz no máximo 2 avisos na hora (a resposta e 1 comemoração); o resto entra na fila
    // aviso de evolução que entra numa janela já na fila não abre janela nova: não conta nos 2 do toque
    else if(ptOn()&&!ptRel&&!(typeof sysFamAt==="function"&&sysFamAt(tag,cb,lbl)>=0)){if(ptBurst.t!==ptTouch){ptBurst.t=ptTouch;ptBurst.n=0;}
      if(++ptBurst.n>2&&!/^CHECK-IN/.test(tag)){const a=arguments;ptHold("s:"+tag+"|"+title,()=>_sp.apply(this,a));return;}}}catch(e){}
  return _sp.apply(this,arguments);};}
// 3) galeria de classes e convite do avatar que abrem sozinhos
//    Estes dois só abrem sozinhos (trocar de classe pelo topo usa openCls.force): o dia todo passam pela fila, 1 por ação.
{const _oc=openCls;openCls=function(){try{if(!openCls.force&&!ptRel&&!ptPass.has("cls")&&ptOn()){ptHold("cls",()=>openCls());return;}}catch(e){}return _oc.apply(this,arguments);};}
{const _av=avAskNow;avAskNow=function(){try{if(!ptRel&&!ptPass.has("av")&&ptOn()){ptHold("av",()=>avAskNow());return;}}catch(e){}return _av.apply(this,arguments);};}
// LEVEL UP que o check-in automático causou também espera a 1ª ação (a comemoração vem junto da vitória, não antes dela)
{const _lu=levelUp;levelUp=function(l){try{if(ptClosed()&&!ptAsked()&&!ptRel){ptHeld=ptHeld.filter(h=>h.key!=="lu");ptHold("lu",()=>levelUp(l));return;}}catch(e){}return _lu.apply(this,arguments);};}
// Novidades da versão (tools/versao.js) que abre sozinha também espera; o botão "Novidades" em Mais abre na hora
{const _vs=vsOpen;vsOpen=function(){try{if(ptClosed()&&!ptAsked()&&!ptRel){ptHold("vs",()=>vsOpen());return;}}catch(e){}return _vs.apply(this,arguments);};}
// solta a fila: depois de cada ação real, até 2 avisos, um por vez, só com a tela livre
function ptBusy(){if(document.body.classList.contains("insm")||document.body.classList.contains("inmission")||document.body.classList.contains("onboarding"))return true;
  if(typeof sysQ!=="undefined"&&sysQ.length)return true;
  return [...document.querySelectorAll(".sysmodal,#levelup,.avmk,#clsModal,#bxModal,.mssheet,.smsheet,#orModal")].some(m=>!m.hidden&&m.getClientRects().length);}
let ptFree=0;
function ptTick(){try{if(!ptHeld.length||ptClosed())return;const tk=todayKey();if(ptOutDay!==tk){ptOutDay=tk;ptOut=0;}
  if(ptBusy()||Date.now()-ptTouch<2500){ptFree=0;return;}if(!ptFree){ptFree=Date.now();return;}if(Date.now()-ptFree<2500||ptOut>=ptSess())return;
  const h=ptHeld.shift();ptOut++;ptFree=0;ptRel=true;ptBurst.t=-1;ptPass.add(h.key);try{h.fn();}finally{ptRel=false;}}catch(e){}}
setInterval(ptTick,1000);
