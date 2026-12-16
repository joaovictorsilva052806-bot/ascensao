/** @OnlyCurrentDoc */
// @OnlyCurrentDoc (tem de ser a 1ª linha do projeto) limita a autorização pedida pelo Google a ESTA planilha, em vez de todas as planilhas da conta.
// SERVIDOR DO LAB 37 (Google Apps Script + Planilha Google). Custo zero, na conta Google do dono.
// Este arquivo é só a "casca": recebe o pedido, abre a planilha e chama o núcleo. As regras (login, papéis, o que cada
// um pode ver) ficam em lab37/nucleo.js, que é colado neste mesmo projeto como nucleo.gs. Passo a passo: lab37/DIVISAO.md.
// Segredos NÃO ficam no código (repo público): o sal e os e-mails dos donos ficam nas Propriedades do script.
var ABAS={aulas:["id","t","dur","prof","aluno","nome","marcado"],alunos:["id","nome","turma","ch","ativo","autorizado","criado","visto","autorizadoPor","autorizadoEm"],progresso:["id","json","atualizado","json2","json3","json4","json5","json6"],sessoes:["th","uid","papel","exp"],
  equipe:["email","nome","papel","ativo"],codigos:["email","ch","exp","n"],senhas:["email","sal","sh","em"],falhas:["k","n","ate"],config:["k","v"]};

function doPost(e){
  var trava=LockService.getScriptLock();
  try{trava.waitLock(20000);
    var c=(e&&e.postData&&e.postData.contents)||"{}";if(c.length>300000)return json_({ok:false,erro:"grande"});
    var d=JSON.parse(c);
    return json_(LAB37_NUCLEO(planilha_(),ambiente_()).exec(String(d.acao||""),d));
  }catch(err){console.error(err);return json_({ok:false,erro:"servidor"})}
  finally{try{trava.releaseLock()}catch(x){}}
}
function doGet(){return json_({ok:true,app:"LAB 37"})}
function json_(o){return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON)}

function ambiente_(){
  var P=PropertiesService.getScriptProperties(),sal=P.getProperty("SAL");
  if(!sal){sal=Utilities.getUuid()+Utilities.getUuid();P.setProperty("SAL",sal)} // criado sozinho no 1º uso; nunca sai daqui
  var bytes=function(){return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,Utilities.getUuid()+sal+Utilities.getUuid())};
  return{
    teste:false,
    cache:(function(){var c=CacheService.getScriptCache();return{get:function(k){return c.get(k)},put:function(k,v,s){c.put(k,v,s)},remove:function(k){c.remove(k)}}})(), // ranking da turma guardado 2 min: a sincronia não relê a aba inteira
    admins:String(P.getProperty("ADMINS")||"").toLowerCase().split(/[,;\s]+/).filter(String), // e-mails dos donos (JV e Dudu), separados por vírgula
    now:function(){return Date.now()},
    hoje:function(){return Utilities.formatDate(new Date(),"America/Sao_Paulo","yyyy-MM-dd")},
    hash:function(s){return "h"+Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,sal+"|"+s,Utilities.Charset.UTF_8))},
    rand:function(n,abc){abc=abc||"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";var s="",b=[];
      while(s.length<n){if(!b.length)b=bytes();s+=abc.charAt((b.pop()&255)%abc.length)}return s},
    mail:function(para,codigo){MailApp.sendEmail(para,"LAB 37: seu código de acesso","Seu código para entrar no painel do professor do LAB 37: "+codigo+"\n\nEle vale por 10 minutos. Se não foi você que pediu, é só ignorar este e-mail.")}
  };
}

