// ---------- Painel Corpo, fase 1 (spec do ARES, #22 comentário 7485457891; "pode publicar" do JV em 7486447677) ----------
// Peso, cintura, sono e refeições num card logo abaixo do "Corpo de hoje". Dado de saúde = sensível (LGPD art. 11):
// fica numa chave própria (…-saude), fora do prog, então não sobe para a planilha, não entra no Mural nem no envio anônimo.
// O app não diagnostica: sem faixa "normal", sem IMC, sem meta calculada. XP só pelo REGISTRO, nunca pelo número:
// medida:<dia> +5 (peso ou cintura, 1x/dia) · sono:<dia> +10 (+5 em sono+:<dia> dentro da janela) · refeicoes:<dia> +10 com 4 de 4.
// Consentimento versionado (SD_VER): mudou o texto, sobe a versão e pede de novo. Menor de 14 não vê o painel.
// Atalho do Saúde: s=<min de sono> e k=<peso×10> entram só com o aceite (b) e só se o dia não tiver registro do app.
const SD_KEY="asc-u-saude",SD_VER=1,SD_REF=["Café","Almoço","Lanche","Noite"];
const SD_RODAPE="Registro pessoal. Não substitui médico ou nutricionista.";
function sdLoad(){let s=null;try{s=JSON.parse(localStorage.getItem(SD_KEY)||"null");}catch(e){}
  if(!s||typeof s!=="object"||Array.isArray(s))s={v:1};for(const k of ["peso","cint","sono","ref"])if(!s[k]||typeof s[k]!=="object"||Array.isArray(s[k]))s[k]={};
  if(!Array.isArray(s.prot)||s.prot.length!==4)s.prot=["","","",""];if(!s.jan||typeof s.jan!=="object")s.jan={d:"23:00",a:"07:00"};return s;}
let sd=null;const sdUI={aj:false,apaga:0,sono:false};
function sdSave(){try{localStorage.setItem(SD_KEY,JSON.stringify(sd));return true;}catch(e){toast("Sem espaço no aparelho para salvar.");return false;}}
function sdOk(){return !!(sd&&sd.ok&&sd.ok.versao===SD_VER&&sd.ok.a===true);}
function sdB(){return sdOk()&&sd.ok.b===true;}
function sdNum(v){const n=parseFloat(String(v==null?"":v).replace(",","."));return isFinite(n)?n:NaN;}
function sdF1(n){return Number(n).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1});}
function sdHm(h){return /^([01]\d|2[0-3]):[0-5]\d$/.test(h||"")?+h.slice(0,2)*60+ +h.slice(3):null;}
function sdRel(m){return (m-720+1440)%1440;}// minutos desde o meio-dia: 23h=660, 0h30=750
function sdHoras(min){const h=Math.floor(min/60),m=min%60;return h+"h"+(m?String(m).padStart(2,"0"):"");}
function sdAgora(){const n=new Date();return String(n.getHours()).padStart(2,"0")+":"+String(n.getMinutes()).padStart(2,"0");}
// média de uma semana (seg-dom) num mapa {dia:valor}
function sdMedia(mapa,ws){const t0=Date.parse(ws+"T12:00:00");let s=0,n=0;for(let i=0;i<7;i++){const v=+mapa[dkey(new Date(t0+i*864e5))];if(v>0){s+=v;n++;}}return n?s/n:null;}
function sdWsBack(ws,k){return dkey(new Date(Date.parse(ws+"T12:00:00")-k*7*864e5));}
function sdXP(q,xp,msg){try{if(typeof cpHas==="function"&&cpHas(q))return;addXP({q,kind:"full",xp,stat:"corpo",bonus:0,t:new Date().toISOString()},msg);}catch(e){}}
// ---------- ações ----------
function sdAceite(a,b){sd=sdLoad();sd.ok={versao:SD_VER,data:todayKey(),a:!!a,b:!!b};sdSave();sdRender();const h=document.querySelector("#sdPanel h2");if(h){h.tabIndex=-1;h.focus();}}
function sdMedir(tipo,v){sd=sdLoad();if(!sdOk())return;const n=Math.round(sdNum(v)*10)/10,lim=tipo==="peso"?[20,350]:[40,250];
  if(!(n>=lim[0]&&n<=lim[1])){sdMsg((tipo==="peso"?"Peso":"Cintura")+" entre "+lim[0]+" e "+lim[1]+(tipo==="peso"?" kg.":" cm."));return;}
  const tk=todayKey();sd[tipo][tk]=n;sdSave();sdXP("medida:"+tk,5,"Medida registrada. +5 XP");sdMsg((tipo==="peso"?"Peso de hoje: "+sdF1(n)+" kg.":"Cintura da semana: "+sdF1(n)+" cm."));sdRender();}
