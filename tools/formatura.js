// ---------- Plano de Formatura (aba Foco, dentro do Estudo): marcos, plano reverso e contadores de horas ----------
// Spec do ATLAS (issue #22, 06/12/2026). Uma linha diz se a formatura está no prazo + o próximo marco; o "Hoje" do Estudo continua com no máximo 3.
// Marcos e horas ficam numa chave própria (FM_K), como os flashcards: o progresso da planilha cabe numa célula (50 mil caracteres).
// As tarefas do plano entram em prog.st.tasks (só ADICIONA objetos com campos novos: pid, mid, dur). Nada sai do aparelho.
const FM_K="asc-u-stplan",FM_MAX=50000,FM_HK={estagio:"Estágio",complementares:"Complementares"};let fmP=null,fmMsg=null;
function fmEmpty(){return {alvo:null,marcos:[],horas:{},ask:null};}
function fmGet(){if(fmP)return fmP;try{fmP=JSON.parse(localStorage.getItem(FM_K)||"null");}catch(e){fmP=null;}
  if(!fmP||typeof fmP!=="object"||Array.isArray(fmP))fmP=fmEmpty();if(!Array.isArray(fmP.marcos))fmP.marcos=[];if(!fmP.horas||typeof fmP.horas!=="object")fmP.horas={};return fmP;}
function fmSave(){try{localStorage.setItem(FM_K,JSON.stringify(fmGet()));return true;}catch(e){toast("Sem espaço no aparelho para o plano.");return false;}}
function fmDate(v){if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const [y,m,d]=v.split("-").map(Number);const x=new Date(y,m-1,d);return x.getFullYear()===y&&x.getMonth()===m-1&&x.getDate()===d;}
function fmTasks(mid){return stS().tasks.filter(t=>t.mid===mid);}
// status automático: atrasado quando hoje passou da data-alvo e o marco não foi marcado como feito
function fmStatus(m){if(m.status==="feito")return "feito";const dd=stDays(m.data_alvo);return dd!=null&&dd<0?"atrasado":"pendente";}
function fmNext(){return fmGet().marcos.filter(m=>fmStatus(m)!=="feito").sort((a,b)=>a.data_alvo<b.data_alvo?-1:a.data_alvo>b.data_alvo?1:0)[0]||null;}
// semáforo: vermelho = marco atrasado; amarelo = marco a 7 dias ou menos com tarefa aberta; verde = resto
function fmSem(){const ms=fmGet().marcos;if(ms.some(m=>fmStatus(m)==="atrasado"))return "vermelho";
  if(ms.some(m=>{if(fmStatus(m)!=="pendente")return false;const dd=stDays(m.data_alvo);return dd!=null&&dd<=7&&fmTasks(m.id).some(t=>!t.done);}))return "amarelo";return "verde";}
// ritmo necessário = (meta − feito) / semanas até a data limite; avisa se passar do teto semanal
function fmRitmo(h){const meta=+h.meta_h||0,feito=+h.feito_h||0,falta=Math.max(0,meta-feito);if(!meta)return null;if(!falta)return {falta:0,sem:0,h:0,teto:false};
  const lim=h.data_limite||fmGet().alvo;const dd=stDays(lim);if(dd==null)return {falta,sem:null,h:null,teto:false};
  const sem=Math.max(dd,1)/7,r=Math.ceil(falta/sem*10)/10;return {falta,sem,h:r,teto:!!(+h.teto_semana_h)&&r>+h.teto_semana_h};}
