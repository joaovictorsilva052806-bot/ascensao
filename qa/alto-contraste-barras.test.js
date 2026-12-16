// Alto contraste do sistema (Windows "Temas de contraste" = forced-colors). Antes (13/12): o navegador trocava todo fundo
// pela cor de fundo do tema e o preenchimento das barras sumia: a barra de XP a 60% aparecia VAZIA (só o contorno), igual
// às barras de metas, Forja, Lendárias e coleção. Agora o preenchimento usa a cor de destaque do tema (tools/altocontraste.css).
// Confere: barra de XP a 60% mostra o preenchido diferente do vazio (pixel real), todo preenchimento de barra visível nas
// 6 abas fica fora do ajuste forçado, e o visual normal (sem alto contraste) não muda.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/alto-contraste-barras.test.js
const {chromium}=require('playwright');const B=process.env.QA_URL||'http://localhost:8000';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+JSON.stringify(x).slice(0,300):''));
const TABS=['Hoje','Foco','Progresso','Amigos','Lendárias','Mais'];
const CFG={version:3,name:'Lia',startDate:'2026-11-20',profile:{age:'adult',name:'Lia'},quests:[{id:'q1',title:'Ler 10 páginas',xp:15,stat:'mente',main:true},{id:'q2',title:'Caminhar',xp:10,stat:'corpo'}]};
// datas relativas a hoje: com datas fixas, cada dia sem abrir depois de 13/12 descontava XP e a barra deixava de estar em 60%
const dia=n=>{const d=new Date();d.setDate(d.getDate()-n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const PROG={log:{[dia(2)]:[{q:'q1',kind:'full',xp:15,stat:'mente',bonus:0,t:'x'},{q:'q2',kind:'full',xp:10,stat:'corpo',bonus:0,t:'x'}],[dia(1)]:[{q:'q1',kind:'full',xp:15,stat:'mente',bonus:0,t:'x'}]},
  rpg:{cls:{id:'mago',style:'fant',name:'Mago'},cg:1},simple:{off:'2026-12-01'},rank:{on:false,asked:true},avAsk:1};
const FILL='.bar>i,.cpbar>i,.colmeter>i,.cqbar>i,.f30bar>i,.tpbar>i,.qbar>i,[role=progressbar]>i';
async function abre(b,url,pre,fc){
  const c=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',forcedColors:fc,colorScheme:'dark',serviceWorkers:'block'});
  await c.route(u=>!u.href.startsWith(B),r=>r.abort());const p=await c.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|vibrate/.test(m.text()))errs.push(m.text().slice(0,140));});
  await p.goto(B+'/privacidade/');
  await p.evaluate(([pre,c,o])=>{localStorage.clear();const s=(k,v)=>localStorage.setItem(pre+k,typeof v==='string'?v:JSON.stringify(v));
    s('cfg',c);s('prog',o);s('season','2');s('perm','1');s('intro','1');s('tele',{asked:1});s('d1-qa','1');},[pre,CFG,PROG]);
  await p.goto(B+url);await p.waitForTimeout(1500);
  for(let k=0;k<5;k++){const n=await p.evaluate(()=>{const m=[...document.querySelectorAll('.sysmodal')].filter(x=>!x.hidden&&x.getClientRects().length).pop();if(!m)return 0;
    (m.querySelector('[data-esc]')||m.querySelector('button.ghost')||m.querySelector('button')).click();return 1;});if(!n)break;await p.waitForTimeout(400);}
  return {c,p,errs};}
// cor média de uma faixa vertical (o vazio mostra a arte do fundo, por isso o cheio precisa estar ACESO) da barra de XP (x em fração da largura)
async function cor(p,fx){await p.evaluate(()=>scrollTo(0,0));const bx=await p.locator('#xpbarBox').boundingBox();
  const buf=await p.screenshot({clip:{x:Math.round(bx.x+bx.width*fx),y:Math.round(bx.y+2),width:4,height:Math.max(2,Math.round(bx.height-4))}});
  return p.evaluate(async b64=>{const im=new Image();im.src='data:image/png;base64,'+b64;await im.decode();const cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;
    const x=cv.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,im.width,im.height).data;let r=0,g=0,bb=0,n=0;for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];bb+=d[i+2];n++;}return [r/n,g/n,bb/n];},buf.toString('base64'));}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
(async()=>{const b=await chromium.launch();
try{for(const [url,pre] of [['/comecar/','asc-u-'],['/','ascensao-']]){
  const {c,p,errs}=await abre(b,url,pre,'active');
  const now=await p.getAttribute('#xpbarBox','aria-valuenow');
  ok(url+' alto contraste: XP de teste a 60%',now==='60',now);
  const cheio=await cor(p,.25),vazio=await cor(p,.85);
  ok(url+' alto contraste: parte cheia da barra de XP acesa (não some no fundo)',Math.max(...cheio)>150&&dist(cheio,vazio)>60,{cheio,vazio});
  let vistos=0;const ruins=[];
  for(const t of TABS){const has=await p.evaluate(t=>{const e=[...document.querySelectorAll('.tabbar button')].find(e=>e.textContent.trim()===t);if(e){e.click();return 1;}return 0;},t);if(!has)continue;await p.waitForTimeout(600);
    const r=await p.evaluate(sel=>[...document.querySelectorAll(sel)].filter(e=>e.getClientRects().length).map(e=>({id:(e.parentElement.id||e.parentElement.className),fca:getComputedStyle(e).forcedColorAdjust})),FILL);
    vistos+=r.length;for(const x of r)if(x.fca!=='none')ruins.push(t+':'+x.id);}
  ok(url+' alto contraste: barras visíveis encontradas nas abas',vistos>=2,vistos);
  ok(url+' alto contraste: todo preenchimento de barra fica com a cor de destaque',ruins.length===0,ruins);
  ok(url+' alto contraste: sem erro de console',errs.length===0,errs);
  await c.close();
  const n=await abre(b,url,pre,'none');
  const st=await n.p.evaluate(()=>{const i=document.getElementById('xpbar'),bx=document.getElementById('xpbarBox');return {o:getComputedStyle(bx).outlineStyle,bg:getComputedStyle(i).backgroundImage+'|'+getComputedStyle(i).backgroundColor};});
  ok(url+' visual normal: barra sem contorno extra',st.o==='none',st);
  const c1=await cor(n.p,.25),c2=await cor(n.p,.85);
  ok(url+' visual normal: barra de XP segue preenchida como antes',Math.max(...c1)>150&&dist(c1,c2)>40,{c1,c2});
  ok(url+' visual normal: sem erro de console',n.errs.length===0,n.errs);
  await n.c.close();}}
catch(e){ok('execução sem exceção',false,e.message);}
await b.close();const f=R.filter(r=>r.startsWith('FAIL'));console.log(R.join('\n'));console.log(`\n${R.length-f.length}/${R.length} PASS`);process.exit(f.length?1:0);})();
