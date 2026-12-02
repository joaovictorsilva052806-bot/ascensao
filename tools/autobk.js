// ---------- Backup automático (tools/autobk.js, nos dois apps) ----------
// O jogador não precisa fazer nada:
// 1) 1 cópia por dia do progresso NESTE aparelho, tirada na 1ª abertura do dia (antes de jogar). Guarda as 3 últimas.
// 2) 1 cópia extra logo antes de a planilha substituir o progresso local (sync): se o merge der errado, dá para voltar.
// 3) Pede ao navegador para não apagar os dados do app (navigator.storage.persist; não aparece pergunta no iPhone/Android).
// As cópias ficam em asc-u-autobk, FORA do prog: não sobem para a planilha, não entram no "Copiar backup" e somem no "Apagar tudo".
// Fora do aparelho (o iPhone pode apagar tudo do site): "Salvar arquivo" baixa/compartilha um .json (mesmo texto do Copiar backup)
// e "Abrir arquivo" restaura pelo restoreBackup (que confirma e guarda o atual em -prebackup). Com planilha ligada, ela já guarda tudo.
// Não existe código de restauração: precisaria de um servidor guardando o progresso de cada um (custo e dado pessoal fora do aparelho).
// Só ADICIONA a chave asc-u-autobk. Nunca apaga nem muda o progresso sozinho.
const ABK_KEY="asc-u-autobk",ABK_MAX=3,ABK_BIG=1500000;
function abkRead(){try{const o=JSON.parse(localStorage.getItem(ABK_KEY)||"null");if(o&&typeof o==="object"&&Array.isArray(o.s))return o;}catch(e){}return {v:1,s:[]};}
// grava; se o aparelho estiver sem espaço, larga a cópia mais velha e tenta de novo (a de hoje é a última a sair)
function abkWrite(o){for(let i=0;i<6;i++){try{localStorage.setItem(ABK_KEY,JSON.stringify(o));return true;}catch(e){if(o.y){delete o.y;continue;}if(o.s.length>1){o.s.pop();continue;}return false;}}return false;}
function abkDays(p){try{return Object.keys(p.log||{}).filter(k=>Array.isArray(p.log[k])&&p.log[k].length).length;}catch(e){return 0;}}
function abkXP(){try{return totalXP();}catch(e){return 0;}}
function abkCopy(){return {d:todayKey(),t:Date.now(),n:abkDays(prog),x:abkXP(),p:JSON.parse(JSON.stringify(prog))};}
// cópia do dia (why="dia") ou antes do sync (why="sync"). Progresso sem nenhum dia jogado não vira cópia (não empurra as boas para fora).
function abkSnap(why){try{if(!prog||!prog.log||!abkDays(prog))return false;const o=abkRead(),tk=todayKey();
  if(why==="sync"){o.y=abkCopy();return abkWrite(o);}
  if(o.s[0]&&o.s[0].d===tk)return false;
  const c=abkCopy();if(JSON.stringify(c.p).length>ABK_BIG)o.s=[];
  o.s.unshift(c);o.s=o.s.slice(0,ABK_MAX);return abkWrite(o);}catch(e){return false;}}
let abkPs=null;
function abkPersist(){try{const st=navigator.storage;if(!st||!st.persist||!prog||!abkDays(prog))return;
  (st.persisted?st.persisted():Promise.resolve(false)).then(ok=>ok||st.persist()).then(ok=>{abkPs=!!ok;abkUI();},()=>{});}catch(e){}}
function abkTick(){if(!cfg||cfg.blank)return;if(abkSnap("dia"))abkUI();}
function abkFmt(c){const [y,m,d]=String(c.d).split("-");return d+"/"+m;}
function abkAgo(k){if(!k)return null;try{const [y,m,d]=k.split("-").map(Number),[Y,M,D]=todayKey().split("-").map(Number);return Math.round((Date.UTC(Y,M-1,D)-Date.UTC(y,m-1,d))/864e5);}catch(e){return null;}}
function abkText(){return JSON.stringify({ascensao:2,cfg:(cfg&&!cfg.blank)?cfg:null,prog});}
function abkFileDone(){const o=abkRead();o.f=todayKey();abkWrite(o);abkUI();toast("💾 Backup salvo em arquivo. Guarde no app Arquivos ou no Drive.");}
function abkSave(){const txt=abkText(),name="ascension-backup-"+todayKey()+".json";
  try{const f=new File([txt],name,{type:"application/json"});
    if(navigator.share&&navigator.canShare&&navigator.canShare({files:[f]})&&/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)){navigator.share({files:[f],title:"Backup do Ascension"}).then(abkFileDone,()=>{});return;}}catch(e){}
  try{const u=URL.createObjectURL(new Blob([txt],{type:"application/json"}));const a=document.createElement("a");a.href=u;a.download=name;a.hidden=true;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);abkFileDone();}
  catch(e){toast("Não consegui salvar o arquivo. Use Copiar backup.");}}
