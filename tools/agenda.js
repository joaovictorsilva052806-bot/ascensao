// ---------- Google Agenda → tarefas de hoje (pela ponte): só a agenda "Ascension", até 8 por dia, sem duplicar ----------
// Treino, academia, corrida, musculação: atributo Corpo e 30 XP. O resto: Foco e 20 XP. Id estável: "ag:<dia>:<hash do evento>".
var PT_PULL=PT_PULL||[];
function agHash(s){let h=5381;s=String(s);for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return (h>>>0).toString(36);}
function agItens(evs,tk){return (evs||[]).filter(e=>e&&String(e.t||"").trim()).slice(0,8).map(e=>{const corpo=/treino|academia|muscula|corrida|caminhada|funcional|pilates|nata[cç][aã]o/i.test(e.t);
  return {id:"ag:"+tk+":"+agHash(e.id||e.t),title:(e.h?e.h+" · ":"")+String(e.t).trim().slice(0,80),xp:corpo?30:20,stat:corpo?"corpo":"foco"};});}
function agAplicar(d){const tk=todayKey();if(!d||(d.dia&&d.dia!==tk))return 0;prog.extra=prog.extra||{};const cur=prog.extra[tk]||[];
  const novos=agItens(d.eventos,tk).filter(i=>!cur.some(x=>x.id===i.id));if(!novos.length)return 0;
  prog.extra[tk]=cur.concat(novos);save();render();toast(novos.length+" compromisso"+(novos.length>1?"s":"")+" da Agenda em Hoje.");return novos.length;}
PT_PULL.push(async()=>{const d=await ptCall("agenda");if(d)agAplicar(d);});
