// ---------- Saúde pelo iPhone (Apple Saúde > atalho > ponte): passos, sono e treino viram missões com XP ----------
// O app NÃO guarda passos, horas de sono nem minutos de treino: só as missões cumpridas (prog.log, q "saude:<missão>").
// Metas ficam no aparelho (ascensao-saude-metas). Aceita os últimos 3 dias (atalho que rodou ontem à noite entra no dia certo).
const SD_KEY="ascensao-saude-metas",SD_PAD={passos:8000,sono:7,treino:30};
// 13/12: faixa válida de cada meta. Antes o campo era type=number: "10.000" virava 10 passos (meta batida todo dia) e "7,5" virava 75 h de sono
// (nunca batida). Meta salva fora da faixa (sobra desse erro) volta ao padrão na leitura; o que está gravado não é apagado.
const SD_FX={passos:[1000,50000],sono:[3,14],treino:[5,300]};
const sdOk=(c,v)=>v>=SD_FX[c][0]&&v<=SD_FX[c][1];
function sdMetas(){let m={};try{m=JSON.parse(localStorage.getItem(SD_KEY)||"{}")||{};}catch(e){}const o={};for(const c in SD_PAD){const v=+m[c];o[c]=v>0&&sdOk(c,v)?v:SD_PAD[c];}return o;}
// texto do campo → número: passos e minutos aceitam "10.000", "10 000", "10,000"; sono aceita "7,5" e "7.5". Inválido = NaN.
function sdNum(c,t){t=String(t||"").trim().replace(/\s+/g,"").replace(/h$|min$|passos$/i,"");if(!t)return NaN;
  if(c==="sono"){if(!/^\d{1,2}([.,]\d{1,2})?$/.test(t))return NaN;return +t.replace(",",".");}
  if(!/^\d{1,3}([.,]?\d{3})*$/.test(t))return NaN;return +t.replace(/[.,]/g,"");}
const sdBr=(c,v)=>c==="sono"?String(v).replace(".",","):v>=1000?v.toLocaleString("pt-BR"):String(v);
// dados = {passos, sono, treino} de um dia → missões [{q, kind:"full"|"min", xp}]
function sdMissoes(d,m){const out=[],add=(c,xp)=>{const v=+(d&&d[c]);if(!(v>0))return;
    if(v>=m[c])out.push({q:"saude:"+c,kind:"full",xp});else if(v>=m[c]/2)out.push({q:"saude:"+c,kind:"min",xp:Math.ceil(xp/2)});};
  add("passos",20);add("sono",20);add("treino",30);return out;}
const SD_NOME={"saude:passos":"passos","saude:sono":"sono","saude:treino":"treino"};
function sdAplicar(todos){const m=sdMetas(),hoje=todayKey(),lim=new Date();lim.setDate(lim.getDate()-2);const de=dkey(lim);let ganho=0;const nomes=[];
  for(const dia of Object.keys(todos||{})){if(!/^\d{4}-\d{2}-\d{2}$/.test(dia)||dia<de||dia>hoje)continue;
    for(const ms of sdMissoes(todos[dia],m)){const L=prog.log[dia]||[];const ex=L.find(e=>e.q===ms.q);
      if(ex&&(ex.kind==="full"||ms.kind==="min"))continue; // já contou (meio só sobe para inteiro)
      const entry={q:ms.q,kind:ms.kind,xp:ms.xp,stat:"corpo",bonus:0,t:new Date().toISOString()};
      prog.log[dia]=L.filter(e=>e!==ex).concat([entry]);ganho+=ms.xp-(ex?ex.xp||0:0);nomes.push(SD_NOME[ms.q]);}}
  if(ganho>0){save();render();toast("Saúde: +"+ganho+" XP ("+[...new Set(nomes)].join(", ")+")");}return ganho;}
var PT_PULL=PT_PULL||[];PT_PULL.push(async()=>{const d=await ptCall("saudeLer");if(d&&d.saude)sdAplicar(d.saude);});
(function sdUI(){const sec=$("syncUrl")&&$("syncUrl").closest("section");if(!sec||$("sdBox"))return;const m=sdMetas();
  const d=document.createElement("details");d.id="sdBox";
  d.innerHTML='<summary>Saúde do iPhone (metas)</summary><p class="sm muted">O atalho do iPhone manda passos, sono e treino para a sua ponte. Bateu a meta: XP inteiro. Metade: meia missão. O app guarda só a missão, nunca os números.</p>'+
    '<div class="row"><label class="sm">Passos <input id="sdPassos" type="text" inputmode="numeric" autocomplete="off" style="width:6.5em"></label>'+
    '<label class="sm">Sono (h) <input id="sdSono" type="text" inputmode="decimal" autocomplete="off" style="width:4.5em"></label>'+
    '<label class="sm">Treino (min) <input id="sdTreino" type="text" inputmode="numeric" autocomplete="off" style="width:4.5em"></label></div>'+
    '<div class="row"><button type="button" id="sdSave">Salvar metas</button></div>';
  sec.append(d);const ID={passos:"sdPassos",sono:"sdSono",treino:"sdTreino"},NM={passos:"Passos: use de 1.000 a 50.000",sono:"Sono: use de 3 a 14 horas (ex.: 7,5)",treino:"Treino: use de 5 a 300 minutos"};
  for(const c in ID)$(ID[c]).value=sdBr(c,m[c]);
  $("sdSave").addEventListener("click",()=>{const o={};for(const c in ID){const el=$(ID[c]),v=sdNum(c,el.value);
      if(!(v>0)||!sdOk(c,v)){el.setAttribute("aria-invalid","true");try{el.focus();}catch(e){}toast(NM[c]+". Nada mudou.");return;}el.removeAttribute("aria-invalid");o[c]=v;}
    try{localStorage.setItem(SD_KEY,JSON.stringify(o));}catch(e){}for(const c in ID)$(ID[c]).value=sdBr(c,o[c]);
    toast("Metas salvas: "+sdBr("passos",o.passos)+" passos, "+sdBr("sono",o.sono)+" h de sono, "+o.treino+" min de treino.");});})();