function fmNum(n){return String(n).replace(".",",");}
// ---- importação: valida tudo antes; qualquer erro = nada muda ----
function fmImport(txt){txt=String(txt||"");if(!txt.trim())return {err:"Cole ou escolha o arquivo do plano."};
  if(txt.length>FM_MAX)return {err:"Arquivo grande demais (acima de 50 mil caracteres). Nada foi importado."};
  let j;try{j=JSON.parse(txt);}catch(e){return {err:"Não é um JSON válido. Nada foi importado."};}
  if(!j||typeof j!=="object"||Array.isArray(j))return {err:"Formato inesperado. Nada foi importado."};
  const ms=Array.isArray(j.marcos)?j.marcos:[],ts=Array.isArray(j.tarefas)?j.tarefas:[];
  if(j.data_alvo!=null&&!fmDate(j.data_alvo))return {err:"Data-alvo final inválida ("+j.data_alvo+"). Nada foi importado."};
  const P=fmGet(),ids=new Set(P.marcos.map(m=>m.id));
  for(const m of ms){if(!m||!m.id||!String(m.titulo||"").trim())return {err:"Marco sem id ou sem título. Nada foi importado."};
    if(!fmDate(m.data_alvo))return {err:"Data inválida no marco \""+m.titulo+"\". Nada foi importado."};ids.add(String(m.id));}
  for(const t of ts){if(!t||!t.id||!String(t.titulo||"").trim())return {err:"Tarefa sem id ou sem título. Nada foi importado."};
    if(t.marco_id!=null&&!ids.has(String(t.marco_id)))return {err:"A tarefa \""+t.titulo+"\" aponta para um marco que não existe ("+t.marco_id+"). Nada foi importado."};
    if(t.prazo!=null&&!fmDate(t.prazo))return {err:"Prazo inválido na tarefa \""+t.titulo+"\". Nada foi importado."};}
  const hs=j.horas&&typeof j.horas==="object"?j.horas:{};
  for(const k of Object.keys(hs)){if(!FM_HK[k])continue;const h=hs[k]||{};if(h.data_limite!=null&&!fmDate(h.data_limite))return {err:"Data limite inválida em "+FM_HK[k]+". Nada foi importado."};}
  // tudo certo: aplica (importar de novo atualiza pelo id, não duplica)
  if(j.data_alvo)P.alvo=j.data_alvo;let nm=0,nt=0;
  for(const m of ms){const id=String(m.id);let o=P.marcos.find(x=>x.id===id);if(!o){o={id,status:"pendente",tarefas:[]};P.marcos.push(o);nm++;}
    o.titulo=String(m.titulo).trim().slice(0,120);o.data_alvo=m.data_alvo;if(m.criterio_feito)o.criterio_feito=String(m.criterio_feito).slice(0,200);}
  // plano reverso: tarefa sem prazo ganha um, de trás para frente, uma por semana antes da data do marco (nunca antes de hoje)
  const semPrazo={};const s=stS();
  for(const t of ts){const tid="p:"+t.id;let o=s.tasks.find(x=>x.id===tid);const mid=t.marco_id!=null?String(t.marco_id):null;
    if(!o){o={id:tid,pid:String(t.id),w:2};s.tasks.push(o);nt++;}
    o.t=String(t.titulo).trim().slice(0,80);o.mid=mid;o.type=/^adm/i.test(String(t.tipo||""))?"adm":"atividade";if(t.disciplina)o.disc=String(t.disciplina).slice(0,40);
    o.dur=Math.max(5,Math.min(240,+t.duracao_min||25));o.blocks=Math.max(1,Math.round(o.dur/25));if(t.peso)o.w=Math.max(1,Math.min(3,+t.peso||2));
    if(t.prazo)o.due=t.prazo;else if(mid){(semPrazo[mid]=semPrazo[mid]||[]).push(o);}else o.due=o.due||null;
    if(mid){const m=P.marcos.find(x=>x.id===mid);if(m&&!m.tarefas.includes(tid))m.tarefas.push(tid);}}
  const tk=todayKey();
  for(const mid in semPrazo){const m=P.marcos.find(x=>x.id===mid);const L=semPrazo[mid];L.forEach((o,i)=>{let d=stAdd(m.data_alvo,-7*(L.length-1-i));if(d<tk)d=tk>m.data_alvo?m.data_alvo:tk;o.due=d;});}
  for(const k of Object.keys(hs)){if(!FM_HK[k])continue;const h=hs[k]||{},o=P.horas[k]=P.horas[k]||{feito_h:0,validado_h:0,lanc:[]};
    if(h.meta_h!=null)o.meta_h=Math.max(0,+h.meta_h||0);if(h.teto_semana_h!=null)o.teto_semana_h=Math.max(0,+h.teto_semana_h||0);if(h.data_limite)o.data_limite=h.data_limite;
    if(h.feito_h!=null&&!(o.lanc&&o.lanc.length))o.feito_h=Math.max(0,+h.feito_h||0);if(o.validado_h==null)o.validado_h=0;if(!Array.isArray(o.lanc))o.lanc=[];}
  if(!fmSave())return {err:"Sem espaço no aparelho. Nada foi importado."};save();
  return {ok:true,nm,nt,nh:Object.keys(hs).filter(k=>FM_HK[k]).length};}
