// ---------- Avatar a partir de uma foto (tools/avfoto.js, só 18+) ----------
// Tudo no aparelho: a foto é lida num canvas pequeno (no máximo 160 px), o app tira só 2 cores (tom de pele e cor do cabelo),
// acha a mais próxima nas listas do avatar e apaga a imagem da memória (canvas zerado, nada guardado).
// A foto nunca vai para servidor, planilha, amigos ou localStorage. Não há reconhecimento de rosto nem biblioteca de fora.
// Consentimento explícito TODA vez (caixa marcada antes de escolher a foto); nada fica gravado sobre ele.
// Só 18+ (ad18 de tools/idade.js): de 14 a 17 e até 13 o botão nem aparece.
// Não grava nada novo: só troca s (pele) e hc (cabelo) no criador, e o jogador ainda confirma em "Pronto ✓".
function afLab(hex){const n=parseInt(String(hex).slice(1),16);return afLabRgb(n>>16,n>>8&255,n&255);}
function afLabRgb(r,g,b){const f=v=>{v/=255;return v>.04045?Math.pow((v+.055)/1.055,2.4):v/12.92;};r=f(r);g=f(g);b=f(b);
  let x=(r*.4124+g*.3576+b*.1805)/.95047,y=r*.2126+g*.7152+b*.0722,z=(r*.0193+g*.1192+b*.9505)/1.08883;
  const t=v=>v>.008856?Math.cbrt(v):7.787*v+16/116;x=t(x);y=t(y);z=t(z);return [116*y-16,500*(x-y),200*(y-z)];}
// cor da lista mais próxima (distância no espaço Lab, que segue o olho humano)
function afNear(rgb,list){const L=afLabRgb(rgb[0],rgb[1],rgb[2]);let best=0,bd=1e9;list.forEach((h,i)=>{const q=afLab(h);const d=(L[0]-q[0])**2+(L[1]-q[1])**2+(L[2]-q[2])**2;if(d<bd){bd=d;best=i;}});return best;}
// média aparada de uma região (descarta os 20% mais escuros e os 20% mais claros: sombra, brilho e fundo)
function afSample(ctx,w,h,x0,y0,x1,y1){const X=Math.max(0,Math.floor(w*x0)),Y=Math.max(0,Math.floor(h*y0)),W=Math.max(1,Math.floor(w*(x1-x0))),H=Math.max(1,Math.floor(h*(y1-y0)));
  const d=ctx.getImageData(X,Y,W,H).data,px=[];for(let i=0;i<d.length;i+=4)if(d[i+3]>200)px.push([d[i],d[i+1],d[i+2],d[i]*.3+d[i+1]*.59+d[i+2]*.11]);
  if(!px.length)return null;px.sort((a,b)=>a[3]-b[3]);const k=px.slice(Math.floor(px.length*.2),Math.ceil(px.length*.8))||px;const s=[0,0,0];for(const p of k){s[0]+=p[0];s[1]+=p[1];s[2]+=p[2];}
  return s.map(v=>Math.round(v/k.length));}
