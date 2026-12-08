// ---------- 🎭 Ascension 1.5: Retratos pintados (Adapta ONE) para o herói ----------
// 24 retratos de fantasia pintados, em 6 linhagens. O jogador escolhe usar um retrato pintado OU o avatar montável de sempre.
// 6 vêm liberados (1 por linhagem); os outros se ganham por nível, sequência de dias e andares da Torre, e ficam ganhos para sempre
// (prog.avatar.ptu). Escolha em prog.avatar.pt. As imagens (/arte/rt/*.webp, 256 px, ~15 KB) só carregam quando aparecem.
// Só no aparelho: no ranking e para os amigos continua indo o avatar montável (código curto de sempre).
const V15_DIR=(location.pathname.indexOf("/comecar/")>=0?"../":"")+"arte/rt/";
const V15_LIN=["Humana","Élfica","Anã","de Presas","Celestial","Sombria"];
// [id, nome, linhagem (índice), requisito] · requisito: null = livre; ["lv",n] nível; ["sq",n] dias seguidos; ["tw",n] andar da Torre
const V15_PT=[
 ["h1","Kael",0,null],["h2","Inaê",0,["lv",3]],["h3","Doran",0,["sq",7]],["h4","Mei",0,["tw",20]],
 ["e1","Lyra",1,null],["e2","Thalen",1,["lv",5]],["e3","Sylva",1,["sq",14]],["e4","Aerin",1,["tw",40]],
 ["a1","Brom",2,null],["a2","Hilda",2,["lv",8]],["a3","Durgan",2,["sq",3]],["a4","Runa",2,["tw",10]],
 ["p1","Grokk",3,null],["p2","Zarah",3,["lv",10]],["p3","Ulfgar",3,["sq",21]],["p4","Sheva",3,["tw",60]],
 ["c1","Seraph",4,null],["c2","Aurel",4,["lv",12]],["c3","Elyon",4,["lv",15]],["c4","Solenne",4,["tw",80]],
 ["s1","Vesper",5,null],["s2","Nyx",5,["lv",20]],["s3","Morrow",5,["sq",30]],["s4","Umbral",5,["tw",100]]];
function v15Av(){if(!prog.avatar||typeof prog.avatar!=="object")prog.avatar={};return prog.avatar;}
function v15Req(r){if(!r)return "Livre";return r[0]==="lv"?"Nível "+r[1]:r[0]==="sq"?r[1]+" dias seguidos":"Andar "+r[1]+" da Torre";}
function v15Now(r){try{if(!r)return true;if(r[0]==="lv")return avLv()>=r[1];if(r[0]==="sq")return streakDays()>=r[1];
  if(r[0]==="tw"){const a=prog.arena||{};return Math.max(+a.best||0,(+a.fl||1)-1)>=r[1];}}catch(e){}return false;}
// ganha o que já cumpriu (fica para sempre) e devolve os novos
function v15Sync(){const a=v15Av();const u=Array.isArray(a.ptu)?a.ptu:(a.ptu=[]);const nov=[];
  for(const p of V15_PT)if(p[3]&&!u.includes(p[0])&&v15Now(p[3])){u.push(p[0]);nov.push(p);}return nov;}
