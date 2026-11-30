// Valores das plataformas pagas nas Tasks Lendárias conferidos com a fonte oficial (ATLAS, 29/11/2026, pedido da EVA na #22).
// YouGov não tem fonte oficial do valor: o card não pode prometer "17.500 pontos = R$ 50". Clickworker saca a partir de €10
// (não US$), Prolific a partir de £6 / US$ 6. Só texto: nada salvo, XP e regras iguais.
// Rode com: python3 -m http.server 8000 & node qa/plataformas-valores.test.js
const fs=require('fs');const path=require('path');const http=require('http');
const B=process.env.QA_URL||'http://localhost:8000/';const ROOT=path.join(__dirname,'..');
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
function card(src,id){const i=src.indexOf('{id:"'+id+'"');if(i<0)return null;const j=src.indexOf('{id:"',i+5);return src.slice(i,j<0?i+2000:j);}
function check(tag,src){
  const y=card(src,'yougov');ok('YouGov continua na lista'+tag,!!y);
  if(y){ok('YouGov sem valor em reais sem fonte'+tag,!/R\$/.test(y),y.slice(0,160));
    ok('YouGov sem meta fixa de pontos'+tag,!/17\.500/.test(y));}
  const c=card(src,'clickworker');ok('Clickworker saca a partir de €10'+tag,!!c&&/€10/.test(c)&&!/US\$/.test(c),c&&c.slice(0,160));
  const p=card(src,'prolific');ok('Prolific £6 / US$ 6'+tag,!!p&&/£6 \/ US\$ 6/.test(p));
  ok('sem plataforma não conferida com valor em dólar'+tag,!/(Respondent|User Interviews|UserTesting|MeSeems)[^"]*US\$/.test(src));}
check(' [tools/tasks.js]',fs.readFileSync(path.join(ROOT,'tools/tasks.js'),'utf8'));
check(' [index.html]',fs.readFileSync(path.join(ROOT,'index.html'),'utf8'));
check(' [comecar/index.html]',fs.readFileSync(path.join(ROOT,'comecar/index.html'),'utf8'));
http.get(B+'comecar/',r=>{let d='';r.on('data',x=>d+=x);r.on('end',()=>{ok('/comecar/ no ar responde 200',r.statusCode===200);check(' [servido /comecar/]',d);fim();});}).on('error',e=>{ok('servidor local no ar',false,e.message);fim();});
function fim(){console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} passaram`);process.exit(f?1:0);}