function afEl(t,cl,x){const e=document.createElement(t);if(cl)e.className=cl;if(x!=null)e.textContent=x;return e;}
function afOk(){try{return typeof ad18==="function"&&ad18();}catch(e){return false;}}
// escolhe no criador como se o jogador tocasse no chip (atualiza prévia e marcação)
function afPick(mk,label,i){const r=[...mk.querySelectorAll(".avrow")].find(x=>{const l=x.querySelector(".avrl");return l&&l.textContent.trim()===label;});const b=r&&r.querySelector('button.avchip[data-i="'+i+'"]');if(b)b.click();return !!b;}
function afOpen(mk){if(!afOk()||document.querySelector(".affoto"))return;
  const m=afEl("div","sysmodal affoto");m.setAttribute("role","dialog");m.setAttribute("aria-modal","true");m.setAttribute("aria-label","Avatar pela foto");
  const c=afEl("div","card");c.append(afEl("div","tag","SISTEMA · 18+"),afEl("h3",null,"📸 Avatar pela foto"));
  const ul=afEl("ul","sm afl");for(const t of ["A foto é lida só neste aparelho. Não vai para servidor, planilha nem para os amigos.","O app tira só o tom de pele e a cor do cabelo. A foto é apagada assim que você toca em Usar ou Agora não.","Use só uma foto sua. O resto do avatar você escolhe."])ul.append(afEl("li",null,t));c.append(ul);
  const lb=afEl("label","afck");const ck=afEl("input");ck.type="checkbox";ck.id="afCk";lb.append(ck,afEl("span",null,"Entendi e quero usar uma foto minha"));c.append(lb);
  const inp=afEl("input");inp.type="file";inp.accept="image/*";inp.hidden=true;inp.id="afFile";
  const cam=afEl("input");cam.type="file";cam.accept="image/*";cam.setAttribute("capture","user");cam.hidden=true;cam.id="afCam";
  const row=afEl("div","row afrow");const b1=afEl("button","go","🤳 Tirar selfie");b1.type="button";b1.id="afSelfie";const b2=afEl("button","ghost","🖼️ Escolher foto");b2.type="button";b2.id="afPickBtn";
  const gate=()=>{b1.disabled=b2.disabled=!ck.checked;};ck.addEventListener("change",gate);gate();
  b1.addEventListener("click",()=>{if(ck.checked)cam.click();});b2.addEventListener("click",()=>{if(ck.checked)inp.click();});
  row.append(b1,b2);const res=afEl("div","afres");res.hidden=true;const msg=afEl("div","sm muted afmsg");msg.setAttribute("aria-live","polite");
  const no=afEl("button","link","Agora não");no.type="button";no.dataset.esc="1";
  let cv=null,ctx=null,got=null,mode="";
  const wipe=()=>{try{if(cv){ctx&&ctx.clearRect(0,0,cv.width,cv.height);cv.width=cv.height=0;cv.remove();}}catch(e){}cv=null;ctx=null;inp.value="";cam.value="";};
  const close=()=>{wipe();m.remove();};no.addEventListener("click",close);
  const show=()=>{res.textContent="";const sw=(lab,hex)=>{const s=afEl("span","afsw");s.style.setProperty("--sw",hex);s.append(afEl("i"),afEl("b",null,lab));return s;};
    res.append(afEl("div","sm","O Sistema leu:"),sw("Pele · Tom "+((typeof AV_SKIN_ORD!=="undefined"?AV_SKIN_ORD.indexOf(got.s):got.s)+1),AV_SKIN[got.s]),sw("Cabelo · "+(AV_HAIRCN[got.hc]||""),AV_HAIRC[got.hc]));
    const fx=afEl("div","row afrow");const fs=afEl("button","ghost","Ajustar pele");fs.type="button";const fh=afEl("button","ghost","Ajustar cabelo");fh.type="button";
    fs.addEventListener("click",()=>{mode="s";msg.textContent="Toque na foto, em cima da pele do rosto.";});fh.addEventListener("click",()=>{mode="hc";msg.textContent="Toque na foto, em cima do cabelo.";});fx.append(fs,fh);
    const use=afEl("button","go","Usar no avatar ✓");use.type="button";use.id="afUse";
    use.addEventListener("click",()=>{const g=got;close();afPick(mk,"Tom de pele",g.s);afPick(mk,"Cor do cabelo e da barba",g.hc);try{toast("📸 Pele e cabelo aplicados. A foto já foi apagada. Toque em Pronto ✓ para salvar.");}catch(e){}});
    res.append(fx,use);res.hidden=false;};
  const load=async f=>{if(!f)return;if(!/^image\//.test(f.type||"image/")||f.size>25e6){msg.textContent="Esse arquivo não é uma foto.";return;}
    msg.textContent="Lendo no aparelho…";let bmp=null;
    try{bmp=await createImageBitmap(f);}catch(e){msg.textContent="Não consegui abrir essa foto. Tente outra.";return;}
    wipe();const k=Math.min(1,160/Math.max(bmp.width,bmp.height));cv=afEl("canvas","afcv");cv.width=Math.max(1,Math.round(bmp.width*k));cv.height=Math.max(1,Math.round(bmp.height*k));
    cv.setAttribute("aria-label","Sua foto, só para ajustar as cores. Ela não é salva.");cv.setAttribute("role","img");
    ctx=cv.getContext("2d",{willReadFrequently:true});ctx.drawImage(bmp,0,0,cv.width,cv.height);try{bmp.close&&bmp.close();}catch(e){}bmp=null;
    const W=cv.width,H=cv.height;const sk=afSample(ctx,W,H,.4,.45,.6,.62),hr=afSample(ctx,W,H,.35,.06,.65,.2);
    if(!sk||!hr){msg.textContent="Não consegui ler as cores. Tente outra foto.";wipe();return;}
    got={s:afNear(sk,AV_SKIN),hc:afNear(hr,AV_HAIRC)};
    cv.addEventListener("click",e=>{if(!mode||!ctx)return;const r=cv.getBoundingClientRect();const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
      const s=afSample(ctx,W,H,x-.04,y-.04,x+.04,y+.04);if(!s)return;if(mode==="s")got.s=afNear(s,AV_SKIN);else got.hc=afNear(s,AV_HAIRC);mode="";msg.textContent="Ajustado.";show();});
    res.before(cv);msg.textContent="Rosto de frente e com luz boa funciona melhor. Errou? Ajuste com 1 toque.";show();};
  inp.addEventListener("change",()=>load(inp.files&&inp.files[0]));cam.addEventListener("change",()=>load(cam.files&&cam.files[0]));
  c.append(row,inp,cam,msg,res,no);m.append(c);document.body.append(m);ck.focus();}
function afInit(){const mk=document.querySelector(".avmk");if(!mk||mk.dataset.af||!afOk())return;mk.dataset.af="1";
  const h=mk.querySelector(".avmkh");if(!h)return;const b=afEl("button","ghost afbtn","📸 Criar pela foto");b.type="button";b.id="afBtn";b.addEventListener("click",()=>afOpen(mk));h.append(b);}
{const _avm=avMaker;avMaker=function(){const r=_avm.apply(this,arguments);try{afInit();}catch(e){}return r;};}