// Planilha como banco: 1 aba por tabela, 1ª linha = nomes das colunas, tudo guardado como texto (o núcleo converte).
// Cada registro lembra em que linha da aba ele mora: linha em branco no meio (apagada à mão) não bagunça as outras.
function planilha_(){
  // projeto dentro da planilha: a planilha "ativa"; projeto avulso (Chrome com 2 contas Google não abre o Apps Script pela planilha): propriedade PLANILHA
  var ss=SpreadsheetApp.getActiveSpreadsheet()||SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty("PLANILHA")),abas={},mem={},lin={},fim={};
  function aba(t){if(abas[t])return abas[t];var n=ABAS[t].length,sh=ss.getSheetByName(t);
    if(!sh){sh=ss.insertSheet(t);sh.getRange(1,1,sh.getMaxRows(),n).setNumberFormat("@");sh.getRange(1,1,1,n).setValues([ABAS[t]]);sh.setFrozenRows(1)}
    return abas[t]=sh}
  var cabOk={},achados={};
  function cab(t,linha1){if(cabOk[t])return;var h=ABAS[t],v=linha1||aba(t).getRange(1,1,1,h.length).getValues()[0];
    if(h.some(function(k,i){return String(v[i])!==k}))aba(t).getRange(1,1,1,h.length).setNumberFormat("@").setValues([h]); // cabeçalho incompleto é completado (só acrescenta coluna)
    cabOk[t]=1}
  function obj(t,x){var o={};ABAS[t].forEach(function(k,i){var y=x[i];o[k]=y===undefined||y===null?"":(y instanceof Date?Utilities.formatDate(y,"America/Sao_Paulo","yyyy-MM-dd"):y)});return o}
  // busca UMA linha pela 1ª coluna (id do aluno, e-mail, sessão) sem ler a aba inteira: é o que mantém a sincronia leve com a turma grande
  function achar1(t,v){var sh=aba(t);cab(t);var ult=sh.getLastRow();if(ult<2)return null;
    var c=sh.getRange(2,1,ult-1,1).createTextFinder(String(v)).matchEntireCell(true).matchCase(true).findNext();if(!c)return null;
    var r=c.getRow();(achados[t]||(achados[t]={}))[String(v)]=r;return obj(t,sh.getRange(r,1,1,ABAS[t].length).getValues()[0])}
  function ler(t){if(mem[t])return mem[t];
    var sh=aba(t),h=ABAS[t],v=sh.getDataRange().getValues();
    cabOk[t]=0;cab(t,v[0]);
    mem[t]=[];lin[t]=[];fim[t]=v.length;
    for(var r=1;r<v.length;r++){if(String(v[r][0])==="")continue;
      mem[t].push(obj(t,v[r]));lin[t].push(r+1)}
    return mem[t]}
  function escreve(t,r,o){var sh=aba(t),n=ABAS[t].length,max=sh.getMaxRows();
    if(r>max)sh.insertRowsAfter(max,r-max+50);
    sh.getRange(r,1,1,n).setNumberFormat("@").setValues([ABAS[t].map(function(k){return o[k]===undefined||o[k]===null?"":String(o[k])})])} // formato texto antes de gravar: "0123" e "2026-12-13" não viram número nem data
  function indice(t,k,v){var r=ler(t);for(var i=0;i<r.length;i++)if(String(r[i][k])===String(v))return i;return -1}
  return{
    rows:function(t){return ler(t)},
    // undefined = "não sei buscar assim" (o núcleo então lê a aba toda); null = não existe
    find:function(t,k,v){if(mem[t]){var i=indice(t,k,v);return i<0?null:mem[t][i]}return ABAS[t][0]===k?achar1(t,v):undefined},
    put:function(t,k,o){
      if(!mem[t]&&ABAS[t][0]===k){var v=String(o[k]),r=achados[t]&&achados[t][v];
        if(r===undefined&&achar1(t,v))r=achados[t][v];
        if(r===undefined){r=Math.max(aba(t).getLastRow(),1)+1;(achados[t]||(achados[t]={}))[v]=r}
        escreve(t,r,o);return}
      var i=indice(t,k,o[k]);
      if(i<0){fim[t]++;escreve(t,fim[t],o);mem[t].push(o);lin[t].push(fim[t])}
      else{escreve(t,lin[t][i],o);mem[t][i]=o}},
    del:function(t,k,v){var i;while((i=indice(t,k,v))>=0){var r=lin[t][i];aba(t).deleteRow(r);mem[t].splice(i,1);lin[t].splice(i,1);fim[t]--;
      for(var j=0;j<lin[t].length;j++)if(lin[t][j]>r)lin[t][j]--}}
  };
}
