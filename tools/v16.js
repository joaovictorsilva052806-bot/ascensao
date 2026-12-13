// ---------- 💠 Ascension 1.6: ícones próprios em todo o app (Adapta ONE) ----------
// A 1.4 trocou só o emoji do começo dos títulos. Aqui, qualquer emoji conhecido em qualquer texto do app (botões, chips,
// listas, avisos, janelas) vira um ícone pintado: folha 1 (arte/icones.webp, 40) e folha 2 (arte/icones2.webp, 64).
// O emoji continua DENTRO do ícone, invisível: o texto da página não muda (leitor de tela, busca e testes seguem iguais).
const V16_KEYS=["check","cadeado","cadeado-aberto","camera","coruja","moedas","lua","pegadas","gota","coroa","medalha-ouro","medalha-prata","medalha-bronze","envelope","templo","despertador",
 "festa","coracao","voz","vigia","meditar","portal","arvore","semente","paleta","mascaras","elo","livro","apontar","controle","grafico","casa",
 "porta","explosao","cura","etiqueta","sacola","olho","dragao","aurora","notas","orbe","sem-celular","cafe","lupa","alfinete","pacote","musica",
 "escada","adaga","folha","crianca","ciclo","tijolos","perna","ferramentas","cama","diamante","cracha","celular","bateria","lampada","cartao","globo"];
const V16_IC={"✓":"check","✔":"check","✅":"check","☑":"check","🔒":"cadeado","🔐":"cadeado","🔓":"cadeado-aberto","📸":"camera","📷":"camera","🦉":"coruja",
 "💰":"moedas","💸":"moedas","🌙":"lua","🌛":"lua","🚶":"pegadas","👟":"pegadas","🏃":"pegadas","💧":"gota","👑":"coroa","🥇":"medalha-ouro","🏅":"medalha-ouro","🎖":"medalha-ouro",
 "🥈":"medalha-prata","🥉":"medalha-bronze","📨":"envelope","✉":"envelope","📩":"envelope","🏛":"templo","🏦":"templo","⏰":"despertador",
 "🎉":"festa","🥳":"festa","👏":"festa","🎊":"festa","❤":"coracao","💖":"coracao","🗣":"voz","🗼":"vigia","🧘":"meditar","🌀":"portal","🌳":"arvore","🌿":"arvore","🌲":"arvore",
 "🌰":"semente","🎨":"paleta","🎭":"mascaras","🔗":"elo","📕":"livro","📔":"livro","📗":"livro","📙":"livro","👉":"apontar","🎮":"controle","🎲":"controle","🕹":"controle",
 "📈":"grafico","📊":"grafico","🏠":"casa","🏡":"casa","🚪":"porta","💥":"explosao","☄":"explosao","🏥":"cura","🤕":"cura","🩹":"cura","🏷":"etiqueta","🎟":"etiqueta","🎫":"etiqueta",
 "🛍":"sacola","🛒":"sacola","👁":"olho","👀":"olho","🐉":"dragao","🌅":"aurora","🌄":"aurora","📝":"notas","✍":"notas","📋":"notas","🗒":"notas","🔮":"orbe","📵":"sem-celular",
 "☕":"cafe","🔬":"lupa","🔍":"lupa","🔎":"lupa","📌":"alfinete","📍":"alfinete","📦":"pacote","🎧":"musica","🎵":"musica","🎶":"musica","🪜":"escada","🗡":"adaga","🏹":"adaga",
 "🍂":"folha","🍃":"folha","🧒":"crianca","🔁":"ciclo","🔄":"ciclo","♻":"ciclo","🧱":"tijolos","🦵":"perna","⚒":"ferramentas","🛠":"ferramentas","🔨":"ferramentas","🛏":"cama",
 "💠":"diamante","💎":"diamante","🪪":"cracha","📲":"celular","📱":"celular","📞":"celular","🔋":"bateria","💡":"lampada","💳":"cartao","🌐":"globo","🌎":"globo","🌍":"globo","🌏":"globo",
 "⏳":"@ampulheta","⌛":"@ampulheta","🌟":"@estrela"};
