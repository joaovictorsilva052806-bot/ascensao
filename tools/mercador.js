// ---------- Mercador de Achados na escada v2.0 (Trilha Renda, 18+): spec da EVA na #22 (7319069525 e 7333870004) ----------
// A task "Afiliado" da Épica vira uma trilha de 4 degraus, um em cada raridade, em ordem:
// ⚪ Regras do Mercador (quiz) · 🔵 Abra sua conta · 🟣 Vitrine de 7 dias · 🟡 Portfólio de Mercador (10 itens + 30 dias).
// Regras duras: cada jogador usa a PRÓPRIA conta de afiliado; o app não vê, não guarda e não repassa dinheiro e nunca pede ID,
// senha ou link do perfil. XP/Ouro só por etapa de aprendizado ou ação própria, NUNCA por clique, compra ou venda (Amazon
// Associados, Requisitos g e u). Sem indicação em cadeia, sem ranking de vendas. Selo de publicidade visível.
// Grava em prog.tp como as outras tasks: m_*.f (feita), m_vit.v = {dia:1} (dias de conteúdo, até 40), m_port.i = [itens marcados].
// XP pela chave "mc:<id>" (uma vez); Ouro pela tabela da raridade (orGive "tp:<id>", uma vez).
const MC_XP={m_regras:15,m_conta:25,m_vit:40,m_port:60},MC_DV=7,MC_DP=30,MC_IT=10;
const MC_SEAL="Publicidade · cada jogador usa a própria conta de afiliado. O app não ganha nada com o seu link.";
const MC_RULES=["Conta própria: o app nunca pede o seu ID de afiliado nem senha.","Família e amigos não compram \"para te ajudar\": a loja proíbe.","Todo post leva #publi e diz que o link é de afiliado.","Só indique o que você recomendaria de verdade.","Nada de \"só hoje\" falso, spam ou promessa de ganho."];
const MC_QUIZ=[["Posso pedir para a minha família comprar pelo meu link?",0,"Não. A loja proíbe pedir a parentes e amigos que comprem para gerar comissão."],
 ["O app me dá XP ou Ouro quando alguém compra pelo meu link?",0,"Não. XP e Ouro vêm só do que você aprende e faz. Venda não vale ponto."],
 ["Preciso avisar no post que é publicidade?",1,"Sim. Use #publi e diga que é link de afiliado, sempre."]];
const MC_LOJAS=[["Amazon Associados","https://associados.amazon.com.br/"],["Shopee Afiliados","https://affiliate.shopee.com.br/"],["Mercado Livre Afiliados","https://www.mercadolivre.com.br/l/afiliados-home"]];
// lista do mês: os 10 da vitrine Caravana (achados/perfumes), página do produto SEM tag (o jogador gera o próprio link)
const MC_LISTA=[["B0B92Y18GT","Lattafa Khamrah EDP 100 ml"],["B09C8VNWBP","Lattafa Yara EDP 100 ml"],["B0B8TQ7YRW","Lattafa Asad EDP 100 ml"],
 ["B00M3IFUMK","Armaf Club de Nuit Intense Man EDT 105 ml"],["B08HVXDLXK","Lattafa Bade'e Al Oud For Glory EDP 100 ml"],["B0CN9PWGGL","Lattafa Khamrah Qahwa EDP 100 ml"],
 ["B08RHWX6G1","Lattafa Fakhar Black EDP 100 ml"],["B0D9ZKD2Y6","Lattafa Yara Candy EDP 100 ml"],["B093ZM679D","Al Wataniah Sabah Al Ward EDP 100 ml"],["B0BGZJ6HQV","Lattafa Al Noble Wazeer EDP 100 ml"]];
const MC_POST="Achei este achado com ótimo custo-benefício: [nome]. [1 frase sua, honesta, sobre por que indicaria]. Link na bio. #publi · link de afiliado: eu ganho comissão se você comprar, sem custo extra para você.";
const MC_W="Nada por clique, compra ou venda: XP e Ouro só pelo que você aprende e faz. Sem ganho por indicado. Nunca peça a família ou amigos para comprar.";
const MC_L=[
 {id:"m_regras",trail:1,mc:1,tier:"c",t:"🧺 Mercador · Regras do Mercador",pay:"Aprender as regras que mantêm a SUA conta de afiliado de pé.",when:"🧠 Quiz de 3 perguntas. Errou? Leia o porquê e tente de novo.",warn:MC_W,links:[],s:["Quiz"]},
 {id:"m_conta",trail:1,mc:1,req:"m_regras",tier:"r",t:"🧺 Mercador · Abra sua conta de afiliado",pay:"A comissão é sua e vem direto da loja, pela sua conta.",when:"⏳ A loja pode levar alguns dias para aprovar o cadastro.",warn:MC_W,links:MC_LOJAS,s:["Conta"]},
 {id:"m_vit",trail:1,mc:1,req:"m_conta",tier:"e",t:"🧺 Mercador · Vitrine de 7 dias",pay:"Comissão da loja nas compras feitas pelo SEU link (o app não conta nem vê).",when:"📅 1 status ou Story por dia com #publi. Dias soltos valem.",warn:MC_W,links:[],s:["Vitrine"]},
 {id:"m_port",trail:1,mc:1,req:"m_vit",tier:"l",t:"🧺 Mercador · Portfólio de Mercador",pay:"Um perfil público que vende sozinho, com 10 achados e links seus.",when:"📅 10 itens com link próprio + 30 dias de conteúdo.",warn:MC_W,links:[],s:["Portfólio"]}];
