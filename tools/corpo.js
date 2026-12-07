// ---------- Corpo de hoje: 💧 água + 👟 passos (spec do ARES, #22 comentário 7482372821) ----------
// Card fixo em Hoje, logo abaixo das tarefas. Água por botões (fonte da verdade = o app); passos pelo Atalho do iOS
// ("Ascension · Saúde" copia ASC1|data|p=passos|a=ml) ou à mão. Água do dia = máx(app, Saúde), nunca soma.
// XP: agua:<dia> e passos:<dia> +10 uma vez ao bater a meta (desfazer não tira); corpo:sem:<segunda> +20 com as 2 metas em 5 de 7 dias.
// Com a tarefa s_agua na rotina, o contador marca a tarefa (metade = mínimo, meta = completa) e agua:<dia> não é dado.
// v2 (spec do ARES, #22 comentário 7485401997): anel de água, ritmo do dia, meta que se ajusta (treino da Forja +500, dia quente +500,
// teto 4,5 L), passos em minutos, faixa da semana, garrafa própria, linha de origem e Atalho com |h=HH:mm.
// Adesão nº 2 (#22 comentário 7485717153): meta de passos "Auto" = P60 dos últimos 9 dias com dado (múltiplo de 250, 5-10 mil; <5 dias = 7.000), 1x por dia.
// DADOS: litros e passos NUNCA saem do aparelho. Ficam numa chave própria (…-prog-corpo), fora do prog, então não sobem
// para a planilha, não entram nas linhas A nem no Mural (o pull da planilha também não pode apagá-los). Só o XP vai no log.
const CP_KEY="asc-u-prog-corpo",CP_COPO=250,CP_ALTO=5000;
const CP_AGUA=[2000,2500,3000,3500],CP_PASSOS=[5000,6000,7000,8000,10000];
const CP_RE=/^ASC1\|(\d{4}-\d{2}-\d{2})\|p=(\d{1,6})\|a=(\d{1,5})(?:\|h=(\d{2}:\d{2}))?(?:\|s=(\d{1,4}))?(?:\|k=(\d{2,4}))?$/;// s= e k= (Painel Corpo, tools/saude.js) são opcionais
const CP_GARRAFA=[300,500,600,750,1000],CP_TETO=4500,CP_EXTRA=500;
const CP_DOC="https://github.com/joaovictorsilva052806-bot/ascensao/blob/main/docs/atalho-saude.md";
function cpEl(t,c,x){const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
function cpBtn(c,x,lab,fn){const b=cpEl("button",c,x);b.type="button";if(lab)b.setAttribute("aria-label",lab);b.addEventListener("click",fn);return b;}
function cpKid(){try{return typeof ageNow==="function"&&ageNow()==="kid";}catch(e){return false;}}
function cpIOS(){const u=navigator.userAgent||"";return /iPhone|iPad|iPod/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1);}
// estado (só adiciona campos; lixo vira padrão sem quebrar)
function cpLoad(){let c=null;try{c=JSON.parse(localStorage.getItem(CP_KEY)||"null");}catch(e){}
  if(!c||typeof c!=="object"||Array.isArray(c))c={v:1};if(!c.dias||typeof c.dias!=="object"||Array.isArray(c.dias))c.dias={};
  if(!CP_AGUA.includes(+c.metaAgua))c.metaAgua=(cfg&&cfg.profile&&cfg.profile.sexo==="f")?2000:2500;
  if(!CP_PASSOS.includes(+c.metaPassos))c.metaPassos=7000;if(!CP_GARRAFA.includes(+c.garrafa))c.garrafa=500;c.v=c.v||1;return c;}
let cp=null;
function cpSave(){try{localStorage.setItem(CP_KEY,JSON.stringify(cp));return true;}catch(e){toast("Sem espaço no aparelho para salvar a água.");return false;}}
function cpDia(k){const d=cp.dias[k];if(d&&typeof d==="object"&&!Array.isArray(d)){if(!Array.isArray(d.agua))d.agua=[];return d;}return cp.dias[k]={agua:[]};}
function cpMl(d){if(!d)return 0;const app=Array.isArray(d.agua)?d.agua.reduce((s,x)=>s+(Array.isArray(x)?+x[1]||0:0),0):(+d.ml||0);return Math.max(app,+d.aguaSaude||0);}
function cpPas(d){return d?+d.passos||0:0;}
// meta de água do dia k = base + dia quente + treino da Forja (teto 4,5 L). Calculada, nunca gravada.
function cpTreino(k){try{return typeof fjDia==="function"&&!!fjDia(k);}catch(e){return false;}}
function cpMetaA(k){if(cpKid())return 6*CP_COPO;k=k||todayKey();const d=cp.dias[k];
  return Math.min(CP_TETO,cp.metaAgua+(d&&d.quente===true?CP_EXTRA:0)+(cpTreino(k)?CP_EXTRA:0));}
