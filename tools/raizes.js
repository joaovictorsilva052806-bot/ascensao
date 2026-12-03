// ---------- Raízes: a árvore que sobe de nível com o jogador (spec da EVA, #22 comentário 7363349139) ----------
// O jogador planta uma muda DE VERDADE (quintal, vaso ou ação autorizada). Ela vira a Árvore-Gêmea no app e só sobe de estágio
// com uma foto nova: Semente (registro) → Broto (D7) → Muda (D30) → Árvore Jovem (D90). Cada janela abre 3 dias antes; atrasou, espera.
// Texto sempre "Você plantou": o app NÃO planta árvore, NÃO compra árvore e NÃO compensa carbono.
// Recompensas: 1ª árvore registrada +50 Ouro (rz:1, uma vez, pelo orGive) e XP por etapa (ach:rz:<id>:<estágio>, não conta sequência).
// "Minha muda morreu": a árvore vai para a Saudade, sem perder nada, e libera "Replantar". Até 3 árvores vivas.
// Dados: só ADICIONA prog.rz (sem foto, sem local). Foto vira miniatura (≤320 px, sem EXIF pelo canvas) e fica em asc-u-rz-foto,
// só no aparelho: nunca entra no prog, logo nunca vai para a planilha.
const RZ_KEY_IMG="asc-u-rz-foto",RZ_MAX=3,RZ_OURO=50,RZ_WIN=3;
const RZ_ST=[// [emoji, nome, dia-alvo desde o plantio, XP ao chegar]
 ["🌰","Semente",0,40],["🌱","Broto",7,15],["🌿","Muda",30,25],["🌳","Árvore Jovem",90,40]];
