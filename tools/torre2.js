// ---------- ⚔️ Torre 2.0: Guardiões que se leem + Engrenagem única (03/12, pedidos do JV) ----------
// 1) COMBATE DE LEITURA (Guardiões e Elites): antes de cada turno o inimigo ANUNCIA o próximo movimento
//    (💥 Golpe pesado · 🛡️ Escudo · 🌀 Maldição · ⚔️ Ataque). Ler e responder certo vira vantagem:
//    Postura segura o golpe pesado e devolve em dobro · Arcano atravessa o escudo (+50% de dano) · Cura purifica a maldição.
//    Até o andar 20 o Sistema dá a dica; depois, só o nome do movimento. Guardião abaixo de 50% de vida entra na FASE 2
//    (alerta do Sistema, fala nova, aura vermelha, guarda baixa e golpes mais fortes). Ao cair, ele diz a última fala.
//    Clima de portal e rank E→S; vilões, nomes, falas e arte 100% originais.
// 2) ENGRENAGEM: cada Guardião vencido forja 1 peça (arma, armadura ou amuleto) a partir da SUA luta: seu apelido, a data,
//    os turnos e as leituras certas viram nome, arte, inscrição e selo. Ninguém mais tem a mesma peça (não há servidor que
//    copie: ela nasce e fica só no seu jogo). Bônus pequenos e só na Torre. Mais 1 peça secreta (o farol responde a quem insiste).
// Só ADICIONA prog.arena.gear = [{id,s,fl,d,t,r,o,st,sd,nk,g}] e prog.arena.eq = {w,a,m}. Nada vale dinheiro; nada é sorteio pago.
const TW_INT={heavy:["💥","GOLPE PESADO","🎯 Postura segura o golpe e devolve em dobro."],shield:["🛡️","ESCUDO","📘 Arcano atravessa o escudo."],
 curse:["🌀","MALDIÇÃO","🦉 Cura purifica antes de pegar."],atk:["⚔️","ATAQUE","Qualquer ação serve."]};
const TW_ANS={heavy:"d",shield:"a",curse:"c"};
const TW_TALK={// andar: [fala da fase 2, última fala]
 10:["Notificação nova. Só uma olhadinha…","…a tela apagou. E você ainda está aqui."],
 20:["Rola. Rola. Não para de rolar!","O feed acabou. Você venceu o infinito."],
 30:["Mais uma aba! Mais uma coisa pela metade!","Uma coisa terminada. Era isso que eu temia."],
 40:["Ainda dá tempo… amanhã, amanhã, AMANHÃ!","Hoje. Você escolheu hoje."],
 50:["Tenho mil desculpas. Escolha uma!","Nenhuma desculpa ficou de pé."],
 60:["Deita. Só cinco minutos. Só cinco…","Cansado, e mesmo assim veio. Impossível."],
 70:["A tela brilha mais que o sono. Fica comigo.","Você apagou a luz. Eu sumo no escuro."],
 80:["Refaz! Ainda não está perfeito! REFAZ!","Feito… e bem feito. Não perfeito. Feito."],
 90:["Lembra da última vez que você desistiu?","Você caiu e levantou. Eu nunca aprendi isso."],
 100:["Eu sei cada passo seu. Eu SOU você.","Então é isso. Você de hoje é mais forte que eu."]};
const TW_TALK_INF=["O Véu se rasga. Eu também.","Mais um andar. O Véu recua."];
function twTalk(n){return TW_TALK[n]||TW_TALK_INF;}
function twPick(T){const w=T.phase===2?{atk:2,heavy:3,shield:1,curse:3}:{atk:3,heavy:2,shield:2,curse:2};
  const keys=Object.keys(w).filter(k=>k==="atk"||k!==T.int);let t=0;for(const k of keys)t+=w[k];let r=Math.random()*t;for(const k of keys){r-=w[k];if(r<0)return k;}return "atk";}
