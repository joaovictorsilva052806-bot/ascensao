// ---------- ⚔️ Torre do Véu: a Arena com 100 andares (spec 5 da EVA, 28/11, pedido do JV) ----------
// O combate d20, o Fôlego e o teto de XP por luta (AR_CAP) NÃO mudam. Muda a curva do inimigo (atrelada ao nível de referência
// Le(n)=1+0,3(n-1): andar 100 ≈ atributos no nível 31, meses de tarefas reais), os marcos e o fim da escalada.
// Mini-chefe a cada 5 (Elite, +20% de vida), Guardião de rank a cada 10, O Reflexo no 100. Prêmio do marco é fixo (nunca aleatório),
// 1 vez só: XP "ach:tw:<n>" (fora do teto da Arena, não conta sequência) e Ouro por orGive("tw:<n>") (respeita o teto do dia).
// Só ADICIONA prog.arena.mk = {"10":"AAAA-MM-DD",…} e prog.arena.top (dia do andar 100). Quem já tinha recorde recebe os marcos 1 vez,
// com um único aviso. Molduras tw_f_* nunca saem no baú nem na Loja (marca no 6º campo, como as da Coleção).
const TW_MAX=100;
const twLe=n=>1+0.3*(n-1);
const TW_BAND=[[10,"E","Porão das Sombras","#9fb0c8"],[30,"D","Salões do Eco","#3ddc97"],[50,"C","Escadaria do Vento","#4da3ff"],[70,"B","Galeria Escura","#c77dff"],[90,"A","Torre Dourada","#f2c14e"],[1e9,"S","Coroa do Véu","#ff3d6e"]];
function twBand(n){return TW_BAND.find(b=>n<=b[0]);}
const TW_GUARD={10:["Golem da Distração","Golem","tita","#6b4f2a","#f2c14e","Olha o celular. Viu? Já esqueceu o que ia fazer."],
 20:["Fera do Scroll Infinito","Fera","drag","#0e8f7a","#64ffda","Mais um vídeo. E mais um. E mais um."],
 30:["Quimera do Caos","Quimera","drag","#2f8f5a","#b7ffd8","Começa três coisas. Termina nenhuma."],
 40:["Vaelgor, o Adiador","Vaelgor","drag","#7b2cff","#ff4fd8","Amanhã você faz. Amanhã… sempre amanhã."],
 50:["Ossário das Desculpas","Ossário","tita","#1e6a8a","#7af3ff","Hoje não dá. Tem um motivo ótimo."],
 60:["Mórdax, Dragão do Cansaço","Mórdax","drag","#b8323f","#ff9f43","Você está cansado demais para começar."],
 70:["Umbra da Madrugada","Umbra","drag","#3b1f6b","#c4b5fd","Só mais uma tela antes de dormir."],
 80:["Grummok, o Perfeccionista","Grummok","tita","#8a6a1e","#fff2b0","Se não for perfeito, nem começa."],
 90:["Talos, o Desistente","Talos","tita","#6b5a1e","#f2c14e","Já tentou antes. Para que tentar de novo?"],
 100:["O Reflexo","Reflexo","drag","#0b0b10","#ff3d6e","Eu sou você de ontem. Você nunca me venceu."]};
const TW_MK={// andar: [xp, ouro, tipo, id, nome, raridade, cor1, cor2]
 10:[30,20,"t","tw_porao","Saiu do Porão"],20:[30,20,"t","tw_eco","Eco Quebrado"],30:[30,20,"f","tw_f_eco","Salão do Eco",1,"#3ddc97","#b7ffd8"],
 40:[30,20,"t","tw_vento","Contra o Vento"],50:[50,30,"f","tw_f_meio","Meio da Torre",2,"#00d4ff","#7af3ff"],60:[30,20,"t","tw_galeria","Andarilho da Galeria"],
 70:[30,20,"f","tw_f_galeria","Galeria Escura",2,"#7b2cff","#c4b5fd"],80:[30,20,"t","tw_dourada","Torre Dourada"],90:[30,20,"f","tw_f_ouro","Coroa Dourada da Torre",3,"#f2c14e","#fff2b0"],
 100:[100,100,"tf","tw_topo","Mais Forte que Ontem","tw_f_topo","Topo do Véu",3,"#0b0b10","#ff3d6e"]};
function twMk(n){if(TW_MK[n])return TW_MK[n];if(n%5===0&&n<TW_MAX)return [10,0,"",""];if(n>TW_MAX&&n%50===0)return [50,50,"t","tw_inf_"+n,"Além do Véu · "+n];return null;}
// marcos de moldura entram na lista de molduras (fora do baú: 6º campo marcado)
function twFrames(){try{for(const n in TW_MK){const m=TW_MK[n];if(m[2]==="f"&&!BX_FR.some(f=>f[0]===m[3]))BX_FR.push([m[3],m[4],m[5],m[6],m[7],"torre"]);
  if(m[2]==="tf"&&!BX_FR.some(f=>f[0]===m[5]))BX_FR.push([m[5],m[6],m[7],m[8],m[9],"torre"]);}}catch(e){}}
