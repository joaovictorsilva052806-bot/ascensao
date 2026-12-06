// 06/12: janelas ESCONDIDAS (#secZen etc.) ficam no DOM, como para o usuário real; antes o teste apagava todas e não via que elas seguravam a atualização.
// App se atualiza sozinho quando sai versão nova (controllerchange em tools/base.html). Rode com: node qa/auto-atualiza.test.js
// Monta uma cópia do site em pasta temporária (SW só registra em https; aqui o teste tira essa trava na cópia) e serve na porta 8011.
const {chromium,devices}=require('playwright');const fs=require('fs');const os=require('os');const path=require('path');const cp=require('child_process');
const ROOT=path.join(__dirname,'..');const T=fs.mkdtempSync(path.join(os.tmpdir(),'asc-upd-'));
cp.execSync(`tar --exclude=.git --exclude=node_modules --exclude=qa -cf - . | tar -xf - -C ${T}`,{cwd:ROOT});
const ix=path.join(T,'comecar/index.html');fs.writeFileSync(ix,fs.readFileSync(ix,'utf8').replace('if("serviceWorker" in navigator&&location.protocol==="https:"){','if("serviceWorker" in navigator){'));
const srv=cp.spawn('python3',['-m','http.server','8011'],{cwd:T,stdio:'ignore'});
(async()=>{const b=await chromium.launch();await new Promise(r=>setTimeout(r,1000));const R=[];const L=()=>{};
for(const [busy,label] of [[false,'livre'],[true,'digitando']]){
const ctx=await b.newContext({...devices['Pixel 7']});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,body:''}));await ctx.route('https://script.google.com/**',r=>r.fulfill({status:200,body:'{}'}));
fs.writeFileSync(path.join(T,'comecar/sw.js'),fs.readFileSync(path.join(ROOT,'comecar/sw.js'),'utf8'));
await p.goto('http://localhost:8011/comecar/');await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForTimeout(500);
await p.reload();await p.waitForTimeout(1500);
L('reloaded-once');const ctl=await p.evaluate(()=>!!navigator.serviceWorker.controller);
await p.evaluate(()=>{window.__marca=1;});
if(!busy)await p.evaluate(()=>{window.__had=[...document.querySelectorAll('.sysmodal,[data-dlg]')].map(e=>e.id||e.className).join(',');document.querySelectorAll('.sysmodal,[data-dlg]').forEach(e=>{if(!e.hidden&&e.getClientRects().length)e.remove();});window.__oc=document.querySelectorAll('.sysmodal[hidden]').length;});if(busy){await p.evaluate(()=>{const i=document.createElement('input');i.id='tmpin';document.body.prepend(i);i.focus();});}
fs.writeFileSync(path.join(T,'comecar/sw.js'),fs.readFileSync(path.join(ROOT,'comecar/sw.js'),'utf8').replace(/ascensao-u-v\d+/,'ascensao-u-v9999'));
await p.evaluate(()=>{let h=false;Object.defineProperty(document,'hidden',{configurable:true,get:()=>h});window.__setH=v=>{h=v;document.dispatchEvent(new Event('visibilitychange'));};window.__setH(true);window.__setH(false);});
L('vis toggled');await p.waitForTimeout(4000);L('after wait');
let reloaded=await p.evaluate(()=>!window.__marca).catch(()=>true);
let after=null;
if(busy){R.push(label+' não recarrega enquanto digita: '+(!reloaded?'PASS':'FAIL'));await p.evaluate(()=>window.__setH(true));await p.waitForTimeout(2500);reloaded=await p.evaluate(()=>!window.__marca).catch(()=>true);R.push(label+' recarrega ao sair do app: '+(reloaded?'PASS':'FAIL'));}
else R.push(label+' (controlado '+ctl+') recarrega sozinho: '+(reloaded?'PASS':'FAIL'));
const keys=await p.evaluate(()=>caches.keys());R.push(label+' cache novo: '+(keys.includes('ascensao-u-v9999')?'PASS':'FAIL '+keys));
R.push(label+' erros: '+(errs.length?'FAIL '+errs:'PASS'));await ctx.close();}
// 1º acesso não recarrega
{const ctx=await b.newContext({...devices['iPhone 13']});const p=await ctx.newPage();await p.goto('http://localhost:8011/comecar/');await p.evaluate(()=>{window.__marca=1});await p.waitForTimeout(3000);R.push('1º acesso não recarrega: '+(await p.evaluate(()=>window.__marca===1)?'PASS':'FAIL'));await ctx.close();}
console.log(R.join('\n'));await b.close();srv.kill();fs.rmSync(T,{recursive:true,force:true});process.exit(R.some(x=>/FAIL/.test(x))?1:0);})();
