/**
 * Maria Maria Padaria · planilha da equipe
 * Liga todos os celulares do app na mesma planilha do Google (grátis).
 *
 * 1) Troque a SENHA abaixo. É a mesma senha que a equipe digita no app.
 * 2) Implantar > Nova implantação > Tipo: App da Web
 *    Executar como: Eu · Quem pode acessar: Qualquer pessoa
 * 3) Copie o link que termina em /exec e cole no app: Equipe > Painel > Planilha da equipe.
 *
 * Abas: "dados" é a memória do app (não editar à mão).
 * "estoque", "pedidos" e "produtos" são só para ler e são refeitas a cada mudança.
 */
const SENHA = "TROQUE-ESTA-SENHA";
const PARTE = 45000; // cada célula aceita até 50 mil caracteres

function doGet() {
  return json_({ ok: true, app: "maria-maria", msg: "Planilha pronta. Cole este link no app." });
}

function doPost(e) {
  let b = {};
  try { b = JSON.parse(e.postData.contents); } catch (x) { return json_({ ok: false, err: "pedido inválido" }); }
  if (SENHA === "TROQUE-ESTA-SENHA") return json_({ ok: false, err: "troque a SENHA no script e implante de novo" });
  if (b.key !== SENHA) return json_({ ok: false, err: "senha errada" });
  const sh = aba_("dados", ["chave", "versão", "atualizado em", "dados (não editar)"]);
  if (b.a === "pull") return json_({ ok: true, d: ler_(sh) });
  if (b.a === "push") {
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      const cur = ler_(sh), ver = {}, conf = {}, mud = [];
      Object.keys(b.ch || {}).forEach(function (k) {
        const c = b.ch[k], v = cur[k] ? cur[k].v : 0;
        if ((c.base || 0) !== v) { conf[k] = cur[k] || null; return; }
        grava_(sh, k, v + 1, c.data);
        ver[k] = v + 1; cur[k] = { v: v + 1, data: c.data }; mud.push(k);
      });
      SpreadsheetApp.flush();
      try { vistas_(cur, mud); } catch (x) {}
      return json_({ ok: true, ver: ver, conf: conf });
    } finally { lock.releaseLock(); }
  }
  return json_({ ok: false, err: "ação desconhecida" });
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function aba_(nome, cab, limpar) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(nome);
  if (!s) s = ss.insertSheet(nome);
  if (limpar) s.clearContents();
  if (limpar || s.getLastRow() === 0) {
    s.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight("bold");
    s.setFrozenRows(1);
  }
  return s;
}

// Lê a aba "dados": { chave: { v: versão, data: objeto } }
function ler_(sh) {
  const o = {}, n = sh.getLastRow();
  if (n < 2) return o;
  const vals = sh.getRange(2, 1, n - 1, Math.max(4, sh.getLastColumn())).getValues();
  vals.forEach(function (r) {
    if (!r[0]) return;
    const txt = r.slice(3).filter(function (x) { return x !== ""; }).map(function (x) { return String(x).slice(1); }).join("");
    try { o[r[0]] = { v: Number(r[1]) || 0, data: JSON.parse(txt) }; } catch (x) {}
  });
  return o;
}

// Grava uma chave em partes. Cada parte começa com "~" para a planilha nunca ler como fórmula ou número.
function grava_(sh, k, v, data) {
  const s = JSON.stringify(data), partes = [];
  for (let i = 0; i < s.length; i += PARTE) partes.push("~" + s.slice(i, i + PARTE));
  if (!partes.length) partes.push("~null");
  const n = sh.getLastRow();
  let row = 0;
  if (n >= 2) {
    const ks = sh.getRange(2, 1, n - 1, 1).getValues();
    for (let i = 0; i < ks.length; i++) if (ks[i][0] === k) { row = i + 2; break; }
  }
  if (!row) row = n + 1;
  const w = Math.max(sh.getLastColumn(), 3 + partes.length);
  const linha = [k, v, new Date()].concat(partes);
  while (linha.length < w) linha.push("");
  sh.getRange(row, 1, 1, w).setValues([linha]);
}

// Texto digitado por cliente nunca vira fórmula na planilha.
function txt_(x) { x = x == null ? "" : String(x); return /^[=+\-@]/.test(x) ? "'" + x : x; }

function vistas_(cur, mud) {
  const tz = Session.getScriptTimeZone();
  if (mud.indexOf("lotes") >= 0 && cur.lotes) {
    const s = aba_("estoque", ["Item", "Quantidade", "Onde", "Chegou", "Vence", "Situação", "Custo un. (R$)"], true);
    const hoje = new Date(Utilities.formatDate(new Date(), tz, "yyyy-MM-dd") + "T12:00:00");
    const rows = (cur.lotes.data || []).filter(function (l) { return !l.ret && l.q > 0; })
      .sort(function (a, b) { return a.val < b.val ? -1 : 1; })
      .map(function (l) {
        const d = Math.round((new Date(l.val + "T12:00:00") - hoje) / 864e5);
        return [txt_(l.nome), l.q, txt_(l.local), l.ent, l.val, d < 0 ? "VENCIDO" : d === 0 ? "vence hoje" : d <= 3 ? "vence em " + d + " dia(s)" : "ok", l.custo || ""];
      });
    if (rows.length) s.getRange(2, 1, rows.length, 7).setValues(rows);
  }
  if (mud.indexOf("peds") >= 0 && cur.peds) {
    const s = aba_("pedidos", ["Código", "Cliente", "Tipo", "Itens", "Total (R$)", "Pagamento", "Situação", "Hora"], true);
    const LB = { novo: "Novo", aceito: "Aceito", preparo: "Preparando", saiu: "Saiu pra entrega", pronto: "Pronto", entregue: "Entregue", cancelado: "Cancelado" };
    const rows = (cur.peds.data || []).slice().sort(function (a, b) { return b.t - a.t; }).map(function (p) {
      return ["#" + p.id, txt_(p.n), p.modo === "ent" ? "Entrega" : p.modo === "ret" ? "Retirada" : "Mensagem",
        txt_((p.it || []).map(function (x) { return x[2] + "x " + x[1]; }).join(", ") || p.raw || ""), p.tot || "",
        txt_(p.pag), LB[p.st] || p.st, Utilities.formatDate(new Date(p.t), tz, "dd/MM HH:mm")];
    });
    if (rows.length) s.getRange(2, 1, rows.length, 8).setValues(rows);
  }
  if (mud.indexOf("menu") >= 0 && cur.menu) {
    const s = aba_("produtos", ["Categoria", "Produto", "Preço (R$)", "Descrição"], true);
    const rows = [];
    (cur.menu.data || []).forEach(function (c) { (c.itens || []).forEach(function (i) { rows.push([txt_(c.cat), txt_(i[1]), i[3], txt_(i[2])]); }); });
    if (rows.length) s.getRange(2, 1, rows.length, 4).setValues(rows);
  }
}