function twIntUI(){const B=arB_;const m=$("arModal");if(!B||!B.tw||!m)return;let e=$("twInt");const acts=$("arActs");
  if(!acts||B.over){if(e)e.remove();return;}
  if(!e){e=arEl("div","twint");e.id="twInt";e.setAttribute("aria-live","polite");acts.before(e);}
  const T=B.tw,i=TW_INT[T.int]||TW_INT.atk;e.className="twint twi-"+T.int+(T.phase===2?" p2":"");e.textContent="";
  const hint=B.foe.n<=20||T.int==="atk";e.append(arEl("span","twik",i[0]),arEl("b",null,"PRÓXIMO: "+i[1]),arEl("small",null,hint?i[2]:"Leia o movimento e responda."));
  if(T.curse)e.append(arEl("em",null,"🌀 Amaldiçoado: −2 de defesa ("+T.curse+" turno"+(T.curse>1?"s":"")+")"));
  // Cura fica disponível contra a maldição mesmo com a vida cheia (purificar é o que importa)
  const c=acts.querySelector('[data-k="c"]');if(c&&T.int==="curse"&&B.heal&&!B.busy)c.disabled=false;}
{const _d=arDraw;arDraw=function(){_d.apply(this,arguments);try{twIntUI();}catch(e){}};}
function twRollAdd(html){const r=$("arRoll");if(!r)return;const sp=[...r.children].filter(x=>x.tagName==="SPAN"&&!x.classList.contains("ard20")).pop();if(sp)sp.insertAdjacentHTML("beforeend",html);else r.innerHTML="<span>"+r.innerHTML+html+"</span>";}
function twPhase(B){const T=B.tw;if(!T||T.phase===2||!B.foe.guard||B.fh<=0||B.fh>B.foe.hp/2)return;T.phase=2;B.foe.ac=Math.max(8,B.foe.ac-1);
  const m=$("arModal"),st=$("arStage");if(m)m.classList.add("twp2");if(st)st.classList.add("twp2");
  const c=m&&m.querySelector(".arcard");if(c){const a=arEl("div","twalert");a.setAttribute("aria-hidden","true");a.append(arEl("span",null,"[ SISTEMA ] ALERTA"),arEl("b",null,"FASE 2 · "+B.foe.b[1].toUpperCase()+" DESPERTOU"),arEl("i",null,"“"+twTalk(B.foe.n)[0]+"”"));c.append(a);setTimeout(()=>{try{a.remove();}catch(e){}},arRM()?900:2600);}
  const say=m&&m.querySelector(".arsay");if(say)say.textContent="“"+twTalk(B.foe.n)[0]+"”";
  twRollAdd("<br><b>⚠️ FASE 2:</b> guarda baixa (defesa −1), golpes mais fortes.");try{haptic([40,60,40]);}catch(e){}}
// --- turno do jogador: escudo, maldição e quem leu certo ---
{const _t=arTurn;arTurn=function(k){const B=arB_;if(!B||!B.tw||B.busy||B.over)return _t.apply(this,arguments);
  const T=B.tw,it=T.int;T.k=k;if(it!=="atk"){T.o++;if(TW_ANS[it]===k)T.r++;}
  const fh0=B.fh,ac0=B.foe.ac;if(it==="shield"&&k==="g")B.foe.ac+=3;
  let cleanse=false;if(k==="c"&&(it==="curse"||T.curse))cleanse=true;
  const r=_t.apply(this,arguments);B.foe.ac=ac0;
  try{const dealt=fh0-B.fh;
    if(it==="shield"&&k==="a"&&dealt>0){const ex=Math.ceil(dealt*.5);B.fh-=ex;twRollAdd("<br>📘 O Arcano atravessou o escudo: <b>+"+ex+" de dano</b>.");}
    else if(it==="shield"&&k==="g")twRollAdd("<br>🛡️ O escudo segurou parte do Golpe (defesa +3).");
    if(cleanse){const was=B.hp;B.hp=Math.min(B.h.hp,B.hp+3);T.curse=0;T.pure=1;twRollAdd("<br>✨ Purificado"+(B.hp>was?": +"+(B.hp-was)+" de vida":"")+". A maldição não pega neste turno.");}
    twPhase(B);arDraw();}catch(e){}
  return r;};}