twFrames();
// --- curva nova (o resto da Arena lê arFoe) ---
arFoe=function(n){const L=Math.round(twLe(n)),guard=n%10===0,mini=n%5===0&&!guard,m=guard?1.4:mini?1.2:1;
  let b=null;if(guard&&TW_GUARD[n])b=TW_GUARD[n];else{try{b=TB_LIST[(n-1)%TB_LIST.length];}catch(e){}}
  if(!b)b=["Sombra do Adiamento","Sombra","drag","#7b2cff","#ff4fd8","Depois você faz."];
  if(guard&&!TW_GUARD[n]){const bd=twBand(n);b=b.slice();b[3]=bd[3];}
  const name=n===TW_MAX?"O Reflexo":guard?"GUARDIÃO · "+b[0]:mini?"Elite · "+b[0]:"Eco de "+b[1];
  return {n,boss:n%5===0,guard,mini,b,name,hp:Math.round((14+2*(L-1)+0.4*n)*m),ac:11+arB(L)+(guard?1:0),th:arB(L)+2+(guard?1:0)+(mini?1:0),dmg:Math.floor(0.8*(L-1))+1+(guard?2:0)};};
// --- marcos ---
function twGive(n,quiet){const a=arSt();a.mk=a.mk&&typeof a.mk==="object"?a.mk:{};if(a.mk[n])return null;const m=twMk(n);if(!m)return null;a.mk[n]=todayKey();
  if(m[0])addXP({q:"ach:tw:"+n,kind:"full",xp:m[0],stat:"foco",bonus:0,t:new Date().toISOString()},"");
  let g=0;if(m[1])try{g=orGive("tw:"+n,m[1],"Torre do Véu, andar "+n);}catch(e){}
  const got=[];try{if(m[2]==="t"||m[2]==="tf"){if(bxGiveTitle(m[3],m[4],"torre"))got.push("título « "+m[4]+" »");}
    if(m[2]==="f"||m[2]==="tf"){twFrames();const id=m[2]==="f"?m[3]:m[5],nm=m[2]==="f"?m[4]:m[6];const c=bxSt();if(!c.frames.includes(id)){c.frames.push(id);got.push("moldura « "+nm+" »");}try{bxColUI();}catch(e){}}}catch(e){}
  try{const r=TW_RL[n];if(r)got.push("relíquia « "+r[0]+" »");const bg=TW_BGS[n];if(bg){twBgSync();got.push("fundo de cartão « "+bg[0]+" »");}}catch(e){}
  if(n===TW_MAX)a.top=todayKey();save();
  if(!quiet&&(m[0]||g||got.length))sysPop(n===TW_MAX?"TOPO DA TORRE":"MARCO DA TORRE",n===TW_MAX?"👑 Andar 100 · Mais Forte que Ontem":"🗼 Andar "+n,
    (n===TW_MAX?"“Então é isso. Você de hoje é mais forte que eu.” ":"")+"+"+m[0]+" XP"+(g?" · +"+g+" Ouro":"")+(got.length?" · "+got.join(" · "):"")+".");
  return {xp:m[0],g};}
function twCatchUp(){const a=arSt();if(!a.best)return;const had=a.mk&&typeof a.mk==="object";a.mk=had?a.mk:{};let n=0;
  for(let k=5;k<=a.best;k+=5)if(!a.mk[k]&&twMk(k)&&twGive(k,true))n++;
  if(n&&!had){save();toast("🗼 Marcos da Torre reconhecidos: "+n+".");}}
{const _e=arEnd;arEnd=function(win){const B=arB_;const n=B&&B.foe?B.foe.n:0;const r=_e.apply(this,arguments);
  try{if(win&&n){const a=arSt();if(a.best>=n){const res=twGive(n);if(res){const m=$("arModal");const p=m&&m.querySelector(".arres p");if(p)p.textContent+=" Marco do andar "+n+": +"+res.xp+" XP"+(res.g?" e +"+res.g+" Ouro":"")+".";}}}}catch(e){}
  try{arUI();}catch(e){}return r;};}
