// ---------- Trilhas de renda testada na escada v2.0 (Trilha Renda, 18+): pedidos da EVA na #22 de 02/12/2026 (7350426009 e 7352392866) ----------
// Mesmo molde do Mercador (tools/mercador.js): 1 degrau por raridade, em ordem, cada um destrava o próximo.
//   🎬 Editor de Reels:       ⚪ Regras do Editor (quiz) · 🔵 Reel de 15 s (roteiro-modelo) · 🟣 Portfólio de 3 Reels · 🟡 1 Reel pago (código do comércio)
//   📦 Pré-venda responsável: ⚪ Regras da pré-venda (quiz) · 🔵 Lista de 5 interessados · 🟣 1º lote no prazo · 🟡 3 lotes sem devolução (código do parceiro)
// Regras duras: o app não guarda nem repassa dinheiro; nada por clique, venda, seguidor ou indicado; nada sorteado; tudo autodeclarado.
// Não pede link, nome nem telefone de ninguém (nem do cliente, nem do interessado, nem do comércio).
// A Lendária só fecha com o código que o comércio/parceiro passa: no missoes-lendarias.json vai só o SHA-256 ("trilhas": {"reels": {"codigos_sha256": [...]}}).
// Sem código cadastrado, a Lendária mostra o caminho, mas não fecha. 14 a 17 não vê: a Trilha Renda inteira é só 18+ (ad18).
// Grava em prog.tp como as outras tasks (só ADICIONA): <id>.f (feita), <id>.c = {passo:dia} (checklist), <id>.n (contador, até o alvo).
// XP pela chave "tr:<id>" (uma vez); Ouro pela tabela da raridade (orGive "tp:<id>", uma vez), pela mesma porta das outras tasks (tpFin).
const TR_XP={c:15,r:25,e:40,l:60};
const TR_W="Nada por clique, venda, seguidor ou indicado: XP e Ouro só pelo que você aprende e faz. O app não guarda nem repassa dinheiro.";
const TR={
 reels:{ic:"🎬",nm:"Editor de Reels",stat:"vendas",
  seal:"Reel pago leva \"Publicidade · parceiro\" na legenda. O app não ganha nada com o seu trabalho.",
  rules:["Rosto de cliente ou funcionário só com autorização dele.","Música só da biblioteca liberada para empresas ou trilha livre de direitos.","Reel pago leva \"Publicidade\" ou a marcação de parceria paga.","Preço, prazo e quantas alterações: combinados por escrito antes de começar.","Pagamento por Pix direto do comércio para você."],
  quiz:[["Posso filmar um cliente da loja e postar sem pedir para ele?",0,"Não. Imagem de pessoa só com autorização dela (Código Civil, art. 20). Filme o produto, o espaço ou quem topou aparecer."],
   ["Posso usar a música que está tocando no rádio no Reel do comércio?",0,"Não. Conta de empresa usa só música liberada para uso comercial. Sem isso, o vídeo fica mudo ou cai."],
   ["Reel pago por um comércio precisa avisar que é publicidade?",1,"Sim. \"Publicidade\" na legenda ou a marcação de parceria paga (guia do Conar para influenciadores)."]],
  roteiro:"0 a 3 s · GANCHO: close no produto ou na fachada + texto na tela com a pergunta que o cliente faz.\n3 a 10 s · MOSTRA: 3 tomadas rápidas do produto ou serviço em uso.\n10 a 15 s · CHAMADA: nome do comércio + \"Peça pelo WhatsApp\" na tela.\nMúsica da biblioteca liberada. Se for pago: \"Publicidade\" na legenda.",
  ck:{rl_reel:["Gravei as 3 partes do roteiro (pode ser um objeto de casa)","Editei em até 15 s, com texto na tela e música liberada","Salvei o Reel no celular: é a sua amostra"]},
  L:[{id:"rl_regras",tier:"c",t:"Regras do Editor",pay:"As 3 regras que evitam o seu Reel cair ou virar problema.",when:"🧠 Quiz de 3 perguntas. Errou? Leia o porquê e tente de novo.",k:"quiz"},
   {id:"rl_reel",tier:"r",t:"Reel de 15 s",pay:"Uma amostra sua para mostrar a comércios.",when:"🎥 Gravação própria, a partir do roteiro-modelo do app.",k:"ck"},
   {id:"rl_port",tier:"e",t:"Portfólio de 3 Reels",pay:"A prova de que você entrega: é ela que fecha o 1º cliente.",when:"📱 3 Reels públicos para um comércio de verdade (pode ser de amigo ou da família). O app não pede o link.",k:"n",n:3,lb:"Publiquei o Reel"},
   {id:"rl_pago",tier:"l",t:"1 Reel pago por um comércio",pay:"O valor que você combinar com o comércio, por Pix direto para você.",when:"💸 O comércio paga direto. O app só confirma com o código que ele te passa.",k:"cod",
    s:["Combinei preço, prazo e alterações por escrito","Entreguei com \"Publicidade\" e o comércio aprovou","Recebi o Pix e conferi no app do MEU banco"]}]},
 prevenda:{ic:"📦",nm:"Pré-venda responsável",stat:"vendas",
  seal:"O Pix vai direto do comprador para você. O app não vê, não guarda e não repassa dinheiro.",
  rules:["Antes do Pix: produto, valor e data de entrega por escrito.","Venda fora de loja: o cliente pode desistir em 7 dias e recebe tudo de volta.","Só produto original, com nota do fornecedor.","Atrasou? Avise antes e devolva se o cliente pedir.","Nada de \"só hoje\" falso nem promessa que você não cumpre."],
  quiz:[["Posso receber o Pix da encomenda sem combinar o prazo de entrega por escrito?",0,"Não. Antes do Pix, mande por mensagem o produto, o valor e a data de entrega."],
   ["Quem comprou pelo WhatsApp ou Instagram pode desistir em 7 dias e receber o dinheiro de volta?",1,"Sim. É o direito de arrependimento para compra fora de loja: 7 dias a partir do recebimento (CDC, art. 49)."],
   ["Posso vender réplica ou produto sem nota do fornecedor?",0,"Não. Só original, com nota de quem te vendeu. Réplica é ilegal e queima o seu nome."]],
  ck:{pr_lote:["Mandei o prazo de entrega por escrito antes de cada Pix","Conferi cada Pix no app do MEU banco (print não vale)","Entreguei tudo até a data combinada"]},
  L:[{id:"pr_regras",tier:"c",t:"Regras da pré-venda",pay:"As 3 regras que protegem você e quem compra de você.",when:"🧠 Quiz de 3 perguntas. Errou? Leia o porquê e tente de novo.",k:"quiz"},
   {id:"pr_lista",tier:"r",t:"Lista de 5 interessados",pay:"Saber que tem procura antes de comprar o lote.",when:"📝 Anote fora do app. Aqui você só conta: sem nome, sem telefone.",k:"n",n:5,lb:"+1 interessado"},
   {id:"pr_lote",tier:"e",t:"1º lote fechado e entregue no prazo",pay:"A sua 1ª margem de lucro, paga direto por quem comprou.",when:"📦 Encomenda, Pix com prazo escrito, entrega no dia combinado.",k:"ck"},
   {id:"pr_tres",tier:"l",t:"3 lotes entregues sem devolução pendente",pay:"Um negócio que roda: clientes que voltam e indicam.",when:"🤝 O parceiro confere os 3 lotes e te passa o código.",k:"cod",n:3,lb:"+1 lote entregue",
    s:["Nenhuma devolução ou reclamação pendente"]}]}};