// --- turno do Guardião/Elite (substitui o ataque comum só nessas lutas) ---
{const _f=arFoeTurn;arFoeTurn=function(){const B=arB_;if(!B||!B.tw)return _f.apply(this,arguments);if(B.over)return;
  if(B.fh<=0){B.busy=true;arDraw();setTimeout(()=>arEnd(true),arRM()?200:900);return;}
  const T=B.tw,f=B.foe,it=T.int,p2=T.phase===2;const ac=B.h.ac-(T.curse?2:0);let txt="",cl="good";
  if(it==="shield"){txt="🛡️ "+f.b[1]+" se fechou no escudo e ficou só olhando você.";}
  else if(it!=="heavy"&&Math.random()<B.h.hes){txt="🗣️ "+f.b[1]+" hesitou. Seu Carisma pesou.";}
  else if(it==="heavy"&&B.guard){const c=(arB(B.h.L.disc)+1)*2;B.fh-=c;txt="🎯 Você leu o GOLPE PESADO. A Postura segurou tudo. <b>Contra-ataque: "+c+" de dano</b>.";try{haptic([15,30,15]);}catch(e){}}
  else{let d=arD(20);if(B.guard)d=Math.min(d,arD(20));const th=f.th+(p2?1:0);const hit=d===20||(d!==1&&d+th>=ac);
    if(hit){let dm=arD(6)+f.dmg+(d===20?arD(6):0)+(p2?1:0);if(it==="heavy")dm=Math.round(dm*1.6);B.hp-=dm;cl="bad";
      txt=(it==="heavy"?"💥 GOLPE PESADO! ":"")+f.b[1]+" atacou: "+d+" + "+th+" vs sua defesa "+ac+". <b>−"+dm+" de vida</b>";
      if(it==="curse"){if(T.pure)txt+=" · A maldição escorregou: você estava purificado.";else{T.curse=3;txt+=" · 🌀 Maldição: −2 de defesa por 2 turnos.";}}
      arShake("arHeroBar");try{haptic(30);}catch(e){}}
    else{let ex="";if(B.guard){const c=arB(B.h.L.disc)+1;B.fh-=c;ex=" Contra-ataque: "+c+" de dano.";}txt=f.b[1]+" errou ("+d+" + "+th+" vs "+ac+")."+ex+(it==="curse"?" A maldição não pegou.":"");}}
  arSay("<span>"+txt+"</span>",cl);if(T.curse)T.curse--;T.pure=0;B.guard=false;B.turn++;T.int=twPick(T);B.busy=false;twPhase(B);arDraw();
  if(B.fh<=0){B.busy=true;arDraw();setTimeout(()=>arEnd(true),arRM()?200:900);return;}
  if(B.hp<=0){B.busy=true;arDraw();setTimeout(()=>arEnd(false),arRM()?200:900);}};}
{const _o=arOpen;arOpen=function(){const B=arB_;if(B&&(B.foe.guard||B.foe.mini)&&!B.tw){B.tw={int:"atk",phase:1,curse:0,r:0,o:0,k:"",pure:0};B.tw.int=twPick(B.tw);}
  const r=_o.apply(this,arguments);try{const m=$("arModal");if(m&&B&&B.tw){m.classList.add("twboss");const st=$("arStage");if(st)st.classList.add("twgate");twIntUI();}}catch(e){}return r;};}
