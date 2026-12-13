// ---------- Corpo de hoje: 💧 água + 👟 passos (spec do ARES, #22 comentário 7482372821) ----------
// Card fixo em Hoje, logo abaixo das tarefas. Água por botões (fonte da verdade = o app); passos pelo Atalho do iOS
// ("Ascension · Saúde" copia ASC1|data|p=passos|a=ml) ou à mão. Água do dia = máx(app, Saúde), nunca soma.
// XP: agua:<dia> e passos:<dia> +10 uma vez ao bater a meta (desfazer não tira); corpo:sem:<segunda> +20 com as 2 metas em 5 de 7 dias.
// Com a tarefa s_agua na rotina, o contador marca a tarefa (metade = mínimo, meta = completa) e agua:<dia> não é dado.
// DADOS: litros e passos NUNCA saem do aparelho. Ficam numa chave própria (…-prog-corpo), fora do prog, então não sobem
// para a planilha, não entram nas linhas A nem no Mural (o pull da planilha também não pode apagá-los). Só o XP vai no log.
const CP_KEY="asc-u-prog-corpo",CP_COPO=250,CP_ALTO=5000;
const CP_AGUA=[2000,2500,3000,3500],CP_PASSOS=[5000,6000,7000,8000,10000];
const CP_RE=/^ASC1\|(\d{4}-\d{2}-\d{2})\|p=(\d{1,6})\|a=(\d{1,5})$/;
const CP_DOC="https://github.com/joaovictorsilva052806-bot/ascensao/blob/main/docs/atalho-saude.md";
function cpEl(t,c,x){const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
function cpBtn(c,x,lab,fn){const b=cpEl("button",c,x);b.type="button";if(lab)b.setAttribute("aria-label",lab);b.addEventListener("click",fn);return b;}
function cpKid(){try{return typeof ageNow==="function"&&ageNow()==="kid";}catch(e){return false;}}
function cpIOS(){const u=navigator.userAgent||"";return /iPhone|iPad|iPod/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1);}
// estado (só adiciona campos; lixo vira padrão sem quebrar)
function cpLoad(){let c=null;try{c=JSON.parse(localStorage.getItem(CP_KEY)||"null");}catch(e){}
  if(!c||typeof c!=="object"||Array.isArray(c))c={v:1};if(!c.dias||typeof c.dias!=="object"||Array.isArray(c.dias))c.dias={};
  if(!CP_AGUA.includes(+c.metaAgua))c.metaAgua=(cfg&&cfg.profile&&cfg.profile.sexo==="f")?2000:2500;
  if(!CP_PASSOS.includes(+c.metaPassos))c.metaPassos=7000;c.v=c.v||1;return c;}
let cp=null;
function cpSave(){try{localStorage.setItem(CP_KEY,JSON.stringify(cp));return true;}catch(e){toast("Sem espaço no aparelho para salvar a água.");return false;}}
function cpDia(k){const d=cp.dias[k];if(d&&typeof d==="object"&&!Array.isArray(d)){if(!Array.isArray(d.agua))d.agua=[];return d;}return cp.dias[k]={agua:[]};}
function cpMl(d){if(!d)return 0;const app=Array.isArray(d.agua)?d.agua.reduce((s,x)=>s+(Array.isArray(x)?+x[1]||0:0),0):(+d.ml||0);return Math.max(app,+d.aguaSaude||0);}
function cpPas(d){return d?+d.passos||0:0;}
function cpMetaA(){return cpKid()?6*CP_COPO:cp.metaAgua;}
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
  for(let i=0;i<7;i++){const k=dkey(new Date(t0+i*864e5)),d=cp.dias[k];if(d&&cpMl(d)>=cpMetaA()&&cpPas(d)>=cp.metaPassos)n++;}
  if(n>=5)cpGive("corpo:sem:"+ws,20,"Corpo da semana: 5 dias com as duas metas. +20 XP");}
// confere metas de HOJE (XP só para hoje: importação de ontem não dá XP retroativo)
function cpCheck(){const tk=todayKey(),d=cp.dias[tk];if(!d)return;const ml=cpMl(d),ps=cpPas(d);
  if(!cpQuest(ml)&&ml>=cpMetaA())cpGive("agua:"+tk,10,"Hidratação completa. +10 XP.");
  if(ps>=cp.metaPassos)cpGive("passos:"+tk,10,"Meta de passos batida. +10 XP.");
  if(ml>CP_ALTO&&!d.alto){d.alto=1;cpSave();cpMsg("Acima de 5 L hoje. Mais não é melhor; em dúvida, fale com um profissional de saúde.");}
  cpWeek();}
let cpNote="";function cpMsg(t){cpNote=t;const n=document.querySelector("#cpPanel .cpnote");if(n)n.textContent=t;}
// ---------- ações ----------
function cpAdd(ml){cp=cpLoad();const d=cpDia(todayKey());d.agua.push([Date.now(),ml]);if(!cpSave())return;try{navigator.vibrate&&navigator.vibrate(10);}catch(e){}
  cpMsg("+"+ml+" ml");cpRender();cpCheck();}