// ---- tela: linha do semáforo no topo do Estudo + seção recolhível ----
function fmLine(p){const P=fmGet();if(!P.marcos.length&&!Object.keys(P.horas).length)return;const sem=fmSem(),nx=fmNext();
  const l=stEl("div","fmsem fm-"+sem);l.id="fmSem";l.setAttribute("role","status");
  const ic={verde:"🟢",amarelo:"🟡",vermelho:"🔴"}[sem],tx={verde:"Formatura no prazo",amarelo:"Marco chegando",vermelho:"Marco atrasado"}[sem];
  l.append(stEl("b",null,ic+" "+tx));if(nx)l.append(stEl("span","sm","Próximo: "+nx.titulo+" · "+stWhen(stDays(nx.data_alvo))));
  const hd=p.querySelector(".qhead");if(hd)hd.after(l);else p.prepend(l);}
function fmAsk(p){const P=fmGet();if(!P.ask)return;const m=P.marcos.find(x=>x.id===P.ask);if(!m||m.status==="feito"){P.ask=null;fmSave();return;}
  const box=stEl("div","stbox stask fmask");box.setAttribute("role","status");box.append(stEl("b",null,"Todas as tarefas de \""+m.titulo+"\" feitas. Marco cumprido?"));
  if(m.criterio_feito)box.append(stEl("div","sm muted","Critério: "+m.criterio_feito));
  const r=stEl("div","row");r.append(stBtn("✓ Marco cumprido","go",()=>{m.status="feito";m.feito_em=todayKey();P.ask=null;fmSave();stRender();toast("Marco cumprido: "+m.titulo+". Um degrau a menos até a formatura.");}),
    stBtn("Ainda não","ghost",()=>{P.ask=null;fmSave();stRender();}));box.append(r);
  const l=$("fmSem")||p.querySelector(".qhead");if(l)l.after(box);else p.prepend(box);}
