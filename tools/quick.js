// ---------- Começo em modo jogo: 4 toques, quase nada para ler. O formulário completo continua em "montar com detalhes". ----------
const Q_ICON={kid:"🧒",teen:"🎮",young:"⚡",adult:"💼",senior:"🌳",escola:"🎒",estudante:"🎓",clt:"🏢",autonomo:"🚀",casa:"🏠",motorista:"🚚",aposentado:"☕",outro:"✨"};
const Q_FOC_ICON={estudos:"📚",sono:"😴",corpo:"💪",carreira:"📈",dinheiro:"💰",relac:"❤️",casa:"🧹",remedio:"💊",agua:"💧",tela:"📵",leitura:"📖"};
let qStep=0,qData={};
function qGo(n){qStep=n;for(const s of document.querySelectorAll("#quick .qstep"))s.hidden=+s.dataset.s!==n;$("qBar").style.width=(n/4*100)+"%";$("qBarBox").setAttribute("aria-valuenow",String(Math.round(n/4*100)));$("qSync").textContent=n<4?"SINCRONIA "+Math.round(n/4*100)+"%":"SINCRONIA 100%";qHead();$("q_full").hidden=n>=4;
  if(n===0)setTimeout(()=>$("q_name").focus(),120);if(n===3)qFocus();
  // 06/12 (testador "Caio", teclado/leitor): nas etapas 1-3 o foco caía no body; agora vai para a pergunta da etapa
  if(n>=1&&n<=3)setTimeout(()=>{const h=$("q_h"+n);if(h&&!$("quick").hidden){if(!h.hasAttribute("tabindex"))h.setAttribute("tabindex","-1");try{h.focus({preventScroll:true});}catch(e){}}},120);try{if(navigator.vibrate)navigator.vibrate(8);}catch(e){}}
function qBtns(id,items,cb){const box=$(id);box.textContent="";for(const [v,l] of items){const b=document.createElement("button");b.type="button";b.textContent=(Q_ICON[v]||Q_FOC_ICON[v]||"")+" "+l;b.dataset.v=v;b.addEventListener("click",()=>cb(v,b));box.append(b);}}
function qFocus(){const minor=qData.age==="kid"||qData.age==="teen";const pref=(OCC_SET[qData.occ]||{}).focus||[];
  const order=FOCI.map(x=>x[0]).sort((a,b)=>(pref.includes(b)-pref.includes(a)));const list=order.map(v=>FOCI.find(x=>x[0]===v)).filter(x=>!(minor&&(x[0]==="remedio"||x[0]==="carreira"))).slice(0,8);
  qBtns("q_focus",list,(v,b)=>{const on=[...$("q_focus").querySelectorAll(".on")];if(!b.classList.contains("on")&&on.length>=3){on[0].classList.remove("on");}b.classList.toggle("on");for(const x of $("q_focus").children)x.setAttribute("aria-pressed",x.classList.contains("on")?"true":"false");if($("q_goalErr"))qErr($("q_goal"),"");});
  for(const b of $("q_focus").children){if(pref.slice(0,2).includes(b.dataset.v))b.classList.add("on");b.setAttribute("aria-pressed",b.classList.contains("on")?"true":"false");}
  $("q_goal").placeholder=minor?"Ou escreva a sua (ex.: passar de ano)":"Ou escreva a sua (ex.: emprego novo)";}
function qPermSeen(){try{return !!localStorage.getItem("asc-u-perm");}catch(e){return true;}}
const Q_RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
function qHead(){const n=qData.name?qData.name.split(" ")[0]:"";$("q_h1").textContent=n?n+", quantos anos você tem?":"Quantos anos você tem?";
  $("q_h2").textContent="O que você faz no dia a dia?";$("q_h3").textContent=n?"Onde você quer evoluir, "+n+"?":"No que você quer evoluir?";}
// Despertar: a 1ª tela do app. Um toque aceita a única permissão que o app usa e já começa.
// Sem promessa de dinheiro aqui: a idade ainda não foi perguntada (o que paga fica atrás da trava 18+ de tools/idade.js).
function qAwake(){const box=$("qType"),L=["Suba de nível na vida real.","Missões, XP e chefões na sua rotina.","Pronto para despertar?"];box.textContent="";$("qWake").classList.remove("on");
  if(Q_RM){box.innerHTML=L.map(x=>"<p>"+x+"</p>").join("");$("qWake").classList.add("on");return;}
  // o botão Despertar aparece logo depois da 1ª linha (quem veio pelo link não espera 4 s); a digitação segue
  let i=0;(function line(){if(i>=1)$("qWake").classList.add("on");if(i>=L.length||$("qPerm").hidden){$("qWake").classList.add("on");return;}const p=document.createElement("p");p.className="cur";box.append(p);let n=0;
    const t=setInterval(()=>{n++;p.textContent=L[i].slice(0,n);if(n>=L[i].length){clearInterval(t);p.className="";i++;setTimeout(line,200);}},26);})();}