const RZ_FALA=["Você plantou. O Sistema registrou: há uma vida nova sob o seu nome.","Primeiras folhas. A constância também brota.","Trinta dias de cuidado. Poucos chegam aqui.","Noventa dias. Ela agora cresce sozinha, como você."];
const RZ_LINK="https://joaovictorsilva052806-bot.github.io/ascensao/convite/";
function rzEl(t,c,x){const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
function rzBtn(c,x,fn){const b=rzEl("button",c,x);b.type="button";b.addEventListener("click",fn);return b;}
function rzKid(){try{return typeof ageNow==="function"&&ageNow()==="kid";}catch(e){return false;}}
function rzDays(a,b){const p=k=>{const [y,m,d]=String(k).split("-").map(Number);return Date.UTC(y,m-1,d);};return Math.round((p(b)-p(a))/864e5);}
function rzIdade(n){return n<=0?"plantada hoje":"plantada há "+n+(n===1?" dia":" dias");}
function rzClean(t,max){return String(t||"").replace(/[\u0000-\u001f<>]/g,"").replace(/\s+/g," ").trim().slice(0,max);}
// estado: cria prog.rz só quando a pessoa registra a 1ª árvore
function rzSt(){let r=prog.rz;if(!r||typeof r!=="object"||Array.isArray(r))r={t:[],seq:0};if(!Array.isArray(r.t))r.t=[];r.seq=+r.seq||0;return r;}
function rzLive(r){return r.t.filter(x=>!x.morta);}
function rzImgs(){try{const o=JSON.parse(localStorage.getItem(RZ_KEY_IMG)||"{}");return o&&typeof o==="object"&&!Array.isArray(o)?o:{};}catch(e){return {};}}
function rzImgsSet(o){try{localStorage.setItem(RZ_KEY_IMG,JSON.stringify(o));return true;}catch(e){return false;}}
// miniatura leve (a foto grande nunca é guardada)
function rzThumb(file){return new Promise(async(ok,no)=>{try{let src;try{src=await createImageBitmap(file,{imageOrientation:"from-image"});}catch(e){src=await new Promise((a,b)=>{const i=new Image();i.onload=()=>a(i);i.onerror=b;i.src=URL.createObjectURL(file);});}
  const s=Math.min(1,320/Math.max(src.width,src.height));const c=document.createElement("canvas");c.width=Math.max(1,Math.round(src.width*s));c.height=Math.max(1,Math.round(src.height*s));
  const g=c.getContext("2d");g.fillStyle="#000";g.fillRect(0,0,c.width,c.height);g.drawImage(src,0,0,c.width,c.height);ok(c.toDataURL("image/jpeg",.62));}catch(e){no(e);}});}
// próxima etapa de uma árvore: {n, abre (data), ok (já pode)}
function rzNext(x){const n=(+x.st||0)+1;if(n>3)return null;const d=Math.max(0,RZ_ST[n][2]-RZ_WIN);const dias=rzDays(x.d,todayKey());return {n,falta:d-dias,ok:dias>=d};}
function rzDue(){if(!prog.rz)return [];return rzLive(rzSt()).filter(x=>{const n=rzNext(x);return n&&n.ok;});}
function rzAnon(s){try{if(typeof anon==="function")anon(s);}catch(e){}}
function rzXP(x,n){try{addXP({q:"ach:rz:"+x.id+":"+n,kind:"full",xp:RZ_ST[n][3],stat:"corpo",bonus:0,t:new Date().toISOString()},"Raízes · "+RZ_ST[n][0]+" "+RZ_ST[n][1]+". +"+RZ_ST[n][3]+" XP");}catch(e){}}
// Ouro da 1ª árvore: chave única; sem espaço no teto de hoje, tenta de novo na próxima abertura
function rzPay(){const r=prog.rz;if(!r||!r.t.length||typeof orGive!=="function")return;try{orGive("rz:1",RZ_OURO,"Raízes: 1ª árvore");}catch(e){}}
function rzOuroOk(){const g=prog.ouroX&&prog.ouroX.got||{};return !!g["rz:1"];}
// ---------- ações ----------
let rzPhoto="",rzErr="";const rzUI={novo:false,ck:"",morre:""};
function rzFail(t){const f=document.querySelector("#rzPanel form");if(!f){rzErr=t;rzRender();return;}let e=f.querySelector(".rzerr");if(!e){e=rzEl("div","rzerr");e.setAttribute("role","alert");f.querySelector(".rzgo").before(e);}e.textContent=t;}
function rzPlant(f){const g=id=>{const e=f.querySelector("#"+id);return e?(e.type==="checkbox"?e.checked:e.value):"";};
  const nome=rzClean(g("rzNome"),24),esp=rzClean(g("rzEsp"),30);const r=rzSt();
  if(rzLive(r).length>=RZ_MAX)return rzFail("Você já cuida de "+RZ_MAX+" árvores. Cuide delas primeiro.");
  if(!nome)return rzFail("Dê um apelido para a sua árvore.");
  if(!rzPhoto)return rzFail("Tire ou escolha uma foto da muda plantada.");
  if(!g("rzSafe"))return rzFail("Confirme que a foto não tem rosto nem número da casa.");
  if(!g("rzLugar"))return rzFail("Confirme onde você plantou.");
  if(rzKid()&&!g("rzAdulto"))return rzFail("Plante com um adulto junto e marque a caixinha.");
  const id="t"+(++r.seq),tk=todayKey(),o=rzImgs();o[id+":0"]=rzPhoto;if(!rzImgsSet(o))return rzFail("Sem espaço no aparelho para a foto. Libere espaço e tente de novo.");
  const x={id,nome,d:tk,st:0,ck:{0:tk}};if(esp)x.esp=esp;r.t.push(x);prog.rz=r;rzPhoto="";rzErr="";rzUI.novo=false;save();
  rzXP(x,0);rzAnon(r.t.length===1?"rz1":"rzN");rzPay();rzRender();
  try{sysPop("RAÍZES",RZ_ST[0][0]+" "+nome,RZ_FALA[0]+" Volte em 7 dias com uma foto nova para ela virar Broto.");}catch(e){}}
function rzCheck(id,f){const r=rzSt(),x=r.t.find(t=>t.id===id);if(!x||x.morta)return;const nx=rzNext(x);if(!nx||!nx.ok)return;
  if(!rzPhoto)return rzFail("Tire uma foto nova da árvore hoje.");const s=f.querySelector("#rzSafe");if(s&&!s.checked)return rzFail("Confirme que a foto não tem rosto nem número da casa.");
  const o=rzImgs();o[id+":"+nx.n]=rzPhoto;if(!rzImgsSet(o)){// sem espaço: guarda só a mais nova desta árvore
    for(const k in o)if(k.indexOf(id+":")===0&&k!==id+":"+nx.n)delete o[k];if(!rzImgsSet(o))return rzFail("Sem espaço no aparelho para a foto.");}
  x.st=nx.n;x.ck=x.ck||{};x.ck[nx.n]=todayKey();rzPhoto="";rzErr="";rzUI.ck="";save();rzXP(x,nx.n);rzAnon("rz"+nx.n);rzRender();
  try{sysPop("RAÍZES",RZ_ST[nx.n][0]+" "+x.nome+" virou "+RZ_ST[nx.n][1],RZ_FALA[nx.n]);}catch(e){}}
function rzDie(id){const r=rzSt(),x=r.t.find(t=>t.id===id);if(!x)return;x.morta=todayKey();rzUI.morre="";save();rzRender();
  toast("🍂 "+x.nome+" foi para a Saudade. Nada se perdeu: você pode replantar.");}
async function rzShare(x){const txt="Plantei uma árvore de verdade e ela evolui no meu jogo: "+x.nome+" já é "+RZ_ST[x.st][1]+" "+RZ_ST[x.st][0]+" no Ascension.";
  try{if(navigator.share){await navigator.share({title:"Ascension · Raízes",text:txt,url:RZ_LINK});return;}}catch(e){if(e&&e.name==="AbortError")return;}
  try{await navigator.clipboard.writeText(txt+" "+RZ_LINK);toast("Texto copiado. Cole no status ou para um amigo.");}catch(e){toast(txt);}}
// ---------- tela ----------
function rzCheckbox(id,txt){const l=rzEl("label","rzck");const i=rzEl("input");i.type="checkbox";i.id=id;l.append(i,rzEl("span",null,txt));return l;}
function rzFile(){const w=rzEl("div","rzfile");const l=rzEl("label","rzpick");const i=rzEl("input");i.type="file";i.accept="image/*";i.setAttribute("capture","environment");
  const pv=rzEl("img","rzprev");pv.alt="Prévia da foto";pv.hidden=!rzPhoto;if(rzPhoto)pv.src=rzPhoto;
  i.addEventListener("change",async()=>{const fi=i.files&&i.files[0];if(!fi)return;try{rzPhoto=await rzThumb(fi);pv.src=rzPhoto;pv.hidden=false;}catch(e){rzPhoto="";pv.hidden=true;toast("Não deu para usar essa foto. Tente outra.");}});
  l.append(rzEl("span",null,"📷 Foto da árvore"),i);w.append(l,pv);return w;}
function rzFormNovo(){const f=rzEl("form","rzform");f.noValidate=true;
  f.append(rzEl("h3","rzh","Registrar a muda que você plantou"));
  const n=rzEl("input","rzin");n.id="rzNome";n.maxLength=24;n.placeholder="Apelido da árvore (ex.: Ipê do quintal)";n.setAttribute("aria-label","Apelido da árvore");
  const e=rzEl("input","rzin");e.id="rzEsp";e.maxLength=30;e.placeholder="Espécie, se souber (opcional)";e.setAttribute("aria-label","Espécie");
  f.append(n,e,rzFile(),rzCheckbox("rzSafe","Sem rosto e sem número da casa na foto"),rzCheckbox("rzLugar","Plantei no quintal, num vaso ou numa ação autorizada"));
  if(rzKid())f.append(rzCheckbox("rzAdulto","Plantei com um adulto junto"));
  if(rzErr){const er=rzEl("div","rzerr",rzErr);er.setAttribute("role","alert");f.append(er);}
  const b=rzEl("button","go rzgo","🌰 Registrar · +"+RZ_ST[0][3]+" XP"+(rzOuroOk()?"":" e +"+RZ_OURO+" 🪙"));b.type="submit";
  f.append(b,rzBtn("link","Cancelar",()=>{rzUI.novo=false;rzPhoto="";rzErr="";rzRender();}));
  f.addEventListener("submit",ev=>{ev.preventDefault();rzPlant(f);});return f;}
function rzFormCk(x,n){const f=rzEl("form","rzform");f.noValidate=true;
  f.append(rzEl("div","sm","Tire uma foto de "+x.nome+" hoje. Ela vira "+RZ_ST[n][0]+" "+RZ_ST[n][1]+"."),rzFile(),rzCheckbox("rzSafe","Sem rosto e sem número da casa na foto"));
  if(rzErr){const er=rzEl("div","rzerr",rzErr);er.setAttribute("role","alert");f.append(er);}
  const b=rzEl("button","go rzgo",RZ_ST[n][0]+" Evoluir · +"+RZ_ST[n][3]+" XP");b.type="submit";
  f.append(b,rzBtn("link","Agora não",()=>{rzUI.ck="";rzPhoto="";rzErr="";rzRender();}));
  f.addEventListener("submit",ev=>{ev.preventDefault();rzCheck(x.id,f);});return f;}
function rzCard(x,im){const c=rzEl("div","rztree st"+x.st+(x.morta?" morta":""));const top=rzEl("div","rztop");
  const pic=im[x.id+":"+x.st]||im[x.id+":0"];const av=rzEl("div","rzav");if(pic){const i=rzEl("img");i.src=pic;i.alt="";av.append(i);}av.append(rzEl("span","rzem",x.morta?"🍂":RZ_ST[x.st][0]));
  const tx=rzEl("div","rztx");tx.append(rzEl("b",null,x.nome),rzEl("div","sm muted",(x.esp?x.esp+" · ":"")+(x.morta?"Saudade":RZ_ST[x.st][1])+" · "+rzIdade(rzDays(x.d,todayKey()))));
  top.append(av,tx);c.append(top);
  const bar=rzEl("div","rzbar");bar.setAttribute("aria-hidden","true");for(let i=0;i<4;i++)bar.append(rzEl("span",i<=x.st?"on":""));c.append(bar);
  if(x.morta){c.append(rzEl("div","sm muted","Faz parte do seu bosque mesmo assim. Toda árvore ensina."));return c;}
  const nx=rzNext(x);
  if(rzUI.ck===x.id&&nx&&nx.ok)c.append(rzFormCk(x,nx.n));
  else if(rzUI.morre===x.id){const w=rzEl("div","rzmorre");w.append(rzEl("div","sm","Acontece. A árvore vai para a Saudade, você não perde XP nem Ouro e pode plantar outra."),
    rzBtn("ghost","Sim, ela morreu",()=>rzDie(x.id)),rzBtn("link","Não, voltar",()=>{rzUI.morre="";rzRender();}));c.append(w);}
  else{const row=rzEl("div","row rzrow");
    if(nx&&nx.ok)row.append(rzBtn("go","📷 Foto de hoje: virar "+RZ_ST[nx.n][1],()=>{rzUI.ck=x.id;rzUI.novo=false;rzPhoto="";rzErr="";rzRender();}));
    else if(nx)c.append(rzEl("div","sm rzwait","Próxima foto em "+nx.falta+" dia"+(nx.falta===1?"":"s")+": ela vira "+RZ_ST[nx.n][0]+" "+RZ_ST[nx.n][1]+"."));
    else c.append(rzEl("div","sm rzwait","🌳 Ciclo completo. Ela cresce sozinha agora."));
    row.append(rzBtn("ghost","Compartilhar",()=>rzShare(x)),rzBtn("link","Minha muda morreu",()=>{rzUI.morre=x.id;rzRender();}));c.append(row);}
  return c;}
function rzPanel(){let p=$("rzPanel");if(p)return p;const ref=$("bossPanel");if(!ref)return null;p=rzEl("section","panel rzp");p.id="rzPanel";p.dataset.tab="prog";ref.after(p);return p;}
function rzRender(){rzLast=rzSig();const p=rzPanel();if(!p)return;if(!cfg||cfg.blank){p.hidden=true;return;}p.hidden=false;p.textContent="";
  const r=rzSt(),live=rzLive(r),im=rzImgs();
  const hd=rzEl("div","qhead");hd.append(rzEl("h2",null,"🌱 Raízes"),rzEl("span","sm mono",r.t.length?"Bosque: "+r.t.length+" plantada"+(r.t.length===1?"":"s"):"novo"));p.append(hd);
  if(!r.t.length&&!rzUI.novo){const box=rzEl("div","rzintro");
    box.append(rzEl("b","rzlead","Plante uma muda de verdade. Ela vai crescer aqui também."),
      rzEl("ol","sm rzsteps"));const ol=box.lastChild;for(const t of ["Consiga 1 muda (viveiro da prefeitura, vizinho ou semente).","Plante no quintal, num vaso ou numa ação autorizada.","Tire 1 foto e registre. Em 7, 30 e 90 dias, uma foto nova faz ela evoluir."])ol.append(rzEl("li",null,t));
    box.append(rzEl("div","sm rzgold","Missão lendária: +"+RZ_OURO+" 🪙 na 1ª árvore e XP a cada estágio."),rzBtn("go","🌰 Já plantei: registrar",()=>{rzUI.novo=true;rzUI.ck="";rzPhoto="";rzErr="";rzRender();}));
    p.append(box);}
  else{const list=rzEl("div","rzlist");for(const x of r.t.slice().sort((a,b)=>(!!a.morta)-(!!b.morta)))list.append(rzCard(x,im));if(r.t.length)p.append(list);
    if(rzUI.novo)p.append(rzFormNovo());
    else if(live.length<RZ_MAX)p.append(rzBtn("ghost rznovo",live.length<r.t.length&&!live.length?"🌰 Replantar":"🌰 Plantei outra: registrar",()=>{rzUI.novo=true;rzUI.ck="";rzPhoto="";rzErr="";rzRender();}));
    if(r.t.length&&!rzOuroOk())p.append(rzEl("div","sm muted","+"+RZ_OURO+" 🪙 da 1ª árvore entra quando couber no teto de Ouro do dia."));}
  p.append(rzEl("div","sm rzaviso","Quem planta é você: o Ascension não compra árvores nem compensa carbono. Plantar em calçada ou área pública precisa de autorização da prefeitura. A foto fica só neste aparelho."));
  rzHoje();}
// abre o painel em Progresso (ele é dobrável: tools/simple.js) e rola até ele
function rzOpen(){try{const t=document.querySelector('#tabbar [data-go="prog"]');if(t)t.click();}catch(e){}rzRender();
  setTimeout(()=>{const p=$("rzPanel");if(!p)return;if(p.classList.contains("fold")&&!p.classList.contains("open")){const h=p.querySelector(":scope>.fhd");if(h)h.click();}p.scrollIntoView({block:"start"});},60);}
const RZ_NEWS_KEY="asc-u-rz-novo";
function rzNewsSeen(){try{return !!localStorage.getItem(RZ_NEWS_KEY);}catch(e){return true;}}
function rzNewsSet(){try{localStorage.setItem(RZ_NEWS_KEY,todayKey());}catch(e){}}
// lembrete em Hoje: árvore pedindo foto; ou, 1 vez, o anúncio da missão para quem ainda não plantou
function rzHoje(){const due=rzDue();let c=$("rzHoje");const news=!due.length&&!(prog.rz&&prog.rz.t&&prog.rz.t.length)&&!rzNewsSeen();
  if((!due.length&&!news)||!cfg||cfg.blank){if(c)c.hidden=true;return;}
  if(!c){const L=[...document.querySelectorAll(".wrap>section[data-tab=hoje]")];const last=L[L.length-1];if(!last)return;c=rzEl("section","panel rzhoje");c.id="rzHoje";c.dataset.tab="hoje";last.after(c);}
  c.hidden=false;c.textContent="";
  if(news){c.append(rzEl("b",null,"🌱 Novo: Raízes"),rzEl("div","sm","Plante uma muda de verdade e ela evolui aqui com você. Missão lendária: +"+RZ_OURO+" 🪙."));
    const row=rzEl("div","row rzrow");row.append(rzBtn("go","Ver a missão",()=>{rzNewsSet();c.hidden=true;rzOpen();}),rzBtn("link","Agora não",()=>{rzNewsSet();c.hidden=true;}));c.append(row);return;}
  const x=due[0],n=rzNext(x).n;
  c.append(rzEl("div",null,RZ_ST[n][0]+" "+x.nome+" pede uma foto hoje para virar "+RZ_ST[n][1]+"."),
    rzBtn("go","Abrir Raízes",()=>{rzUI.ck=x.id;rzUI.novo=false;rzPhoto="";rzErr="";rzOpen();}));}
// render() do app roda toda hora: só redesenha quando o estado muda (senão apagaria a foto escolhida no formulário)
function rzSig(){const r=prog.rz||{};return [!!(cfg&&!cfg.blank),todayKey(),JSON.stringify(r.t||[]).length,(r.t||[]).map(x=>x.st+(x.morta?"m":"")).join(""),rzUI.novo,rzUI.ck,rzUI.morre,rzOuroOk(),rzNewsSeen()].join("|");}
let rzLast="";
{const _r=render;render=function(){_r.apply(this,arguments);try{if(prog.rz)rzPay();if(rzSig()!==rzLast||!$("rzPanel"))rzRender();}catch(e){}};}
setTimeout(()=>{try{if(prog.rz)rzPay();rzRender();}catch(e){}},120);
