// Ascension · Ponte · Pix e caixinha: um atalho do iPhone registra "entrou um Pix de X" ou "a caixinha tem Y".
// Os valores ficam nas Propriedades do script (não em planilha) até o app buscar; o app confirma e a ponte apaga.
// Atalhos: POST {k, acao:"pix", valor} · POST {k, acao:"caixinha", valor}.
var PONTE = PONTE || {};
function px_valor_(v) { var s = String(v == null ? "" : v).replace(/[^\d,.-]/g, "");
  if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, "").replace(",", "."); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ""); // "1.500" = mil e quinhentos
  var n = parseFloat(s.replace(/,/g, "")); if (!(n > 0) || n > 1e7) throw new Error("valor"); return Math.round(n * 100) / 100; }
PONTE.pix = function (b) {
  var f = pt_ler_("pix", []); var it = { id: Utilities.getUuid().slice(0, 12), v: px_valor_(b.valor), dia: pt_hoje_() };
  f.push(it); pt_gravar_("pix", f.slice(-50)); return { id: it.id };
};
PONTE.caixinha = function (b) { pt_gravar_("caixinha", { v: px_valor_(b.valor), dia: pt_hoje_() }); return {}; };
PONTE.pixLer = function () { return { pix: pt_ler_("pix", []), caixinha: pt_ler_("caixinha", null) }; };
PONTE.pixOk = function (b) { var ids = b.ids || []; pt_gravar_("pix", pt_ler_("pix", []).filter(function (x) { return ids.indexOf(x.id) < 0; })); return {}; };