// entram em TP_L logo depois da 1ª task de cada raridade
for(const M of MC_L){const i=TP_L.findIndex(T=>T.tier===M.tier);TP_L.splice(i<0?TP_L.length:i+1,0,M);}
let mcAns={},mcFoc=null;
function mcX(id){const r=tpSt();return r[id];}
function mcV(){const x=mcX("m_vit");if(!x.v||typeof x.v!=="object"||Array.isArray(x.v))x.v={};return x.v;}
function mcDays(){return Object.keys(mcV()).filter(k=>/^\d{4}-\d{2}-\d{2}$/.test(k)).length;}
function mcItems(){const x=mcX("m_port");if(!Array.isArray(x.i))x.i=[];x.i=x.i.filter(a=>MC_LISTA.some(y=>y[0]===a));return x.i;}
function mcLock(T){if(!T.req)return "";return tpSt()[T.req]&&tpSt()[T.req].f?"":"Conclua antes: "+tpName(TP_L.find(x=>x.id===T.req)||{t:"? anterior"})+".";}
function mcXP(T){const k="mc:"+T.id;for(const d in prog.log)if((prog.log[d]||[]).some(e=>e.q===k))return 0;
  try{addXP({q:k,kind:"mc",xp:MC_XP[T.id],stat:"vendas",bonus:0,t:new Date().toISOString()},"Mercador: "+tpName(T).replace(/^Mercador · /,"")+" +"+MC_XP[T.id]+" XP");}catch(e){}return MC_XP[T.id];}
