// ---------- Pix e caixinha no placar de metas (pela ponte): atalho do iPhone registra, o app soma no placar ----------
// Valores em reais ficam SÓ no aparelho (prog.money, prog.caixinha). Para a planilha de progresso vai só a % da meta
// (pxSemValores, ligado no envio do save() pelo gen.py) e, se a planilha trouxer progresso sem valores, os do aparelho ficam (sanProg embrulhado).
var PT_PULL=PT_PULL||[];
function pxAplicar(d){if(!d)return [];const ok=[];let soma=0,n=0;prog.money=prog.money||[];
  for(const it of (d.pix||[])){if(!it||!it.id||!(+it.v>0))continue;ok.push(it.id);if(prog.money.some(x=>x.id===it.id))continue;
    const v=Math.round(+it.v*100)/100,dia=/^\d{4}-\d{2}-\d{2}$/.test(it.dia||"")?it.dia:todayKey();prog.money.push({v,date:dia,id:it.id});soma+=v;n++;
    prog.log[todayKey()]=(prog.log[todayKey()]||[]).concat([{q:"pix:"+it.id,kind:"full",xp:50,stat:"vendas",bonus:0,t:new Date().toISOString()}]);}
  let mud=soma>0;const c=d.caixinha;if(c&&+c.v>=0&&(!prog.caixinha||prog.caixinha.v!==+c.v||prog.caixinha.d!==c.dia)){prog.caixinha={v:+c.v,d:c.dia||todayKey()};mud=true;}
  if(mud){save();render();if(soma>0)toast("Pix registrado: "+brl(soma)+" no placar. +"+50*n+" XP");}
  return ok;}
// o que sobe para a planilha: sem valores em reais, só a % da meta
function pxSemValores(data){const tot=(data.money||[]).reduce((a,x)=>a+(Number(x.v)||0),0),g=cfg&&cfg.money&&+cfg.money.goal;
  delete data.money;delete data.caixinha;if(g>0)data.moneyPct=Math.min(999,Math.round(tot/g*100));return data;}
// Os caminhos que montam o progresso a partir da planilha rodam dentro de pull() (1ª ligação, planilha mais nova, "trazer dias")
// e passam por sanProg: só nesses casos, se o que chegou não tem os valores (a planilha nunca tem), os do aparelho ficam.
// Fora do pull (desfazer ajustes, restaurar backup) nada muda: o aparelho volta exatamente ao que era. moneyPct é só da planilha.
let pxPlan=0;
{const _pl=pull;pull=async function(){pxPlan++;try{return await _pl.apply(this,arguments);}finally{pxPlan--;}};}
{const _sp=sanProg;sanProg=function(p){const r=_sp.apply(this,arguments);try{if(pxPlan>0&&r&&r!==prog&&prog){
    if(Array.isArray(prog.money)&&prog.money.length){const k=x=>[x&&x.v,x&&x.date,x&&x.id].join("|"),veio=Array.isArray(r.money)?r.money:[];
      r.money=veio.concat(prog.money.filter(x=>!veio.some(y=>k(y)===k(x))));} // planilha antiga pode ter [] ou parte dos valores: junta sem repetir
    if(prog.caixinha&&(!r.caixinha||String(r.caixinha.d||"")<String(prog.caixinha.d||"")))r.caixinha=prog.caixinha;}if(r)delete r.moneyPct;}catch(e){}return r;};}
{const _rm=renderMoney;renderMoney=function(){const r=_rm.apply(this,arguments);try{const c=prog.caixinha;let el=$("moneyCx");
  if(!el&&$("moneyText")){el=document.createElement("div");el.id="moneyCx";el.className="sm muted";$("moneyText").after(el);}
  if(el){el.hidden=!c;if(c)el.textContent="Na caixinha: "+brl(c.v)+" (atualizado "+String(c.d||"").split("-").reverse().join("/")+")";}}catch(e){}return r;};}
PT_PULL.push(async()=>{const d=await ptCall("pixLer");const ids=pxAplicar(d);if(ids.length)await ptCall("pixOk",{ids});});
