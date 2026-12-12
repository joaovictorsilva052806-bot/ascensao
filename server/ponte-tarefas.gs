// Ascension · Ponte · Tarefas (volta): quando você marca no app uma tarefa que veio da aba "Tarefas", a planilha recebe "feito".
// Planilha: Ascension Tarefas. O id dela vai em Propriedades do script: TAREFAS_ID (não fica no código, que é público).
// Colunas: A data · B tarefa · C prioridade · D tempo estimado · E primeiro passo · F feito · G feito em (F e G a ponte cria).
var PONTE = PONTE || {};
function tf_dia_(v, tz) {
  if (Object.prototype.toString.call(v) === "[object Date]") return Utilities.formatDate(v, tz, "yyyy-MM-dd");
  v = String(v || "").trim(); var m = v.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[1] + "-" + m[2] + "-" + m[3];
  m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? m[3] + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[1]).slice(-2) : "";
}
PONTE.feito = function (b) {
  var id = PropertiesService.getScriptProperties().getProperty("TAREFAS_ID"); if (!id) throw new Error("falta TAREFAS_ID");
  var ss = SpreadsheetApp.openById(id), sh = ss.getSheetByName("Tarefas"); if (!sh) throw new Error("sem aba Tarefas");
  var tz = ss.getSpreadsheetTimeZone() || Session.getScriptTimeZone() || "America/Sao_Paulo", dia = String(b.data || ""), alvo = String(b.tarefa || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia) || !alvo) throw new Error("dados");
  if (!String(sh.getRange(1, 6).getValue() || "").trim()) sh.getRange(1, 6, 1, 2).setValues([["feito", "feito em"]]);
  var n = sh.getLastRow(); if (n < 2) return { linha: 0 };
  var vals = sh.getRange(2, 1, n - 1, 2).getValues();
  for (var i = 0; i < vals.length; i++) {
    var t = String(vals[i][1] || "").trim();
    if (tf_dia_(vals[i][0], tz) === dia && t && (t === alvo || t.slice(0, 120) === alvo.slice(0, 120))) {
      sh.getRange(i + 2, 6, 1, 2).setValues([b.feito === false ? ["", ""] : ["feito", Utilities.formatDate(new Date(), tz, "yyyy-MM-dd HH:mm")]]);
      return { linha: i + 2 };
    }
  }
  return { linha: 0 };
};