function fmSection(p,keep){const P=fmGet(),tk=todayKey();const d=stDetails("🎓 Plano de formatura"+(P.marcos.length?" · "+P.marcos.filter(m=>m.status==="feito").length+"/"+P.marcos.length+" marcos":""),keep.fm);d.dataset.k="fm";
  if(fmMsg){const m=stEl("div","sm "+(fmMsg.err?"fmerr":"stall"),fmMsg.err||fmMsg.ok);m.setAttribute("role",fmMsg.err?"alert":"status");d.append(m);}
  // linha do tempo: do mês atual até a colação, próximo marco em destaque
  if(P.marcos.length){const nx=fmNext();const ol=stEl("ol","fmline");
    const ms=P.marcos.slice().sort((a,b)=>a.data_alvo<b.data_alvo?-1:a.data_alvo>b.data_alvo?1:0).filter(m=>m.data_alvo.slice(0,7)>=tk.slice(0,7)||fmStatus(m)!=="feito");
    for(const m of ms){const st=fmStatus(m),ts=fmTasks(m.id),ab=ts.filter(t=>!t.done).length;const li=stEl("li","fm-"+st+(nx&&nx.id===m.id?" fmnext":""));
      li.append(stEl("b",null,(st==="feito"?"✓ ":st==="atrasado"?"⚠️ ":"")+m.titulo),stEl("span","sm mono",st==="feito"?"feito":stWhen(stDays(m.data_alvo))));
      li.append(stEl("div","sm muted",ts.length?(ts.length-ab)+"/"+ts.length+" tarefas":"sem tarefas"));ol.append(li);}
    if(P.alvo){const li=stEl("li","fmend");li.append(stEl("b",null,"🎓 Colação"),stEl("span","sm mono",stWhen(stDays(P.alvo))));ol.append(li);}
    d.append(ol);}
  else d.append(stEl("div","sm muted","Importe o plano (marcos e tarefas) e o app diz se a formatura está no prazo e o que fazer hoje."));
  // contadores de horas
  for(const k of Object.keys(FM_HK)){const h=P.horas[k];if(!h)continue;const r=fmRitmo(h),box=stEl("div","stbox fmh");box.dataset.h=k;
    box.append(stEl("b",null,FM_HK[k]+": "+fmNum(+h.feito_h||0)+(h.meta_h?"/"+fmNum(h.meta_h):"")+" h"));
    if(h.meta_h){const bar=stEl("div","bar stbar");const iv=stEl("i");iv.style.width=Math.min(100,(+h.validado_h||0)/h.meta_h*100)+"%";const ic=stEl("i","stc");ic.style.width=Math.min(100,(+h.feito_h||0)/h.meta_h*100)+"%";bar.append(iv,ic);box.append(bar);}
    box.append(stEl("div","sm muted",fmNum(+h.validado_h||0)+" h validadas pela faculdade"));
    if(r&&r.falta===0)box.append(stEl("div","sm stall","Meta batida."));
    else if(r&&r.h!=null){box.append(stEl("div","sm fmritmo",fmNum(r.h)+" h/semana para fechar no prazo"));
      if(r.teto){const w=stEl("div","sm fmerr","Passa do teto de "+fmNum(h.teto_semana_h)+" h/semana. Fale com a coordenação ou ajuste a data.");w.setAttribute("role","alert");box.append(w);}}
    else if(r)box.append(stEl("div","sm muted","Sem data limite: ritmo não calculado."));
    const f=stEl("div","stform fmform");const dt=stInput("fmD_"+k,"date");dt.value=tk;const hh=stInput("fmH_"+k,"number","Horas");hh.min="0";hh.step="0.5";
    const ds=stInput("fmT_"+k,"text","Descrição",80),cp=stInput("fmC_"+k,"text","Nome do arquivo (opcional)",80);
    f.append(stField("Data",dt),stField("Horas",hh),stField("Descrição",ds),stField("Comprovante",cp));
    f.append(stBtn("+ Lançar horas","go",()=>{const n=+hh.value;if(!(n>0)){hh.focus();return;}if(dt.value&&!fmDate(dt.value)){dt.focus();return;}
      h.lanc=Array.isArray(h.lanc)?h.lanc:[];h.lanc.push({id:stId(),d:dt.value||tk,h:n,t:ds.value.trim(),c:cp.value.trim().split(/[\\/]/).pop().slice(0,80)});h.feito_h=Math.round(((+h.feito_h||0)+n)*10)/10;fmSave();stRender();toast("+"+fmNum(n)+" h em "+FM_HK[k]+".");},"Lançar horas de "+FM_HK[k]));
    const vv=stInput("fmV_"+k,"number","Horas validadas");vv.min="0";vv.value=+h.validado_h||"";
    f.append(stField("A faculdade validou (total)",vv),stBtn("Salvar validadas","ghost",()=>{h.validado_h=Math.max(0,+vv.value||0);fmSave();stRender();toast("Validadas: "+fmNum(h.validado_h)+" h.");},"Salvar horas validadas de "+FM_HK[k]));
    // formulário recolhido: o contador fica de 3 linhas; abre só quando a pessoa vai lançar
    const dl=stDetails("+ Lançar ou validar horas",keep["fmh_"+k]);dl.dataset.k="fmh_"+k;dl.append(f);box.append(dl);d.append(box);}
  // importar
  {const f=stEl("div","stform");const fi=document.createElement("input");fi.type="file";fi.id="fmFile";fi.accept=".json,application/json";
    const ta=document.createElement("textarea");ta.id="fmJson";ta.rows=3;ta.placeholder="Ou cole o JSON do plano aqui";
    const go=txt=>{const r=fmImport(txt);fmMsg=r.err?{err:r.err}:{ok:"Plano importado: "+r.nm+" marco"+(r.nm===1?"":"s")+" novo"+(r.nm===1?"":"s")+", "+r.nt+" tarefa"+(r.nt===1?"":"s")+" nova"+(r.nt===1?"":"s")+", "+r.nh+" contador"+(r.nh===1?"":"es")+"."};
      stRender();setTimeout(()=>{const m=document.querySelector('#stPanel details[data-k="fm"] .fmerr,#stPanel details[data-k="fm"] .stall');if(m&&m.scrollIntoView)m.scrollIntoView({block:"nearest"});},30);};
    fi.addEventListener("change",()=>{const x=fi.files&&fi.files[0];if(!x)return;if(x.size>FM_MAX*4){fmMsg={err:"Arquivo grande demais. Nada foi importado."};stRender();return;}x.text().then(go,()=>{fmMsg={err:"Não consegui ler o arquivo."};stRender();});});
    f.append(stField("Importar plano (arquivo .json)",fi),stField("Ou colar",ta),stBtn("Importar plano","ghost",()=>go(ta.value)));
    f.append(stEl("div","sm muted","O arquivo fica só neste aparelho. Importar de novo atualiza, não duplica."));d.append(f);}
  const hc=p.querySelector('details[data-k="hc"]');if(hc)hc.before(d);else p.append(d);}