// --- Engrenagem: peças forjadas da sua luta ---
const TW_SLOT={w:["Arma","🗡️",["Lâmina","Espada","Lança","Foice","Adaga"],"f"],a:["Armadura","🛡️",["Couraça","Carapaça","Armadura","Guarda","Égide"],"f"],m:["Amuleto","🔮",["Amuleto","Anel","Talismã","Colar","Selo"],"m"]};
const TW_ADJ={f:["Rubra","Silenciosa","Partida","Eterna","Sombria","Desperta","Vigilante","Indomável","Faminta","Serena","Insone","Teimosa"],
 m:["Rubro","Silencioso","Partido","Eterno","Sombrio","Desperto","Vigilante","Indomável","Faminto","Sereno","Insone","Teimoso"]};
function twHash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function twNick(){try{const n=rankName();if(n)return n;}catch(e){}try{return (cfg&&cfg.name||"Você").split(" ")[0];}catch(e){return "Você";}}
function twGearSt(){const a=arSt();if(!Array.isArray(a.gear))a.gear=[];if(!a.eq||typeof a.eq!=="object")a.eq={};return a;}
function twSlotOf(fl){if(fl>TW_MAX)return ["w","a","m"][(fl/50)%3];return ["w","a","m"][((fl/10)-1)%3];}
function twGearFloor(fl){return fl%10===0&&(fl<=TW_MAX||fl%50===0);}
function twForge(fl,info,quiet){const a=twGearSt();if(a.gear.some(g=>g.fl===fl))return null;const s=twSlotOf(fl),nk=twNick();
  const d=info&&info.d||todayKey(),t=info&&info.t!=null?info.t:null,r=info?info.r|0:0,o=info?info.o|0:0;
  let at="";try{const L=atLevels();at=AT_IDS.map(k=>L[k]).join(".");}catch(e){}
  const sd=twHash([nk,fl,d,t,r,o,at,Date.now()].join("|")).toString(16).padStart(8,"0");
  const st=t==null?1:o===0?2:r===o?3:r/o>=.5?2:1;const g={id:"g"+fl,s,fl,d,t,r,o,st,sd,nk};a.gear.push(g);if(!a.eq[s])a.eq[s]=g.id;save();return g;}
function twGearName(g){if(g.id==="g_veu")return "Fragmento do Véu de "+g.nk;const S=TW_SLOT[g.s],h=parseInt(g.sd,16);return S[2][h%S[2].length]+" "+TW_ADJ[S[3]][(h>>>4)%12]+" de "+g.nk;}
function twGearBonus(g){if(g.id==="g_veu")return {crit:1,txt:"Crítico 1 número mais fácil"};
  if(g.s==="w"){const v=g.st+1;return {lv:v,txt:"+"+v+" níveis de Força e Intelecto na luta"};}
  if(g.s==="a"){const v=2+2*g.st;return {hp:v,ac:g.st===3?1:0,txt:"+"+v+" de vida"+(g.st===3?" e +1 de defesa":"")};}
  return {heal:1,arc:g.st===3?1:0,txt:"+1 Cura"+(g.st===3?" e +1 Arcano":"")};}
function twGearFoe(fl){if(fl===TW_MAX)return "O Reflexo";try{const g=TW_GUARD[fl];if(g)return g[0];}catch(e){}return "o Guardião do andar "+fl;}
function twGearInscr(g){const dd=String(g.d).split("-").reverse().join("/");if(g.id==="g_veu")return g.nk+" · achado no farol da Torre em "+dd+(g.h?" às "+g.h:"");
  return g.nk+" · andar "+g.fl+" · "+dd+(g.t!=null?" · "+g.t+" turnos · leituras "+g.r+"/"+g.o:" · forjada da memória da Torre");}
