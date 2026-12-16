// Junta o servidor do LAB 37 num arquivo só, pronto para colar no Apps Script:
//   node lab37/server/juntar.js          -> projeto aberto pela planilha (Extensões > Apps Script); pede acesso só a ela
//   node lab37/server/juntar.js avulso   -> projeto avulso (script.google.com), com a propriedade PLANILHA; pede acesso às planilhas da conta
// A anotação @OnlyCurrentDoc tem de abrir o arquivo do modo planilha. No avulso ela não pode aparecer EM LUGAR NENHUM, nem em comentário:
// o Apps Script lê a palavra em qualquer comentário e aí openById falha por falta de permissão (aconteceu em 15/12).
var fs=require("fs"),path=require("path"),ler=function(f){return fs.readFileSync(path.join(__dirname,f),"utf8")};
var marca="/** @OnlyCurrentDoc */";
function juntar(modo){var casca=ler("Code.gs"),nuc=ler("../arvore.js")+"\n\n"+ler("../nucleo.js"); // árvore antes do núcleo: o núcleo usa a limpeza das unidades
  if(casca.indexOf(marca)!==0)throw new Error("Code.gs tem de começar com "+marca);
  casca=casca.slice(marca.length+1);
  if(modo==="avulso"){var tira=function(t){return t.split("\n").filter(function(l){return l.indexOf("OnlyCurrentDoc")<0}).join("\n")};
    return "// LAB 37: servidor completo (árvore + núcleo + casca), projeto AVULSO. Crie a propriedade do script PLANILHA com o id da planilha.\n\n"+tira(nuc)+"\n\n"+tira(casca)}
  return marca+"\n// LAB 37: servidor completo em um arquivo só (árvore + núcleo + casca). Cole TUDO no editor do Apps Script da planilha, no lugar do que estiver lá.\n\n"+nuc+"\n\n"+casca}
if(require.main===module)process.stdout.write(juntar(process.argv[2]));else module.exports=juntar;