function cpUndo(){cp=cpLoad();const d=cp.dias[todayKey()];if(!d||!Array.isArray(d.agua)||!d.agua.length)return;const x=d.agua.pop();cpSave();cpMsg("Desfeito: −"+(+x[1]||0)+" ml");cpRender();}
function cpPassosMan(v){cp=cpLoad();if(!String(v==null?"":v).trim()){cpMsg("Digite os passos de hoje (0 zera). Nada mudou.");const i=$("cpPas");if(i)i.focus();return;}const n=Math.round(+String(v).replace(/\D/g,""));if(!(n>=0&&n<=100000)){cpMsg("Passos entre 0 e 100.000.");return;}
  const d=cpDia(todayKey());d.passos=n;d.passosFonte="manual";cpSave();cpUI.ed=false;cpMsg("Passos de hoje: "+cpN(n)+".");cpRender();cpCheck();}
// texto do Atalho → grava (ou recusa sem gravar nada)
function cpImport(txt){cp=cpLoad();const m=CP_RE.exec(String(txt||"").trim());
  if(!m){cpMsg("Não reconheci. Rode o Atalho \"Ascension · Saúde\" e toque de novo.");return false;}
  const dia=m[1],p=+m[2],a=+m[3],tk=todayKey(),ont=dkey(new Date(Date.parse(tk+"T12:00:00")-864e5));
  if(p>100000||a>10000){cpMsg("Números fora do normal (passos até 100.000, água até 10 L). Nada foi gravado.");return false;}
  if(dia!==tk&&dia!==ont){cpMsg("Esses números são de "+dia.split("-").reverse().join("/")+". Rode o Atalho de novo.");return false;}
  const d=cpDia(dia);d.aguaSaude=a;if(p>cpPas(d)){d.passos=p;d.passosFonte="saude";}d.em=Date.now();cp.atalho=1;cpSave();cpUI.cola=false;
  cpMsg((dia===ont?"Ontem · ":"")+"Saúde: "+cpN(cpPas(d))+" passos · "+cpL(cpMl(d))+" L.");cpRender();if(dia===tk)cpCheck();return true;}
async function cpPull(){let t="";try{t=navigator.clipboard&&navigator.clipboard.readText?await navigator.clipboard.readText():"";}catch(e){t="";}
  if(!t||!CP_RE.test(t.trim())){cpUI.cola=true;cpMsg(t?"A área de transferência não tem os números do Atalho.":"Não consegui ler a área de transferência. Cole aqui:");cpRender();const i=$("cpCola");if(i)i.focus();return;}
  cpImport(t);}
function cpMeta(tipo,v){cp=cpLoad();if(tipo==="a")cp.metaAgua=v;else cp.metaPassos=v;cpSave();cpUI.meta="";cpRender();cpCheck();}
function cpHide(h){cp=cpLoad();cp.oculto=!!h;cpSave();cpRender();if(h)toast("Card escondido. Volta em Mais → Corpo de hoje.");}
// ---------- tela ----------
const cpUI={ed:false,cola:false,meta:""};
function cpBar(pct,ok,lab,txt){const b=cpEl("div","cpbar"+(ok?" ok":""));b.setAttribute("role","progressbar");b.setAttribute("aria-label",lab);
  b.setAttribute("aria-valuemin","0");b.setAttribute("aria-valuemax","100");b.setAttribute("aria-valuenow",String(Math.min(100,Math.round(pct))));b.setAttribute("aria-valuetext",txt);
  const i=cpEl("i");i.style.width=Math.min(100,pct)+"%";b.append(i);return b;}
function cpPanel(){let p=$("cpPanel");if(p)return p;const q=$("quests"),ref=q&&q.closest("section");if(!ref)return null;
  p=cpEl("section","panel cpp");p.id="cpPanel";p.dataset.tab="hoje";// fora do "dobrar" do Hoje: card fixo, zero toque para abrir
  p.setAttribute("aria-label","Corpo de hoje");ref.after(p);return p;}
function cpMais(){let b=$("cpVolta");const r=$("redo"),sec=r&&r.closest("section");if(!sec)return;
  if(!b){b=cpBtn("link","Mostrar o card Corpo de hoje (água e passos)","",()=>{cpHide(false);try{goTab("hoje");}catch(e){}});b.id="cpVolta";const w=cpEl("div","row");w.append(b);sec.append(w);}
  b.parentNode.hidden=!(cp&&cp.oculto);}
