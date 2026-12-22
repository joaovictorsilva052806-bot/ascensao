// Céu vivo (tools/imersao.css): de dia e no entardecer não pode haver estrelas.
// Antes: .imstars tinha opacity:0 de dia, mas a animação imTw (to{opacity:.25}) rodava em toda fase
// e levava as estrelas a 25% de opacidade às 10h da manhã (e gastava uma animação infinita à toa).
// Agora: dia/tarde = sem animação e opacidade 0; aurora e noite seguem cintilando.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/ceu-dia-sem-estrelas.test.js
const {chromium}=require('playwright');const U=process.env.QA_URL||'http://localhost:8000/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
(async()=>{const b=await chromium.launch();
for(const route of ['comecar/','']){const tag=route||'raiz';
  const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|navigator.vibrate/.test(m.text()))errs.push(m.text())});
  await ctx.route(/fonts\.g|docs\.google|script\.google/,r=>r.fulfill({status:200,body:''}));
  await p.goto(U+route);await p.waitForSelector('#imCeu .imstars',{state:'attached'});
  // percorre o ciclo inteiro da cintilação (7 s, alternate) e guarda a maior opacidade em cada fase
  const F=await p.evaluate(async()=>{const s=document.querySelector('#imCeu .imstars');const out={};
    for(const f of ['dia','tarde','aurora','noite']){document.documentElement.dataset.fase=f;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const a=s.getAnimations();let mx=+getComputedStyle(s).opacity;
      for(let t=0;t<=14000;t+=500){a.forEach(x=>x.currentTime=t);mx=Math.max(mx,+getComputedStyle(s).opacity);}
      out[f]={max:Math.round(mx*100)/100,anim:a.length};}
    return out;});
  ok(tag+': de dia as estrelas ficam apagadas o ciclo todo',F.dia.max===0,JSON.stringify(F.dia));
  ok(tag+': no entardecer também',F.tarde.max===0,JSON.stringify(F.tarde));
  ok(tag+': de dia não sobra animação infinita nas estrelas',F.dia.anim===0&&F.tarde.anim===0,JSON.stringify(F));
  ok(tag+': à noite as estrelas aparecem e cintilam',F.noite.max>=0.5&&F.noite.anim===1,JSON.stringify(F.noite));
  ok(tag+': na aurora seguem fracas',F.aurora.max>0&&F.aurora.max<=0.3,JSON.stringify(F.aurora));
  ok(tag+': sem erros na página',errs.length===0,errs.join(' | '));await ctx.close();}
await b.close();console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' PASS');process.exit(f?1:0);})();
