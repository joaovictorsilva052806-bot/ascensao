// ---------- 💠 Ascension 1.4: ícones pintados no Adapta ONE no lugar dos emojis dos títulos + moldura do retrato ----------
// Só visual. Cobre o emoji do começo de cada título de painel (h2, h3, summary) por um ícone neon do jogo, todos numa folha
// só (/arte/icones.webp, 8x5 de 64 px, ~125 KB, 1 requisição). Se a folha não carregar, o emoji volta.
const V14_ART=(location.pathname.indexOf("/comecar/")>=0?"../":"")+"arte/";
const V14_POS={"alerta":0,"alvo":1,"ampulheta":2,"aperto":3,"arsenal":4,"bandeira":5,"bau":6,"braco":7,"brilho":8,"bussola":9,"calendario":10,"cerebro":11,"chama":12,"chave":13,"chave-inglesa":14,"correntes":15,"dna":16,"engrenagem":17,"estrela":18,"estudo":19,"forja":20,"guilda":21,"halter":22,"ia":23,"leitura":24,"lendaria":25,"masmorra":26,"missoes":27,"ouro":28,"pena":29,"pensar":30,"pocao":31,"raio":32,"raizes":33,"renda":34,"satelite":35,"sino":36,"torre":37,"treino":38,"trofeu":39};
const V14_IC={"✨":"brilho","🔧":"chave-inglesa","🏆":"trofeu","🧪":"pocao","⚡":"raio","🧭":"bussola","📜":"missoes","🔥":"chama","⛓":"correntes",
 "🔔":"sino","📘":"treino","⚔":"torre","💼":"renda","💭":"pensar","🪙":"ouro","🧬":"dna","🎁":"bau","📖":"leitura","⭐":"estrela","🏰":"masmorra",
 "🎯":"alvo","🏁":"bandeira","🧠":"cerebro","💪":"braco","👥":"guilda","🗝":"chave","🛰":"satelite","🌱":"raizes","📅":"calendario","⏱":"ampulheta",
 "🏋":"halter","🤝":"aperto","⚜":"lendaria","⚠":"alerta","🤖":"ia","✏":"pena","🛡":"arsenal","📚":"estudo","⚙":"engrenagem","🎓":"estudo","📣":"sino"};
const V14_RE=/^([\s▸]*)((?:\p{Extended_Pictographic}|[☀-➿])️?(?:‍\p{Extended_Pictographic}️?)*)\s*/u;
function v14Key(em,h){const k=V14_IC[em.replace(/️/g,"")];if(k==="chama"&&/forja/i.test(h.textContent))return "forja";return k;}
function v14Icon(h){if(h.querySelector(".v14ic")||v14Bad)return;
  const w=document.createTreeWalker(h,NodeFilter.SHOW_TEXT);let t;while((t=w.nextNode())&&!t.nodeValue.trim()){}
  if(!t)return;const m=t.nodeValue.match(V14_RE);if(!m)return;const k=v14Key(m[2],h);if(!k)return;
  const i=V14_POS[k];if(i==null)return;const sp=document.createElement("span");sp.className="v14ic";sp.dataset.em=m[2];
  sp.style.backgroundPosition=(i%8)*100/7+"% "+Math.floor(i/8)*100/4+"%";
  // o emoji fica dentro do ícone (invisível, font-size 0): o texto da página não muda (leitor de tela, busca e testes seguem iguais)
  sp.textContent=m[2];const rest=t.nodeValue.slice(m[1].length+m[2].length);t.nodeValue=m[1];t.parentNode.insertBefore(sp,t.nextSibling);sp.after(document.createTextNode(rest));}
function v14Scan(){try{document.querySelectorAll("section h2,section h3,section summary,.sysmodal h2,.status .pill").forEach(v14Icon);}catch(e){}}
let v14T=0;function v14Soon(){if(v14T)return;v14T=setTimeout(()=>{v14T=0;v14Scan();},120);}
// redesenhos trocam o título por texto novo: o ícone volta no próximo passe (120 ms depois)
let v14Bad=0;
function v14Start(){{const t=new Image();t.onerror=()=>{v14Bad=1;document.querySelectorAll(".v14ic").forEach(x=>x.replaceWith(document.createTextNode(x.dataset.em)));};t.src=V14_ART+"icones.webp";}
  document.documentElement.style.setProperty("--v14sheet",'url("'+V14_ART+'icones.webp")');document.documentElement.style.setProperty("--v14frame",'url("'+V14_ART+'moldura.webp")');v14Scan();try{new MutationObserver(v14Soon).observe(document.body,{childList:true,subtree:true});}catch(e){}}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",v14Start);else setTimeout(v14Start,0);
// passe síncrono logo depois de cada render (sem piscar o emoji antes do ícone)
{const _r=render;render=function(){const x=_r.apply(this,arguments);v14Scan();return x;};}
window.v14QA={map:V14_IC,scan:v14Scan,render:()=>render()};