function sdDeitei(){sd=sdLoad();sd.deitou=Date.now();sdSave();sdMsg("Boa noite. Amanhã toque em ☀️ Acordei.");sdRender();}
function sdGravaSono(dia,ini,fim,fonte){const min=Math.round((fim-ini)/6e4);if(!(min>=60&&min<=16*60)){sdMsg("Sono entre 1 h e 16 h. Ajuste as horas.");return false;}
  const di=new Date(ini),df=new Date(fim),hm=d=>String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");
  sd.sono[dia]={min,d:hm(di),a:hm(df),fonte};delete sd.deitou;sdSave();
  if(dia===todayKey()){sdXP("sono:"+dia,10,"Sono registrado. +10 XP");if(sdJanela(sd.sono[dia]))sdXP("sono+:"+dia,5,"Dentro da sua janela de sono. +5 XP");}
  sdMsg("Sono: "+sdHoras(min)+" ("+hm(di).replace(":","h")+" → "+hm(df).replace(":","h")+").");return true;}
function sdAcordei(){sd=sdLoad();const ag=Date.now();if(!(sd.deitou>0)||ag-sd.deitou>16*36e5){sdUI.sono=true;sdMsg("Não achei o 🌙 Deitei. Ajuste as horas:");sdRender();return;}
  sdGravaSono(todayKey(),sd.deitou,ag,"app");sdRender();}
// ajuste manual: "deitei HH:mm" (ontem se depois do meio-dia) e "acordei HH:mm" (hoje)
function sdSonoMan(d,a){sd=sdLoad();const md=sdHm(d),ma=sdHm(a);if(md==null||ma==null){sdMsg("Use horas no formato 23:30.");return;}
  const tk=todayKey(),t0=Date.parse(tk+"T00:00:00"),fim=t0+ma*6e4,ini=(md>=720?t0-864e5:t0)+md*6e4;if(sdGravaSono(tk,ini,fim,"manual"))sdUI.sono=false;sdRender();}
// dentro da janela: deitou até 30 min depois do horário de deitar e acordou no máximo 1 h antes do de acordar
function sdJanela(r){const d=sdHm(sd.jan.d),a=sdHm(sd.jan.a),rd=sdHm(r.d),ra=sdHm(r.a);if([d,a,rd,ra].includes(null))return false;
  const fimD=sdRel(a)<=sdRel(d)?sdRel(a)+1440:sdRel(a);let rA=sdRel(ra);if(rA<=sdRel(rd))rA+=1440;return sdRel(rd)<=sdRel(d)+30&&rA>=fimD-60;}
function sdRefTog(i){sd=sdLoad();const tk=todayKey();const r=Array.isArray(sd.ref[tk])?sd.ref[tk]:[0,0,0,0];r[i]=r[i]?0:1;sd.ref[tk]=r;sdSave();
  const n=r.reduce((s,x)=>s+x,0);if(n===4)sdXP("refeicoes:"+tk,10,"4 de 4 refeições. +10 XP");sdMsg(SD_REF[i]+(r[i]?" feito.":" desmarcado.")+" "+n+" de 4.");sdRender();}
function sdAjuste(campo,v){sd=sdLoad();if(campo==="jd"||campo==="ja"){if(sdHm(v)==null)return;sd.jan[campo==="jd"?"d":"a"]=v;}
  else if(campo==="meta"){const n=Math.round(sdNum(v));sd.protMeta=n>0&&n<=400?n:"";}
  else if(campo==="b"){if(sd.ok)sd.ok.b=!!v;}
  else{const i=+campo,n=Math.round(sdNum(v));sd.prot[i]=n>0&&n<=200?n:"";}sdSave();}