// monta os itens no formato do TP_L e entra na escada logo depois do Mercador da mesma raridade (ou da 1ª task dela)
for(const tr in TR){const D=TR[tr];let prev=null;for(const S of D.L){
  const T={id:S.id,trail:1,mc:1,tr,k:S.k,tier:S.tier,xp:TR_XP[S.tier],t:D.ic+" "+D.nm+" · "+S.t,pay:S.pay,when:S.when,warn:TR_W,links:[],s:["Degrau"],n:S.n,lb:S.lb,cs:S.s||null};
  if(prev)T.req=prev;prev=S.id;
  let i=-1;TP_L.forEach((x,k)=>{if(x.tier===S.tier&&x.trail)i=k;});if(i<0)i=TP_L.findIndex(x=>x.tier===S.tier);TP_L.splice(i<0?TP_L.length:i+1,0,T);}}
let trAns={};
function trX(T){const x=tpSt()[T.id];if(!x.c||typeof x.c!=="object"||Array.isArray(x.c))x.c={};if(!(+x.n>=0))x.n=0;return x;}
// códigos do comércio/parceiro: só hashes SHA-256, vindos do missoes-lendarias.json (mesma cópia que tasks.js guarda no aparelho)
function trCodes(tr){try{const j=JSON.parse(localStorage.getItem(TP_PK)||"null");const L=j&&j.trilhas&&j.trilhas[tr]&&j.trilhas[tr].codigos_sha256;
  return Array.isArray(L)?L.map(h=>String(h||"").toLowerCase()).filter(h=>/^[0-9a-f]{64}$/.test(h)).slice(0,200):[];}catch(e){return [];}}