// --- painel: Torre do Véu ---
{const _u=arUI;arUI=function(){_u.apply(this,arguments);try{const p=$("arPanel");if(!p||p.hidden)return;const a=arSt(),n=a.fl,bd=twBand(n),foe=arFoe(n);
  const h2=p.querySelector(".arhd h2"),sm=p.querySelector(".arhd .mono");if(h2)h2.textContent="⚔️ Torre do Véu";
  if(sm)sm.textContent="andar "+n+(n<=TW_MAX?" de "+TW_MAX:" · Infinito")+" · rank "+bd[1]+(a.best?" · recorde "+a.best:"");
  let bar=p.querySelector(".twbar");if(!bar){bar=arEl("div","twbar");bar.setAttribute("role","img");p.querySelector(".arhd").after(bar);}
  bar.textContent="";const mk=a.mk||{};let lit=0;for(let k=10;k<=TW_MAX;k+=10){const on=!!mk[k];if(on)lit++;const i=arEl("i",on?"on":"");i.title="Andar "+k;bar.append(i);}
  bar.setAttribute("aria-label","Guardiões vencidos: "+lit+" de 10");
  const tx=p.querySelector(".arnext .artx b");if(tx){tx.textContent=foe.name;tx.parentNode.classList.toggle("twg",!!foe.guard);tx.parentNode.classList.toggle("twm",!!foe.mini);}
  let nm=p.querySelector(".twnext");if(!nm){nm=arEl("div","sm muted twnext");const nx=p.querySelector(".arnext");if(nx)nx.after(nm);}
  if(a.top){nm.textContent="👑 Topo alcançado em "+a.top.split("-").reverse().slice(0,2).join("/")+". Os Andares do Infinito seguem.";}
  else{let k=Math.ceil(n/10)*10;if(k<n)k+=10;for(;k<=TW_MAX&&mk[k];k+=10);const m=TW_MK[k];
    nm.textContent=m?"Próximo marco: andar "+k+", "+(m[2]==="t"?"título «\u00a0"+m[4]+"\u00a0»":m[2]==="f"?"moldura «\u00a0"+m[4]+"\u00a0»":"título «\u00a0"+m[4]+"\u00a0» e moldura «\u00a0"+m[6]+"\u00a0»")+".":"";}
  // cor do rank (régua do visual.css): --rk + classe tbrk-E…tbrk-S no painel e na janela da luta
  p.style.setProperty("--rk",bd[3]);for(const r of "EDCBAS")p.classList.toggle("tbrk-"+r,r===bd[1]);
  const mo=$("arModal");if(mo){mo.style.setProperty("--rk",bd[3]);for(const r of "EDCBAS")mo.classList.toggle("tbrk-"+r,r===bd[1]);}}catch(e){}};}
setTimeout(()=>{try{twCatchUp();}catch(e){}},1500);
// ---------- 🗼 Torre lendária (02/12, pedido do JV: "instigar o usuário a querer jogar a Torre") ----------
// Tudo aqui é visual + recompensa derivada dos marcos que JÁ existem (prog.arena.mk). Nenhum campo novo no save:
// quem já venceu um Guardião recebe a Relíquia e o fundo daquele andar na hora (inclusive quem subiu antes desta versão).
// Relíquias e fundos da Torre nunca saem no baú nem na Loja do Ouro: só vencendo o Guardião. Nada aqui vale dinheiro.
// Peças: cena da Torre (andar atual, rank, janelas acesas), escada do decênio, Tesouro do próximo Guardião (prévia do prêmio),
// Relicário (10 relíquias, silhueta até vencer), abertura do Guardião na luta e revelação da relíquia na vitória.
const TW_RL={// andar: [nome, forma, raridade 1-3, lenda]
 10:["Engrenagem do Golem","gear",1,"Arrancada do peito do Golem. Ainda gira quando você foca."],
 20:["Escama do Scroll","scale",1,"Reflete só o que importa. O resto escorrega."],
 30:["Olho da Quimera","eye",1,"Vê as três coisas que você começou. Escolhe uma e termina."],
 40:["Ampulheta de Vaelgor","glass",2,"A areia parou de cair para amanhã."],
 50:["Falange do Ossário","bone",2,"Toda desculpa vira pó quando você levanta."],
 60:["Brasa de Mórdax","ember",2,"Continua quente mesmo quando você está cansado."],
 70:["Lua da Umbra","moon",2,"Marca a hora de dormir. Desta vez você obedeceu."],
 80:["Martelo de Grummok","hammer",2,"Bate uma vez só. Feito é melhor que perfeito."],
 90:["Coração de Talos","heart",3,"Batia devagar, quase parando. Agora bate de novo."],
 100:["Espelho do Véu","mirror",3,"Mostra você de ontem. Pela primeira vez, ele perdeu."]};
const TW_BGS={// andar: [nome, id, camada] (fundos do cartão da ficha; entram na lista do heroi.js só para quem venceu)
 20:["Névoa do Eco","tw_b_eco","repeating-radial-gradient(circle at 82% 18%,rgba(61,220,151,.10) 0 2px,transparent 2px 15px),radial-gradient(100% 80% at 82% 18%,rgba(61,220,151,.26),transparent 62%)"],
 40:["Vento da Escadaria","tw_b_vento","repeating-linear-gradient(160deg,rgba(77,163,255,.10) 0 1px,transparent 1px 11px),linear-gradient(200deg,rgba(77,163,255,.30),transparent 58%)"],
 60:["Galeria Escura","tw_b_galeria","radial-gradient(60% 55% at 50% 0%,rgba(199,125,255,.36),transparent 72%),repeating-linear-gradient(90deg,rgba(199,125,255,.08) 0 2px,transparent 2px 22px)"],
 80:["Raios da Torre Dourada","tw_b_ouro","repeating-conic-gradient(from 0deg at 50% 112%,rgba(242,193,78,.13) 0 4deg,transparent 4deg 12deg),radial-gradient(90% 70% at 50% 112%,rgba(242,193,78,.36),transparent 70%)"],
 100:["Véu Carmesim","tw_b_veu","radial-gradient(70% 60% at 50% 38%,rgba(255,61,110,.32),transparent 70%),repeating-linear-gradient(0deg,rgba(255,61,110,.06) 0 1px,transparent 1px 6px),linear-gradient(180deg,rgba(11,11,16,.55),rgba(40,6,18,.5))"]};
