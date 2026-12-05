// ---------- Loja do Ouro 2.0: itens únicos (pedido do JV, 05/12) ----------
// Novos tipos na mesma loja (tools/ouro.js): a = aura animada do avatar, x = efeito ao concluir tarefa, m = tema de cor do app,
// e itens de TEMPORADA (z:1) que só podem ser comprados até a data "until" (quem comprou fica com o item para sempre).
// Mesmas regras do Ouro: só Ouro do jogo, preço fixo e anunciado, nada aleatório, nada em dinheiro, nada se compra com dinheiro.
// Só ADICIONA prog.loja = {a:"", x:"", m:""} (o que está em uso). A posse continua em prog.ouroX.buy, como os itens antigos.
const LJ_ITEMS=[
 {id:"o_z_coroa",k:"f",z:1,until:"2026-12-31",n:"Coroa do Solstício",p:180,r:3,c:["#ffffff","#7cf4ff"]},
 {id:"o_z_t2026",k:"t",z:1,until:"2026-12-31",n:"Lenda de 2026",p:120,r:3},
 {id:"o_a_pulso",k:"a",n:"Pulso Arcano",p:200,c:"#7cf4ff",fx:"pulse"},
 {id:"o_a_chama",k:"a",n:"Chama Viva",p:300,c:"#ff7a1f",fx:"spin"},
 {id:"o_a_aurora",k:"a",n:"Aurora Real",p:450,c:"#f2c14e",fx:"aurora"},
 {id:"o_x_raio",k:"x",n:"Rajada de Raios",p:90,e:"⚡"},
 {id:"o_x_petala",k:"x",n:"Chuva de Pétalas",p:120,e:"🌸"},
 {id:"o_x_brasa",k:"x",n:"Brasas do Dragão",p:160,e:"🔥"},
 {id:"o_x_estrela",k:"x",n:"Poeira Estelar",p:220,e:"✨"},
 {id:"o_m_ouro",k:"m",n:"Tema Ouro Real",p:150,g:"#ffc857",a:"#f2a93b"},
 {id:"o_m_jade",k:"m",n:"Tema Jade",p:150,g:"#5ef2b0",a:"#22c58b"},
 {id:"o_m_ametista",k:"m",n:"Tema Ametista",p:200,g:"#d7a6ff",a:"#a76bff"},
 {id:"o_m_rubi",k:"m",n:"Tema Rubi",p:250,g:"#ff8fa3",a:"#ff4d6d"}];
for(const it of LJ_ITEMS)if(!OR_SHOP.some(x=>x.id===it.id))OR_SHOP.push(it);
const LJ_K={a:1,x:1,m:1};
function ljSt(){let l=prog.loja;if(!l||typeof l!=="object"||Array.isArray(l))l=prog.loja={};for(const k in LJ_K)if(typeof l[k]!=="string")l[k]="";return l;}
function ljItem(id){return LJ_ITEMS.find(x=>x.id===id);}
function ljOn(it){return !it.until||todayKey()<=it.until;}
function ljInUse(it){return ljSt()[it.k]===it.id;}
function ljUse(it){const l=ljSt();l[it.k]=l[it.k]===it.id?"":it.id;save();ljApply();
  if(it.k==="x"&&l.x)ljBurst(it.e,innerWidth/2,innerHeight/2);toast(l[it.k]?(it.k==="a"?"Aura":it.k==="x"?"Efeito":"Tema")+" em uso: "+it.n:"Removido: "+it.n);}
// prévia do item na loja
function ljPv(it,pv){if(it.k==="a"){pv.classList.add("ljau","lj-"+it.fx);pv.style.setProperty("--lja",it.c);try{pv.innerHTML=avMine(40);}catch(e){pv.textContent="◎";}return true;}
  if(it.k==="x"){pv.textContent=it.e;pv.classList.add("ljfx");return true;}
  if(it.k==="m"){pv.classList.add("ljtm");pv.style.background="conic-gradient("+it.g+","+it.a+","+it.g+")";return true;}return false;}
// aplica o que está em uso: aura (body[data-lja]), tema (variáveis de cor na raiz)
function ljApply(){const l=ljSt(),own=id=>{try{return orOwn(id);}catch(e){return false;}};
  const a=ljItem(l.a);if(a&&own(a.id)){document.body.dataset.lja=a.fx;document.body.style.setProperty("--lja",a.c);}else delete document.body.dataset.lja;
  const m=ljItem(l.m),R=document.documentElement.style;if(m&&own(m.id)){R.setProperty("--glow",m.g);R.setProperty("--accent",m.a);document.body.dataset.ljm=m.id;}
  else if(document.body.dataset.ljm){R.removeProperty("--glow");R.removeProperty("--accent");delete document.body.dataset.ljm;}}
// efeito de conclusão: rajada curta de emojis onde a pessoa tocou (sem movimento com reduce-motion)
function ljBurst(e,x,y){try{if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;}catch(er){}
  for(let k=0;k<10;k++){const s=document.createElement("span");s.className="ljb";s.textContent=e;s.setAttribute("aria-hidden","true");
    const ang=Math.PI*2*k/10+(k%3)*.13,d=55+(k*37%45);s.style.left=x+"px";s.style.top=y+"px";
    s.style.setProperty("--dx",Math.round(Math.cos(ang)*d)+"px");s.style.setProperty("--dy",Math.round(Math.sin(ang)*d-30)+"px");document.body.append(s);setTimeout(()=>s.remove(),900);}}
{const _fx=fx;fx=function(xp){_fx.apply(this,arguments);try{if(!xp)return;const l=ljSt(),it=ljItem(l.x);if(!it||!orOwn(it.id))return;const pt=lastPt||{x:innerWidth/2,y:innerHeight/2};ljBurst(it.e,pt.x,pt.y);}catch(e){}};}
{const _r=render;render=function(){_r.apply(this,arguments);try{ljApply();}catch(e){}};}
setTimeout(()=>{try{ljApply();}catch(e){}},0);