function sdExport(){sd=sdLoad();const txt=JSON.stringify({app:"Ascension",tipo:"painel-corpo",exportado:new Date().toISOString(),dados:sd},null,2);
  try{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([txt],{type:"application/json"}));a.download="ascension-corpo-"+todayKey()+".json";document.body.append(a);a.click();
    setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1000);sdMsg("Arquivo salvo: ascension-corpo-"+todayKey()+".json");}catch(e){sdMsg("Não consegui gerar o arquivo neste aparelho.");}}
function sdApagar(){if(!sdUI.apaga||Date.now()>sdUI.apaga){sdUI.apaga=Date.now()+5000;sdRender();const b=$("sdApaga");if(b)b.focus();
    setTimeout(()=>{if(sdUI.apaga&&Date.now()>=sdUI.apaga){sdUI.apaga=0;sdRender();}},5100);return;}
  sdUI.apaga=0;sdUI.aj=false;try{localStorage.removeItem(SD_KEY);}catch(e){}sd=sdLoad();sdMsg("");sdRender();toast("Dados do Painel Corpo apagados deste aparelho.");}
// Atalho: chamado pelo cpImport com s=<min> e k=<kg×10> (sem aceite (b), ignora)
function sdImport(dia,s,k){try{sd=sdLoad();if(!sdB())return "";const out=[],xp=[];
  if(s!=null&&s!==""&&!sd.sono[dia]){const min=+s;if(min>=60&&min<=960){sd.sono[dia]={min,fonte:"saude"};out.push("sono "+sdHoras(min));xp.push(["sono:"+dia,10,"Sono registrado. +10 XP"]);}}
  if(k!=null&&k!==""&&!(+sd.peso[dia]>0)){const kg=+k/10;if(kg>=20&&kg<=350){sd.peso[dia]=kg;out.push("peso "+sdF1(kg)+" kg");xp.push(["medida:"+dia,5,"Medida registrada. +5 XP"]);}}
  // grava ANTES do XP: addXP chama render(), que recarrega o painel do aparelho
  if(out.length){sdSave();if(dia===todayKey())xp.forEach(x=>sdXP(x[0],x[1],x[2]));sdRender();}return out.join(" · ");}catch(e){return "";}}
let sdNote="";function sdMsg(t){sdNote=t;const n=document.querySelector("#sdPanel .sdnote");if(n)n.textContent=t;}
// ---------- tela ----------
function sdKid(){try{return typeof ageNow==="function"&&ageNow()==="kid";}catch(e){return false;}}
function sdPanel(){let p=$("sdPanel");if(p)return p;const ref=$("cpPanel")||($("quests")&&$("quests").closest("section"));if(!ref)return null;
  p=cpEl("section","panel sdp");p.id="sdPanel";p.dataset.tab="hoje";p.dataset.sf="1";p.setAttribute("aria-labelledby","sdTit");ref.after(p);return p;}
// selo do dia: peso seg/qua/sex, cintura no domingo (só um aviso no card, sem notificação)
function sdSelo(tk){const wd=(new Date(Date.parse(tk+"T12:00:00")).getDay());const ws=weekStart(tk),t0=Date.parse(ws+"T12:00:00");
  if(wd===0){let tem=false;for(let i=0;i<7;i++)if(+sd.cint[dkey(new Date(t0+i*864e5))]>0)tem=true;if(!tem)return "Dia da cintura";}
  if([1,3,5].includes(wd)&&!(+sd.peso[tk]>0))return "Dia de pesar";return "";}
function sdSeta(a,b){if(a==null||b==null)return "";const d=Math.round((a-b)*10)/10;return d>0?"↑ "+sdF1(d):d<0?"↓ "+sdF1(-d):"→ igual";}
// mini linha das últimas 4 médias semanais (SVG, sem cor de "bom/ruim")
function sdLinha(vals,lab){const S="http://www.w3.org/2000/svg",s=document.createElementNS(S,"svg");s.setAttribute("viewBox","0 0 96 28");s.setAttribute("class","sdlin");s.setAttribute("role","img");
  const v=vals.filter(x=>x!=null);s.setAttribute("aria-label",lab+": "+(v.length?vals.map(x=>x==null?"sem dado":sdF1(x)).join(", "):"sem dado"));if(v.length<2)return s;
  const mn=Math.min(...v),mx=Math.max(...v),r=mx-mn||1,pts=[];vals.forEach((x,i)=>{if(x!=null)pts.push((8+i*26.7).toFixed(1)+","+(22-(x-mn)/r*16).toFixed(1));});
  const l=document.createElementNS(S,"polyline");l.setAttribute("points",pts.join(" "));s.append(l);
  for(const q of pts){const c=document.createElementNS(S,"circle");const [x,y]=q.split(",");c.setAttribute("cx",x);c.setAttribute("cy",y);c.setAttribute("r","2.5");s.append(c);}return s;}