const V16_POS={};V16_KEYS.forEach((k,i)=>V16_POS[k]=i);
const V16_ART=(location.pathname.indexOf("/comecar/")>=0?"../":"")+"arte/";
const V16_RE=/(?:\p{Extended_Pictographic}|[☀-➿✓✔])️?(?:‍\p{Extended_Pictographic}️?)*/gu;
const V16_SKIP="script,style,textarea,input,select,option,svg,noscript,[contenteditable],.v14ic,.v16ic,#v13Splash,.ntrow,.dun,#fzHeat,[data-noic],title";
let v16Bad=0;
// devolve [classe, posição] do ícone de um emoji, ou null (sem ícone: o emoji fica como está)
function v16Find(em){const e=em.replace(/️/g,"");let k=V16_IC[e];
  if(k&&k[0]!=="@"){return ["v16ic",(V16_POS[k]%8)*100/7+"% "+Math.floor(V16_POS[k]/8)*100/7+"%"];}
  const k1=k?k.slice(1):(typeof V14_IC!=="undefined"?V14_IC[e]:null);if(!k1||typeof V14_POS==="undefined"||v14Bad)return null;
  const i=V14_POS[k1];if(i==null)return null;return ["v14ic v16b",(i%8)*100/7+"% "+Math.floor(i/8)*100/4+"%"];}
function v16Text(t){const s=t.nodeValue;if(!s||s.length>600)return;V16_RE.lastIndex=0;if(!V16_RE.test(s))return;
  const p=t.parentElement;if(!p||p.closest(V16_SKIP))return;
  V16_RE.lastIndex=0;let m,last=0,frag=null;
  while((m=V16_RE.exec(s))){const f=v16Find(m[0]);if(!f)continue;
    if(!frag)frag=document.createDocumentFragment();if(m.index>last)frag.append(s.slice(last,m.index));
    const sp=document.createElement("span");sp.className=f[0];sp.style.backgroundPosition=f[1];sp.textContent=m[0];frag.append(sp);last=m.index+m[0].length;}
  if(!frag||v16Bad&&!frag.querySelector(".v14ic"))return;if(last<s.length)frag.append(s.slice(last));t.replaceWith(frag);}
function v16Scan(root){try{if(!root||v16Bad===2)return;if(root.nodeType===3){v16Text(root);return;}if(root.nodeType!==1)return;
  if(root.closest&&root.closest(V16_SKIP))return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>/[^\x00- ]/.test(n.nodeValue)?1:3});const L=[];let n;while((n=w.nextNode()))L.push(n);L.forEach(v16Text);}catch(e){}}
// só o que mudou: textos e elementos novos de cada mutação (nunca a página inteira a cada mudança)
let v16Q=new Set(),v16T=0,v16MO=null;
function v16Flush(){v16T=0;const q=[...v16Q];v16Q.clear();for(const n of q)if(n.isConnected)v16Scan(n);}
function v16Obs(recs){for(const r of recs){if(r.type==="characterData")v16Q.add(r.target);else r.addedNodes.forEach(n=>{if(n.nodeType!==1||!n.classList||!(n.classList.contains("v16ic")||n.classList.contains("v14ic")))v16Q.add(n);});}
  if(v16Q.size&&!v16T)v16T=requestAnimationFrame(v16Flush);}
function v16Start(){const im=new Image();im.onerror=()=>{v16Bad=1;document.querySelectorAll(".v16ic").forEach(x=>x.replaceWith(document.createTextNode(x.textContent)));};im.src=V16_ART+"icones2.webp";
  document.documentElement.style.setProperty("--v16sheet",'url("'+V16_ART+'icones2.webp")');v16Scan(document.body);
  try{v16MO=new MutationObserver(v16Obs);v16MO.observe(document.body,{childList:true,subtree:true,characterData:true});}catch(e){}}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",v16Start);else setTimeout(v16Start,0);
// passe logo depois de cada render (sem piscar o emoji antes do ícone)
{const _r=render;render=function(){const x=_r.apply(this,arguments);try{if(v16MO)v16Obs(v16MO.takeRecords());if(v16T){cancelAnimationFrame(v16T);}v16Flush();}catch(e){}return x;};}
window.v16QA={map:V16_IC,keys:V16_KEYS,scan:v16Scan,find:v16Find};
