// Gera os ícones e as telas de abertura a partir de tools/icones/icone.html (Playwright). Rode da raiz do repo com o servidor na 8000.
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const U='http://localhost:8000/tools/icones/icone.html';const R=path.resolve(__dirname,'../..');
(async()=>{const b=await chromium.launch();
async function shot(q,w,h,out,dpr){const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:dpr||1});await p.goto(U+'?'+q);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
  await p.locator('#c').screenshot({path:out,omitBackground:q.startsWith('m=mono')});await p.close();}
// tamanhos: renderiza em 1024 e reduz no navegador (deviceScaleFactor) para ficar nítido
const sizes=[48,72,96,128,144,152,167,180,192,256,384,512,1024];
for(const s of sizes){await shot('m=icon',1024,1024,path.join(R,'icons','icon-'+s+'.png'),s/1024);}
for(const s of [180,192,512])fs.copyFileSync(path.join(R,'icons','icon-'+s+'.png'),path.join(R,'icon-'+s+'.png'));
for(const s of [192,512])await shot('m=mask',1024,1024,path.join(R,'icons','maskable-'+s+'.png'),s/1024);
await shot('m=mono',1024,1024,path.join(R,'icons','monochrome-512.png'),.5);
for(const f of fs.readdirSync(path.join(R,'icons','splash')).filter(f=>/^apple-splash-\d+x\d+\.png$/.test(f))){const [w,h]=f.match(/(\d+)x(\d+)/).slice(1).map(Number);
  const d=w>=1100?3:2;await shot('m=splash&w='+(w/d)+'&h='+(h/d),w/d,h/d,path.join(R,'icons','splash',f),d);}
await b.close();console.log('ok');})();