// conclui o degrau: mesma porta das outras tasks (f + Ouro da raridade + cena de subida), mais o XP do Mercador
function mcFinish(T){if(mcLock(T))return;const r=tpSt();if(r[T.id].f)return;r[T.id].s={0:todayKey()};tpFin(T);mcXP(T);mcFoc=T.id;tpOpen=T.id;tpRender();try{tpLine();}catch(e){}}
function mcBody(T,c){if(T.tr){trBody(T,c);return;}// Editor de Reels e Pré-venda (tools/trilhas.js)
  const x=mcX(T.id),done=!!x.f,lk=mcLock(T);
  c.append(tpEl("span","afseal mcseal",MC_SEAL));
  if(lk){c.append(tpEl("p","sm tpwarn","🔒 "+lk));return;}
  if(T.id==="m_regras"){const ol=tpEl("ol","mcrules");for(const s of MC_RULES)ol.append(tpEl("li",null,s));c.append(ol);
    if(done){c.append(tpEl("p","sm","✓ Regras aprendidas."));return;}
    MC_QUIZ.forEach((q,i)=>{const f=tpEl("fieldset","mcq");f.append(tpEl("legend",null,(i+1)+". "+q[0]));const row=tpEl("div","row");
      for(const [lb,v] of [["Sim",1],["Não",0]]){const b=tpEl("button","ghost mcopt"+(mcAns[i]===v?" on":""),lb);b.type="button";b.dataset.q=String(i);b.dataset.v=String(v);b.setAttribute("aria-pressed",String(mcAns[i]===v));
        b.addEventListener("click",()=>{mcAns[i]=v;tpOpen=T.id;mcFoc=T.id;tpRender();});row.append(b);}
      f.append(row);if(i in mcAns){const ok=mcAns[i]===q[1];const s=tpEl("p","sm mcwhy"+(ok?" ok":" no"),(ok?"✓ Certo. ":"✗ Quase. ")+q[2]);s.setAttribute("role","status");f.append(s);}c.append(f);});
    const all=MC_QUIZ.every((q,i)=>mcAns[i]===q[1]);const b=tpEl("button","go mcnext",all?"Entendi as regras ✓":"Acerte as 3 para seguir");b.type="button";if(!all)b.setAttribute("aria-disabled","true");
    b.addEventListener("click",()=>{if(!MC_QUIZ.every((q,i)=>mcAns[i]===q[1])){toast("Falta acertar "+MC_QUIZ.filter((q,i)=>mcAns[i]!==q[1]).length+" pergunta(s).");return;}mcFinish(T);});c.append(b);return;}
  if(T.id==="m_conta"){c.append(tpEl("p","tpsub","Escolha UMA loja e faça o cadastro de afiliado no site oficial, com os seus dados. O app não pede nada disso: nem ID, nem senha."));
    if(done){c.append(tpEl("p","sm","✓ Conta própria aberta (autodeclarado)."));return;}
    const b=tpEl("button","go mcnext","Abri a minha conta ✓");b.type="button";b.addEventListener("click",()=>mcFinish(T));c.append(b);return;}
  // vitrine e portfólio: dias de conteúdo (1 por dia, autodeclarado)
  const dd=mcDays(),hoje=!!mcV()[todayKey()],need=T.id==="m_vit"?MC_DV:MC_DP;
  if(T.id==="m_vit"){c.append(tpEl("p","tpsub","Publique no SEU perfil usando o modelo. Troque o que está entre colchetes."));const pre=tpEl("p","mcpost",MC_POST);c.append(pre);
    const cp=tpEl("button","ghost mccopy","Copiar o modelo");cp.type="button";cp.addEventListener("click",()=>{try{navigator.clipboard.writeText(MC_POST).then(()=>toast("Modelo copiado."),()=>toast("Segure o texto para copiar."));}catch(e){toast("Segure o texto para copiar.");}});c.append(cp);}
  if(T.id==="m_port"){const it=mcItems();c.append(tpEl("p","tpsub","Gere o SEU link de cada achado na loja (SiteStripe na Amazon) e coloque no seu perfil público. O app não pede o link do perfil."));
    const L=tpEl("div","mclista");L.setAttribute("role","group");L.setAttribute("aria-label","Lista do mês: marque cada item com link próprio");
    for(const [a,nm] of MC_LISTA){const on=it.includes(a);const r=tpEl("div","mcitem"+(on?" on":""));const b=tpEl("button","ghost mcpick",(on?"✓ ":"")+nm);b.type="button";b.dataset.a=a;b.setAttribute("aria-pressed",String(on));
      b.addEventListener("click",()=>{if(tpSt().m_port.f)return;const s=mcItems();const i=s.indexOf(a);if(i>=0)s.splice(i,1);else s.push(a);save();tpOpen=T.id;mcFoc=T.id;tpRender();});
      const lk=tpEl("a","tplink mcver","Ver ↗");lk.href="https://www.amazon.com.br/dp/"+a;lk.target="_blank";lk.rel="noopener noreferrer";lk.setAttribute("aria-label","Ver "+nm+" na Amazon");r.append(b,lk);L.append(r);}
    c.append(L,tpEl("p","sm mono mccount",it.length+" de "+MC_IT+" itens com link próprio"));}
  const dots=tpEl("div","mcdots");dots.setAttribute("role","img");dots.setAttribute("aria-label",Math.min(dd,need)+" de "+need+" dias de conteúdo");
  if(need<=MC_DV)for(let i=0;i<need;i++)dots.append(tpEl("span",i<dd?"on":null));else{const bar=tpEl("div","tpbar");const i=tpEl("i");i.style.width=Math.round(100*Math.min(dd,need)/need)+"%";bar.append(i);dots.append(bar);}
  c.append(dots,tpEl("p","sm mono",Math.min(dd,need)+" de "+need+" dias"+(T.id==="m_port"?" (contam os da vitrine)":"")));
  if(done){c.append(tpEl("p","sm","✓ Degrau concluído."));if(T.id==="m_vit"&&!tpSt().m_port.f)c.append(tpEl("p","sm muted","Continue marcando os dias no Portfólio de Mercador."));return;}
  if(T.id==="m_vit"||(T.id==="m_port"&&dd<MC_DP)){const b=tpEl("button",(hoje?"ghost":"go")+" mcday",hoje?"Hoje já conta ✓ · volte amanhã":"Postei hoje com #publi ✓");b.type="button";if(hoje)b.setAttribute("aria-disabled","true");
    b.addEventListener("click",()=>{const v=mcV(),tk=todayKey();if(v[tk]){toast("Hoje já conta. Amanhã tem mais.");return;}v[tk]=1;const ks=Object.keys(v).sort();while(ks.length>40)delete v[ks.shift()];
      try{haptic([10,30,10]);}catch(e){}save();if(T.id==="m_vit"&&mcDays()>=MC_DV){mcFinish(T);return;}toast("Dia "+mcDays()+" de conteúdo.");tpOpen=T.id;mcFoc=T.id;tpRender();});c.append(b);}
  if(T.id==="m_port"){const ok=mcItems().length>=MC_IT&&dd>=MC_DP;const b=tpEl("button","go mcnext",ok?"Portfólio pronto ✓":"Faltam "+Math.max(0,MC_IT-mcItems().length)+" itens e "+Math.max(0,MC_DP-dd)+" dias");b.type="button";if(!ok)b.setAttribute("aria-disabled","true");
    b.addEventListener("click",()=>{if(!(mcItems().length>=MC_IT&&mcDays()>=MC_DP)){toast("Ainda falta: 10 itens e 30 dias.");return;}mcFinish(T);});c.append(b);}}
