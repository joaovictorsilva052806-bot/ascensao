// Ascension · Ponte: um projeto do Google Apps Script, grátis e na SUA conta Google, que liga o app a Saúde (Atalhos),
// Agenda, planilha Ascension Tarefas e Pix/caixinha. Sem servidor pago e sem guardar nada em planilha pública.
// Arquivos do projeto: este (ponte.gs) + um ponte-<assunto>.gs por integração. Cada um acrescenta uma ação em PONTE.
// Implantar: Implantar > Nova implantação > App da Web > Executar como: Eu > Quem pode acessar: Qualquer pessoa.
// Segurança: toda chamada leva a chave ASC_CHAVE (Configurações do projeto > Propriedades do script). Sem a chave, nada acontece.
// A chave fica só nas Propriedades do script, no app (aparelho) e nos atalhos do iPhone: nunca no repositório.
var PONTE = PONTE || {};
function doPost(e) {
  var b = {};
  try { b = JSON.parse((e && e.postData && e.postData.contents) || "{}"); } catch (x) { return pt_({ ok: false, erro: "json" }); }
  var k = PropertiesService.getScriptProperties().getProperty("ASC_CHAVE");
  if (!k || String(b.k || "") !== k) return pt_({ ok: false, erro: "chave" });
  var f = Object.prototype.hasOwnProperty.call(PONTE, String(b.acao)) ? PONTE[b.acao] : null;
  if (typeof f !== "function") return pt_({ ok: false, erro: "acao" });
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try { var r = f(b) || {}; r.ok = true; return pt_(r); }
  catch (x) { return pt_({ ok: false, erro: String((x && x.message) || x).slice(0, 120) }); }
  finally { lock.releaseLock(); }
}
// Abrir o endereço no navegador só mostra que a ponte está no ar e quais ações existem (sem dado nenhum).
function doGet() { return pt_({ ok: true, ponte: "Ascension", acoes: Object.keys(PONTE).sort() }); }
function pt_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
PONTE.teste = function () { return { acoes: Object.keys(PONTE).sort() }; };
// Guarda pequeno em Propriedades do script (não é planilha: ninguém mais vê).
function pt_ler_(nome, padrao) { try { var v = PropertiesService.getScriptProperties().getProperty(nome); return v ? JSON.parse(v) : padrao; } catch (x) { return padrao; } }
function pt_gravar_(nome, v) { PropertiesService.getScriptProperties().setProperty(nome, JSON.stringify(v)); }
function pt_hoje_() { return Utilities.formatDate(new Date(), Session.getScriptTimeZone() || "America/Sao_Paulo", "yyyy-MM-dd"); }
// Rode UMA vez no editor (botão Executar): cria a chave e mostra no Registro de execução. Rodar de novo troca a chave.
function criarChave() {
  var k = Utilities.getUuid().replace(/-/g, "") + Utilities.getUuid().replace(/-/g, "").slice(0, 8);
  PropertiesService.getScriptProperties().setProperty("ASC_CHAVE", k);
  Logger.log("Sua chave (copie para o app e para os atalhos): " + k);
}