// meta de passos: fixa ou Auto (P60 dos últimos 9 dias com dado, antes de hoje; recalcula 1x por dia)
function cpAutoCalc(tk){const t=Date.parse(tk+"T12:00:00"),v=[];for(let i=1;i<=60&&v.length<9;i++){const d=cp.dias[dkey(new Date(t-i*864e5))];if(d&&cpPas(d)>0)v.push(cpPas(d));}
  if(v.length<5)return 7000;v.sort((a,b)=>a-b);const p=v[Math.ceil(.6*v.length)-1];return Math.max(5000,Math.min(10000,Math.ceil(p/250)*250));}
function cpMetaP(){if(cp.passosAuto!==true)return cp.metaPassos;const tk=todayKey();
  if(!cp.autoMeta||cp.autoMeta.d!==tk||!(+cp.autoMeta.v>0)){cp.autoMeta={d:tk,v:cpAutoCalc(tk)};cpSave();}return +cp.autoMeta.v;}
// dias com mais de 60 dias viram {ml, passos}: o número do dia fica, a lista de toques sai
function cpCompact(){const t=Date.parse(todayKey()+"T12:00:00");for(const k in cp.dias){const d=cp.dias[k];if(!d||d.ml!=null)continue;
  if(t-Date.parse(k+"T12:00:00")>60*864e5)cp.dias[k]={ml:cpMl(d),passos:cpPas(d)};}}
function cpL(ml){return (ml/1000).toLocaleString("pt-BR",{minimumFractionDigits:ml%1000&&ml%100?2:1,maximumFractionDigits:2});}
function cpN(n){return Number(n).toLocaleString("pt-BR");}
function cpHas(q){const L=prog.log||{};for(const k in L)if(Array.isArray(L[k])&&L[k].some(e=>e&&e.q===q))return true;return false;}
function cpGive(q,xp,msg){if(cpHas(q))return;try{addXP({q,kind:"full",xp,stat:"corpo",bonus:0,t:new Date().toISOString()},msg);}catch(e){}}
// tarefa s_agua marcada pelo contador (sem baú, sem XP em dobro)
function cpQuest(ml){const q=typeof questById==="function"&&questById("s_agua");if(!q)return false;const meta=cpMetaA();
  const want=ml>=meta?"full":ml>=meta/2?"min":"";if(!want)return true;const tk=todayKey(),list=prog.log[tk]||[],ex=list.find(e=>e.q===q.id);
  if(ex&&(ex.kind==="full"||ex.kind===want))return true;
  const e={q:q.id,kind:want,xp:want==="min"?Math.ceil(q.xp/2):q.xp,stat:q.stat||"corpo",bonus:ex?ex.bonus||0:0,t:new Date().toISOString(),cp:1};
  prog.log[tk]=list.filter(x=>x!==ex).concat([e]);save();render();try{fx(e.xp-(ex?ex.xp:0),false);}catch(x){}
  toast(want==="full"?"Hidratação completa. Tarefa marcada.":"Metade da água. Tarefa marcada no mínimo.");return true;}
function cpWeek(){const ws=weekStart(todayKey());const t0=Date.parse(ws+"T12:00:00");let n=0;
  for(let i=0;i<7;i++){const k=dkey(new Date(t0+i*864e5)),d=cp.dias[k];if(d&&cpMl(d)>=cpMetaA(k)&&cpPas(d)>=cpMetaP())n++;}
  if(n>=5)cpGive("corpo:sem:"+ws,20,"Corpo da semana: 5 dias com as duas metas. +20 XP");}