const TW_POSE={30:"👁️ Eu vi.",50:"🗼 Meio caminho, zero volta.",70:"🌙 Nem o escuro me para.",90:"💛 Bate de novo.",100:"👑 Mais forte que ontem."};
const twRar=r=>{try{return [BX_RAR[r],BX_RCOL[r]];}catch(e){return [["","Raro","Épico","Lendário"][r],["#9fb0c8","#4da3ff","#c77dff","#f2c14e"][r]];}};
function twMkObj(){const a=prog&&prog.arena;return a&&a.mk&&typeof a.mk==="object"?a.mk:{};}
function twBgSync(){try{if(typeof HR_BG==="undefined")return;const mk=twMkObj();for(const n in TW_BGS){const b=TW_BGS[n];if(mk[n]&&!HR_BG.some(x=>x[0]===b[1]))HR_BG.push([b[1],"🗼 "+b[0],1,b[2]]);}}catch(e){}}
{const _r=render;render=function(){twBgSync();return _r.apply(this,arguments);};}
// --- arte das relíquias (SVG próprio, 64x64). Bloqueada = silhueta escura com "?" ---
let twGid=0;
function twGear(){let d="";for(let i=0;i<32;i++){const a=i/32*Math.PI*2-Math.PI/2,r=[27,27,20,20][i%4];d+=(i?"L":"M")+(32+r*Math.cos(a)).toFixed(1)+" "+(32+r*Math.sin(a)).toFixed(1);}return '<path d="'+d+'Z"/><circle cx="32" cy="32" r="8" fill="#060a14"/>';}
const TW_SHAPE={gear:twGear,
 scale:()=>'<path d="M32 5C47 13 55 29 32 59C9 29 17 13 32 5Z"/><path d="M32 13V51M22 24C27 28 37 28 42 24M20 34C26 39 38 39 44 34" fill="none" stroke="#060a14" stroke-opacity=".45" stroke-width="2"/>',
 eye:()=>'<path d="M3 32Q32 4 61 32Q32 60 3 32Z"/><circle cx="32" cy="32" r="11" fill="#060a14"/><path d="M32 23Q36 32 32 41Q28 32 32 23Z" fill="#fff" fill-opacity=".85"/>',
 glass:()=>'<path d="M14 5H50V11L37 32L50 53V59H14V53L27 32L14 11Z"/><path d="M22 14H42L32 29Z M24 54L32 42L40 54Z" fill="#060a14" fill-opacity=".55"/>',
 bone:()=>'<path d="M17 10A7 7 0 0 1 27 17L47 37A7 7 0 0 1 54 47A7 7 0 0 1 47 54A7 7 0 0 1 37 47L17 27A7 7 0 0 1 10 17A7 7 0 0 1 17 10Z"/>',
 ember:()=>'<path d="M32 3C40 17 51 24 51 39A19 19 0 0 1 13 39C13 29 21 23 24 14C28 22 30 24 32 3Z"/><path d="M32 30C36 37 40 40 40 46A8 8 0 0 1 24 46C24 41 28 37 32 30Z" fill="#fff" fill-opacity=".7"/>',
 moon:()=>'<path d="M41 5A27 27 0 1 0 59 41A21 21 0 1 1 41 5Z"/><circle cx="50" cy="14" r="2" fill="#fff"/><circle cx="56" cy="24" r="1.3" fill="#fff"/>',
 hammer:()=>'<path d="M8 10H50L56 16V26H8Z"/><path d="M27 26H37V60H27Z"/>',
 heart:()=>'<path d="M32 58L7 31A13 13 0 0 1 32 13A13 13 0 0 1 57 31Z"/><path d="M32 13L24 31L32 58L40 31Z" fill="#fff" fill-opacity=".22"/>',
 mirror:()=>'<ellipse cx="32" cy="25" rx="19" ry="22"/><ellipse cx="32" cy="25" rx="13" ry="16" fill="#060a14"/><path d="M26 18Q30 12 36 13" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2.5" stroke-linecap="round"/><path d="M28 46H36V60H28Z"/>'};
