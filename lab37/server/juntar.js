// Junta o servidor do LAB 37 num arquivo só, pronto para colar no Apps Script da planilha: node lab37/server/juntar.js > LAB37-servidor.txt
// A anotação @OnlyCurrentDoc tem de abrir o arquivo colado, por isso ela sai do Code.gs e vai para a 1ª linha.
var fs=require("fs"),path=require("path"),ler=function(f){return fs.readFileSync(path.join(__dirname,f),"utf8")};
var marca="/** @OnlyCurrentDoc */",casca=ler("Code.gs");
if(casca.indexOf(marca)!==0)throw new Error("Code.gs tem de começar com "+marca);
function juntar(){return marca+"\n// LAB 37: servidor completo em um arquivo só (núcleo + casca). Cole TUDO no editor do Apps Script da planilha, no lugar do que estiver lá.\n\n"+ler("../nucleo.js")+"\n\n"+casca.slice(marca.length+1)}
if(require.main===module)process.stdout.write(juntar());else module.exports=juntar;