// confere metas de HOJE (XP só para hoje: importação de ontem não dá XP retroativo)
function cpCheck(){const tk=todayKey(),d=cp.dias[tk];if(!d)return;const ml=cpMl(d),ps=cpPas(d);
  if(!cpQuest(ml)&&ml>=cpMetaA())cpGive("agua:"+tk,10,"Hidratação completa. +10 XP.");
  if(ml>=cpMetaA()&&!d.bateu){d.bateu=1;cpSave();cpVib([30,40,60]);}
  if(ps>=cpMetaP())cpGive("passos:"+tk,10,"Meta de passos batida. +10 XP.");
  if(ml>CP_ALTO&&!d.alto){d.alto=1;cpSave();cpMsg("Acima de 5 L hoje. Mais não é melhor; em dúvida, fale com um profissional de saúde.");}
  cpWeek();}
let cpNote="",cpUndoAte=0;function cpMsg(t,undo){cpNote=t;cpUndoAte=undo?Date.now()+4000:0;const n=document.querySelector("#cpPanel .cpnote");if(n){n.textContent=t;cpNoteUndo(n);}try{if(t)toastSr(t);}catch(e){}}
function cpVib(x){try{navigator.vibrate&&navigator.vibrate(x);}catch(e){}}
// "+250 ml · 1,5 L hoje [Desfazer]": o Desfazer some em 4 s e faz o mesmo que o ↶
function cpNoteUndo(n){if(!cpUndoAte||Date.now()>cpUndoAte)return;const b=cpBtn("link cpdes","Desfazer","Desfazer o último registro de água",cpUndo);n.append(" ",b);
  clearTimeout(cpNoteUndo._t);cpNoteUndo._t=setTimeout(()=>{const x=document.querySelector("#cpPanel .cpdes");if(x)x.remove();cpUndoAte=0;},Math.max(0,cpUndoAte-Date.now()));}
// ---------- ações ----------
function cpAdd(ml){cp=cpLoad();const d=cpDia(todayKey());d.agua.push([Date.now(),ml]);if(!cpSave())return;cpVib(10);
  cpMsg("+"+ml+" ml · "+cpL(cpMl(d))+" L hoje",1);cpRender();cpCheck();}
function cpUndo(){cp=cpLoad();const d=cp.dias[todayKey()];if(!d||!Array.isArray(d.agua)||!d.agua.length)return;const x=d.agua.pop();cpSave();cpUndoAte=0;cpMsg("Desfeito: −"+(+x[1]||0)+" ml");cpRender();}
function cpPassosMan(v){cp=cpLoad();const n=Math.round(+String(v).replace(/\D/g,""));if(!(n>=0&&n<=100000)){cpMsg("Passos entre 0 e 100.000.");return;}
  const d=cpDia(todayKey());d.passos=n;d.passosFonte="manual";cpSave();cpUI.ed=false;cpMsg("Passos de hoje: "+cpN(n)+".");cpRender();cpCheck();}
// texto do Atalho → grava (ou recusa sem gravar nada)
function cpImport(txt){cp=cpLoad();const m=CP_RE.exec(String(txt||"").trim());
  if(!m){cpMsg("Não reconheci. Rode o Atalho \"Ascension · Saúde\" e toque de novo.");return false;}
  const dia=m[1],p=+m[2],a=+m[3],h=m[4]&&/^([01]\d|2[0-3]):[0-5]\d$/.test(m[4])?m[4]:"",tk=todayKey(),ont=dkey(new Date(Date.parse(tk+"T12:00:00")-864e5));
  if(m[4]&&!h){cpMsg("Hora do Atalho inválida. Nada foi gravado.");return false;}
  if(p>100000||a>10000){cpMsg("Números fora do normal (passos até 100.000, água até 10 L). Nada foi gravado.");return false;}
  if(dia!==tk&&dia!==ont){cpMsg("Esses números são de "+dia.split("-").reverse().join("/")+". Rode o Atalho de novo.");return false;}
  const d=cpDia(dia);d.aguaSaude=a;if(p>cpPas(d)){d.passos=p;d.passosFonte="saude";}d.em=Date.now();if(h)d.hSaude=h;else delete d.hSaude;cp.atalho=1;cpSave();cpUI.cola=false;
  let sx="";try{if(typeof sdImport==="function")sx=sdImport(dia,m[5],m[6]);}catch(e){}
  cpMsg((dia===ont?"Ontem · ":"")+"Saúde: "+cpN(cpPas(d))+" passos · "+cpL(cpMl(d))+" L"+(sx?" · "+sx:"")+".");cpRender();if(dia===tk)cpCheck();return true;}
