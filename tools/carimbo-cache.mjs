// Carimba o nome do cache de cada service worker com o hash do que ele guarda (página + arquivos da lista FILES).
// Uso: node tools/carimbo-cache.mjs <pasta-do-site>   (roda na CÓPIA que vai para o ar, depois do minify.mjs)
// Efeito: mudou a página, muda o nome do cache e o celular baixa a versão nova, mesmo se o número manual (vNNN)
// não tiver sido subido. Nada mudou, o carimbo é o mesmo (sem download à toa). O número manual continua valendo.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
export function carimbar(site){
  const feitos=[];
  for(const [sw,pagina] of [['sw.js','index.html'],['comecar/sw.js','comecar/index.html']]){
    const pSw=path.join(site,sw);if(!fs.existsSync(pSw))continue;
    let src=fs.readFileSync(pSw,'utf8');
    const m=src.match(/const C="((?:ascensao-v|ascensao-u-v)\d+)(?:-[0-9a-f]{8})?"/);if(!m)throw new Error(sw+': const C não encontrado');
    const dir=path.dirname(pSw);const h=crypto.createHash('sha256');
    h.update(fs.readFileSync(path.join(site,pagina)));
    const lista=(src.match(/const FILES=\[([^\]]*)\]/)||[,''])[1].match(/"[^"]+"/g)||[];
    for(const q of lista){const f=path.join(dir,q.slice(1,-1));if(fs.existsSync(f)&&fs.statSync(f).isFile())h.update(fs.readFileSync(f));}
    const nome=m[1]+'-'+h.digest('hex').slice(0,8);
    src=src.replace(m[0],'const C="'+nome+'"');fs.writeFileSync(pSw,src);feitos.push(sw+': '+nome);
  }
  return feitos;
}
if(import.meta.url===`file://${process.argv[1]}`){
  const site=process.argv[2];if(!site){console.error('uso: node tools/carimbo-cache.mjs <pasta-do-site>');process.exit(2);}
  for(const l of carimbar(site))console.log(l);
}
