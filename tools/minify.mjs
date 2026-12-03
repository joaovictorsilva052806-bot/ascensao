// Encolhe o app para o deploy (não mexe no código-fonte do repo).
// Uso: node tools/minify.mjs <pasta-de-saída>  (copia o site inteiro, menos .git, e minifica index.html e comecar/index.html)
// Precisa de terser e csso instalados (o workflow pages-min.yml instala). Se algo falhar, o arquivo vai sem minificar.
// Seguro por padrão: nomes globais e de funções ficam iguais (toplevel:false, keep_fnames) e nada de "unsafe".
import fs from 'node:fs';import path from 'node:path';
import {minify} from 'terser';import * as csso from 'csso';
const OUT=process.argv[2];if(!OUT){console.error('uso: node tools/minify.mjs <saida>');process.exit(2);}
const SKIP=new Set(['.git','node_modules']);const OUTABS=path.resolve(OUT);
function copy(a,b){fs.mkdirSync(b,{recursive:true});for(const e of fs.readdirSync(a,{withFileTypes:true})){const s=path.join(a,e.name),d=path.join(b,e.name);if(SKIP.has(e.name)||path.resolve(s)===OUTABS)continue;
  if(e.isDirectory())copy(s,d);else if(e.isFile())fs.copyFileSync(s,d);}}
copy('.',OUT);
const T={compress:{passes:1},mangle:true,keep_fnames:true,keep_classnames:true,format:{comments:false}};
let total0=0,total1=0;
for(const f of ['index.html','comecar/index.html']){
  const p=path.join(OUT,f);const src=fs.readFileSync(p,'utf8');let html=src;
  try{
    const parts=[];html=html.replace(/<script>([\s\S]*?)<\/script>/g,(m,js)=>{parts.push(js);return '<script>\u0000JS'+(parts.length-1)+'\u0000</script>';});
    for(let i=0;i<parts.length;i++){const r=await minify(parts[i],T);if(!r.code)throw new Error('terser vazio');
      if(r.code.includes('</script'))throw new Error('</script dentro do JS');html=html.replace('\u0000JS'+i+'\u0000',()=>r.code);}
    html=html.replace(/<style>([\s\S]*?)<\/style>/g,(m,css)=>'<style>'+csso.minify(css,{restructure:false}).css+'</style>');
    // sanidade: mesmo número de <script>/<style> e o fim do documento intacto
    const n=(s,re)=>(s.match(re)||[]).length;
    if(n(html,/<script/g)!==n(src,/<script/g)||n(html,/<style/g)!==n(src,/<style/g)||!/<\/html>\s*$/.test(html))throw new Error('estrutura mudou');
    fs.writeFileSync(p,html);
  }catch(e){console.error('AVISO '+f+': sem minificar ('+e.message+')');fs.writeFileSync(p,src);html=src;}
  total0+=Buffer.byteLength(src);total1+=Buffer.byteLength(html);
  console.log(f+': '+Math.round(Buffer.byteLength(src)/1024)+' KB -> '+Math.round(Buffer.byteLength(html)/1024)+' KB');
}
console.log('total: '+Math.round(total0/1024)+' KB -> '+Math.round(total1/1024)+' KB');