async function cpPull(){let t="";try{t=navigator.clipboard&&navigator.clipboard.readText?await navigator.clipboard.readText():"";}catch(e){t="";}
  if(!t||!CP_RE.test(t.trim())){cpUI.cola=true;cpMsg(t?"A área de transferência não tem os números do Atalho.":"Não consegui ler a área de transferência. Cole aqui:");cpRender();const i=$("cpCola");if(i)i.focus();return;}
  cpImport(t);}
function cpMeta(tipo,v){cp=cpLoad();if(tipo==="a")cp.metaAgua=v;else if(tipo==="g")cp.garrafa=v;else if(v==="auto"){cp.passosAuto=true;cp.autoMeta=null;}else{cp.passosAuto=false;cp.metaPassos=v;}cpSave();cpUI.meta="";cpRender();cpCheck();}
function cpQuente(){cp=cpLoad();const d=cpDia(todayKey());d.quente=d.quente!==true;cpSave();cpMsg(d.quente?"Dia quente: meta +500 ml só hoje.":"Dia quente desligado.");cpRender();cpCheck();}
function cpHide(h){cp=cpLoad();cp.oculto=!!h;cpSave();cpRender();if(h)toast("Card escondido. Volta em Mais → Corpo de hoje.");}
// ---------- tela ----------
const cpUI={ed:false,cola:false,meta:""};
function cpBar(pct,ok,lab,txt){const b=cpEl("div","cpbar"+(ok?" ok":""));b.setAttribute("role","progressbar");b.setAttribute("aria-label",lab);
  b.setAttribute("aria-valuemin","0");b.setAttribute("aria-valuemax","100");b.setAttribute("aria-valuenow",String(Math.round(pct)));b.setAttribute("aria-valuetext",txt);
  const i=cpEl("i");i.style.width=Math.min(100,pct)+"%";b.append(i);return b;}
function cpPanel(){let p=$("cpPanel");if(p)return p;const q=$("quests"),ref=q&&q.closest("section");if(!ref)return null;
  p=cpEl("section","panel cpp");p.id="cpPanel";p.dataset.tab="hoje";p.dataset.sf="1";// fora do "dobrar" do Hoje: card fixo, zero toque para abrir
  p.setAttribute("aria-label","Corpo de hoje");ref.after(p);return p;}
function cpMais(){let b=$("cpVolta");const r=$("redo"),sec=r&&r.closest("section");if(!sec)return;
  if(!b){b=cpBtn("link","Mostrar o card Corpo de hoje (água e passos)","",()=>{cpHide(false);try{goTab("hoje");}catch(e){}});b.id="cpVolta";const w=cpEl("div","row");w.append(b);sec.append(w);}
  b.parentNode.hidden=!(cp&&cp.oculto);}
// ícones SVG de traço (sem emoji dentro do card)
const CP_IC={gota:"M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z",pes:"M8 4c1.7 0 2.5 2 2.5 4.5S9.5 13 8 13s-2.5-2-2.5-4.5S6.3 4 8 4zM6 15.5h4V18a2 2 0 0 1-4 0zM16 7c1.7 0 2.5 2 2.5 4.5S17.5 16 16 16s-2.5-2-2.5-4.5S14.3 7 16 7zM14 18h4v.5a2 2 0 0 1-4 0z",
  volta:"M9 7H5V3M5.5 7A8 8 0 1 1 4 12",cor:"M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10zM6 12h3l1.5-2.5 2 5 1.5-2.5h4",lapis:"M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"};
function cpIc(n){const s=document.createElementNS("http://www.w3.org/2000/svg","svg");s.setAttribute("viewBox","0 0 24 24");s.setAttribute("aria-hidden","true");s.setAttribute("class","cpic");
  const q=document.createElementNS(s.namespaceURI,"path");q.setAttribute("d",CP_IC[n]);s.append(q);return s;}
