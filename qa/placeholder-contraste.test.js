// Texto de exemplo (placeholder) dos campos precisa de contraste AA (4,5:1) contra o fundo do campo.
// Antes de 01/12 era #557684: 3,69 na Quest rápida, apelido do ranking, distração do Foco e 2,30 no 'Código ou link' de Amigos.
// Rode com: python3 -m http.server 8000 & node qa/placeholder-contraste.test.js
const {chromium}=require('playwright');const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));const B='http://localhost:8000';
async function onboard(p){for(let i=0;i<16;i++){if(await p.$('.quest:visible'))break;
  for(const [s,v] of [['#q_name','Teste'],['#q_goal','Estudar 20 min']]){const e=await p.$(s+':visible');if(e&&!(await e.inputValue()))await e.fill(v);}
  let btn=null;for(const t of ['18 a 29','Faculdade']){btn=await p.$(`button:visible:has-text("${t}")`);if(btn)break;}
  if(!btn)for(const x of await p.$$('button:visible')){const id=(await x.getAttribute('id'))||'';if(['q_bk','q_full'].includes(id))continue;if(id.startsWith('q_')){btn=x;break;}}
  if(btn)await btn.click();await p.waitForTimeout(700);}
  for(let i=0;i<8;i++){await p.waitForTimeout(500);const m=await p.$('#clsModal button.go:visible')||await p.$('#clsModal .clsbtn:visible');if(m){await m.click();continue;}
    const bs=await p.$$('.sysmodal button.go:visible');if(!bs.length)break;await bs[bs.length-1].click();}}
const sweep=p=>p.evaluate(()=>{const parse=s=>{const m=s.match(/rgba?\(([^)]+)\)/);const a=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return [a[0],a[1],a[2],a.length>3?a[3]:1];};const L=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2]);};const bgOf=e=>{let layers=[];for(let n=e;n;n=n.parentElement){const c=parse(getComputedStyle(n).backgroundColor);if(c[3]>0){layers.push(c);if(c[3]>=1)break;}}let r=[0,0,0];for(let i=layers.length-1;i>=0;i--){const c=layers[i];r=[0,1,2].map(k=>c[k]*c[3]+r[k]*(1-c[3]));}return r;};return [...document.querySelectorAll('input[placeholder],textarea[placeholder]')].filter(e=>e.getClientRects().length&&!e.value).map(e=>{const fg=parse(getComputedStyle(e,'::placeholder').color);const bg=bgOf(e);const f=[0,1,2].map(k=>fg[k]*fg[3]+bg[k]*(1-fg[3]));const a=L(f),b=L(bg);return ((Math.max(a,b)+.05)/(Math.min(a,b)+.05)).toFixed(2)+' '+(e.id||e.className)+' '+getComputedStyle(e,'::placeholder').color+' "'+e.placeholder.slice(0,30)+'"'});});const _unused=p=>p.evaluate(()=>{
 const parse=s=>{const m=s.match(/rgba?\(([^)]+)\)/);if(!m)return null;const a=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return [a[0],a[1],a[2],a.length>3?a[3]:1];};
 const L=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2]);};
 const bgOf=e=>{let layers=[];for(let n=e;n;n=n.parentElement){const cs=getComputedStyle(n);if(cs.backgroundImage!=='none')return null;const c=parse(cs.backgroundColor);if(c&&c[3]>0){layers.push(c);if(c[3]>=1)break;}}
   let r=[0,0,0];for(let i=layers.length-1;i>=0;i--){const c=layers[i];r=[0,1,2].map(k=>c[k]*c[3]+r[k]*(1-c[3]));}return r;};
 const out=[];for(const e of document.querySelectorAll('body *')){if(!e.getClientRects().length)continue;
  const t=[...e.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim()).map(n=>n.textContent.trim()).join(' ');if(!t)continue;
  const cs=getComputedStyle(e);if(cs.visibility==='hidden'||+cs.opacity===0)continue;const r=e.getBoundingClientRect();if(r.width<2||r.height<2)continue;
  let op=1;for(let n=e;n;n=n.parentElement)op*=+getComputedStyle(n).opacity;if(op<.99)continue;
  const fg=parse(cs.color);const bg=bgOf(e);if(!fg||!bg)continue;const f=[0,1,2].map(k=>fg[k]*fg[3]+bg[k]*(1-fg[3]));
  const a=L(f),b=L(bg);const cr=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);const big=parseFloat(cs.fontSize)>=24||(parseFloat(cs.fontSize)>=18.66&&+cs.fontWeight>=700);
  if(cr<(big?3:4.5))out.push(`${cr.toFixed(2)} ${e.tagName.toLowerCase()}${e.id?'#'+e.id:''}.${[...e.classList].join('.')} "${t.slice(0,40)}"`);}
 return out;});
(async()=>{const b=await chromium.launch();for(const sch of ['dark']){
 const c=await b.newContext({viewport:{width:390,height:844},colorScheme:sch,timezoneId:'America/Sao_Paulo'});await c.addInitScript(()=>{localStorage.setItem('asc-u-tele','{"asked":1}');localStorage.setItem('asc-d1-qa','1');});
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_|Failed to load|vibrate/.test(m.text()))errs.push(m.text());});
 await p.goto(B+'/comecar/');await p.waitForTimeout(800);await onboard(p);await p.waitForTimeout(800);
 const off=await p.$('.s3off:visible');if(off){await off.click();await p.waitForTimeout(600);}
 const tabs=await p.$$eval('#tabbar button',bs=>bs.filter(b=>b.offsetParent).map((b,i)=>{b.id=b.id||('tbx'+i);return b.id;}));
 
 let n=0;const report=(tab,l)=>{for(const x of l){n++;ok(tab+': '+x.split(' "')[0].split(' ').slice(1,2)+' com contraste ≥ 4,5',parseFloat(x)>=4.5,x);}};
 report('hoje',await sweep(p));
 for(const id of tabs){const s=await p.$('#'+id);if(!s)continue;await s.evaluate(e=>e.click());await p.waitForTimeout(700);
   await p.$$eval('.fhd .fhdb[aria-expanded="false"]',bs=>bs.forEach(b=>b.click())).catch(()=>{});await p.waitForTimeout(400);report(id,await sweep(p));}
 ok('mediu campos (≥ 5)',n>=5,String(n));ok('sem erro de console',!errs.length,errs.join(' | '));await c.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);})();