function abkOpen(file){if(!file)return;if(file.size>5e6){toast("Arquivo grande demais para ser um backup.");return;}
  const rd=new FileReader();rd.onload=()=>{try{const w=restoreBackup(String(rd.result||""));if(w===null)return;toast(w?"Backup restaurado, com suas tarefas.":"Backup restaurado.");abkUI();}catch(e){toast("Esse arquivo não é um backup válido.");}};
  rd.onerror=()=>toast("Não consegui ler o arquivo.");rd.readAsText(file);}
function abkBack(c){try{const w=restoreBackup(JSON.stringify({ascensao:2,cfg:null,prog:c.p}));if(w===null)return;toast("↩ Progresso de "+abkFmt(c)+" de volta. O de agora ficou guardado.");abkUI();}catch(e){toast("Essa cópia não tem dias jogados.");}}
function abkEl(t,cl,x){const e=document.createElement(t);if(cl)e.className=cl;if(x!=null)e.textContent=x;return e;}
// painel dentro de Mais > Backup do progresso
function abkUI(){const cp=$("bkCopy");if(!cp)return;const box=cp.closest("details");if(!box)return;let w=$("abkBox");
  if(!w){w=abkEl("div","abk");w.id="abkBox";const p=box.querySelector("p");if(p)p.textContent="O app guarda sozinho uma cópia por dia neste aparelho. Para trocar de celular ou se o iPhone apagar os dados, salve um arquivo de vez em quando.";
    (p||box.querySelector("summary")).after(w);
    const inp=abkEl("input");inp.type="file";inp.accept="application/json,.json,text/plain,.txt";inp.id="abkFile";inp.hidden=true;inp.addEventListener("change",()=>{abkOpen(inp.files&&inp.files[0]);inp.value="";});
    const row=abkEl("div","row");const sv=abkEl("button","go","💾 Salvar arquivo");sv.type="button";sv.id="abkSave";sv.addEventListener("click",abkSave);
    const op=abkEl("button","ghost","📂 Abrir arquivo");op.type="button";op.id="abkOpenBtn";op.addEventListener("click",()=>inp.click());
    row.append(sv,op);w.append(abkEl("div","sm abkst"),row,inp,abkEl("div","abkl"));}
  const o=abkRead(),st=w.querySelector(".abkst"),l=w.querySelector(".abkl");const n=o.s.length;
  let t=n?"🛡️ Backup automático ligado: "+n+" cópia"+(n>1?"s":"")+" neste aparelho, a última de "+(o.s[0].d===todayKey()?"hoje":abkFmt(o.s[0]))+".":"🛡️ Backup automático ligado: a 1ª cópia sai no dia em que você concluir uma tarefa.";
  try{if(SYNC)t+=" Sua planilha também guarda tudo.";}catch(e){}
  if(abkPs)t+=" O navegador foi avisado para não apagar os dados.";
  const ag=abkAgo(o.f);t+=ag==null?" Arquivo: nenhum salvo ainda.":ag===0?" Arquivo salvo hoje.":" Último arquivo: há "+ag+" dia"+(ag>1?"s":"")+".";
  st.textContent=t;l.textContent="";
  const list=o.s.slice();if(o.y)list.push(Object.assign({sync:1},o.y));
  if(list.length){l.append(abkEl("div","sm muted","Voltar para uma cópia (o progresso de agora fica guardado):"));
    for(const c of list){const b=abkEl("button","ghost abkb","↩ "+(c.sync?"Antes da planilha, ":"")+abkFmt(c)+" · "+c.n+" dia"+(c.n!==1?"s":"")+" · "+c.x+" XP");b.type="button";b.addEventListener("click",()=>abkBack(c));l.append(b);}}}
{const _s=save;save=function(){const r=_s.apply(this,arguments);try{abkTick();}catch(e){}return r;};}
setTimeout(()=>{abkTick();abkPersist();abkUI();},1200);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)setTimeout(abkTick,800);});
