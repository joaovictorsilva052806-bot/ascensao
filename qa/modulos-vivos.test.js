// Todo módulo em tools/ (.js/.html/.css) precisa entrar no app pelo gerador (tools/gen.py). Arquivo que ninguém inclui é
// cópia parada que envelhece calada. Achado 06/12: tools/rankroot.* (ranking antigo da raiz) não era incluído desde que
// a raiz passou a usar o tools/fb.js, e já tinha ficado sem a regra LGPD "perfil sem idade conta como menor"; quem o
// religasse traria o 1º nome de volta ao ranking para perfil sem idade. Apagado. Também confere que as DUAS páginas
// geradas usam o mesmo ranking: /comecar/ com a regra ligada; / (app do criador, adulto, perfil da planilha sem
// idade) com ela desligada de propósito pelo gen.py --root. Não abre navegador. Rode com: node qa/modulos-vivos.test.js
const fs=require("fs"),path=require("path");const root=path.join(__dirname,"..");
const R=[];const ok=(n,c,x)=>R.push((c?"PASS ":"FAIL ")+n+(x&&!c?" · "+x:""));
const gen=fs.readFileSync(path.join(root,"tools/gen.py"),"utf8")+fs.readFileSync(path.join(root,"tools/genroot.py"),"utf8");
const mods=fs.readdirSync(path.join(root,"tools")).filter(f=>/\.(js|html|css)$/.test(f));
ok("há módulos em tools/",mods.length>20,String(mods.length));
for(const f of mods)ok("tools/"+f+" entra pelo gerador",gen.includes(f),"ninguém inclui este arquivo: ligue no gen.py ou apague");
ok("cópia velha do ranking (rankroot) não volta",!fs.existsSync(path.join(root,"tools/rankroot.js"))&&!fs.existsSync(path.join(root,"tools/rankroot.html")));
for(const [pg,v] of [["index.html","false"],["comecar/index.html","true"]]){const t=fs.readFileSync(path.join(root,pg),"utf8");
  ok(pg+": regra de perfil sem idade = "+v,t.includes("const AGE_UNK_MINOR="+v+";")&&/isMinor=\(\)=>ageNow\(\)==="kid"\|\|ageNow\(\)==="teen"\|\|\(AGE_UNK_MINOR&&!ageNow\(\)\)/.test(t));
  ok(pg+": uma definição só de sendRank",(t.match(/function sendRank\(/g)||[]).length===1);}
const f=R.filter(x=>x.startsWith("FAIL"));console.log(R.join("\n"));console.log(`${R.length-f.length}/${R.length} passaram`);process.exit(f.length?1:0);
