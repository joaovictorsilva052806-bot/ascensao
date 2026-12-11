// ---------- Planilha ida e volta: marcou no app uma tarefa da aba "Tarefas" (Duet), a planilha recebe "feito" pela ponte ----------
// Ida já existe (CSV publicado, tools/base.html dtImport). Volta: embrulha toggle; manda só data + nome da tarefa + feito/desfeito.
// Sem internet: fila no aparelho (ascensao-feito-fila) e reenvio ao abrir o app.
var PT_PULL=PT_PULL||[];
const TV_FILA="ascensao-feito-fila";
function tvNome(q){return String((q&&q.title)||"").split(" · ")[0].trim();}
function tvFila(){try{return JSON.parse(localStorage.getItem(TV_FILA)||"[]")||[];}catch(e){return [];}}
function tvGuardar(f){try{if(f.length)localStorage.setItem(TV_FILA,JSON.stringify(f.slice(-30)));else localStorage.removeItem(TV_FILA);}catch(e){}}
// um envio por vez, na ordem: marcar e desmarcar rápido chega à planilha na ordem certa
let tvVez=Promise.resolve();
function tvEnviar(){const run=async()=>{let falhou=false;
  for(;;){const f=tvFila();if(!f.length||!ptGet())break;const it=f[0];
    try{await ptCall("feito",it);}catch(e){falhou=true;break;}
    tvGuardar(tvFila().filter(x=>x!==it&&!(x.data===it.data&&x.tarefa===it.tarefa&&x.feito===it.feito&&x.em===it.em)));}
  if(falhou)throw new Error("fila");};
  const p=tvVez.then(run,run);tvVez=p.catch(()=>{});return p;}
{const _tg=toggle;toggle=function(q,kind){const r=_tg.apply(this,arguments);
  try{if(q&&String(q.id).indexOf("dt:")===0&&ptGet()){const tk=todayKey(),feito=(prog.log[tk]||[]).some(e=>e.q===q.id);
    const f=tvFila().filter(x=>!(x.data===tk&&x.tarefa===tvNome(q)));f.push({data:tk,tarefa:tvNome(q),feito,em:Date.now()});tvGuardar(f);tvEnviar().catch(()=>{});}}catch(e){}
  return r;};}
PT_PULL.push(()=>tvEnviar());