function cpBtnI(c,ic,x,lab,fn){const b=cpBtn(c,"",lab,fn);b.append(cpIc(ic));if(x)b.append(cpEl("span","",x));return b;}
// anel de água (116 px, traço 10): fica dourado na meta
function cpAnel(pct,ok,big,small){const S="http://www.w3.org/2000/svg",R=53,C=2*Math.PI*R,w=cpEl("div","cpanel"+(ok?" ok":""));
  const s=document.createElementNS(S,"svg");s.setAttribute("viewBox","0 0 116 116");s.setAttribute("aria-hidden","true");
  for(const k of ["bg","fg"]){const c=document.createElementNS(S,"circle");c.setAttribute("cx","58");c.setAttribute("cy","58");c.setAttribute("r",String(R));c.setAttribute("class","cpa"+k);
    if(k==="fg"){c.setAttribute("stroke-dasharray",C.toFixed(1));c.style.strokeDashoffset=(C*(1-Math.min(1,pct/100))).toFixed(1);}s.append(c);}
  const t=cpEl("div","cpacen");t.append(cpEl("b","",big),cpEl("small","",small));w.append(s,t);return w;}
// ritmo: esperado = meta × (agora − acordar) / (dormir − 2 h − acordar), arredondado a 50 ml (sem perfil: 7h a 21h)
function cpHm(h,def){return /^([01]\d|2[0-3]):[0-5]\d$/.test(h||"")?+h.slice(0,2)*60+ +h.slice(3):def;}
function cpEsperado(meta){const pf=(cfg&&cfg.profile)||{},ac=cpHm(pf.wake,420);let dm=cpHm(pf.sleep,1260);if(dm<=ac)dm+=1440;
  const fim=dm-120,n=new Date();let ag=n.getHours()*60+n.getMinutes();if(ag<ac&&dm>1440)ag+=1440;
  if(fim<=ac)return meta;const f=Math.max(0,Math.min(1,(ag-ac)/(fim-ac)));return Math.round(meta*f/50)*50;}
function cpRitmo(ml,meta){if(ml>=meta)return {c:"ok",t:"Meta batida"};const esp=cpEsperado(meta),f=esp-ml;
  if(f<=150)return {c:"ok",t:"No ritmo"};const n=Math.round(f/50)*50,g=cp.garrafa,q=Math.ceil(n/g);
  return {c:"late",t:"Atrasado "+cpN(n)+" ml",dica:(q<=1?"1 garrafa":q+" garrafas")+" agora e você volta ao ritmo"};}
// faixa da semana: 2 pontinhos por dia (água em cima, passos embaixo)
function cpSemana(tk){const ws=weekStart(tk),t0=Date.parse(ws+"T12:00:00"),L=["S","T","Q","Q","S","S","D"],w=cpEl("div","cpsem");let n=0;
  const ul=cpEl("ol","cpdias");for(let i=0;i<7;i++){const k=dkey(new Date(t0+i*864e5)),d=cp.dias[k],a=!!d&&cpMl(d)>=cpMetaA(k),ps=!!d&&cpPas(d)>=cpMetaP();if(a&&ps)n++;
    const li=cpEl("li",k===tk?"hj":"");li.append(cpEl("span","cpdl",L[i]),cpEl("i","cpda"+(a?" on":"")),cpEl("i","cpdp"+(ps?" on":"")));
    li.setAttribute("aria-label",L[i]+(k===tk?" (hoje)":"")+": água "+(a?"feita":"não")+", passos "+(ps?"feitos":"não"));ul.append(li);}
  w.append(ul,cpEl("div","sm muted",n+" de 7 com os dois · 5 de 7 = +20 XP"));return w;}
