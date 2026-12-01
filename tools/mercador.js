// ---------- Molde de Renda "Mercador de Achados" (18+, aba Lendárias): spec da EVA na #22 (7319069525) ----------
// Cada jogador abre a PRÓPRIA conta de afiliado e ganha a própria comissão, direto da loja. O app só ensina e conta as etapas.
// Regras duras: (1) o app não vê, não guarda e não repassa dinheiro, nem pede ID de afiliado ou senha;
// (2) XP/Ouro só por etapa de aprendizado ou ação própria, NUNCA por clique, compra ou venda (Amazon Associados, Requisitos g e u);
// (3) sem indicação em cadeia, sem ranking de vendas, sem nível por recrutamento; (4) selo de publicidade visível.
// Só 18+ pela trava de tools/idade.js (mesma das Tasks). Nada sai do aparelho.
// Só ADICIONA prog.merc = {q: dia do quiz, c: dia da conta, e: [ASINs escolhidos], ed: dia da escolha, p: dia do 1º post,
// v: {dia: 1} (dias de vitrine, autodeclarados), s: dia do selo}.
const MC_XP={q:15,c:15,e:10,p:20},MC_G={c:30,s:50},MC_DIAS=7,MC_PICK=5;
const MC_SEAL="Publicidade · cada jogador usa a própria conta de afiliado. O app não ganha nada com o seu link.";
const MC_RULES=["Conta própria: o app nunca pede o seu ID de afiliado nem senha.","Família e amigos não compram \"para te ajudar\": a loja proíbe.","Todo post leva #publi e diz que o link é de afiliado.","Só indique o que você recomendaria de verdade.","Nada de \"só hoje\" falso, spam ou promessa de ganho."];
// [pergunta, resposta certa (1 = Sim, 0 = Não), por quê]
const MC_QUIZ=[
 ["Posso pedir para a minha família comprar pelo meu link?",0,"Não. A loja proíbe pedir a parentes e amigos que comprem para gerar comissão."],
 ["O app me dá XP ou Ouro quando alguém compra pelo meu link?",0,"Não. XP e Ouro vêm só do que você aprende e faz. Venda não vale ponto."],
 ["Preciso avisar no post que é publicidade?",1,"Sim. Use #publi e diga que é link de afiliado, sempre."]];
const MC_LOJAS=[["Amazon Associados","https://associados.amazon.com.br/"],["Shopee Afiliados","https://affiliate.shopee.com.br/"],["Mercado Livre Afiliados","https://www.mercadolivre.com.br/l/afiliados-home"]];
// lista do mês: os 10 da vitrine Caravana (achados/perfumes), link da página do produto SEM tag (o jogador gera o próprio)
const MC_LISTA=[["B0B92Y18GT","Lattafa Khamrah EDP 100 ml"],["B09C8VNWBP","Lattafa Yara EDP 100 ml"],["B0B8TQ7YRW","Lattafa Asad EDP 100 ml"],
 ["B00M3IFUMK","Armaf Club de Nuit Intense Man EDT 105 ml"],["B08HVXDLXK","Lattafa Bade'e Al Oud For Glory EDP 100 ml"],["B0CN9PWGGL","Lattafa Khamrah Qahwa EDP 100 ml"],
 ["B08RHWX6G1","Lattafa Fakhar Black EDP 100 ml"],["B0D9ZKD2Y6","Lattafa Yara Candy EDP 100 ml"],["B093ZM679D","Al Wataniah Sabah Al Ward EDP 100 ml"],["B0BGZJ6HQV","Lattafa Al Noble Wazeer EDP 100 ml"]];