function v15Has(id){const p=V15_PT.find(x=>x[0]===id);if(!p)return false;return !p[3]||(v15Av().ptu||[]).includes(id);}
function v15Img(id,sz,cls){return '<img class="av v15pt'+(cls?" "+cls:"")+'" src="'+V15_DIR+id+'.webp" width="'+sz+'" height="'+sz+'" alt="" decoding="async" loading="lazy">';}
// o retrato escolhido aparece em todo lugar que mostra "o meu avatar" (Hoje, Progresso, subir de nível, baú, loja, Torre)
{const _m=avMine;avMine=function(size){try{const a=prog&&prog.avatar;if(a&&a.pt&&v15Has(a.pt))return v15Img(a.pt,size||48);}catch(e){}return _m.apply(this,arguments);};}
function v15Pick(id){const a=v15Av();a.pt=id||"";try{save();}catch(e){}try{render();}catch(e){}try{avUI();}catch(e){}v15Grid();}
let v15Box=null;
// teclado (08/12): refazer a grade não pode jogar o foco no <body> (o Esc parava de fechar); o foco volta ao mesmo retrato
function v15Grid(){if(!v15Box)return;const g=v15Box.querySelector(".v15grid");if(!g)return;const ae=document.activeElement;const fid=ae&&g.contains(ae)?ae.dataset.pt:null;g.textContent="";const cur=v15Av().pt||"";
  const mk=avEl("button","v15opt v15mk"+(cur?"":" on"));mk.type="button";mk.innerHTML='<span class="v15ph">'+_v15Svg()+'</span><b>Montável</b><small>o seu de sempre</small>';
  mk.dataset.pt="";mk.addEventListener("click",()=>v15Pick(""));g.append(mk);
  for(const p of V15_PT){const ok=v15Has(p[0]);const b=avEl("button","v15opt"+(ok?"":" lock")+(cur===p[0]?" on":""));b.type="button";
    b.innerHTML=v15Img(p[0],96)+'<b>'+(ok?p[1]:"???")+'</b><small>'+(ok?"Linhagem "+V15_LIN[p[2]]:"🔒 "+v15Req(p[3]))+'</small>';
    b.setAttribute("aria-label",ok?p[1]+", linhagem "+V15_LIN[p[2]]:"Bloqueado: "+v15Req(p[3]));
    b.dataset.pt=p[0];if(ok)b.addEventListener("click",()=>v15Pick(p[0]));else b.disabled=true;g.append(b);}
  if(fid!=null){const f=[...g.querySelectorAll(".v15opt")].find(x=>x.dataset.pt===fid);if(f)try{f.focus({preventScroll:true});}catch(e){}}
  const n=V15_PT.filter(p=>v15Has(p[0])).length;const c=v15Box.querySelector(".v15cnt");if(c)c.textContent=n+"/"+V15_PT.length+" liberados";}
function _v15Svg(){try{const a=prog.avatar,pt=a&&a.pt;if(pt)a.pt="";const s=avMine(72);if(pt)a.pt=pt;return s;}catch(e){return "";}}
function v15Open(){v15Sync();try{save();}catch(e){}if(v15Box)v15Box.remove();const o=avEl("div","v15gal");o.setAttribute("role","dialog");o.setAttribute("aria-modal","true");o.setAttribute("aria-label","Retratos pintados");
  const c=avEl("div","v15card");const hd=avEl("div","v15hd");const h=avEl("h2",null,"🎭 Retratos do herói");const x=avEl("button","v15x","✕");x.type="button";x.setAttribute("aria-label","Fechar");
  hd.append(h,x);const sm=avEl("p","sm muted","Escolha um retrato pintado ou fique com o seu avatar montável. Os bloqueados se ganham jogando e ficam seus para sempre.");
  const cnt=avEl("div","v15cnt");const g=avEl("div","v15grid");c.append(hd,sm,cnt,g);o.append(c);document.body.append(o);v15Box=o;v15Grid();
  // ao fechar, o foco volta ao botão "Retratos" (a ficha pode ter sido refeita ao escolher: procura o botão de novo)
  const fecha=()=>{if(o.classList.contains("v15out"))return;o.classList.add("v15out");setTimeout(()=>{o.remove();if(v15Box===o)v15Box=null;
    const b=document.querySelector("#avPanel .v15btn");const ae=document.activeElement;if(b&&b.getClientRects().length&&(!ae||ae===document.body||!ae.isConnected))try{b.focus({preventScroll:true});}catch(e){}},180);};
  x.addEventListener("click",fecha);o.addEventListener("click",e=>{if(e.target===o)fecha();});o.addEventListener("keydown",e=>{if(e.key==="Escape")fecha();});setTimeout(()=>x.focus(),0);}
// botão na ficha do avatar (Progresso) e aviso quando um retrato novo é ganho
{const _u=avUI;avUI=function(){_u.apply(this,arguments);try{const p=$("avPanel");const row=p&&p.querySelector(".avtop .row");if(!row||row.querySelector(".v15btn"))return;
  const b=avEl("button","ghost v15btn","Retratos ✦");b.type="button";b.addEventListener("click",v15Open);row.append(b);}catch(e){}};}
{const _r=render;render=function(){const x=_r.apply(this,arguments);try{if(cfg&&!cfg.blank){const nv=v15Sync();if(nv.length){save();v15Last=nv.map(x=>x[0]);toast("🎭 Retrato novo liberado: "+nv[0][1]+" (linhagem "+V15_LIN[nv[0][2]]+"). Veja em Progresso > Retratos.");}}}catch(e){}return x;};}
let v15Last=[];
window.v15QA={last:()=>v15Last,list:V15_PT,open:v15Open,sync:v15Sync,has:v15Has,pick:v15Pick};