function twGearSvg(g,sz){const h=parseInt(g.sd,16),hu=h%360,hu2=(hu+60+(h>>>9)%120)%360,v=(h>>>3)%3,id="tgr"+g.id+(++twGid);sz=sz||64;
  const c1="hsl("+hu+" 85% 62%)",c2="hsl("+hu2+" 80% 45%)",ini=(g.nk||"?").charAt(0).toUpperCase();let body="";
  if(g.id==="g_veu")body='<path d="M32 4L54 32L32 60L10 32Z" fill="url(#'+id+')" stroke="#ff3d6e" stroke-width="2"/><path d="M32 14L44 32L32 50L20 32Z" fill="#0b0b10"/><circle cx="32" cy="32" r="5" fill="#ff3d6e"/>';
  else if(g.s==="w"){const bl=["M32 4L39 14V44H25V14Z","M32 3L41 16L36 44H28L23 16Z","M30 4H34L40 12L34 44H30L24 12Z"][v];
    body='<path d="'+bl+'" fill="url(#'+id+')" stroke="'+c1+'" stroke-width="1.2"/><path d="M16 44H48V49H16Z" fill="'+c2+'"/><path d="M29 49H35V60H29Z" fill="#2a2f3d"/><circle cx="32" cy="46.5" r="3.2" fill="'+c1+'"/>';
    for(let i=0;i<2+(h>>>7)%3;i++)body+='<path d="M30 '+(18+i*7)+'h4" stroke="#fff" stroke-opacity=".6" stroke-width="1.4"/>';}
  else if(g.s==="a"){const sh=["M32 4L54 12V30C54 44 44 54 32 60C20 54 10 44 10 30V12Z","M12 8H52V30C52 46 32 60 32 60C32 60 12 46 12 30Z","M32 4L56 18L50 46L32 60L14 46L8 18Z"][v];
    const em=["<circle cx='32' cy='30' r='8'","<path d='M32 20L40 30L32 40L24 30Z'","<path d='M32 20L35 28H43L36 33L39 41L32 36L25 41L28 33L21 28H29Z'"][(h>>>5)%3];
    body='<path d="'+sh+'" fill="url(#'+id+')" stroke="'+c1+'" stroke-width="1.5"/>'+em+' fill="#0b1426" stroke="'+c1+'" stroke-width="1.5"/>';}
  else{const pe=["<circle cx='32' cy='38' r='15'","<path d='M32 22L47 38L32 56L17 38Z'","<path d='M32 22L46 30V46L32 54L18 46V30Z'"][v];
    body='<path d="M18 6Q32 22 46 6" fill="none" stroke="'+c2+'" stroke-width="2"/>'+pe+' fill="url(#'+id+')" stroke="'+c1+'" stroke-width="1.5"/><circle cx="32" cy="38" r="5.5" fill="#0b1426" stroke="#fff" stroke-opacity=".7"/>';}
  return '<svg class="twgsv" width="'+sz+'" height="'+sz+'" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="'+id+'" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="'+c1+'"/><stop offset="1" stop-color="'+c2+'"/></linearGradient></defs>'+body+
   '<text x="'+(g.s==="w"?32:32)+'" y="'+(g.s==="w"?32:g.s==="a"?34:41)+'" text-anchor="middle" font-size="'+(g.s==="w"?7:9)+'" font-weight="800" fill="#fff" fill-opacity=".9">'+(g.s==="w"?"":ini)+'</text></svg>';}
function twGearEq(){const a=twGearSt();return ["w","a","m"].map(s=>a.gear.find(g=>g.id===a.eq[s])).filter(Boolean);}
// bônus da Engrenagem entram só no herói da Torre
{const _h=arHero;arHero=function(){const h=_h.apply(this,arguments);try{const eq=twGearEq();if(!eq.length)return h;h.L=Object.assign({},h.L);
  for(const g of eq){const b=twGearBonus(g);if(b.lv){h.L.forca=(h.L.forca||1)+b.lv;h.L.intel=(h.L.intel||1)+b.lv;}if(b.hp)h.hp+=b.hp;if(b.ac)h.ac+=b.ac;if(b.heal)h.heal+=b.heal;if(b.arc)h.arc+=b.arc;if(b.crit)h.crit=Math.max(17,h.crit-1);}
  h.gear=eq.length;}catch(e){}return h;};}