function sdForm(id,lab,ph,val,fn,un){const f=cpEl("form","add sdf");const i=cpEl("input");i.id=id;i.type="text";i.inputMode="decimal";i.autocomplete="off";i.setAttribute("aria-label",lab);i.placeholder=ph;if(val)i.value=val;
  const b=cpEl("button","go","Salvar");b.type="submit";f.append(i);if(un)f.append(cpEl("span","sdun",un));f.append(b);f.addEventListener("submit",ev=>{ev.preventDefault();fn(i.value);});return f;}
function sdBloco(tit){const b=cpEl("div","sdb");b.append(cpEl("h3","",tit));return b;}
function sdConsent(p){const w=cpEl("div","sdok");w.append(cpEl("p","","Seus dados de corpo ficam só neste aparelho."));
  const mk=(id,t)=>{const l=cpEl("label","sdchk");const c=cpEl("input");c.type="checkbox";c.id=id;l.append(c,cpEl("span","",t));return l;};
  const la=mk("sdA","Registrar medidas, sono e refeições"),lb=mk("sdBx","Importar do app Saúde pelo Atalho (opcional)");
  const go=cpBtn("go","Continuar","",()=>{if(!$("sdA").checked)return;sdAceite(true,$("sdBx").checked);});go.disabled=true;go.id="sdGo";
  la.querySelector("input").addEventListener("change",e=>{go.disabled=!e.target.checked;});w.append(la,lb,go,cpEl("p","sm muted","Pode apagar tudo quando quiser, em Ajustes do painel."));p.append(w);}
