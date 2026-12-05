// Nenhum arquivo publicado pode ter marcas de conflito do git (<<<<<<< / >>>>>>>).
// Achado 05/12: /termos/ mostrava "<<<<<<< HEAD" e ">>>>>>> origin/main" para quem lia os Termos de uso.
const {execSync}=require("child_process"),fs=require("fs"),path=require("path");
const root=path.join(__dirname,"..");
const files=execSync("git ls-files",{cwd:root}).toString().split("\n").filter(f=>/\.(html|js|css|json|webmanifest|md|xml|txt)$/.test(f)&&!/^qa\//.test(f));
let pass=0,fail=0;
for(const f of files){const t=fs.readFileSync(path.join(root,f),"utf8");const bad=/^(<{7}|>{7})( |$)/m.test(t);
  if(bad){fail++;console.log("FAIL",f,"tem marca de conflito do git");}else pass++;}
console.log(`sem-marcas-conflito: ${pass}/${pass+fail}`);
process.exit(fail?1:0);
