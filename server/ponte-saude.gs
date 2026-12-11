// Ascension · Ponte · Saúde: o atalho do iPhone (app Atalhos) manda os totais do dia lidos do Apple Saúde.
// Atalho: POST {k, acao:"saude", passos, sono (horas), treino (minutos), dia opcional AAAA-MM-DD}.
// Fica só nas Propriedades do script (últimos 7 dias). O app lê com "saudeLer" e transforma em XP; ele não guarda os números.
var PONTE = PONTE || {};
function sd_num_(v, max) { var n = parseFloat(String(v == null ? "" : v).replace(",", ".")); return isFinite(n) && n >= 0 ? Math.min(n, max) : null; }
PONTE.saude = function (b) {
  var dia = /^\d{4}-\d{2}-\d{2}$/.test(String(b.dia || "")) ? String(b.dia) : pt_hoje_();
  var sono = sd_num_(b.sono, 1440); if (sono != null && sono > 24) sono = Math.round(sono / 6) / 10; // veio em minutos
  var r = { passos: sd_num_(b.passos, 200000), sono: sono, treino: sd_num_(b.treino, 1440), em: new Date().toISOString() };
  if (r.passos != null) r.passos = Math.round(r.passos);
  if (r.treino != null) r.treino = Math.round(r.treino);
  var todos = pt_ler_("saude", {}), velho = todos[dia] || {};
  ["passos", "sono", "treino"].forEach(function (c) { if (r[c] == null) r[c] = velho[c] == null ? null : velho[c]; }); // não apaga o que já veio
  todos[dia] = r;
  Object.keys(todos).sort().slice(0, -7).forEach(function (d) { delete todos[d]; });
  pt_gravar_("saude", todos);
  return { dia: dia };
};
PONTE.saudeLer = function () { return { saude: pt_ler_("saude", {}) }; };
