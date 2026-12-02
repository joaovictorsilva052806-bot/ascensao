// ---------- Efeitos 2.0 (tools/fx2.js): partículas melhores ao ganhar XP e explosão de energia no level up ----------
// Troca as faíscas redondas do sparks() por uma mistura de estilhaços, pontos de luz e uma onda de choque, com quantidade
// que cresce com o XP (8 a 22) e "gravidade" leve. No level up: raios e brasas subindo em volta do avatar.
// Tudo é DOM leve (sem canvas), some sozinho em menos de 1,6 s e tem teto de 70 partículas na tela.
// reduce-motion: nada disso aparece (fica só o feedback que já existia sem movimento). Não grava nada.
const FX2_MAX=70;
function fx2Off(){try{return matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){return false;}}
function fx2Live(){return document.querySelectorAll(".fx2p").length;}
function fx2Burst(x,y,gold,n){if(fx2Off())return;n=Math.max(0,Math.min(n,FX2_MAX-fx2Live()));if(!n)return;
  const ring=document.createElement("i");ring.className="fx2p fx2ring"+(gold?" g":"");ring.style.left=x+"px";ring.style.top=y+"px";document.body.append(ring);setTimeout(()=>ring.remove(),700);
  for(let i=0;i<n;i++){const s=document.createElement("i");const k=i%3;s.className="fx2p "+(k===0?"fx2sh":k===1?"fx2dot":"fx2st")+(gold&&i%2?" g":"");
    const a=Math.PI*2*i/n+Math.random()*.5,r=36+Math.random()*64;
    s.style.left=x+"px";s.style.top=y+"px";
    s.style.setProperty("--dx",(Math.cos(a)*r).toFixed(1)+"px");s.style.setProperty("--dy",(Math.sin(a)*r).toFixed(1)+"px");
    s.style.setProperty("--fall",(18+Math.random()*26).toFixed(1)+"px");s.style.setProperty("--rot",Math.round(Math.random()*540-270)+"deg");
    s.style.setProperty("--sz",(3+Math.random()*5).toFixed(1)+"px");s.style.animationDelay=Math.round(Math.random()*70)+"ms";
    document.body.append(s);setTimeout(()=>s.remove(),1000);}}
// substitui o sparks() antigo (mesmo nome e assinatura; os módulos que chamam sparks(true) ganham o efeito novo)
if(typeof sparks==="function"){sparks=function(gold,xp){if(fx2Off())return;const pt=(typeof lastPt!=="undefined"&&lastPt)||{x:innerWidth/2,y:innerHeight/2};
  const n=Math.round(Math.max(8,Math.min(22,8+(Number(xp)||fx2Xp||10)/3)));fx2Burst(pt.x,pt.y,gold,n);};}
let fx2Xp=10;
if(typeof fx==="function"){const _f=fx;fx=function(xp){fx2Xp=Number(xp)||10;return _f.apply(this,arguments);};}
// level up: raios girando atrás do avatar e brasas subindo (1,6 s)
function fx2Level(){if(fx2Off())return;const box=document.getElementById("levelup");const av=box&&box.querySelector(".lvav");if(!av)return;
  av.classList.add("fx2lv");let rays=av.querySelector(".fx2rays");if(!rays){rays=document.createElement("i");rays.className="fx2rays";rays.setAttribute("aria-hidden","true");av.prepend(rays);}
  rays.classList.remove("on");void rays.offsetWidth;rays.classList.add("on");
  const r=av.getBoundingClientRect();if(!r.width)return;const cx=r.left+r.width/2,cy=r.top+r.height/2;
  for(let i=0;i<Math.min(18,FX2_MAX-fx2Live());i++){const e=document.createElement("i");e.className="fx2p fx2em"+(i%3?"":" g");
    e.style.left=(cx+(Math.random()-.5)*r.width*.9).toFixed(0)+"px";e.style.top=(cy+r.height*.3).toFixed(0)+"px";
    e.style.setProperty("--up",(60+Math.random()*90).toFixed(0)+"px");e.style.setProperty("--dx",((Math.random()-.5)*40).toFixed(0)+"px");
    e.style.setProperty("--sz",(2+Math.random()*4).toFixed(1)+"px");e.style.animationDelay=Math.round(Math.random()*500)+"ms";
    document.body.append(e);setTimeout(()=>e.remove(),1700);}
  fx2Burst(cx,cy,true,16);}
if(typeof avLvFx==="function"){const _l=avLvFx;avLvFx=function(){const r=_l.apply(this,arguments);try{setTimeout(fx2Level,60);}catch(e){}return r;};}
