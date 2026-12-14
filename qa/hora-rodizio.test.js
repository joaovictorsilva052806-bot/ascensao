// O QA agendado do Ascension roda 4 vezes por dia e o rodízio ainda passa por todos os testes da qa/hora/lista.txt.
// Antes: 17 rodadas por dia (de hora em hora), muitas issues para triar. Cortar só o horário deixaria parte da lista sem rodar nunca.
// Antes da mudança: falhava (17 rodadas por dia). Sem navegador. Rode com: node qa/hora-rodizio.test.js
const fs=require('fs'),path=require('path');const R=path.join(__dirname,'..');
const res=[];const ok=(n,c,d)=>{res.push([n,!!c]);console.log((c?'PASS ':'FAIL ')+n+(c||!d?'':' · '+d));};
const yml=fs.readFileSync(path.join(R,'.github/workflows/qa-ascension-hora.yml'),'utf8');
const horasUTC=[...yml.matchAll(/cron: "(\d+) ([\d,\-]+) \* \* \*"/g)].flatMap(m=>m[2].split(',').flatMap(x=>{const [a,b]=x.split('-').map(Number);return b===undefined?[a]:Array.from({length:b-a+1},(_,i)=>a+i);}));
const horasBR=horasUTC.map(h=>(h+21)%24);
ok('no máximo 4 rodadas por dia',horasBR.length>0&&horasBR.length<=4,horasBR.length+' rodadas: '+horasBR.join(','));
const f=(yml.match(/R=\$\(\( (.+?) \)\)/)||[])[1]||'';
const calc=(D,H)=>Function('D','H','return Math.trunc('+f.replace(/\//g,'/')+')')(D,H);
const N=fs.readFileSync(path.join(R,'qa/hora/lista.txt'),'utf8').split('\n').filter(l=>l.trim()).length;const voltas=Math.ceil(N/6);
const vistos=new Set();for(let D=100;D<105;D++)for(const H of horasBR)vistos.add(((calc(D,H)%voltas)+voltas)%voltas);
ok('em 5 dias o rodízio passa por todas as '+voltas+' rodadas da lista',vistos.size===voltas,vistos.size+'/'+voltas);
ok('rodadas do mesmo dia não se repetem',new Set(horasBR.map(H=>calc(100,H))).size===horasBR.length);
const n=res.filter(r=>!r[1]).length;console.log((res.length-n)+'/'+res.length+' PASS');process.exit(n?1:0);