function twRelicSvg(n,own,cls){const r=TW_RL[n];if(!r)return "";const g=TW_GUARD[n]||["","","","#7b2cff","#ff4fd8"];const sh=(TW_SHAPE[r[1]]||TW_SHAPE.gear)();
  if(!own)return '<svg class="twrl lock'+(cls?" "+cls:"")+'" viewBox="0 0 64 64" aria-hidden="true"><g fill="#0f1a2e" stroke="#2b3c5e" stroke-width="1.5">'+sh+'</g><text x="32" y="38" text-anchor="middle" font-size="18" font-weight="700" fill="#5d7096">?</text></svg>';
  const id="twg"+(++twGid),c1=n===100?"#ff3d6e":g[3],c2=g[4];
  return '<svg class="twrl'+(cls?" "+cls:"")+'" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="'+id+'" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="'+c2+'"/><stop offset="1" stop-color="'+c1+'"/></linearGradient></defs><g fill="url(#'+id+')" stroke="'+c2+'" stroke-width="1.2">'+sh+'</g></svg>';}
// --- cena da Torre: janelas do decênio atual (de baixo para cima), Guardião no topo, farol na cor do rank ---
function twTowerSvg(fl,best,rk){const d0=Math.floor((Math.min(fl,TW_MAX+9)-1)/10)*10;let w="";
  for(let i=0;i<10;i++){const f=d0+i+1,y=134-i*10,st=f<fl||f<=best?"on":f===fl?"cur":"",gd=i===9,el=i===4;
    if(gd)w+='<rect class="tww '+st+' g" x="50" y="'+(y-1)+'" width="20" height="7" rx="1.5"/>';
    else w+='<rect class="tww '+st+(el?" e":"")+'" x="50" y="'+y+'" width="7" height="5" rx="1"/><rect class="tww '+st+(el?" e":"")+'" x="63" y="'+y+'" width="7" height="5" rx="1"/>';}
  return '<svg class="twtsv" viewBox="0 0 120 150" aria-hidden="true">'+
   '<circle cx="14" cy="18" r="1" fill="#fff" opacity=".7"/><circle cx="102" cy="30" r="1.2" fill="#fff" opacity=".6"/><circle cx="24" cy="62" r=".8" fill="#fff" opacity=".5"/><circle cx="108" cy="78" r=".9" fill="#fff" opacity=".5"/><circle cx="92" cy="10" r=".8" fill="#fff" opacity=".8"/>'+
   '<path class="twbeam" d="M60 6L30 150H90Z" fill="'+rk+'" opacity=".10"/>'+
   '<path d="M38 150L44 32H76L82 150Z" fill="#0a1222" stroke="'+rk+'" stroke-opacity=".55" stroke-width="1.2"/>'+
   '<path d="M41 33V24H47V28H52V24H58V28H62V24H68V28H73V24H79V33Z" fill="#0a1222" stroke="'+rk+'" stroke-opacity=".55" stroke-width="1.2"/>'+
   '<path d="M52 24L60 4L68 24Z" fill="#0d1830" stroke="'+rk+'" stroke-opacity=".7" stroke-width="1.2"/>'+w+
   '<circle class="twbeacon" cx="60" cy="6" r="3.2" fill="'+rk+'"/></svg>';}
function twEl(t,cl,x){return arEl(t,cl,x);}
let twSel=0;
function twItemsOf(n){const m=twMk(n);const it=[];if(!m||!m[2])return it;
  if(TW_RL[n])it.push(["r",TW_RL[n][0]]);
  if(m[2]==="t"||m[2]==="tf")it.push(["t",m[4]]);
  if(m[2]==="f")it.push(["f",m[4],m[3]]);if(m[2]==="tf")it.push(["f",m[6],m[5]]);
  if(TW_BGS[n])it.push(["b",TW_BGS[n][0],TW_BGS[n][2]]);if(TW_POSE[n])it.push(["p",TW_POSE[n]]);return it;}
function twPrize(n,a){const box=twEl("div","twprize");const r=TW_RL[n];const rar=twRar(r?r[2]:n>TW_MAX?3:1);box.style.setProperty("--rc",rar[1]);
  const hd=twEl("div","twph");hd.append(twEl("span","twpk","🎁 TESOURO DO ANDAR "+n),twEl("span","twex",n===TW_MAX?"LENDÁRIO · SÓ NA TORRE":"SÓ NA TORRE"));box.append(hd);
  const row=twEl("div","twpi");
  for(const [k,nm,x] of twItemsOf(n)){const c=twEl("div","twit twit-"+k);const v=twEl("span","twiv");
    if(k==="r")v.innerHTML=twRelicSvg(n,true,"twglow");
    else if(k==="f"){const ring=twEl("span","bxring");ring.style.cssText=typeof bxFrameCss==="function"?bxFrameCss(x):"";try{ring.innerHTML=avMine(34);}catch(e){ring.textContent="🙂";}v.append(ring);}
    else if(k==="b"){const sw=twEl("span","twsw");sw.style.backgroundImage=x;v.append(sw);}
    else if(k==="p")v.append(twEl("span","twposev",nm.split(" ")[0]));
    else v.append(twEl("span","twtt","« "+nm+" »"));
    c.append(v,twEl("small",null,{r:"Relíquia",f:"Moldura",b:"Fundo do cartão",t:"Título",p:"Pose"}[k]));if(k!=="t")c.append(twEl("b",null,k==="p"?nm.replace(/^\S+\s/,""):nm));row.append(c);}
  box.append(row);
  const d0=n-(n>TW_MAX?50:10),left=Math.max(0,n-a.fl+1),pct=Math.max(0,Math.min(100,(a.fl-1-d0)/(n>TW_MAX?50:10)*100));
  const pb=twEl("div","twpb");pb.setAttribute("role","img");pb.setAttribute("aria-label","Faltam "+left+" andares");const fi=twEl("i");fi.style.transform="scaleX("+(pct/100).toFixed(3)+")";pb.append(fi);
  box.append(pb,twEl("div","twleft",left<=1?"⚔️ O Guardião é a sua próxima luta.":"Faltam "+left+" andares. Cada tarefa feita hoje é +1 luta."));
  return box;}
