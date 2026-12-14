// O deploy carimba o nome do cache do service worker com o hash da página (tools/carimbo-cache.mjs).
// Antes: se uma release esquecia de subir o número manual (ascensao-vNNN), o celular continuava preso na versão velha.
// Agora: a cópia publicada ganha "ascensao-vNNN-<hash>"; mudou a página, muda o carimbo; nada mudou, o carimbo fica igual.
// Antes da mudança: falhava (o script não existia). Sem navegador. Rode com: node qa/carimbo-cache.test.js
const fs=require('fs'),path=require('path'),os=require('os');const {execFileSync}=require('child_process');
const ROOT=path.join(__dirname,'..');const res=[];const ok=(n,c,d)=>{res.push([n,!!c]);console.log((c?'PASS ':'FAIL ')+n+(c||!d?'':' · '+d));};
const copia=()=>{const d=fs.mkdtempSync(path.join(os.tmpdir(),'carimbo-'));
  for(const f of ['sw.js','index.html','manifest.webmanifest','icon-192.png','comecar/sw.js','comecar/index.html','comecar/manifest.webmanifest']){
    const s=path.join(ROOT,f);if(!fs.existsSync(s))continue;fs.mkdirSync(path.dirname(path.join(d,f)),{recursive:true});fs.copyFileSync(s,path.join(d,f));}
  return d;};
const nome=(d,f)=>(fs.readFileSync(path.join(d,f),'utf8').match(/const C="([^"]+)"/)||[])[1];
const rodar=d=>execFileSync('node',[path.join(ROOT,'tools/carimbo-cache.mjs'),d],{encoding:'utf8'});
try{
  const a=copia();const vR=nome(a,'sw.js'),vU=nome(a,'comecar/sw.js');rodar(a);
  ok('raiz: carimbo com hash de 8 dígitos',new RegExp('^'+vR+'-[0-9a-f]{8}$').test(nome(a,'sw.js')),nome(a,'sw.js'));
  ok('/comecar/: carimbo com hash de 8 dígitos',new RegExp('^'+vU+'-[0-9a-f]{8}$').test(nome(a,'comecar/sw.js')),nome(a,'comecar/sw.js'));
  const b=copia();rodar(b);
  ok('mesma página, mesmo carimbo (sem download à toa)',nome(a,'sw.js')===nome(b,'sw.js')&&nome(a,'comecar/sw.js')===nome(b,'comecar/sw.js'));
  const c1=nome(a,'sw.js');rodar(a);ok('rodar 2 vezes não empilha carimbo',nome(a,'sw.js')===c1,nome(a,'sw.js'));
  const c=copia();fs.appendFileSync(path.join(c,'index.html'),'\n<!-- mudou -->');rodar(c);
  ok('página da raiz mudou: carimbo da raiz muda',nome(c,'sw.js')!==nome(a,'sw.js'));
  ok('…e o do /comecar/ não muda',nome(c,'comecar/sw.js')===nome(a,'comecar/sw.js'));
  const sw=fs.readFileSync(path.join(a,'sw.js'),'utf8');
  ok('limpeza de caches velhos continua achando o prefixo',sw.includes('k.startsWith("ascensao-v")')&&nome(a,'sw.js').startsWith('ascensao-v'));
}catch(e){ok('script roda',false,String(e.message).slice(0,200));}
const f=res.filter(r=>!r[1]).length;console.log((res.length-f)+'/'+res.length+' PASS');process.exit(f?1:0);
