// Ascensão Bellardi — ponte entre o app e a sua Planilha Google.
// Projeto Apps Script ligado à planilha "Ascensão Bellardi" (pelo id).
// Aba "dados": A1 = config (JSON, a Eva edita); linha 2 = progresso SEM o histórico (JSON, o app grava).
// Aba "log": o histórico do progresso, uma linha por mês (coluna A = mês, B em diante = JSON daquele mês).
// Aba "placar": uma linha por dia, para leitura fácil.
// Por que por mês (16/12): antes tudo ia numa célula só (A2), e célula de planilha guarda no máximo 50.000 letras.
// Com uso diário isso estourava em uns 5 meses e o salvamento parava. Agora cada pedaço tem no máximo 40.000 letras
// (um texto longo ocupa as colunas seguintes) e cada pedaço começa com "~", para a planilha nunca ler como fórmula ou número.
// A planilha antiga (tudo em A2) continua sendo lida; no primeiro salvamento ela passa para o formato novo sozinha.
function sheet_(name){const ss=SpreadsheetApp.openById("COLE_AQUI_O_ID_DA_SUA_PLANILHA");return ss.getSheetByName(name)||ss.insertSheet(name);}
// Chave (16/12): só quem manda a chave (sk) lê ou grava. Sem ela, quem soubesse o endereço lia todo o progresso e a config
// (com a chave do painel) e podia sobrescrever. Ninguém precisa digitar a chave: o app cria uma aleatória sozinho e, enquanto
// a propriedade ASC_SYNC_CHAVE não existe, o primeiro salvamento com chave a guarda aqui. Daí em diante só ela vale; os outros
// aparelhos entram pelo botão "Ligar outro aparelho" do app. Para trocar de chave: apague ASC_SYNC_CHAVE em Configurações do
// projeto > Propriedades do script e abra o app no aparelho principal. Sem propriedade e sem chave, funciona como antes.
function chave_(k,guarda){const pr=PropertiesService.getScriptProperties();const c=pr.getProperty("ASC_SYNC_CHAVE");
  if(c)return String(k||"")===c;
  if(guarda&&/^[\w-]{32,200}$/.test(String(k||"")))pr.setProperty("ASC_SYNC_CHAVE",String(k));
  return true;}
function json_(o){return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);}
const PEDACO_=40000;
function partes_(s){const a=[];for(let i=0;i<s.length;i+=PEDACO_)a.push("~"+s.slice(i,i+PEDACO_));return a.length?a:["~"];}
function cabe_(sh,linhas,cols){if(sh.getMaxColumns()<cols)sh.insertColumnsAfter(sh.getMaxColumns(),cols-sh.getMaxColumns());
  if(sh.getMaxRows()<linhas)sh.insertRowsAfter(sh.getMaxRows(),linhas-sh.getMaxRows());}
// lê uma linha a partir da coluna "de" e junta os pedaços; célula sem "~" é do formato antigo (A2 com o JSON inteiro)
function leLinha_(sh,linha,de){const ult=sh.getLastColumn();if(ult<de)return "";
  return sh.getRange(linha,de,1,ult-de+1).getValues()[0].map(v=>{v=String(v==null?"":v);return v.charAt(0)==="~"?v.slice(1):v;}).join("");}
function parse_(v){try{return v?JSON.parse(v):null}catch(e){return null}}
function doGet(e){
  if(!chave_(e&&e.parameter&&e.parameter.sk)) return json_({ok:false,err:"chave"});
  const s=sheet_("dados"),lg=sheet_("log");
  const prog=parse_(leLinha_(s,2,1));
  const n=lg.getLastRow();
  if(prog&&n>0){const log={};const ult=lg.getLastColumn();
    if(ult>=2)lg.getRange(1,2,n,ult-1).getValues().forEach(r=>{const m=parse_(r.map(v=>{v=String(v==null?"":v);return v.charAt(0)==="~"?v.slice(1):v;}).join(""));if(m)Object.assign(log,m);});
    if(Object.keys(log).length)prog.log=log;}
  return json_({config:parse_(s.getRange("A1").getValue()),progress:prog});
}
function doPost(e){
  let body={};try{body=JSON.parse((e&&e.postData&&e.postData.contents)||"{}");}catch(x){return json_({ok:false});}
  const p=body.progress; if(!p||!p.log||typeof p.log!=="object") return json_({ok:false});
  delete p.money; delete p.caixinha; // valores em reais ficam só no aparelho (o app já manda só a % da meta)
  const base=Object.assign({},p);delete base.log;
  const meses={};Object.keys(p.log).sort().forEach(d=>{const m=/^\d{4}-\d{2}/.test(d)?d.slice(0,7):"outros";(meses[m]=meses[m]||{})[d]=p.log[d];});
  const linhas=Object.keys(meses).sort().map(m=>["~"+m].concat(partes_(JSON.stringify(meses[m]))));
  const larg=linhas.reduce((a,r)=>Math.max(a,r.length),1);
  const lock=LockService.getScriptLock(); lock.waitLock(10000);
  try{
    if(!chave_(body.sk,true)) return json_({ok:false,err:"chave"});
    const s=sheet_("dados"),lg=sheet_("log"),b=partes_(JSON.stringify(base));
    // histórico primeiro: se algo falhar no meio, a linha 2 antiga (com o log dentro, ou a nova) continua valendo
    lg.clearContents();
    if(linhas.length){cabe_(lg,linhas.length,larg);
      lg.getRange(1,1,linhas.length,larg).setNumberFormat("@").setValues(linhas.map(r=>r.concat(Array(larg-r.length).fill(""))));}
    cabe_(s,2,b.length);const ult=s.getLastColumn();
    if(ult>b.length)s.getRange(2,b.length+1,1,ult-b.length).clearContent();
    s.getRange(2,1,1,b.length).setNumberFormat("@").setValues([b]);
    // placar: uma escrita só (antes era uma por dia, lenta com meses de uso)
    const pl=sheet_("placar"); pl.clear();
    const rows=[["data","quests feitas","xp do dia","xp total","nível","atualizado em"]];
    Object.keys(p.log).sort().forEach(d=>{const es=Array.isArray(p.log[d])?p.log[d]:[];
      rows.push([d,es.map(x=>x.q+(x.kind==="min"?" (mín)":"")).join(", "),es.reduce((a,x)=>a+(x.xp||0)+(x.bonus||0),0),p.totalXP||"",p.level||"",p.updatedAt||""]);});
    cabe_(pl,rows.length,6);pl.getRange(1,1,rows.length,6).setValues(rows);
  } finally { lock.releaseLock(); }
  return json_({ok:true});
}