function twVault(){const mk=twMkObj();const v=twEl("div","twvault");const ns=Object.keys(TW_RL).map(Number);const got=ns.filter(n=>mk[n]).length;
  const hd=twEl("div","twvh");hd.append(twEl("b",null,"🏛️ Relicário da Torre"),twEl("span","sm mono",got+"/"+ns.length));v.append(hd);
  v.append(twEl("div","sm muted","Cada Guardião guarda uma relíquia. Ela não sai no baú, nem na Loja: só vencendo a luta."));
  const g=twEl("div","twvg");
  for(const n of ns){const own=!!mk[n];const b=twEl("button","twrel"+(own?" own":"")+(twSel===n?" sel":""));b.type="button";b.style.setProperty("--rc",twRar(TW_RL[n][2])[1]);
    b.innerHTML=twRelicSvg(n,own);b.append(twEl("span",null,own?String(n):"🔒 "+n));
    b.setAttribute("aria-label",(own?TW_RL[n][0]+", "+twRar(TW_RL[n][2])[0]:"Relíquia bloqueada")+", andar "+n);b.setAttribute("aria-pressed",twSel===n?"true":"false");
    b.addEventListener("click",()=>{twSel=twSel===n?0:n;try{arUI();}catch(e){}const p=$("arPanel");const nb=p&&p.querySelector('.twrel[aria-pressed="true"]');if(nb)nb.focus();});g.append(b);}
  v.append(g);const det=twEl("div","twvd");det.setAttribute("aria-live","polite");
  if(twSel&&TW_RL[twSel]){const n=twSel,r=TW_RL[n],own=!!mk[n],rar=twRar(r[2]);det.style.setProperty("--rc",rar[1]);
    det.append(twEl("b",null,own?r[0]:"??? · andar "+n),twEl("span","twvr",own?rar[0]+" · conquistada em "+String(mk[n]).split("-").reverse().slice(0,2).join("/"):"Raridade: "+rar[0]));
    det.append(twEl("p",null,own?"“"+r[3]+"”":"Vença o "+(TW_GUARD[n]?TW_GUARD[n][0]:"Guardião")+" no andar "+n+" para revelar."));
    const its=twItemsOf(n).filter(x=>x[0]!=="r").map(x=>({t:"título",f:"moldura",b:"fundo",p:"pose"}[x[0]]+" « "+x[1]+" »"));if(its.length)det.append(twEl("span","sm muted",(own?"Também deu: ":"Também dá: ")+its.join(" · ")+"."));}
  else det.hidden=true;v.append(det);return v;}
