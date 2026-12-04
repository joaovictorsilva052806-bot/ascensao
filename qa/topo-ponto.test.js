// Topo do herói (Hoje): "NÍVEL 1 · RANK E · APRENDIZ" nunca deixa o "·" pendurado no fim da linha.
// Antes de 04/12, em 390 px a linha quebrava em "NÍVEL 1 · RANK E ·" / "APRENDIZ" (achado da EVA, #22 7401052038).
// Agora o ponto fica colado ao trecho seguinte (espaço inseparável depois dele): se quebrar, a linha nova começa com "·".
// Confere em 320, 360, 375, 390, 414 e 1280 px, /comecar/ e raiz, nível 1 e nível alto (outro título): cada "·" está na
// mesma linha da letra seguinte, o texto lido continua "Nível N · Rank X · Título", sem rolagem lateral e sem erro de JS.
// Rode com: python3 -m http.server 8000 & node qa/topo-ponto.test.js
const {chromium}=require('playwright');const U=(process.env.QA_URL||'http://localhost:8000')+'/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
(async()=>{const b=await chromium.launch();
for(const [rot,path,PK,CK] of [['comecar','comecar/','asc-u-','asc-u-'],['raiz','','ascensao-','ascensao-']])
for(const xp of [10,4000])for(const w of [320,360,375,390,414,1280]){const tag=rot+' '+w+' xp'+xp;
  const ctx=await b.newContext({viewport:{width:w,height:844},isMobile:w<700,hasTouch:w<700});
  await ctx.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());await ctx.route('https://docs.google.com/**',r=>r.fulfill({status:200,contentType:'text/csv',body:''}));
  const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(U+'privacidade/');
  await p.evaluate(([PK,CK,xp,d])=>{localStorage.clear();localStorage.setItem('asc-d1-qa','1');localStorage.setItem('asc-u-tele','{"asked":1}');localStorage.setItem(PK+'tele','{"asked":1}');
    localStorage.setItem('asc-u-perm','asked');localStorage.setItem('asc-u-intro','1');localStorage.setItem(PK+'season','2');
    localStorage.setItem(CK+'cfg',JSON.stringify({version:3,name:'Larissa Albuquerque',startDate:d,profile:{age:'young',name:'Larissa',occ:'estudante',focus:['sono']},quests:[{id:'g1',title:'Beber água ao acordar',xp:10,stat:'corpo'}]}));
    localStorage.setItem(PK+'prog',JSON.stringify({log:xp>10?{'2026-11-01':[{q:'g1',kind:'done',xp,stat:'corpo',t:1}]}:{},rpg:{cls:{style:'real',id:'estudante',name:'Estudante',stat:'mente'}},simple:{off:1}}));},[PK,CK,xp,today()]);
  await p.goto(U+path);await p.waitForTimeout(1500);
  const s=await p.evaluate(()=>{const box=document.querySelector('.lvl');if(!box||!box.getClientRects().length)return null;
    const tw=document.createTreeWalker(box,NodeFilter.SHOW_TEXT);const ch=[];let n;
    while((n=tw.nextNode()))for(let i=0;i<n.data.length;i++){const c=n.data[i];if(/\s/.test(c))continue;const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+1);const q=r.getClientRects()[0];if(q)ch.push({c,top:Math.round(q.top),l:q.left});}
    const bad=[];ch.forEach((x,i)=>{if(x.c==='·'){const nx=ch[i+1];if(!nx||Math.abs(nx.top-x.top)>2)bad.push(i);}});
    const tops=[...new Set(ch.map(x=>x.top))];
    return {txt:box.textContent.replace(/ /g,' ').replace(/\s+/g,' ').trim(),bad:bad.length,lines:tops.length,sw:document.documentElement.scrollWidth,vw:innerWidth};});
  if(!s){ok(tag+': topo do herói aparece',false,'sem .lvl visível');await ctx.close();continue;}
  ok(tag+': nenhum "·" no fim de linha',s.bad===0,s.txt+' · '+s.lines+' linhas');if(xp>10)ok(tag+': nível alto aparece',!/^Nível 1 /.test(s.txt),s.txt);
  ok(tag+': texto segue "Nível N · Rank X · Título"',/^Nível \d+ · Rank [EDCBAS] · \S/.test(s.txt),s.txt);
  ok(tag+': sem rolagem lateral',s.sw<=s.vw,s.sw+'>'+s.vw);
  ok(tag+': sem erro de JS',!errs.length,errs.join(' | '));
  if(rot==='comecar'&&w===390&&xp===10)await p.screenshot({path:__dirname+'/shots-topo-ponto.png',clip:{x:0,y:0,width:390,height:260}});
  await ctx.close();}
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log((R.length-f.length)+'/'+R.length+' passaram');process.exit(f.length?1:0);})().catch(e=>{console.error(e);process.exit(1);});