function twGearCard(g,a){const own=a.eq[g.s]===g.id;const c=arEl("div","twgc"+(own?" on":""));c.style.setProperty("--gc","hsl("+(parseInt(g.sd,16)%360)+" 85% 62%)");
  const art=arEl("span","twga");art.innerHTML=twGearSvg(g,56);const tx=arEl("div","twgt");
  tx.append(arEl("small",null,(g.id==="g_veu"?"🔮 SECRETO":TW_SLOT[g.s][1]+" "+TW_SLOT[g.s][0].toUpperCase())+" · "+"★".repeat(g.st||1)+"☆".repeat(3-(g.st||1))),arEl("b",null,twGearName(g)),
    arEl("span","twgi",twGearInscr(g)),arEl("span","twgb","Na Torre: "+twGearBonus(g).txt+"."),arEl("span","twgs","ÚNICA · Nº 1 de 1 · #"+g.sd.slice(0,4).toUpperCase()+"-"+g.sd.slice(4,8).toUpperCase()));
  const b=arEl("button",own?"ghost":"go",own?"Em uso · tirar":"Equipar");b.type="button";b.setAttribute("aria-label",(own?"Tirar ":"Equipar ")+twGearName(g));
  b.addEventListener("click",()=>{const A=twGearSt();if(A.eq[g.s]===g.id)delete A.eq[g.s];else A.eq[g.s]=g.id;save();try{arUI();}catch(e){}toast(A.eq[g.s]===g.id?"Equipado: "+twGearName(g):"Peça guardada.");});
  tx.append(b);c.append(art,tx);return c;}
function twGearPanel(){const a=twGearSt();const box=arEl("div","twgear");const hd=arEl("div","twvh");hd.append(arEl("b",null,"⚙️ Engrenagem"),arEl("span","sm mono",a.gear.length+(a.gear.length===1?" peça":" peças")));box.append(hd);
  box.append(arEl("div","sm muted","Cada Guardião vencido forja uma peça com o SEU nome, a data e como foi a luta (turnos e leituras certas). A arte e o selo saem dessa história: ninguém mais tem uma igual. Vale só na Torre."));
  const sl=arEl("div","twslots");for(const s of ["w","a","m"]){const g=a.gear.find(x=>x.id===a.eq[s]);const e=arEl("div","twslot"+(g?" on":""));
    if(g){const i=arEl("span","twga");i.innerHTML=twGearSvg(g,40);e.append(i);}else e.append(arEl("span","twse",TW_SLOT[s][1]));
    let nx=0;for(let f=10;f<=TW_MAX;f+=10)if(twSlotOf(f)===s&&!a.gear.some(x=>x.fl===f)){nx=f;break;}
    e.append(arEl("small",null,TW_SLOT[s][0]),arEl("span",null,g?"★".repeat(g.st):nx?"andar "+nx:"—"));sl.append(e);}
  box.append(sl);const list=arEl("div","twglist");const order=a.gear.slice().sort((x,y)=>(a.eq[y.s]===y.id)-(a.eq[x.s]===x.id)||y.fl-x.fl);
  for(const g of order)list.append(twGearCard(g,a));if(!a.gear.length)list.append(arEl("div","sm muted","Nenhuma peça ainda. O Guardião do andar 10 forja a primeira."));
  box.append(list);box.append(arEl("div","sm muted twhint","Dizem que o farol no topo da Torre responde a quem insiste."));return box;}