function openQuick(){qData={};$("q_name").value="";$("q_goal").value="";$("quick").hidden=false;$("onb").hidden=true;$("intro").hidden=true;document.body.classList.add("onboarding");
  if(qPermSeen()){$("qPerm").hidden=true;$("quick").classList.remove("waking");qGo(0);return;}
  for(const s of document.querySelectorAll("#quick .qstep"))s.hidden=s.id!=="qPerm";$("quick").classList.add("waking");$("q_full").hidden=true;qAwake();}
// pular a digitação com um toque na tela
$("qPerm").addEventListener("click",e=>{if(e.target.closest("button"))return;const b=$("qType");b.innerHTML="<p>Suba de nível na vida real.</p><p>Missões, XP e chefões na sua rotina.</p><p>Pronto para despertar?</p>";$("qWake").classList.add("on");});
$("q_perm").addEventListener("click",async()=>{let ok=false;try{if(navigator.storage&&navigator.storage.persist)ok=await navigator.storage.persist();}catch(e){}
  try{localStorage.setItem("asc-u-perm",ok?"granted":"asked");localStorage.setItem("asc-u-intro","1");}catch(e){}
  try{if(navigator.vibrate)navigator.vibrate([12,60,24]);}catch(e){}
  $("qPerm").hidden=true;$("quick").classList.remove("waking");qGo(0);});
// 1ª abertura: sem slides de apresentação, direto para o jogo (a apresentação continua em Mais).
{const _showIntro=showIntro;showIntro=function(only){if(!only&&!(cfg&&!cfg.blank)){openQuick();return;}return _showIntro(only);};}
// Campo vazio: além do tremor, um aviso curto em texto (aparece com reduce-motion e é lido pelo leitor de tela).
function qErr(inp,msg){if(!inp)return;let e=document.getElementById(inp.id+"Err");
  if(!e){e=document.createElement("p");e.id=inp.id+"Err";e.className="qerr";e.setAttribute("aria-live","polite");inp.insertAdjacentElement("afterend",e);
    inp.addEventListener("input",()=>qErr(inp,""));}
  e.textContent=msg;e.hidden=!msg;
  if(msg){inp.setAttribute("aria-invalid","true");inp.setAttribute("aria-describedby",e.id);}else{inp.removeAttribute("aria-invalid");inp.removeAttribute("aria-describedby");}}
function qNameNext(){const n=$("q_name").value.trim();if(!n){$("q_name").focus();qErr($("q_name"),"Digite um nome ou apelido para continuar.");$("q_name").classList.add("shake");setTimeout(()=>$("q_name").classList.remove("shake"),400);return;}qErr($("q_name"),"");qData.name=n.replace(/[<>]/g,"").slice(0,24);qGo(1);}
$("q_n0").addEventListener("click",qNameNext);$("q_name").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();qNameNext();}});
qBtns("q_age",AGE,v=>{qData.age=v;qGo(2);});
qBtns("q_occ",OCC,v=>{qData.occ=v;qGo(3);});
$("q_done").addEventListener("click",()=>{qData.focus=[...$("q_focus").querySelectorAll(".on")].map(b=>b.dataset.v);qData.goal=$("q_goal").value.trim().replace(/[<>]/g,"").slice(0,60);
  if(!qData.focus.length&&!qData.goal){$("q_goal").focus();qErr($("q_goal"),"Toque em 1 foco acima ou escreva a sua meta.");return;}qErr($("q_goal"),"");
  qGo(4);const msgs=["Lendo sua rotina…","Calibrando dificuldade…","Forjando suas missões…"];let i=0;const t=setInterval(()=>{i++;if(msgs[i])$("q_load").textContent=msgs[i];},450);
  setTimeout(()=>{clearInterval(t);
    $("o_name").value=qData.name;pickAge(qData.age,true);pickOcc(qData.occ,true);
    const foc=qData.focus.length?qData.focus:((OCC_SET[qData.occ]||{}).focus||["sono"]).slice(0,2);for(const b of $("o_focus").children)b.classList.toggle("on",foc.includes(b.dataset.v));
    $("o_goal").value=qData.goal||"";if($("o_ping"))$("o_ping").checked=false;
    $("quick").hidden=true;$("o_go").click();},1400);});
$("q_full").addEventListener("click",()=>{$("quick").hidden=true;$("onb").hidden=false;if(qData.name)$("o_name").value=qData.name;if(qData.age)pickAge(qData.age,true);if(qData.occ)pickOcc(qData.occ,true);window.scrollTo(0,0);});
$("q_bk").addEventListener("click",()=>{$("q_full").click();const d=$("o_bkBox");if(d){d.open=true;setTimeout(()=>d.scrollIntoView({block:"center"}),60);}});
