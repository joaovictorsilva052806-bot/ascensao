// Atualização sozinha (controllerchange em tools/base.html) não apaga texto digitado: quem sai do app para copiar algo
// volta e o texto está lá; sem texto pendente, atualiza na próxima saída. Rode com: node qa/auto-atualiza-texto.test.js
// Monta uma cópia do site (SW só registra em https; aqui tira essa trava na cópia) e serve na porta 8012.
// A chegada da versão nova é simulada com o evento controllerchange (a troca real do SW no Chromium headless é instável).
const {chromium,devices}=require('playwright');const fs=require('fs');const os=require('os');const path=require('path');const cp=require('child_process');
const ROOT=path.join(__dirname,'..');const T=fs.mkdtempSync(path.join(os.tmpdir(),'asc-upd2-'));
cp.execSync(`tar --exclude=.git --exclude=node_modules --exclude=qa -cf - . | tar -xf - -C ${T}`,{cwd:ROOT});
for(const f of ['comecar/index.html','index.html']){const ix=path.join(T,f);fs.writeFileSync(ix,fs.readFileSync(ix,'utf8').replace('if("serviceWorker" in navigator&&location.protocol==="https:"){','if("serviceWorker" in navigator){'));}
const srv=cp.spawn('python3',['-m','http.server','8012','--bind','127.0.0.1'],{cwd:T,stdio:'ignore'});
(async()=>{const b=await chromium.launch();await new Promise(r=>setTimeout(r,1000));const R=[];
for(const [kind,label] of [['input','campo'],['textarea','texto longo']]){
const ctx=await b.newContext({...devices['Pixel 7']});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,body:''}));await ctx.route('https://script.google.com/**',r=>r.fulfill({status:200,body:'{}'}));
await p.goto('http://127.0.0.1:8012/comecar/');await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForTimeout(500);
await p.reload();await p.waitForTimeout(1500);
const ctl=await p.evaluate(()=>!!navigator.serviceWorker.controller);R.push(label+': página controlada pelo SW: '+(ctl?'PASS':'FAIL'));
await p.evaluate(k=>{window.__marca=1;const i=document.createElement(k);i.id='tmpin';document.body.prepend(i);i.focus();i.value='Comprar pão e ligar pro dentista';
  let h=false;Object.defineProperty(document,'hidden',{configurable:true,get:()=>h});window.__setH=v=>{h=v;document.dispatchEvent(new Event('visibilitychange'));};},kind);
const alive=()=>p.evaluate(()=>window.__marca===1).catch(()=>false);
// versão nova chega com a pessoa digitando: espera
await p.evaluate(()=>navigator.serviceWorker.dispatchEvent(new Event('controllerchange')));await p.waitForTimeout(1500);
R.push(label+': não recarrega enquanto digita: '+(await alive()?'PASS':'FAIL'));
// sai do app para copiar algo noutro app (o campo perde o foco, o texto fica)
await p.evaluate(()=>{document.getElementById('tmpin').blur();window.__setH(true);}).catch(()=>{});await p.waitForTimeout(2500);
R.push(label+': sair do app com texto digitado não recarrega: '+(await alive()?'PASS':'FAIL'));
// versão nova chega com o app escondido e texto pendente
await p.evaluate(()=>navigator.serviceWorker.dispatchEvent(new Event('controllerchange'))).catch(()=>{});await p.waitForTimeout(1500);
R.push(label+': versão nova com app escondido e texto pendente não recarrega: '+(await alive()?'PASS':'FAIL'));
await p.evaluate(()=>window.__setH(false)).catch(()=>{});await p.waitForTimeout(300);
const txt=await p.evaluate(()=>document.getElementById('tmpin').value).catch(()=>null);R.push(label+': texto continua lá ao voltar: '+(txt==='Comprar pão e ligar pro dentista'?'PASS':'FAIL '+txt));
// texto salvo (campo limpo): na próxima saída atualiza
await p.evaluate(()=>{document.getElementById('tmpin').value='';window.__setH(true);}).catch(()=>{});await p.waitForTimeout(2500);
R.push(label+': sem texto pendente, recarrega ao sair: '+(!(await alive())?'PASS':'FAIL'));
R.push(label+': erros: '+(errs.length?'FAIL '+errs:'PASS'));await ctx.close();}
// campo escondido com texto (ex.: formulário fechado) não segura a atualização
{const ctx=await b.newContext({...devices['iPhone 13']});const p=await ctx.newPage();
await p.goto('http://127.0.0.1:8012/comecar/');await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForTimeout(500);await p.reload();await p.waitForTimeout(1500);
await p.evaluate(()=>{window.__marca=1;const i=document.createElement('input');i.style.display='none';i.value='x';document.body.prepend(i);
  Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});navigator.serviceWorker.dispatchEvent(new Event('controllerchange'));});
await p.waitForTimeout(2500);R.push('campo escondido não segura a atualização: '+(!(await p.evaluate(()=>window.__marca===1).catch(()=>false))?'PASS':'FAIL'));await ctx.close();}
console.log(R.join('\n'));await b.close();srv.kill();fs.rmSync(T,{recursive:true,force:true});process.exit(R.some(x=>/FAIL/.test(x))?1:0);})();