function trXP(T){const k="tr:"+T.id;for(const d in prog.log)if((prog.log[d]||[]).some(e=>e.q===k))return 0;
  try{addXP({q:k,kind:"tr",xp:T.xp,stat:TR[T.tr].stat,bonus:0,t:new Date().toISOString()},TR[T.tr].nm+": "+tpName(T).replace(/^.*· /,"")+" +"+T.xp+" XP");}catch(e){}return T.xp;}
function trFinish(T){if(mcLock(T))return;const r=tpSt();if(r[T.id].f)return;r[T.id].s={0:todayKey()};tpFin(T);trXP(T);tpOpen=T.id;tpRender();try{tpLine();}catch(e){}}
function trRe(T){save();tpOpen=T.id;tpRender();}
function trBtn(cls,txt,fn,off){const b=tpEl("button",cls,txt);b.type="button";if(off)b.setAttribute("aria-disabled","true");b.addEventListener("click",fn);return b;}
function trDots(n,need,lb){const d=tpEl("div","mcdots");d.setAttribute("role","img");d.setAttribute("aria-label",Math.min(n,need)+" de "+need+" "+lb);for(let i=0;i<need;i++)d.append(tpEl("span",i<n?"on":null));return d;}
function trChecks(T,list,x,done){const ol=tpEl("ol","tpsteps trck");list.forEach((s,i)=>{const on=!!x.c[i];const li=tpEl("li");
  const b=trBtn((on?"ghost":"go")+" tpbtn trc",(on?"✓ ":"")+s,()=>{if(tpSt()[T.id].f)return;if(x.c[i])delete x.c[i];else x.c[i]=todayKey();trRe(T);});
  b.dataset.i=String(i);b.setAttribute("aria-pressed",String(on));if(done)b.setAttribute("aria-disabled","true");li.append(b);ol.append(li);});return ol;}
function trCount(T,x,need,lb,done){const n=Math.min(+x.n||0,need);const w=tpEl("div","trcount");w.append(trDots(n,need,T.k==="cod"?"lotes":"marcados"),tpEl("p","sm mono",n+" de "+need));
  if(!done){const row=tpEl("div","row trrow");
    row.append(trBtn((n<need?"go":"ghost")+" trplus",n<need?(T.id==="rl_port"?lb+" "+(n+1)+" ✓":lb):"Completo ✓",()=>{if(tpSt()[T.id].f||x.n>=need)return;x.n=(+x.n||0)+1;try{haptic([10,30,10]);}catch(e){}
      if(T.k==="n"&&x.n>=need){save();trFinish(T);return;}toast(x.n+" de "+need+".");trRe(T);},n>=need));
    if(n>0)row.append(trBtn("ghost trminus","Desfazer 1",()=>{if(tpSt()[T.id].f)return;x.n=Math.max(0,(+x.n||0)-1);trRe(T);}));w.append(row);}
  return w;}
async function trCode(T,raw){const v=String(raw||"").trim().toUpperCase();if(!v){toast("Digite o código que o "+(T.tr==="reels"?"comércio":"parceiro")+" te passou.");return;}
  const x=trX(T);if(!trReady(T,x)){toast("Antes do código, marque os passos acima.");return;}
  let h="";try{const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v));h=[...new Uint8Array(b)].map(z=>z.toString(16).padStart(2,"0")).join("");}catch(e){}
  if(!h||!trCodes(T.tr).includes(h)){toast("Código não confere. Confira com quem te passou.");return;}trFinish(T);}