// --- painel: monta a cena e reordena (inimigo e botão de luta sobem, explicação desce para "Como cada atributo luta") ---
{const _u=arUI;arUI=function(){_u.apply(this,arguments);try{const p=$("arPanel");if(!p||p.hidden||!cfg||cfg.blank)return;
  const a=arSt(),n=a.fl,bd=twBand(n),mk=a.mk||{};const hd=p.querySelector(".arhd");if(!hd)return;
  let nextK=0;if(!a.top){let k=Math.ceil(n/10)*10;if(k<n)k+=10;for(;k<=TW_MAX&&mk[k];k+=10);if(k<=TW_MAX)nextK=k;}else{let k=Math.max(150,Math.ceil(n/50)*50);for(;mk[k];k+=50);nextK=k;}
  const sm=hd.querySelector(".mono");if(sm&&nextK&&!/🎁/.test(sm.textContent))sm.textContent+=" · 🎁 andar "+nextK;
  // cena
  const hero=twEl("div","twhero"+(n>TW_MAX?" inf":""));hero.style.setProperty("--rk",bd[3]);
  const ht=twEl("div","twht");const lit=Object.keys(mk).filter(k=>+k%10===0&&+k<=TW_MAX).length;
  ht.append(twEl("span","twseal","RANK "+bd[1]),twEl("b","twband",n>TW_MAX?"Andares do Infinito":bd[2]));
  const fl=twEl("div","twfl");fl.append(twEl("span","twnum",String(n)),twEl("span","twof",n<=TW_MAX?"/ "+TW_MAX:"∞"));ht.append(fl);
  const g10=Math.ceil(n/10)*10;ht.append(twEl("span","twsub",n>TW_MAX?"Além do topo. Só você e o Véu.":n%10===0?"Andar do Guardião":n%5===0?"Andar de Elite · prêmio dobrado":"Guardião no andar "+g10));
  const bar=p.querySelector(".twbar");const gl=twEl("div","twgl");gl.append(twEl("span",null,"Guardiões "+lit+"/10"));if(bar)gl.append(bar);ht.append(gl);
  const tw=twEl("div","twtower");tw.innerHTML=twTowerSvg(n,a.best,bd[3]);hero.append(twEl("div","twfog"),ht,tw);hd.after(hero);
  // escada do decênio
  const d0=Math.floor((Math.min(n,TW_MAX+9)-1)/10)*10;const stp=twEl("div","twsteps");stp.setAttribute("role","img");
  stp.setAttribute("aria-label","Andares "+(d0+1)+" a "+(d0+10)+": "+Math.max(0,Math.min(10,Math.max(a.best,n-1)-d0))+" vencidos");
  for(let i=1;i<=10;i++){const f=d0+i;const s=twEl("span","twst"+(f<n||f<=a.best?" done":"")+(f===n?" cur":"")+(i===10?" guard":i===5?" elite":""));
    s.append(twEl("b",null,String(f)),twEl("i",null,i===10&&(f<=TW_MAX||f%50===0)?(mk[f]?"🏆":"👑"):i===10||i===5?"⚔️":f<n||f<=a.best?"✓":""));stp.append(s);}
  hero.after(stp);
  // explicação longa vai para dentro do "Como cada atributo luta"
  const how=p.querySelector(".arhow");for(const d of p.querySelectorAll(":scope>.sm.muted"))if(/^Batalha por turnos/.test(d.textContent)&&how){d.classList.add("twhowtx");how.querySelector("summary").after(d);}
  // inimigo, fôlego e botão logo abaixo da escada
  const nx=p.querySelector(".arnext"),st=p.querySelector(".arstats"),fo=p.querySelector(".arfol"),go=$("arGo");
  let at=stp;for(const e of [nx,fo,go]){if(e&&e.parentNode===p){at.after(e);at=e;}}
  let w=go&&go.nextElementSibling;while(w&&w.classList&&(w.classList.contains("arwarn")||w.classList.contains("arok")||(w.classList.contains("muted")&&/fôlego|tarefa feita hoje/i.test(w.textContent)))){const nw=w.nextElementSibling;at.after(w);at=w;w=nw;}
  // tesouro do próximo Guardião (com a linha "Próximo marco" que já existia)
  const nm=p.querySelector(".twnext");
  if(nextK){const pr=twPrize(nextK,a);if(nm)pr.append(nm);at.after(pr);at=pr;}else if(nm){nm.classList.add("twtop");at.after(nm);at=nm;}
  if(st){st.classList.add("twme");at.after(st);at=st;}
  at.after(twVault());
  if(nx){nx.classList.toggle("twguard",!!arFoe(n).guard);}}catch(e){}};}
// --- luta: abertura do Guardião/Elite e o prêmio em jogo (camada sem toque: nunca bloqueia os botões) ---
{const _o=arOpen;arOpen=function(){_o.apply(this,arguments);try{const B=arB_;const m=$("arModal");if(!B||!m)return;const f=B.foe,n=f.n,mk=arSt().mk||{};const c=m.querySelector(".arcard");if(!c)return;
  m.style.setProperty("--rk",twBand(n)[3]);
  const say=c.querySelector(".arsay");
  if(f.guard&&TW_RL[n]&&!mk[n]){const pz=twEl("div","twfight");pz.innerHTML=twRelicSvg(n,true);pz.append(twEl("span",null,"Se vencer: relíquia « "+TW_RL[n][0]+" »"+(twItemsOf(n).length>1?" + "+(twItemsOf(n).length-1)+" prêmio"+(twItemsOf(n).length>2?"s":""):"")+". Só existe aqui."));if(say)say.after(pz);else c.append(pz);}
  if(f.guard||f.mini){const it=twEl("div","twintro"+(f.guard?" g":""));it.setAttribute("aria-hidden","true");
    it.append(twEl("span","twik",n===TW_MAX?"O FIM DA TORRE":f.guard?"GUARDIÃO DO ANDAR "+n:"ELITE DO ANDAR "+n),twEl("b",null,f.b[0]),twEl("i",null,"“"+(f.b[5]||"")+"”"));
    c.append(it);setTimeout(()=>{try{it.remove();}catch(e){}},arRM()?900:2600);}}catch(e){}};}