function cpRender(){cp=cp||cpLoad();const p=cpPanel();cpMais();if(!p)return;
  if(!cfg||cfg.blank||cp.oculto){p.hidden=true;p.textContent="";return;}p.hidden=false;p.textContent="";
  const tk=todayKey(),d=cp.dias[tk]||{agua:[]},ml=cpMl(d),ps=cpPas(d),kid=cpKid(),meta=cpMetaA(),mp=cpMetaP();
  const aok=ml>=meta,pok=ps>=mp;p.classList.toggle("cpall",aok&&pok);
  const hd=cpEl("div","qhead");hd.append(cpEl("h2","","Corpo de hoje"),cpBtn("link cpx","Ocultar","Ocultar o card Corpo de hoje",()=>cpHide(true)));p.append(hd);
  // água: anel + ritmo + chips
  const av=kid?Math.floor(ml/CP_COPO)+" / 6 copos":cpL(ml)+" / "+cpL(meta)+" L";
  const ra=cpEl("div","cprow cpagua");const na=cpBtn("cpnum cpring","",kid?"Água: "+av:"Água: "+av+". Tocar muda a meta e a garrafa",()=>{if(kid)return;cpUI.meta=cpUI.meta==="a"?"":"a";cpRender();});
  na.append(cpAnel(ml/meta*100,aok,kid?String(Math.floor(ml/CP_COPO)):cpL(ml),kid?"de 6 copos":"de "+cpL(meta)+" L"));
  const tx=cpEl("span","srlive",av);na.append(tx);if(kid)na.disabled=true;
  const lado=cpEl("div","cplado");
  if(!kid){const r=cpRitmo(ml,meta),pl=cpEl("div","cppill "+r.c,r.t);lado.append(pl);if(r.dica)lado.append(cpEl("div","sm muted",r.dica));
    if(cpTreino(tk))lado.append(cpEl("div","cpchip fixo","Treino da Forja +500 ml"));
    const q=cpBtn("cpchip"+(d.quente===true?" on":""),"Dia quente +500 ml","",cpQuente);q.setAttribute("aria-pressed",String(d.quente===true));lado.append(q);}
  ra.append(na,lado);p.append(ra);
  if(cpUI.meta==="a"){const c=cpEl("div","cpchips");c.setAttribute("role","group");c.setAttribute("aria-label","Meta de água");
    for(const v of CP_AGUA){const b=cpBtn("ghost"+(v===cp.metaAgua?" on":""),cpL(v)+" L","",()=>cpMeta("a",v));b.setAttribute("aria-pressed",String(v===cp.metaAgua));c.append(b);}p.append(c);
    const g=cpEl("div","cpchips cpgar");g.setAttribute("role","group");g.setAttribute("aria-label","Tamanho da sua garrafa");
    for(const v of CP_GARRAFA){const b=cpBtn("ghost"+(v===cp.garrafa?" on":""),v+" ml","Garrafa de "+v+" ml",()=>cpMeta("g",v));b.setAttribute("aria-pressed",String(v===cp.garrafa));g.append(b);}p.append(g);}
  const ba=cpEl("div","cpbtns cpag");ba.append(cpBtnI("ghost cpadd","gota","+250 copo","Mais um copo, 250 ml",()=>cpAdd(250)));
  if(!kid){const g=cp.garrafa,bg=cpBtnI("ghost cpadd cpgarrafa","gota","+"+g+" garrafa","Mais uma garrafa, "+g+" ml. Segure para trocar o tamanho",()=>{if(bg._lp){bg._lp=0;return;}cpAdd(g);});
    let t=0;const fim=()=>clearTimeout(t);bg.addEventListener("pointerdown",()=>{bg._lp=0;t=setTimeout(()=>{bg._lp=1;cpVib(10);cpUI.meta="a";cpRender();const x=document.querySelector("#cpPanel .cpgar button.on");if(x)x.focus();},550);});
    for(const e of ["pointerup","pointerleave","pointercancel"])bg.addEventListener(e,fim);bg.addEventListener("contextmenu",e=>e.preventDefault());ba.append(bg);}
  if(Array.isArray(d.agua)&&d.agua.length)ba.append(cpBtnI("ghost cpundo","volta","","Desfazer o último registro de água",cpUndo));p.append(ba);
  // passos: barra dourada + minutos de caminhada + origem
  const pv=cpN(ps)+" / "+cpN(mp);
  const rp=cpEl("div","cprow");const np=cpBtn("cpnum","","Passos: "+pv+". Tocar muda a meta",()=>{cpUI.meta=cpUI.meta==="p"?"":"p";cpRender();});np.append(cpIc("pes"),cpEl("span","",pv));
  rp.append(np,cpBar(ps/mp*100,pok,"Passos de hoje",pv+" passos"));p.append(rp);
  if(!pok){const f=mp-ps,mi=Math.ceil(f/100),t="Faltam "+cpN(f)+" passos ≈ "+mi+" min de caminhada";
    if(f>=1500&&typeof fjWalk==="function"&&!kid){const a=cpBtn("link cpmin",t+" · caminhar 20 min","",()=>{try{goTab("hoje");}catch(e){}fjWalk();});p.append(a);}else p.append(cpEl("div","sm cpmin",t));}
  if(d.em){const h=d.hSaude||new Date(+d.em).toTimeString().slice(0,5);p.append(cpEl("div","sm muted cporig","Última leitura: Saúde, às "+h.replace(":","h")+". Água conta o maior entre app e Saúde, nunca soma."));}
  if(cpUI.meta==="p"){const c=cpEl("div","cpchips");c.setAttribute("role","group");c.setAttribute("aria-label","Meta de passos");const au=cp.passosAuto===true;
    for(const v of CP_PASSOS){const on=!au&&v===cp.metaPassos,b=cpBtn("ghost"+(on?" on":""),(v/1000)+" mil","",()=>cpMeta("p",v));b.setAttribute("aria-pressed",String(on));c.append(b);}
    const b=cpBtn("ghost"+(au?" on":""),"Auto","Meta automática: acompanha seus últimos 9 dias",()=>cpMeta("p","auto"));b.setAttribute("aria-pressed",String(au));c.append(b);p.append(c);
    if(au)p.append(cpEl("div","sm muted","Auto: "+cpN(mp)+" hoje, pelo seu ritmo dos últimos 9 dias. Muda 1 vez por dia."));}
  const bp=cpEl("div","cpbtns");
  if(cpIOS()){const s=cpBtnI("ghost cpsaude","cor","Trazer do Saúde","",cpPull);s.id="cpSaude";if(cpUI.pulse)s.classList.add("cppulse");bp.append(s);}
  bp.append(cpBtnI("ghost","lapis",cpIOS()?"":"Passos de hoje",cpIOS()?"Digitar os passos de hoje":"",()=>{cpUI.ed=!cpUI.ed;cpRender();const i=$("cpPas");if(i)i.focus();}));p.append(bp);
  if(cpUI.ed){const f=cpEl("form","add");const i=cpEl("input");i.id="cpPas";i.setAttribute("aria-label","Passos de hoje");i.type="number";i.inputMode="numeric";i.min="0";i.max="100000";i.placeholder="Ex.: 6230";if(ps)i.value=String(ps);
    f.append(i,cpEl("button","go","Salvar"));f.lastChild.type="submit";f.addEventListener("submit",ev=>{ev.preventDefault();cpPassosMan(i.value);});p.append(f);}
  if(cpUI.cola){const f=cpEl("form","add");const i=cpEl("input");i.id="cpCola";i.setAttribute("aria-label","Texto copiado pelo Atalho");i.placeholder="ASC1|…";i.autocomplete="off";
    f.append(i,cpEl("button","go","Usar"));f.lastChild.type="submit";f.addEventListener("submit",ev=>{ev.preventDefault();cpImport(i.value);});p.append(f);
    const a=cpEl("a","sm","Como instalar o Atalho");a.href=CP_DOC;a.target="_blank";a.rel="noopener";p.append(a);}
  p.append(cpSemana(tk));
  const n=cpEl("div","sm muted cpnote",cpNote);n.setAttribute("aria-live","polite");cpNoteUndo(n);p.append(n);}
// botão 📲 pisca 1x ao voltar para o app se o Atalho já foi usado e a última importação é de outro dia (sem ler a área sozinho)
document.addEventListener("visibilitychange",()=>{if(document.hidden)return;try{cp=cpLoad();if(!cp.atalho||!cpIOS())return;
  const d=cp.dias[todayKey()];if(d&&d.em)return;cpUI.pulse=true;cpRender();setTimeout(()=>{cpUI.pulse=false;const b=$("cpSaude");if(b)b.classList.remove("cppulse");},2000);}catch(e){}});
{const _r=render;let sig="";render=function(){_r.apply(this,arguments);try{cp=cpLoad();cpCompact();
  const s=todayKey()+"|"+JSON.stringify(cp)+"|"+(cfg&&!cfg.blank?1:0)+"|"+(typeof ageNow==="function"?ageNow():"")+"|"+cpTreino(todayKey());if(s!==sig||!$("cpPanel")){sig=s;cpRender();}}catch(e){}};}