// ---- avisos no topo do Hoje: marco a 7 dias com tarefa aberta; tarefa administrativa atrasada (vermelho fixo até concluir) ----
function fmAlert(){const host=document.querySelector('section[data-tab="hoje"].panel');if(!host)return;let a=$("fmAlert");const P=fmGet();
  const adm=stS().tasks.filter(t=>!t.done&&t.type==="adm"&&t.due&&stDays(t.due)<0).sort(stOrder)[0];
  const mk=P.marcos.filter(m=>fmStatus(m)==="pendente"&&stDays(m.data_alvo)<=7&&fmTasks(m.id).some(t=>!t.done)).sort((x,y)=>x.data_alvo<y.data_alvo?-1:1)[0];
  if(!adm&&!mk){if(a)a.remove();return;}
  if(!a){a=stEl("button","stalert fmalert");a.type="button";a.id="fmAlert";a.addEventListener("click",()=>{if(typeof goTab==="function")goTab("foco");stRender();setTimeout(()=>{const p=$("stPanel");if(p)p.scrollIntoView({block:"start"});},50);});}
  if(a.parentNode!==host||host.firstElementChild!==a)host.prepend(a);
  a.className="stalert fmalert"+(adm?" late":" hot");
  a.textContent=adm?"⚠️ Administrativo atrasado: "+adm.t+" ("+stWhen(stDays(adm.due))+")":"🎓 Marco "+mk.titulo+" "+stWhen(stDays(mk.data_alvo))+" · "+fmTasks(mk.id).filter(t=>!t.done).length+" tarefa(s) aberta(s)";}
// ---- ganchos no Estudo que já existe ----
{const _r=stRender;stRender=function(){const p=$("stPanel");const keep={};if(p)for(const d of p.querySelectorAll("details[data-k]"))keep[d.dataset.k]=d.open;
  if(fmMsg&&p&&p.querySelector('details[data-k="fm"]'))keep.fm=true;
  const ae=document.activeElement,fk=ae&&p&&p.contains(ae)&&ae.closest(".fmask,#fmSem,details[data-k=\"fm\"]")?ae.dataset.fk:null;
  _r.apply(this,arguments);const q=$("stPanel");if(q){try{fmLine(q);fmAsk(q);fmSection(q,keep);}catch(e){}
    // o painel é refeito a cada ação: devolve o foco ao botão do plano que a pessoa tocou
    if(fk){const t=q.querySelector('[data-fk="'+CSS.escape(fk)+'"]');if(t)t.focus({preventScroll:true});}}
  fmMsg=null;fmAlert();};}
{const _a=stAlert;stAlert=function(){_a.apply(this,arguments);try{fmAlert();}catch(e){}};}
// concluir a última tarefa de um marco: o app pergunta "Marco cumprido?" e não marca sozinho
{const _d=stDone;stDone=function(t){if(t&&t.mid){const P=fmGet(),m=P.marcos.find(x=>x.id===t.mid);
    if(m&&m.status!=="feito"&&fmTasks(m.id).every(x=>x===t||x.done)){P.ask=m.id;fmSave();}}
  return _d.apply(this,arguments);};}
