// SERVIDOR DO LAB 37 (Google Apps Script + Planilha Google). Custo zero, na conta Google do dono.
// Este arquivo é só a "casca": recebe o pedido, abre a planilha e chama o núcleo. As regras (login, papéis, o que cada
// um pode ver) ficam em lab37/nucleo.js, que é colado neste mesmo projeto como nucleo.gs. Passo a passo: lab37/DIVISAO.md.
// Segredos NÃO ficam no código (repo público): o sal e os e-mails dos donos ficam nas Propriedades do script.
var ABAS={alunos:["id","nome","turma","ch","ativo","autorizado","criado","visto"],progresso:["id","json","atualizado"],sessoes:["th","uid","papel","exp"],
  equipe:["email","nome","papel","ativo"],codigos:["email","ch","exp","n"],falhas:["k","n","ate"],config:["k","v"]};

function doPost(e){
  var trava=LockService.getScriptLock();
  try{trava.waitLock(20000);
    var d=JSON.parse(e.postData.contents||"{}");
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
    admins:String(P.getProperty("ADMINS")||"").toLowerCase().split(/[,;\s]+/).filter(String), // e-mails dos donos (JV e Dudu), separados por vírgula
    now:function(){return Date.now()},
    hoje:function(){return Utilities.formatDate(new Date(),"America/Sao_Paulo","yyyy-MM-dd")},
    hash:function(s){return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,sal+"|"+s,Utilities.Charset.UTF_8))},
    rand:function(n,abc){abc=abc||"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";var s="",b=[];
      while(s.length<n){if(!b.length)b=bytes();s+=abc.charAt((b.pop()&255)%abc.length)}return s},
    mail:function(para,codigo){MailApp.sendEmail(para,"LAB 37: seu código de acesso","Seu código para entrar no painel do professor do LAB 37: "+codigo+"\n\nEle vale por 10 minutos. Se não foi você que pediu, é só ignorar este e-mail.")}
  };
}

// Planilha como banco: 1 aba por tabela, 1ª linha = nomes das colunas, tudo guardado como texto (o núcleo converte).
function planilha_(){
  var ss=SpreadsheetApp.getActiveSpreadsheet(),mem={};
  function aba(t){var sh=ss.getSheetByName(t);if(!sh){sh=ss.insertSheet(t);sh.getRange(1,1,sh.getMaxRows(),ABAS[t].length).setNumberFormat("@");sh.getRange(1,1,1,ABAS[t].length).setValues([ABAS[t]]);sh.setFrozenRows(1)}return sh}
  function ler(t){if(mem[t])return mem[t];var v=aba(t).getDataRange().getValues(),h=ABAS[t];
    mem[t]=v.slice(1).filter(function(l){return String(l[0])!==""}).map(function(l){var o={};h.forEach(function(k,i){o[k]=l[i]===undefined?"":l[i]});return o});return mem[t]}
  function linha(t,o){return ABAS[t].map(function(k){return o[k]===undefined||o[k]===null?"":String(o[k])})}
  function indice(t,k,v){var r=ler(t);for(var i=0;i<r.length;i++)if(String(r[i][k])===String(v))return i;return -1}
  return{
    rows:function(t){return ler(t)},
    put:function(t,k,o){var i=indice(t,k,o[k]),sh=aba(t);
      if(i<0){sh.getRange(ler(t).length+2,1,1,ABAS[t].length).setValues([linha(t,o)]);ler(t).push(o)}
      else{sh.getRange(i+2,1,1,ABAS[t].length).setValues([linha(t,o)]);ler(t)[i]=o}},
    del:function(t,k,v){var i;while((i=indice(t,k,v))>=0){aba(t).deleteRow(i+2);ler(t).splice(i,1)}}
  };
}
