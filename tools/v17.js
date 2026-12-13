// ---------- ⚔ Ascension 1.7: a luta no Véu em 3D ----------
// O palco da luta vira um diorama com profundidade: chão de runas inclinado, o Guardião de pé sobre ele, o seu herói em primeiro
// plano, brasas subindo e câmera que balança com o dedo. Cada golpe tem corpo: Golpe avança e corta, Arcano lança um orbe,
// Postura ergue um escudo, Cura sobe faíscas; o inimigo salta na sua direção quando ataca; números de dano flutuam;
// crítico dá tranco de câmera; vitória estilhaça o Guardião. Só transform/opacity; nada disso com "reduzir movimento".
// Não mexe na regra da luta: lê o antes/depois de arTurn/arFoeTurn (vida, acerto, crítico) e só desenha.
const V17_RM=()=>{try{return arRM();}catch(e){return false;}};
function v17El(t,c,x){const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
function v17Scene(){return document.querySelector("#arModal .v17scene");}
function v17Build(){const st=$("arStage");if(!st||st.closest(".v17scene"))return;
  const sc=v17El("div","v17scene");const cam=v17El("div","v17cam");sc.append(cam);
  const fl=v17El("i","v17floor");fl.append(v17El("i","v17rune"),v17El("i","v17rune v17r2"));
  const foe=v17El("div","v17foe");st.replaceWith(sc);foe.append(v17El("i","v17shadow"),st);
  const hero=v17El("div","v17hero");try{hero.innerHTML=avMine(96);}catch(e){hero.textContent="🛡";}
  const em=v17El("i","v17embers");for(let i=0;i<14;i++){const p=v17El("i");p.style.left=(4+Math.random()*92)+"%";p.style.animationDelay=(-Math.random()*4).toFixed(2)+"s";p.style.animationDuration=(3+Math.random()*2.5).toFixed(2)+"s";em.append(p);}
  const fx=v17El("div","v17fx");cam.append(fl,foe,em,hero,fx);
  // câmera: arrastar o dedo inclina a cena (devagar, volta sozinha)
  if(!V17_RM()){let raf=0,tx=0,ty=0;const set=()=>{raf=0;cam.style.setProperty("--rx",(-ty*7).toFixed(2)+"deg");cam.style.setProperty("--ry",(tx*10).toFixed(2)+"deg");};
    const mv=e=>{const r=sc.getBoundingClientRect();tx=Math.max(-1,Math.min(1,((e.clientX-r.left)/r.width-.5)*2));ty=Math.max(-1,Math.min(1,((e.clientY-r.top)/r.height-.5)*2));if(!raf)raf=requestAnimationFrame(set);};
    sc.addEventListener("pointermove",mv,{passive:true});sc.addEventListener("pointerleave",()=>{tx=ty=0;if(!raf)raf=requestAnimationFrame(set);});}
  sc.classList.add("v17in");}
function v17Play(el,cl,ms){if(!el||V17_RM())return;el.classList.remove(cl);void el.offsetWidth;el.classList.add(cl);clearTimeout(el["_"+cl]);el["_"+cl]=setTimeout(()=>el.classList.remove(cl),ms||900);}
function v17Num(txt,cl,where){const sc=v17Scene();if(!sc||V17_RM())return;const fx=sc.querySelector(".v17fx");const n=v17El("b","v17num "+cl+" "+where,txt);fx.append(n);setTimeout(()=>n.remove(),1300);}
function v17Spark(kind){const sc=v17Scene();if(!sc||V17_RM())return;const fx=sc.querySelector(".v17fx");const s=v17El("i","v17"+kind);fx.append(s);setTimeout(()=>s.remove(),1100);}
function v17Rolled(){const r=$("arRoll");return {crit:!!(r&&r.classList.contains("crit")),fail:!!(r&&r.querySelector(".ard20.fail"))};}
function v17Hero(k,dFoe,dHero){const sc=v17Scene();if(!sc)return;const cam=sc.querySelector(".v17cam"),hero=sc.querySelector(".v17hero"),foe=sc.querySelector(".v17foe");const R=v17Rolled();
  if(k==="g"){v17Play(hero,"v17lunge",700);setTimeout(()=>{v17Spark("slash");if(dFoe>0)v17Play(foe,"v17recoil",600);},230);}
  else if(k==="a"){v17Play(hero,"v17cast",700);v17Spark("orb");if(dFoe>0)setTimeout(()=>{v17Spark("burst");v17Play(foe,"v17recoil",600);},520);}
  else if(k==="d"){v17Spark("shield");v17Play(hero,"v17brace",800);}
  else if(k==="c"){v17Spark("heal");if(dHero>0)v17Num("+"+dHero,"heal","onhero");}
  if(k==="g"||k==="a"){const t=k==="a"?560:300;setTimeout(()=>{if(dFoe>0){v17Num((R.crit?"CRÍTICO −":"−")+dFoe,R.crit?"crit":"hit","onfoe");if(R.crit)v17Play(cam,"v17punch",650);}else v17Num(R.fail?"FALHA":"ERROU","miss","onfoe");},t);}
  // ícone 3D do dado: gira antes de mostrar o número
  const d=document.querySelector("#arRoll .ard20");if(d)v17Play(d,"v17roll",700);}
function v17Foe(dHero,dFoe){const sc=v17Scene();if(!sc)return;const foe=sc.querySelector(".v17foe"),hero=sc.querySelector(".v17hero"),cam=sc.querySelector(".v17cam");
  if(dHero>0){v17Play(foe,"v17charge",800);setTimeout(()=>{v17Play(hero,"v17hurt",600);v17Play(sc,"v17red",700);v17Num("−"+dHero,"ouch","onhero");},330);}
  else{v17Play(foe,"v17feint",700);if(dFoe>0)setTimeout(()=>{v17Spark("slash");v17Num("−"+dFoe,"hit","onfoe");v17Play(foe,"v17recoil",600);},380);}}
function v17Win(){const sc=v17Scene();if(!sc||V17_RM())return;const foe=sc.querySelector(".v17foe");if(!foe||foe.querySelector(".v17shard"))return;
  const st=foe.querySelector("#arStage");const art=st&&st.querySelector("image,img");const src=art&&(art.getAttribute("href")||art.getAttribute("src"));
  if(src){for(let i=0;i<9;i++){const s=v17El("i","v17shard");s.style.backgroundImage='url("'+src+'")';s.style.backgroundPosition=(i%3)*50+"% "+Math.floor(i/3)*50+"%";
      s.style.left=(i%3)*33.34+"%";s.style.top=Math.floor(i/3)*33.34+"%";s.style.setProperty("--dx",((i%3)-1)*(60+Math.random()*60)+"px");s.style.setProperty("--dy",(Math.floor(i/3)-1)*(50+Math.random()*50)-40+"px");
      s.style.setProperty("--rz",(Math.random()*240-120).toFixed(0)+"deg");s.style.animationDelay=(Math.random()*.12).toFixed(2)+"s";foe.append(s);}
    foe.classList.add("v17broken");}
  v17Spark("burst");}
{const _o=arOpen;arOpen=function(){const r=_o.apply(this,arguments);try{v17Build();}catch(e){}return r;};}
{const _t=arTurn;arTurn=function(k){const B=arB_;const fh=B?B.fh:0,hp=B?B.hp:0,ok=B&&!B.busy&&!B.over;const r=_t.apply(this,arguments);
  try{if(ok&&arB_===B){v17Hero(k,Math.max(0,fh-Math.max(0,B.fh)),Math.max(0,B.hp-hp));if(B.fh<=0)setTimeout(v17Win,420);}}catch(e){}return r;};}
{const _f=arFoeTurn;arFoeTurn=function(){const B=arB_;const fh=B?B.fh:0,hp=B?B.hp:0,ok=B&&!B.over;const r=_f.apply(this,arguments);
  try{if(ok&&arB_===B){v17Foe(Math.max(0,hp-B.hp),Math.max(0,fh-Math.max(0,B.fh)));if(B.fh<=0)setTimeout(v17Win,520);}}catch(e){}return r;};}
window.v17QA={build:v17Build,hero:v17Hero,foe:v17Foe,win:v17Win};