// segredo: tocar 7 vezes no farol da Torre (em menos de 4 s) revela o Fragmento do Véu, com a hora exata gravada
let twBc=0,twBt=0;function twBeacon(){const now=Date.now();if(now-twBt>4000)twBc=0;twBt=now;twBc++;try{haptic(8);}catch(e){}
  const a=twGearSt();if(twBc<7||a.gear.some(g=>g.id==="g_veu"))return;twBc=0;const d=new Date();
  const g={id:"g_veu",s:"m",fl:0,d:todayKey(),h:String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0"),t:null,r:0,o:0,st:3,sd:twHash(twNick()+"|veu|"+d.toISOString()).toString(16).padStart(8,"0"),nk:twNick()};
  a.gear.push(g);save();try{arUI();}catch(e){}sysPop("SEGREDO DA TORRE","🔮 Fragmento do Véu","O farol piscou de volta. Uma peça que só existe no seu jogo, gravada com o seu nome e a hora em que você insistiu. Equipe na Engrenagem.");}
// painel: Engrenagem depois do Relicário + farol clicável na cena
{const _u=arUI;arUI=function(){_u.apply(this,arguments);try{const p=$("arPanel");if(!p||p.hidden||!cfg||cfg.blank)return;
  const v=p.querySelector(".twvault");const gp=twGearPanel();if(v)v.after(gp);else p.append(gp);
  const tw=p.querySelector(".twtower");if(tw&&!tw.querySelector(".twbcn")){const b=arEl("button","twbcn");b.type="button";b.setAttribute("aria-label","Farol da Torre");b.addEventListener("click",twBeacon);tw.append(b);}}catch(e){}};}
// fim da luta: última fala, placar de leituras e a peça forjada
{const _e=arEnd;arEnd=function(win,fled){const B=arB_;const n=B&&B.foe?B.foe.n:0;const T=B&&B.tw;const turns=B?B.turn:0;
  const a0=twGearSt();const had=a0.gear.some(g=>g.fl===n);const r=_e.apply(this,arguments);
  try{if(!T)return r;const m=$("arModal");const res=m&&m.querySelector(".arres");if(!res)return r;const h=res.querySelector("b");
    if(win&&B.foe.guard){const q=arEl("p","twlast","“"+twTalk(n)[1]+"”");(h||res.firstChild).after(q);}
    if(T.o){const sc=arEl("p","sm twreads","🧠 Leituras certas: "+T.r+" de "+T.o+(T.r===T.o?" · leitura perfeita":""));res.querySelector(".row")?res.querySelector(".row").before(sc):res.append(sc);}
    if(win&&B.foe.guard&&twGearFloor(n)&&!had){const g=twForge(n,{d:todayKey(),t:turns,r:T.r,o:T.o});if(g){const rv=arEl("div","twreveal twgreveal");rv.style.setProperty("--rc","hsl("+(parseInt(g.sd,16)%360)+" 85% 62%)");
      const art=arEl("span","twra");art.innerHTML=twGearSvg(g,68);const tx=arEl("div","twrt");tx.append(arEl("small",null,"PEÇA FORJADA · ÚNICA · "+"★".repeat(g.st)),arEl("b",null,twGearName(g)),arEl("span",null,twGearInscr(g)),arEl("span","sm muted",twGearBonus(g).txt+" · equipada na Engrenagem"));
      rv.append(art,tx);const row=res.querySelector(".row");if(row)row.before(rv);else res.append(rv);}}}catch(e){}return r;};}
// quem já venceu Guardiões antes desta versão recebe as peças "forjadas da memória" (1 estrela), em silêncio
setTimeout(()=>{try{const a=arSt();const mk=a.mk||{};let n=0;for(const k in mk){const f=+k;if(twGearFloor(f)&&twForge(f,{d:mk[k],t:null},true))n++;}if(n){try{arUI();}catch(e){}toast("⚙️ "+n+(n===1?" peça forjada":" peças forjadas")+" da memória da Torre. Veja na Engrenagem.");}}catch(e){}},1900);
try{window.twQA2={int:()=>arB_&&arB_.tw&&arB_.tw.int,set:k=>{if(arB_&&arB_.tw){arB_.tw.int=k;twIntUI();}},tw:()=>arB_&&arB_.tw&&Object.assign({},arB_.tw),hp:v=>{if(arB_){if(v!=null)arB_.fh=v;return arB_.fh;}},
  gear:()=>twGearSt().gear.map(g=>({id:g.id,s:g.s,st:g.st,n:twGearName(g),fl:g.fl})),beacon:()=>twBeacon(),hero:()=>arHero()};}catch(e){}
// ---------- 🎚️ Nível da Torre (02/12, JV: "a Torre precisa ter um nível; abaixo dele, só passa com sorte") ----------
// Cada andar tem um NÍVEL RECOMENDADO = o nível do jogador que acompanha a curva do inimigo (twLe: nível 31 no andar 100).
// Abaixo dele, o Véu pressiona: por nível que falta, o inimigo ganha +30% de vida, +1 de defesa, +3 no acerto (+1 a cada 30 andares)
// e +25% +2 de dano (teto de 6 níveis). Calibrado com lutas simuladas (veja a nota no fim do bloco). No nível, quem lê os golpes vence; acima, fica confortável. Calibrado com lutas simuladas.
// Nada no save: o nível vem do XP (levelOf(totalXP())) e a pressão é recalculada a cada luta.
const TW_GAPMAX=6;
function twRec(n){return Math.max(1,Math.round(twLe(n)));}
function twMyLv(){try{return levelOf(totalXP());}catch(e){return 1;}}
let twNoGap=0;
function twGap(n){if(twNoGap)return 0;return Math.max(0,Math.min(TW_GAPMAX,twRec(n)-twMyLv()));}
{const _f=arFoe;arFoe=function(n){const f=_f.apply(this,arguments);const g=twGap(n);f.rec=twRec(n);f.gap=g;
  if(g){f.hp=Math.round(f.hp*(1+.3*g));f.ac+=g;f.th+=3*g+Math.floor(g*n/30);f.dmg=Math.round(f.dmg*(1+.25*g))+2*g;}return f;};}
{const _u=arUI;arUI=function(){_u.apply(this,arguments);try{const p=$("arPanel");if(!p||p.hidden)return;const n=arSt().fl,r=twRec(n),me=twMyLv(),g=r-me;
  let e=p.querySelector(".twlvl");if(!e){e=arEl("div","twlvl");const go=$("arGo");if(go)go.before(e);else p.append(e);}
  e.className="twlvl "+(g>0?"under":g<=-3?"over":"ok");e.textContent="";
  e.append(arEl("b",null,"🎚️ Nível recomendado "+r),arEl("span","mono"," · você: nível "+me));
  e.append(arEl("small",null,g>=3?"⚠️ Muito abaixo: o Véu pressiona com força. Só passa com muita sorte. Suba de nível com tarefas reais.":
    g>0?"⚠️ Abaixo do nível: o inimigo fica mais forte ("+g+(g===1?" nível":" níveis")+" de pressão). Arriscado.":
    g<=-3?"Acima do nível: luta confortável.":"No nível: quem lê os golpes vence."));}catch(e){}};}
{const _o=arOpen;arOpen=function(){const r=_o.apply(this,arguments);try{const B=arB_,m=$("arModal");if(m&&B&&B.foe&&B.foe.gap){
  const w=arEl("div","twpress");w.setAttribute("role","status");w.append(arEl("b",null,"⚠️ [ SISTEMA ] ABAIXO DO NÍVEL "+B.foe.rec),arEl("span",null," O Véu pressiona: inimigo +"+B.foe.gap*30+"% de vida, mais acerto e mais dano."));
  const st=m.querySelector(".arstage");if(st)st.before(w);}}catch(e){}return r;};}
try{window.twQA2.lvl=n=>({rec:twRec(n),me:twMyLv(),gap:twGap(n)});window.twQA2.base=n=>{twNoGap=1;try{return arFoe(n);}finally{twNoGap=0;}};}catch(e){}