function cpRender(){cp=cp||cpLoad();const p=cpPanel();cpMais();if(!p)return;
  if(!cfg||cfg.blank||cp.oculto){p.hidden=true;p.textContent="";return;}p.hidden=false;p.textContent="";
  const tk=todayKey(),d=cp.dias[tk]||{agua:[]},ml=cpMl(d),ps=cpPas(d),kid=cpKid(),meta=cpMetaA();
  const hd=cpEl("div","qhead");hd.append(cpEl("h2","","Corpo de hoje"),cpBtn("link cpx","Ocultar","Ocultar o card Corpo de hoje",()=>cpHide(true)));p.append(hd);
  // água
  const aok=ml>=meta,av=kid?Math.floor(ml/CP_COPO)+" / 6 copos":cpL(ml)+" / "+cpL(meta)+" L";
  const ra=cpEl("div","cprow");const na=cpBtn("cpnum","💧 "+av,kid?"Água: "+av:"Água: "+av+". Tocar muda a meta",()=>{if(kid)return;cpUI.meta=cpUI.meta==="a"?"":"a";cpRender();});
  if(kid)na.disabled=true;ra.append(na,cpBar(ml/meta*100,aok,"Água de hoje",av));p.append(ra);
  if(cpUI.meta==="a"){const c=cpEl("div","cpchips");c.setAttribute("role","group");c.setAttribute("aria-label","Meta de água");
    for(const v of CP_AGUA){const b=cpBtn("ghost"+(v===cp.metaAgua?" on":""),cpL(v)+" L","",()=>cpMeta("a",v));b.setAttribute("aria-pressed",String(v===cp.metaAgua));c.append(b);}p.append(c);}
  const ba=cpEl("div","cpbtns");ba.append(cpBtn("ghost","+ copo 250","Mais um copo, 250 ml",()=>cpAdd(250)));
  if(!kid)ba.append(cpBtn("ghost","+ garrafa 500","Mais uma garrafa, 500 ml",()=>cpAdd(500)));
  if(Array.isArray(d.agua)&&d.agua.length)ba.append(cpBtn("ghost cpundo","↶","Desfazer o último registro de água",cpUndo));p.append(ba);
  // passos
  const pok=ps>=cp.metaPassos,pv=cpN(ps)+" / "+cpN(cp.metaPassos);
  const rp=cpEl("div","cprow");rp.append(cpBtn("cpnum","👟 "+pv,"Passos: "+pv+". Tocar muda a meta",()=>{cpUI.meta=cpUI.meta==="p"?"":"p";cpRender();}),cpBar(ps/cp.metaPassos*100,pok,"Passos de hoje",pv+" passos"));p.append(rp);
  if(cpUI.meta==="p"){const c=cpEl("div","cpchips");c.setAttribute("role","group");c.setAttribute("aria-label","Meta de passos");
    for(const v of CP_PASSOS){const b=cpBtn("ghost"+(v===cp.metaPassos?" on":""),(v/1000)+" mil","",()=>cpMeta("p",v));b.setAttribute("aria-pressed",String(v===cp.metaPassos));c.append(b);}p.append(c);}
  const bp=cpEl("div","cpbtns");
  if(cpIOS()){const s=cpBtn("ghost cpsaude","📲 Trazer do Saúde","",cpPull);s.id="cpSaude";if(cpUI.pulse)s.classList.add("cppulse");bp.append(s);}
  bp.append(cpBtn("ghost",cpIOS()?"✎":"✎ Passos de hoje",cpIOS()?"Digitar os passos de hoje":"",()=>{cpUI.ed=!cpUI.ed;cpRender();const i=$("cpPas");if(i)i.focus();}));p.append(bp);
  if(cpUI.ed){const f=cpEl("form","add");const i=cpEl("input");i.id="cpPas";i.setAttribute("aria-label","Passos de hoje");i.type="number";i.inputMode="numeric";i.min="0";i.max="100000";i.placeholder="Ex.: 6230";if(ps)i.value=String(ps);
    f.append(i,cpEl("button","go","Salvar"));f.lastChild.type="submit";f.addEventListener("submit",ev=>{ev.preventDefault();cpPassosMan(i.value);});p.append(f);}
  if(cpUI.cola){const f=cpEl("form","add");const i=cpEl("input");i.id="cpCola";i.setAttribute("aria-label","Texto copiado pelo Atalho");i.placeholder="ASC1|…";i.autocomplete="off";
    f.append(i,cpEl("button","go","Usar"));f.lastChild.type="submit";f.addEventListener("submit",ev=>{ev.preventDefault();cpImport(i.value);});p.append(f);
    const a=cpEl("a","sm","Como instalar o Atalho");a.href=CP_DOC;a.target="_blank";a.rel="noopener";p.append(a);}
  const n=cpEl("div","sm muted cpnote",cpNote);n.setAttribute("aria-live","polite");p.append(n);}
// botão 📲 pisca 1x ao voltar para o app se o Atalho já foi usado e a última importação é de outro dia (sem ler a área sozinho)
document.addEventListener("visibilitychange",()=>{if(document.hidden)return;try{cp=cpLoad();if(!cp.atalho||!cpIOS())return;
  const d=cp.dias[todayKey()];if(d&&d.em)return;cpUI.pulse=true;cpRender();setTimeout(()=>{cpUI.pulse=false;const b=$("cpSaude");if(b)b.classList.remove("cppulse");},2000);}catch(e){}});
{const _r=render;let sig="";render=function(){_r.apply(this,arguments);try{cp=cpLoad();cpCompact();
  const s=todayKey()+"|"+JSON.stringify(cp)+"|"+(cfg&&!cfg.blank?1:0)+"|"+(typeof ageNow==="function"?ageNow():"");if(s!==sig||!$("cpPanel")){sig=s;cpRender();}}catch(e){}};}