const MC_POST="Achei este perfume com ótimo custo-benefício: [nome]. [1 frase sua, honesta, sobre por que indicaria]. Link na bio. #publi · link de afiliado: eu ganho comissão se você comprar, sem custo extra para você.";
let mcAns={},mcAll=false;
function mcEl(t,c,x){const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
const mcDay=v=>/^\d{4}-\d{2}-\d{2}$/.test(String(v||""));
function mcSt(){let m=prog.merc;if(!m||typeof m!=="object"||Array.isArray(m))m=prog.merc={};
  if(!Array.isArray(m.e))m.e=[];m.e=m.e.filter(a=>MC_LISTA.some(x=>x[0]===a)).slice(0,MC_PICK);
  if(!m.v||typeof m.v!=="object"||Array.isArray(m.v))m.v={};return m;}
function mcOn(){try{return !!(cfg&&!cfg.blank&&cfg.quests&&cfg.quests.length)&&typeof ad18==="function"&&ad18();}catch(e){return false;}}
function mcDias(){return Object.keys(mcSt().v).filter(mcDay).length;}
// etapa atual: 0 quiz, 1 conta, 2 escolha, 3 post, 4 vitrine, 5 fim
function mcStep(){const m=mcSt();if(!mcDay(m.q))return 0;if(!mcDay(m.c))return 1;if(!mcDay(m.ed))return 2;if(!mcDay(m.p))return 3;if(!mcDay(m.s))return 4;return 5;}
function mcXP(k,msg){for(const d in prog.log)if((prog.log[d]||[]).some(e=>e.q==="mc:"+k))return;
  addXP({q:"mc:"+k,kind:"mc",xp:MC_XP[k],stat:"vendas",bonus:0,t:new Date().toISOString()},msg+" +"+MC_XP[k]+" XP");}
function mcGold(k,why){try{if(typeof orGive==="function"&&typeof orReady==="function"&&orReady())return orGive("mc:"+k,MC_G[k],why);}catch(e){}return 0;}
function mcDone(k,msg,xk){xk=xk||k;const m=mcSt();m[k]=todayKey();try{haptic([10,30,10]);}catch(e){}
  if(MC_XP[xk])mcXP(xk,msg);else{save();render();}mcFocus=1;mcRender();}
let mcFocus=0;
function mcStepCard(n){const m=mcSt(),c=mcEl("div","rdm big mcstep");c.dataset.mc=String(n);
  const T=["As 5 regras do Mercador","Abra a sua conta","Escolha 5 da lista do mês","Primeiro post","7 dias de vitrine"][n];
  c.append(mcEl("h3","rdt","Etapa "+(n+1)+" de 5 · "+T));
  if(n===0){const ol=mcEl("ol","mcrules");for(const r of MC_RULES)ol.append(mcEl("li",null,r));c.append(ol,mcEl("p","rdq sm","Agora 3 perguntas rápidas. Errou? Leia o porquê e tente de novo, sem perder nada."));
    MC_QUIZ.forEach((q,i)=>{const f=mcEl("fieldset","mcq");f.append(mcEl("legend",null,(i+1)+". "+q[0]));const row=mcEl("div","row");
      for(const [lbl,v] of [["Sim",1],["Não",0]]){const b=mcEl("button","ghost mcopt",lbl);b.type="button";b.dataset.q=String(i);b.dataset.v=String(v);
        b.setAttribute("aria-pressed",String(mcAns[i]===v));if(mcAns[i]===v)b.classList.add("on");
        b.addEventListener("click",()=>{mcAns[i]=v;mcFocus={q:i,v};mcRender();});row.append(b);}
      f.append(row);if(i in mcAns){const ok=mcAns[i]===q[1];const s=mcEl("p","sm mcwhy"+(ok?" ok":" no"),(ok?"✓ Certo. ":"✗ Quase. ")+q[2]);s.setAttribute("role","status");f.append(s);}
      c.append(f);});
    const all=MC_QUIZ.every((q,i)=>mcAns[i]===q[1]);const b=mcEl("button","go rdbtn mcnext",all?"Entendi as regras ✓ +"+MC_XP.q+" XP":"Acerte as 3 para seguir");b.type="button";
    if(!all)b.setAttribute("aria-disabled","true");b.addEventListener("click",()=>{if(!MC_QUIZ.every((q,i)=>mcAns[i]===q[1])){toast("Falta acertar "+MC_QUIZ.filter((q,i)=>mcAns[i]!==q[1]).length+" pergunta(s).");return;}mcDone("q","Regras do Mercador aprendidas.");});c.append(b);}
  if(n===1){c.append(mcEl("p","rdp","Escolha UMA loja e faça o cadastro de afiliado no site oficial, com os seus dados. O app não pede nada disso."));
    const g=mcEl("div","mclojas");for(const [lbl,u] of MC_LOJAS){const a=mcEl("a","rdsrc",lbl+" ↗");a.href=u;a.target="_blank";a.rel="noopener noreferrer";g.append(a);}c.append(g);
    c.append(mcEl("p","rdq sm","Pronto quando: o site confirmou o seu cadastro (pode levar alguns dias para aprovar)."));
    const b=mcEl("button","go rdbtn mcnext","Abri a minha conta ✓ +"+MC_XP.c+" XP +"+MC_G.c+" 🪙");b.type="button";
    b.addEventListener("click",()=>{const g2=mcGold("c","Mercador: conta própria");mcDone("c","Conta de afiliado aberta."+(g2?" +"+g2+" 🪙.":""));});c.append(b);}
  if(n===2){const sel=mcSt().e;c.append(mcEl("p","rdp","Marque 5 que você indicaria de verdade. Depois, na loja, gere o SEU link de cada um pela barra de afiliado (SiteStripe na Amazon)."));
    const L=mcEl("div","mclista");L.setAttribute("role","group");L.setAttribute("aria-label","Lista do mês: escolha "+MC_PICK);
    for(const [a,nome] of MC_LISTA){const on=sel.includes(a);const r=mcEl("div","mcitem"+(on?" on":""));
      const b=mcEl("button","ghost mcpick",(on?"✓ ":"")+nome);b.type="button";b.dataset.a=a;b.setAttribute("aria-pressed",String(on));
      b.addEventListener("click",()=>{const s=mcSt();const i=s.e.indexOf(a);if(i>=0)s.e.splice(i,1);else if(s.e.length<MC_PICK)s.e.push(a);else{toast("Já são "+MC_PICK+". Desmarque um para trocar.");return;}save();mcFocus={a};mcRender();});
      const lk=mcEl("a","rdsrc mcver","Ver ↗");lk.href="https://www.amazon.com.br/dp/"+a;lk.target="_blank";lk.rel="noopener noreferrer";lk.setAttribute("aria-label","Ver "+nome+" na Amazon");
      r.append(b,lk);L.append(r);}
    c.append(L,mcEl("p","rdq sm mccount",sel.length+" de "+MC_PICK+" escolhidos"));
    const ok=sel.length===MC_PICK;const b=mcEl("button","go rdbtn mcnext",ok?"Gerei os meus 5 links ✓ +"+MC_XP.e+" XP":"Escolha "+(MC_PICK-sel.length)+" para seguir");b.type="button";if(!ok)b.setAttribute("aria-disabled","true");
    b.addEventListener("click",()=>{if(mcSt().e.length!==MC_PICK){toast("Faltam "+(MC_PICK-mcSt().e.length)+".");return;}mcDone("ed","Lista do mês pronta.","e");});c.append(b);}
  if(n===3){c.append(mcEl("p","rdp","Publique no SEU perfil (status, Story ou post) usando o modelo. Troque o que está entre colchetes."));
    const pre=mcEl("p","mcpost",MC_POST);c.append(pre);
    const cp=mcEl("button","ghost rdbtn","Copiar o modelo");cp.type="button";cp.addEventListener("click",()=>{try{navigator.clipboard.writeText(MC_POST).then(()=>toast("Modelo copiado."),()=>toast("Segure o texto para copiar."));}catch(e){toast("Segure o texto para copiar.");}});
    const b=mcEl("button","go rdbtn mcnext","Publiquei ✓ +"+MC_XP.p+" XP");b.type="button";b.addEventListener("click",()=>mcDone("p","Primeiro post no ar."));
    const row=mcEl("div","row");row.append(cp,b);c.append(row);}
  if(n===4){const d=mcDias(),hoje=!!m.v[todayKey()];
    c.append(mcEl("p","rdp","1 status ou Story por dia mostrando um dos seus 5. Dias soltos valem: não precisa ser seguido."));
    const dots=mcEl("div","mcdots");dots.setAttribute("aria-label",d+" de "+MC_DIAS+" dias");dots.setAttribute("role","img");for(let i=0;i<MC_DIAS;i++)dots.append(mcEl("span",i<d?"on":null));c.append(dots);
    const b=mcEl("button",(hoje?"ghost":"go")+" rdbtn mcnext",hoje?"Hoje já conta ✓ · volte amanhã":"Postei hoje ✓ ("+(d+1)+"/"+MC_DIAS+")");b.type="button";if(hoje)b.setAttribute("aria-disabled","true");
    b.addEventListener("click",()=>{const s=mcSt(),tk=todayKey();if(s.v[tk]){toast("Hoje já conta. Amanhã tem mais.");return;}s.v[tk]=1;try{haptic([10,30,10]);}catch(e){}
      if(mcDias()>=MC_DIAS){s.s=tk;const g=mcGold("s","Selo Mercador");save();render();try{if(typeof sparks==="function")sparks(true);}catch(e){}
        sysPop("SELO CONQUISTADO","🏅 Mercador de Achados","7 dias de vitrine, do seu jeito e com #publi. A comissão é sua e vem direto da loja."+(g?" +"+g+" 🪙 de Ouro.":""),null,"Fechar");}
      else{save();render();toast("Dia "+mcDias()+" de "+MC_DIAS+" na vitrine.");}mcFocus=1;mcRender();});c.append(b);}
  return c;}
function mcRender(){let p=$("mcPanel");if(!mcOn()){if(p)p.hidden=true;return;}
  if(!p){const w=document.querySelector(".wrap");if(!w)return;p=mcEl("section","panel rdpanel mcpanel");p.id="mcPanel";p.dataset.tab="lenda";const tp=$("tpPanel");if(tp&&tp.parentNode===w)tp.after(p);else w.append(p);}
  const tp=$("tpPanel");if(tp&&tp.parentNode===p.parentNode&&tp.nextElementSibling!==p)tp.after(p);
  const keep=document.activeElement&&p.contains(document.activeElement);
  p.hidden=false;p.textContent="";const n=mcStep();
  const hd=mcEl("div","qhead");hd.append(mcEl("h2",null,"🧺 Mercador de Achados"),mcEl("span","sm mono","publicidade"));p.append(hd);
  p.append(mcEl("span","afseal mcseal",MC_SEAL));
  const bar=mcEl("div","bar rdbar");const i=mcEl("i");i.style.width=Math.round(100*Math.min(n,5)/5)+"%";bar.append(i);bar.setAttribute("role","progressbar");bar.setAttribute("aria-valuemin","0");bar.setAttribute("aria-valuemax","5");bar.setAttribute("aria-valuenow",String(Math.min(n,5)));bar.setAttribute("aria-label","Etapas do Mercador feitas");p.append(bar);
  if(n<5)p.append(mcStepCard(n));
  else{const d=mcEl("div","rdm mcfim");d.append(mcEl("h3","rdt","🏅 Selo Mercador"),mcEl("p","rdp","Molde completo. A partir daqui é repetir o que funcionou: mesma lista, posts honestos, sempre com #publi."));p.append(d);}
  if(n>0){const L=["Regras","Conta própria","Lista do mês","Primeiro post","7 dias de vitrine"];const d=mcEl("details","rdall");d.open=mcAll;d.addEventListener("toggle",()=>{mcAll=d.open;});
    d.append(mcEl("summary",null,"Feito até aqui ("+Math.min(n,5)+"/5)"));const ul=mcEl("ul","mcfeito");for(let k=0;k<Math.min(n,5);k++)ul.append(mcEl("li",null,"✓ "+L[k]));d.append(ul);
    if(n>=3&&mcSt().e.length){d.append(mcEl("p","sm muted","Seus 5: "+mcSt().e.map(a=>(MC_LISTA.find(x=>x[0]===a)||[,a])[1]).join(" · ")));}p.append(d);}
  p.append(mcEl("p","sm rdnote","Você ganha pela SUA conta, direto da loja. O app não sabe quem comprou, não conta vendas e não paga nada por clique ou compra. Sem indicação em cadeia."));
  if(mcFocus||keep){const f=mcFocus;mcFocus=0;let t=null;
    if(f&&f.q!=null)t=p.querySelector('.mcopt[data-q="'+f.q+'"][data-v="'+f.v+'"]');else if(f&&f.a)t=p.querySelector('.mcpick[data-a="'+f.a+'"]');
    if(!t)t=p.querySelector(".mcstep .mcopt,.mcstep .rdsrc,.mcstep .mcpick,.mcstep .mcnext")||p.querySelector("h2");
    if(t){if(t.tagName==="H2")t.tabIndex=-1;try{t.focus({preventScroll:true});}catch(e){}}}}
// Ouro que não coube no teto do dia entra depois (a chave só é gravada quando o Ouro entra)
function mcPay(){if(!mcOn())return;const m=mcSt();if(mcDay(m.c))mcGold("c","Mercador: conta própria");if(mcDay(m.s))mcGold("s","Selo Mercador");}
{const _r=render;render=function(){_r.apply(this,arguments);try{mcRender();}catch(e){}clearTimeout(mcPay._t);mcPay._t=setTimeout(()=>{try{mcPay();}catch(e){}},900);};}
setTimeout(()=>{try{mcRender();}catch(e){}},80);