// --- vitória sobre o Guardião: a relíquia aparece na própria tela do resultado ---
{const _e=arEnd;arEnd=function(win){const B=arB_;const n=B&&B.foe?B.foe.n:0;const had=!!(arSt().mk||{})[n];const r=_e.apply(this,arguments);
  try{if(win&&n&&!had&&(arSt().mk||{})[n]&&TW_RL[n]){const m=$("arModal");const res=m&&m.querySelector(".arres");if(res){const rv=twEl("div","twreveal");const rl=TW_RL[n],rar=twRar(rl[2]);rv.style.setProperty("--rc",rar[1]);
    const art=twEl("span","twra");art.innerHTML=twRelicSvg(n,true,"twglow");rv.append(art);const tx=twEl("div","twrt");tx.append(twEl("small",null,"RELÍQUIA OBTIDA · "+rar[0].toUpperCase()),twEl("b",null,rl[0]),twEl("span",null,"“"+rl[3]+"”"));
    const its=twItemsOf(n).filter(x=>x[0]!=="r").map(x=>({t:"título",f:"moldura",b:"fundo do cartão",p:"pose"}[x[0]]+" « "+x[1]+" »"));if(its.length)tx.append(twEl("span","sm muted","+ "+its.join(" · ")));rv.append(tx);
    const h=res.querySelector("b");if(h)h.after(rv);else res.prepend(rv);try{haptic([20,60,20,60,40]);}catch(e){}}}}catch(e){}return r;};}
// --- Coleção do baú: moldura da Torre bloqueada dizia "aos torre itens"; agora diz o andar ---
if(typeof bxColUI==="function"){const _c=bxColUI;bxColUI=function(){_c.apply(this,arguments);try{const bs=document.querySelectorAll("#bxCol .bxgrid .bxf");const own=bxSt().frames;
  BX_FR.forEach((f,i)=>{if(f[5]!=="torre"||own.includes(f[0])||!bs[i])return;let k=0;for(const n in TW_MK){const m=TW_MK[n];if(m[3]===f[0]||m[5]===f[0])k=n;}
    const s=bs[i].querySelector(".bxfr");if(s)s.textContent="🗼 andar "+k;bs[i].setAttribute("aria-label","Moldura bloqueada, só na Torre do Véu, andar "+k);});}catch(e){}};}
// gancho de teste (como o arQA): vence a luta aberta sem depender do d20
try{window.twQA={win:()=>{if(arB_){arB_.fh=0;arEnd(true);}},relics:()=>Object.keys(TW_RL).map(Number).filter(n=>twMkObj()[n]),poses:()=>{twPoseSync();return typeof HR_POSE!=="undefined"?HR_POSE.filter(x=>Object.values(TW_POSE).includes(x)):[];},fx:()=>twPoseFx(),bgs:()=>typeof HR_BG!=="undefined"?HR_BG.filter(b=>/^tw_b_/.test(b[0])).map(b=>b[0]):[]};}catch(e){}
// --- poses da Torre (andares 30, 50, 70, 90 e 100): entram na lista do botão ✨ Pose da ficha só para quem venceu o Guardião.
// Quando sai uma pose da Torre, o balão ganha a cor do rank e um anel de energia passa pelo avatar (só transform/opacity).
function twPoseSync(){try{if(typeof HR_POSE==="undefined"||!Array.isArray(HR_POSE))return;const mk=twMkObj();for(const n in TW_POSE)if(mk[n]&&!HR_POSE.includes(TW_POSE[n]))HR_POSE.push(TW_POSE[n]);}catch(e){}}
{const _r=render;render=function(){twPoseSync();return _r.apply(this,arguments);};}
function twPoseFx(){const w=$("heroAv");const s=w&&w.querySelector(".hrsay");if(!s||s.dataset.tw)return false;const tx=s.textContent;let n=0;for(const k in TW_POSE)if(TW_POSE[k]===tx)n=+k;if(!n)return false;
  s.dataset.tw="1";s.classList.add("twpose");const rk=twBand(Math.min(n,TW_MAX))[3];s.style.setProperty("--rk",rk);
  const ring=twEl("span","twring");ring.setAttribute("aria-hidden","true");ring.style.setProperty("--rk",rk);w.append(ring);setTimeout(()=>{try{ring.remove();}catch(e){}},1300);return true;}
if(typeof hrPose==="function"){const _p=hrPose;hrPose=function(){twPoseSync();const r=_p.apply(this,arguments);try{if(!twPoseFx())setTimeout(()=>{try{twPoseFx();}catch(e){}},500);}catch(e){}return r;};}
// a pose em si roda no hrPoseGo (depois de rolar até o avatar): o efeito da Torre vem logo atrás, sem esperar
if(typeof hrPoseGo==="function"){const _g=hrPoseGo;hrPoseGo=function(){const r=_g.apply(this,arguments);try{twPoseFx();}catch(e){}return r;};}