function trReady(T,x){const cs=T.cs||[];return cs.every((s,i)=>x.c[i])&&(!T.n||(+x.n||0)>=T.n);}
function trBody(T,c){const D=TR[T.tr],x=trX(T),done=!!x.f,lk=mcLock(T);
  c.append(tpEl("span","afseal mcseal",D.seal));
  if(lk){c.append(tpEl("p","sm tpwarn","🔒 "+lk));return;}
  if(T.k==="quiz"){const ol=tpEl("ol","mcrules");for(const s of D.rules)ol.append(tpEl("li",null,s));c.append(ol);
    if(done){c.append(tpEl("p","sm","✓ Regras aprendidas."));return;}
    const A=trAns[T.id]||(trAns[T.id]={});
    D.quiz.forEach((q,i)=>{const f=tpEl("fieldset","mcq");f.append(tpEl("legend",null,(i+1)+". "+q[0]));const row=tpEl("div","row");
      for(const [lb,v] of [["Sim",1],["Não",0]]){const b=trBtn("ghost mcopt"+(A[i]===v?" on":""),lb,()=>{A[i]=v;tpOpen=T.id;tpRender();});b.dataset.q=String(i);b.dataset.v=String(v);b.setAttribute("aria-pressed",String(A[i]===v));row.append(b);}
      f.append(row);if(i in A){const ok=A[i]===q[1];const s=tpEl("p","sm mcwhy"+(ok?" ok":" no"),(ok?"✓ Certo. ":"✗ Quase. ")+q[2]);s.setAttribute("role","status");f.append(s);}c.append(f);});
    const all=D.quiz.every((q,i)=>A[i]===q[1]);
    c.append(trBtn("go mcnext",all?"Entendi as regras ✓":"Acerte as 3 para seguir",()=>{if(!D.quiz.every((q,i)=>A[i]===q[1])){toast("Falta acertar "+D.quiz.filter((q,i)=>A[i]!==q[1]).length+" pergunta(s).");return;}trFinish(T);},!all));return;}
  if(T.k==="ck"){const L=D.ck[T.id];
    if(T.id==="rl_reel"){c.append(tpEl("p","tpsub","Roteiro-modelo de 15 s. Grave com o seu celular, sem rosto de ninguém que não autorizou."));const pre=tpEl("p","mcpost trroteiro",D.roteiro);c.append(pre);
      c.append(trBtn("ghost mccopy","Copiar o roteiro",()=>{try{navigator.clipboard.writeText(D.roteiro).then(()=>toast("Roteiro copiado."),()=>toast("Segure o texto para copiar."));}catch(e){toast("Segure o texto para copiar.");}}));}
    c.append(trChecks(T,L,x,done));
    if(done){c.append(tpEl("p","sm","✓ Degrau concluído."));return;}
    const ok=L.every((s,i)=>x.c[i]);c.append(trBtn("go mcnext",ok?"Pronto ✓":"Marque os "+L.length+" passos",()=>{if(!L.every((s,i)=>trX(T).c[i])){toast("Falta marcar "+L.filter((s,i)=>!trX(T).c[i]).length+" passo(s).");return;}trFinish(T);},!ok));return;}
  if(T.k==="n"){c.append(trCount(T,x,T.n,T.lb,done));if(done)c.append(tpEl("p","sm","✓ Degrau concluído."));return;}
  // Lendária: passos + (contador) + código do comércio/parceiro
  if(T.n)c.append(trCount(T,x,T.n,T.lb,done));
  if(T.cs)c.append(trChecks(T,T.cs,x,done));
  if(done){c.append(tpEl("p","sm","✓ Lendária confirmada pelo código."));return;}
  const has=trCodes(T.tr).length>0,ready=trReady(T,x);
  if(!has){c.append(tpEl("p","sm muted trsem","Ainda não há "+(T.tr==="reels"?"comércio":"parceiro")+" com código no app. Faça os passos: quando houver, é só digitar o código que ele te passar."));return;}
  const f=tpEl("form","tpwf tpcod");const inp=tpEl("input");inp.type="text";inp.maxLength=24;inp.autocomplete="off";inp.autocapitalize="characters";
  inp.placeholder=T.tr==="reels"?"Código do comércio":"Código do parceiro";inp.setAttribute("aria-label",inp.placeholder);
  const go=tpEl("button","go tpwadd","Confirmar");go.type="submit";if(!ready){go.setAttribute("aria-disabled","true");inp.disabled=true;}
  f.append(inp,go);f.addEventListener("submit",ev=>{ev.preventDefault();trCode(T,inp.value);});c.append(f);
  if(!ready)c.append(tpEl("p","sm muted","Marque os passos acima para liberar o código."));}