function sdRender(){const p=sdPanel();if(!p)return;sd=sd||sdLoad();
  if(!cfg||cfg.blank||sdKid()){p.hidden=true;p.textContent="";return;}p.hidden=false;p.textContent="";
  const tk=todayKey(),ws=weekStart(tk),hd=cpEl("div","qhead"),h=cpEl("h2","","Painel Corpo");h.id="sdTit";hd.append(h);
  const selo=sdOk()?sdSelo(tk):"";if(selo)hd.append(cpEl("span","sdselo",selo));p.append(hd);
  if(!sdOk()){sdConsent(p);p.append(cpEl("p","sm muted sdrod",SD_RODAPE));return;}
  // recolher: 1 linha de resumo no lugar do painel (Hoje fica curto); a escolha fica gravada
  const rc=cpBtn("link sdrec",sd.fechado?"Abrir":"Recolher",sd.fechado?"Abrir o Painel Corpo":"Recolher o Painel Corpo",()=>{sd=sdLoad();sd.fechado=!sd.fechado;sdSave();sdRender();const x=document.querySelector("#sdPanel .sdrec");if(x)x.focus();});
  rc.setAttribute("aria-expanded",String(!sd.fechado));hd.append(rc);
  if(sd.fechado){const r0=sd.sono[tk],f0=Array.isArray(sd.ref[tk])?sd.ref[tk].reduce((x,y)=>x+(y?1:0),0):0,m0=sdMedia(sd.peso,ws);
    p.append(cpEl("div","sm sdres","Sono "+(r0?sdHoras(r0.min):"—")+" · "+f0+" de 4 refeições · peso "+(m0!=null?sdF1(m0)+" kg":"—")));return;}
  // sono
  const bs=sdBloco("Sono"),r=sd.sono[tk],bt=cpEl("div","cpbtns");
  bt.append(cpBtn("ghost sddeitei"+(sd.deitou>0?" on":""),"🌙 Deitei","",sdDeitei),cpBtn("ghost sdacordei","☀️ Acordei","",sdAcordei),cpBtn("ghost sdaj","Ajustar","Ajustar as horas de sono",()=>{sdUI.sono=!sdUI.sono;sdRender();const i=$("sdSd");if(i)i.focus();}));
  if(sd.deitou>0)bt.firstChild.setAttribute("aria-pressed","true");bs.append(bt);
  bs.append(cpEl("div","sm sdres",r?"Hoje: "+sdHoras(r.min)+(r.d?" ("+r.d.replace(":","h")+" → "+r.a.replace(":","h")+")":" (Saúde)")+(r.d&&sdJanela(r)?" · na janela":""):sd.deitou>0?"Deitou às "+new Date(sd.deitou).toTimeString().slice(0,5).replace(":","h")+".":"Sem registro hoje."));
  if(sdUI.sono){const f=cpEl("form","add sdf sdsono");const a=cpEl("input"),b=cpEl("input");a.id="sdSd";b.id="sdSa";a.type=b.type="time";a.value=(r&&r.d)||sd.jan.d;b.value=(r&&r.a)||sdAgora();
    a.setAttribute("aria-label","Deitei às");b.setAttribute("aria-label","Acordei às");const g=cpEl("button","go","Salvar");g.type="submit";f.append(cpEl("span","sdun","🌙"),a,cpEl("span","sdun","☀️"),b,g);
    f.addEventListener("submit",ev=>{ev.preventDefault();sdSonoMan(a.value,b.value);});bs.append(f);}
  const t0=Date.parse(ws+"T12:00:00"),L=["S","T","Q","Q","S","S","D"],ol=cpEl("ol","cpdias sddias");
  for(let i=0;i<7;i++){const k=dkey(new Date(t0+i*864e5)),x=sd.sono[k],on=!!x,j=on&&x.d&&sdJanela(x);const li=cpEl("li",k===tk?"hj":"");li.append(cpEl("span","cpdl",L[i]),cpEl("i","cpdp"+(j?" on":on?" meio":"")));
    li.setAttribute("aria-label",L[i]+(k===tk?" (hoje)":"")+": "+(on?sdHoras(x.min)+(j?", na janela":""):"sem registro"));ol.append(li);}
  bs.append(ol,cpEl("div","sm muted","Janela: "+sd.jan.d.replace(":","h")+" a "+sd.jan.a.replace(":","h")+" (muda em Ajustes)"));p.append(bs);
  // refeições
  const br=sdBloco("Refeições"),rf=Array.isArray(sd.ref[tk])?sd.ref[tk]:[0,0,0,0],g=cpEl("div","cpbtns sdref");g.setAttribute("role","group");g.setAttribute("aria-label","Refeições de hoje");
  SD_REF.forEach((n,i)=>{const b=cpBtn("ghost"+(rf[i]?" on":""),(rf[i]?"✓ ":"")+n,"",()=>sdRefTog(i));b.setAttribute("aria-pressed",String(!!rf[i]));g.append(b);});br.append(g);
  const nf=rf.reduce((s,x)=>s+(x?1:0),0),gr=sd.prot.map(x=>+x||0),meta=+sd.protMeta||0;
  if(gr.some(x=>x>0)&&meta>0){const soma=gr.reduce((s,x,i)=>s+(rf[i]?x:0),0);br.append(cpBar(soma/meta*100,soma>=meta,"Proteína de hoje",soma+" de "+meta+" g"),cpEl("div","sm",nf+" de 4 refeições · proteína "+soma+" de "+meta+" g"));}
  else br.append(cpEl("div","sm",nf+" de 4 refeições"));p.append(br);
  // peso
  const bp=sdBloco("Peso"),mw=sdMedia(sd.peso,ws),ma=sdMedia(sd.peso,sdWsBack(ws,1)),hj=+sd.peso[tk]||null,vv=cpEl("div","sdval");
  vv.append(cpEl("b","",mw!=null?sdF1(mw)+" kg":"—"),cpEl("span","sm muted"," média da semana"),cpEl("span","sm sdseta",sdSeta(mw,ma)));bp.append(vv);
  if(hj)bp.append(cpEl("div","sm muted","Hoje: "+sdF1(hj)+" kg"));
  bp.append(sdLinha([3,2,1,0].map(i=>sdMedia(sd.peso,sdWsBack(ws,i))),"Médias de peso das últimas 4 semanas"),sdForm("sdPeso","Peso de hoje em kg","Ex.: 78,4",hj?sdF1(hj):"",v=>sdMedir("peso",v),"kg"));p.append(bp);
  // cintura (1x por semana)
  const bc=sdBloco("Cintura"),cw=sdMedia(sd.cint,ws),ca=sdMedia(sd.cint,sdWsBack(ws,1)),vc=cpEl("div","sdval");
  vc.append(cpEl("b","",cw!=null?sdF1(cw)+" cm":"—"),cpEl("span","sm muted"," nesta semana"),cpEl("span","sm sdseta",sdSeta(cw,ca)));bc.append(vc);
  bc.append(sdLinha([3,2,1,0].map(i=>sdMedia(sd.cint,sdWsBack(ws,i))),"Cintura nas últimas 4 semanas"),sdForm("sdCint","Cintura em cm","Ex.: 84,5","",v=>sdMedir("cint",v),"cm"));p.append(bc);
  // ajustes
  const ta=cpBtn("link sdajt",sdUI.aj?"Fechar ajustes":"Ajustes do painel","",()=>{sdUI.aj=!sdUI.aj;sdUI.apaga=0;sdRender();});ta.setAttribute("aria-expanded",String(sdUI.aj));p.append(ta);
  if(sdUI.aj){const a=cpEl("div","sdaj");
    const jl=cpEl("div","sdlin2");const mkT=(id,lab,v,c)=>{const l=cpEl("label","sdlab");const i=cpEl("input");i.type="time";i.id=id;i.value=v;i.addEventListener("change",()=>{sdAjuste(c,i.value);sdRender();});l.append(cpEl("span","",lab),i);return l;};
    jl.append(mkT("sdJd","Deitar",sd.jan.d,"jd"),mkT("sdJa","Acordar",sd.jan.a,"ja"));a.append(cpEl("h3","","Janela de sono"),jl);
    a.append(cpEl("h3","","Proteína do seu plano (g)"),cpEl("p","sm muted","Use o plano do seu nutricionista ou o seu cardápio."));const pg=cpEl("div","sdlin2");
    SD_REF.forEach((n,i)=>{const l=cpEl("label","sdlab");const x=cpEl("input");x.type="number";x.inputMode="numeric";x.min="0";x.max="200";x.id="sdP"+i;x.value=sd.prot[i]===""?"":String(sd.prot[i]);x.addEventListener("change",()=>sdAjuste(String(i),x.value));l.append(cpEl("span","",n),x);pg.append(l);});
    const lm=cpEl("label","sdlab");const xm=cpEl("input");xm.type="number";xm.inputMode="numeric";xm.min="0";xm.max="400";xm.id="sdPm";xm.value=sd.protMeta?String(sd.protMeta):"";xm.addEventListener("change",()=>sdAjuste("meta",xm.value));lm.append(cpEl("span","","Meta do dia"),xm);pg.append(lm);a.append(pg);
    const lb=cpEl("label","sdchk");const cb=cpEl("input");cb.type="checkbox";cb.id="sdBaj";cb.checked=sdB();cb.addEventListener("change",()=>{sdAjuste("b",cb.checked);sdMsg(cb.checked?"Importar do Saúde: ligado.":"Importar do Saúde: desligado. Sono e peso do Atalho não entram mais.");});
    lb.append(cb,cpEl("span","","Importar sono e peso do app Saúde pelo Atalho"));a.append(lb);
    const bb=cpEl("div","cpbtns");const ex=cpBtn("ghost","Exportar meus dados","Exportar meus dados do Painel Corpo (arquivo JSON)",sdExport);
    const ap=cpBtn("ghost sdapaga"+(sdUI.apaga?" on":""),sdUI.apaga?"Toque de novo para apagar":"Apagar tudo","",sdApagar);ap.id="sdApaga";bb.append(ex,ap);a.append(bb);p.append(a);}
  const n=cpEl("div","sm muted sdnote cpnote",sdNote);n.setAttribute("aria-live","polite");p.append(n);p.append(cpEl("p","sm muted sdrod",SD_RODAPE));}
{const _r=render;let sig="";render=function(){_r.apply(this,arguments);try{sd=sdLoad();
  const s=todayKey()+"|"+JSON.stringify(sd)+"|"+(cfg&&!cfg.blank?1:0)+"|"+(typeof ageNow==="function"?ageNow():"");if(s!==sig||!$("sdPanel")){sig=s;sdRender();}}catch(e){}};}
